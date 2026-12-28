"""Sentinel-2 L2A. Reflectance on a ten metre grid."""

import json, os, time, urllib.request

os.environ.update(GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR', GDAL_HTTP_MAX_RETRY='4', GDAL_HTTP_TIMEOUT='60')
import rasterio, numpy as np
from rasterio.windows import from_bounds
from concurrent.futures import ThreadPoolExecutor
from grid import *

R = 10
DAY = '2026-12-02'
BANDS = 'red', 'green', 'blue', 'nir'


def find(day):
    f = RAW / f's2_{day}.json'
    if not f.exists():
        q = dict(
            collections=['sentinel-2-c1-l2a'],
            bbox=[-73.04, -47.04, -71.52, -46.3],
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
    J = [(d, f, b, k) for d, B in [(DAY, BANDS), ('2026-12-05', BANDS)] for f in find(d) for b in B for k in range(N)]
    out = np.zeros((4, H, W), 'f4')
    with ThreadPoolExecutor(6) as e:
        for d, b, k, a in e.map(keep, J):
            q = out[BANDS.index(b), H * k // N : H * (k + 1) // N]
            q[:] = np.where(q > 0, q, a[: q.shape[0], :W])
    print('Unobserved cells:', (out[0] == 0).sum())
    if (out[0] == 0).mean() > 0.00005:
        raise ValueError("Incomplete Sentinel coverage")
    np.save(WORK / 'c_mid.npy', np.where(out > 0, out * 1e-4 - 0.1, 0).astype('f2'))
    print(round(time.time() - t), 's')


if __name__ == '__main__':
    main()
