"""Finds the tiles of Open Buildings 2.5D (30 June 2023) that touch MID, and writes height and presence every 2 m over CITY and the town of Mejillones to data/raw/ob."""

import json, os, urllib.request

os.environ.update(GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR', GDAL_HTTP_MAX_RETRY='4')
import numpy as np, rasterio
from concurrent.futures import ThreadPoolExecutor
from rasterio.enums import Resampling
from grid import *

L = 'https://storage.googleapis.com/storage/v1/b/open-buildings-temporal-data/o?prefix=v1/geotiffs/%s&maxResults=1000&fields=%s'
O = 'https://storage.googleapis.com/open-buildings-temporal-data/'
get = lambda u: json.load(urllib.request.urlopen(u, timeout=60))


def cells(p):
    return [x for x in get(L % (p, 'prefixes') + '&delimiter=/').get('prefixes', []) if '2023_06_30' in x]


def tiles(p):
    return [
        x['name']
        for x in get(L % (p.removeprefix('v1/geotiffs/'), 'items(name)')).get('items', [])
        if x['name'].endswith('.tif')
    ]


def box(n):
    with rasterio.open(O + n) as s:
        return n, s.crs.to_epsg(), tuple(s.bounds)


def find():
    X = (MID[0] + C[0], MID[1] + C[1], MID[2] + C[0], MID[3] + C[1])
    with ThreadPoolExecutor(32) as e:
        P = sum(e.map(cells, [f'96{h}' for h in 'ab']), [])
        T = [t for t in e.map(tiles, P) if t]
        B = list(e.map(box, [t[0] for t in T]))
        near = [t for t, (_, c, b) in zip(T, B) if c == CRS and abs(b[0] - X[0]) < 150e3 and abs(b[1] - X[1]) < 150e3]
        print(len(P), 'cells,', len(near), 'near', [t[0][12:22] for t in near])
        A = list(e.map(box, sum(near, [])))
    hit = [a for a in A if a[1] == CRS and a[2][0] < X[2] and a[2][2] > X[0] and a[2][1] < X[3] and a[2][3] > X[1]]
    print(hit)
    (RAW / 'ob/tiles.json').write_text(json.dumps(hit))


def read(name, BX, R=2):
    x0, y0, x1, y1 = BX[0] + C[0], BX[1] + C[1], BX[2] + C[0], BX[3] + C[1]
    A = np.zeros((2, round((y1 - y0) / R), round((x1 - x0) / R)), 'f4')
    for n, _, b in json.loads((RAW / 'ob/tiles.json').read_text()):
        l, lo, r, t = max(b[0], x0), max(b[1], y0), min(b[2], x1), min(b[3], y1)
        l, r = x0 + np.ceil((l - x0) / R) * R, x0 + np.floor((r - x0) / R) * R
        lo, t = y1 - np.floor((y1 - lo) / R) * R, y1 - np.ceil((y1 - t) / R) * R
        if r <= l or t <= lo:
            continue
        with rasterio.open(O + n) as s:
            a = s.read(
                [2, 3],
                window=rasterio.windows.from_bounds(l, lo, r, t, s.transform),
                out_shape=(2, round((t - lo) / R), round((r - l) / R)),
                resampling=Resampling.average,
            )
        y, x = round((y1 - t) / R), round((l - x0) / R)
        w = A[:, y : y + a.shape[1], x : x + a.shape[2]]
        np.maximum(w, np.nan_to_num(a), out=w)
    np.save(RAW / f'ob/{name}.npy', A)
    print(name, A.shape, np.percentile(A[0][A[1] > 0.4], [5, 50, 95, 99.9]).round(1))


if __name__ == '__main__':
    if not (RAW / 'ob/tiles.json').exists():
        find()
    with ThreadPoolExecutor(2) as e:
        list(e.map(lambda a: read(*a), (('city', CITY), ('mejillones', MEJILLONES))))
