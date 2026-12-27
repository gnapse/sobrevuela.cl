"""Ground colour from Sentinel-2 of DAY, a day without clouds over the whole area. The lakes shine with the sun in that image, so their colour comes from LAKE. Writes c_mid.npy (red, green, blue, near infrared) and l_mid.npy (red, green, blue) at 10 m to data/work."""

import json, os, time, urllib.request

os.environ.update(GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR', GDAL_HTTP_MAX_RETRY='4', GDAL_HTTP_TIMEOUT='60')
import rasterio, numpy as np
from scipy import ndimage as nd
from rasterio.warp import reproject, Resampling
from rasterio.transform import from_origin
from rasterio.windows import from_bounds
from concurrent.futures import ThreadPoolExecutor
from grid import *

R = 10
DAY, LAKE = '2025-01-02', '2024-01-25'
BANDS = 'red', 'green', 'blue', 'nir'


def find(day):
    f = RAW / f's2_{day}.json'
    if not f.exists():
        q = dict(
            collections=['sentinel-2-c1-l2a'],
            bbox=[-73.1, -41.4, -72.1, -40.92],
            datetime=f'{day}T00:00:00Z/{day}T23:59:59Z',
            limit=50,
        )
        r = urllib.request.Request(
            'https://earth-search.aws.element84.com/v1/search',
            json.dumps(q).encode(),
            {'Content-Type': 'application/json', 'User-Agent': 'flyover-builder/1.0'},
        )
        f.write_bytes(urllib.request.urlopen(r, timeout=90).read())
    # only the tiles of this zone; the one on the west first
    F = [f for f in json.loads(f.read_text())['features'] if f['id'].split('_')[1][:3] == 'T18']
    return sorted(F, key=lambda f: f['id'])


def main():
    t = time.time()
    H, W = (MID[3] - MID[1]) // R, (MID[2] - MID[0]) // R
    (RAW / 's2').mkdir(exist_ok=True)
    N = 5

    def keep(j):
        day, f, b, k = j
        o = RAW / f"s2/{f['id']}_{b}_{k}.npy"
        if not o.exists():
            with rasterio.open(f['assets'][b]['href']) as s:
                y1 = MID[3] - H // N * R * k
                w = from_bounds(MID[0] + C[0], y1 - H // N * R + C[1], MID[2] + C[0], y1 + C[1], s.transform)
                a = s.read(1, window=w.round_offsets().round_lengths(), boundless=True, fill_value=0)
            np.save(o, a)
            print(o.name[:26], b, k, a.shape, round(time.time() - t), 's', flush=True)
        return day, b, k, np.load(o)

    assert H % N == 0, H
    J = [(d, f, b, k) for d, B in ((DAY, BANDS), (LAKE, BANDS[:3])) for f in find(d) for b in B for k in range(N)]
    out = {DAY: np.zeros((4, H, W), 'f4'), LAKE: np.zeros((3, H, W), 'f4')}
    with ThreadPoolExecutor(16) as e:
        for d, b, k, a in e.map(keep, J):
            q = out[d][BANDS.index(b), H * k // N : H * (k + 1) // N]
            q[:] = np.where(q > 0, q, a[: q.shape[0], :W])
    for d, n in ((DAY, 'c_mid'), (LAKE, 'l_mid')):
        a = out[d]
        print(d, a.shape, 'empty', round(float((a[0] == 0).mean()), 4))
        np.save(WORK / f'{n}.npy', np.where(a > 0, a * 1e-4 - 0.1, 0).astype('f2'))
    print(round(time.time() - t), 's')


def clean():
    """One small cloud north of the Calbuco and its shadow: covered with the woods next to them."""
    c = np.load(WORK / 'c_mid.npy')
    for x0, y0, x1, y1, up, d in ((-10210, -22040, -9730, -21720, -32, 0), (-10890, -22240, -10470, -21970, 0, 42)):
        i, j = slice((MID[3] - y1) // 10, (MID[3] - y0) // 10), slice((x0 - MID[0]) // 10, (x1 - MID[0]) // 10)
        k = np.zeros(c[0][i, j].shape, 'f4')
        k[3:-3, 3:-3] = 1
        k = nd.gaussian_filter(k, 1.2)
        c[:, i, j] = c[:, i, j] * (1 - k) + c[:, i.start + up : i.stop + up, j.start + d : j.stop + d] * k
    np.save(WORK / 'c_mid.npy', c)


if __name__ == '__main__':
    main()
    clean()
