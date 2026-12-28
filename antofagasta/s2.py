"""Ground colour from Sentinel-2 of 11 March 2026, the same morning as the image of CBERS: no cloud from Coloso to Mejillones.

Writes data/work/c_mid.npy, 10 m, as reflectance: red, green, blue, near infrared."""

import json, os, time, urllib.request

os.environ.update(
    GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR',
    GDAL_HTTP_MAX_RETRY='4',
    GDAL_HTTP_TIMEOUT='40',
    GDAL_HTTP_CONNECTTIMEOUT='8',
)
import rasterio, numpy as np
from rasterio.windows import from_bounds
from concurrent.futures import ThreadPoolExecutor
from grid import *

DAY = '2026-03-11'
BANDS = 'red', 'green', 'blue', 'nir'


def find(day):
    f = RAW / f's2/{day}.json'
    if not f.exists():
        q = dict(
            collections=['sentinel-2-c1-l2a'],
            bbox=[-70.66, -23.80, -70.28, -23.00],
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
    F = [f for f in json.loads(f.read_text())['features'] if '_T19' in f['id']]
    return sorted(F, key=lambda f: f['id'], reverse=True)


def keep(j):
    day, f, b, name, box, k, n = j
    o = RAW / f's2/{name}_{f["id"]}_{b}_{k}.npy'
    if not o.exists():
        h = (box[3] - box[1]) / n
        for go in range(5):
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


def main():
    t = time.time()
    N = 8
    J = [(DAY, f, b, 'mid2', MID, k, N) for f in find(DAY) for b in BANDS for k in range(N)]
    H, W = round((MID[3] - MID[1]) / 10), round((MID[2] - MID[0]) / 10)
    o = np.zeros((4, H + 2, W), 'f4')
    with ThreadPoolExecutor(16) as e:
        for _, _, b, k, a in e.map(keep, J):
            q = o[BANDS.index(b), round(H * k / N) :][: a.shape[0]]
            q[:] = np.where(q > 0, q, a[: q.shape[0], :W])
    o = o[:, :H]
    print(o.shape, 'empty', round(float((o[0] == 0).mean()), 4), round(time.time() - t), 's')
    np.save(WORK / 'c_mid.npy', np.where(o > 0, o * 1e-4 - 0.1, 0).astype('f2'))


if __name__ == '__main__':
    main()
