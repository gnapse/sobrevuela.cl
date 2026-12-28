"""Ground colour from Sentinel-2. DAY has no cloud over the whole area. The two towns use the days of SHARP together, on a grid of 5 m: a little more detail than one image, and less noise.

Writes to data/work, as reflectance: c_mid.npy (10 m), c_villa.npy and c_pucon.npy (5 m): red, green, blue, near infrared."""

import json, os, sys, time, urllib.request

os.environ.update(
    GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR',
    GDAL_HTTP_MAX_RETRY='4',
    GDAL_HTTP_TIMEOUT='40',
    GDAL_HTTP_CONNECTTIMEOUT='8',
)
import rasterio, numpy as np
from scipy import ndimage as nd
from rasterio.windows import from_bounds
from concurrent.futures import ThreadPoolExecutor
from grid import *

DAY = '2024-12-25'
SHARP = ['2024-12-25', '2025-01-12', '2025-02-01', '2026-01-02', '2026-01-19', '2023-12-26', '2024-02-14', '2026-02-13']
FILL = '2025-01-12'  # the strip in the west that the pass of DAY misses
BANDS = 'red', 'green', 'blue', 'nir'


def find(day):
    f = RAW / f's2/{day}.json'
    if not f.exists():
        q = dict(
            collections=['sentinel-2-c1-l2a'],
            bbox=[-72.3, -39.6, -71.6, -39.2],
            datetime=f'{day}T00:00:00Z/{day}T23:59:59Z',
            limit=20,
        )
        r = urllib.request.Request(
            'https://earth-search.aws.element84.com/v1/search',
            json.dumps(q).encode(),
            {'Content-Type': 'application/json', 'User-Agent': 'flyover-builder/1.0'},
        )
        f.write_bytes(urllib.request.urlopen(r, timeout=60).read())
    # only the tiles of this zone, the north one first
    F = [f for f in json.loads(f.read_text())['features'] if '_T18HYB_' in f['id']]
    return sorted(F, key=lambda f: f['id'], reverse=True)


def keep(j):
    day, f, b, name, box, k, n = j
    o = RAW / f's2/{name}_{f["id"]}_{b}_{k}.npy'
    if not o.exists():
        h = (box[3] - box[1]) / n
        for go in range(9):
            try:
                with rasterio.open(f['assets'][b]['href']) as s:
                    w = from_bounds(
                        box[0] + C[0], box[3] - h * (k + 1) + C[1], box[2] + C[0], box[3] - h * k + C[1], s.transform
                    )
                    a = s.read(1, window=w.round_offsets().round_lengths(), boundless=True, fill_value=0)
                break
            except rasterio.errors.RasterioIOError:
                time.sleep(2 + go * 2)
        else:
            raise SystemExit(f'failed: {o.name}')
        np.save(o, a)
    return day, name, b, k, np.load(o)


def near(box):
    """The box grown to the grid of the images, with some room around."""
    x0, y0, x1, y1 = box[0] + C[0] - 200, box[1] + C[1] - 200, box[2] + C[0] + 200, box[3] + C[1] + 200
    f = lambda v: v // 10 * 10
    return f(x0) - C[0], f(y0) - C[1], f(x1) - C[0], f(y1) - C[1]


def whole(a, b):
    """a, with b in the light of a where a is empty, and a soft seam."""
    ok = nd.binary_erosion((a > 0).all(0), iterations=4, border_value=1)
    if ok.all():
        return a
    d = nd.distance_transform_edt(ok)
    k = np.clip(d / 60, 0, 1)
    m = ok & (d < 700) & (a[1] < 0.15) & (b[1] < 0.15)
    b = b * (np.median(a[:, m][:, ::7], 1) / np.median(b[:, m][:, ::7], 1))[:, None, None]
    return (a * k + b * (1 - k)).astype('f4')


def main():
    t = time.time()
    J = [(d, f, b, 'mid', MID, k, 4) for d in (DAY, FILL) for f in find(d) for b in BANDS for k in range(4)]
    for d in SHARP:
        J += [(d, f, b, n, near(x), 0, 1) for f in find(d) for b in BANDS for n, x in TOWNS.items()]
    out = {}
    with ThreadPoolExecutor(24) as e:
        for d, n, b, k, a in e.map(keep, J):
            box = MID if n == 'mid' else near(TOWNS[n])
            H, W = round((box[3] - box[1]) / 10), round((box[2] - box[0]) / 10)
            o = out.setdefault((n, d), np.zeros((4, H, W), 'f4'))
            m = 4 if n == 'mid' else 1
            q = o[BANDS.index(b), H * k // m : H * (k + 1) // m]
            q[:] = np.where(q > 0, q, a[: q.shape[0], :W])
    print(len(J), 'pieces', round(time.time() - t), 's', flush=True)
    for (n, d), a in out.items():
        print(n, d, a.shape, 'empty', round(float((a[0] == 0).mean()), 4))
        out[n, d] = np.where(a > 0, a * 1e-4 - 0.1, 0).astype('f4')
    for n in ('mid', *TOWNS):
        out[n, DAY] = whole(out[n, DAY], out[n, FILL])
    np.save(WORK / 'c_mid.npy', out['mid', DAY].astype('f2'))
    from reg import corr

    for n, box in TOWNS.items():
        nb = near(box)
        up = lambda a: np.stack([nd.zoom(v, 2, order=3, grid_mode=True, mode='nearest') for v in a])
        ref = up(out[n, DAY])
        A = [ref]
        for d in SHARP[1:]:
            a = up(out[n, d])
            gone = nd.binary_dilation(a[0] == 0, iterations=6)
            a = np.where(gone, ref, a)
            i, j, c = corr(ref[0], a[0], 6)
            if c < 0.5:
                print(n, d, 'does not match', round(float(c), 2))
                continue
            a = np.stack([nd.shift(v, (i, j), order=3, mode='nearest') for v in a])
            # the light and the season of DAY
            for b in range(4):
                f = nd.gaussian_filter(ref[b], 12) / nd.gaussian_filter(a[b], 12).clip(0.004)
                a[b] *= f.clip(0.4, 2.5)
            print(n, d, 'moved', round(float(i) * 5, 1), round(float(j) * 5, 1), 'm, match', round(float(c), 2))
            A.append(a)
        m = np.median(np.stack(A), 0)
        # the lens of the satellite blurs some 10 m: undone in part
        for b in range(4):
            v = m[b].copy()
            for _ in range(6):
                v *= nd.gaussian_filter(m[b].clip(1e-4) / nd.gaussian_filter(v, 1.1).clip(1e-4), 1.1).clip(0.5, 2)
            m[b] = v
        x, y = round((box[0] - nb[0]) / 5), round((nb[3] - box[3]) / 5)
        h, w = round((box[3] - box[1]) / 5), round((box[2] - box[0]) / 5)
        # the box does not start on the grid of the images: moved by the rest
        m = np.stack([nd.shift(v, (y - (nb[3] - box[3]) / 5, x - (box[0] - nb[0]) / 5), order=1) for v in m])
        m = m[:, y : y + h, x : x + w]
        np.save(WORK / f'c_{n}.npy', m.astype('f2'))
        print(n, m.shape, round(time.time() - t), 's', flush=True)


if __name__ == '__main__':
    main()
