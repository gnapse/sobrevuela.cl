"""Google Open Buildings 2.5D of 30 June 2023: height and presence every 2 m over the towns. cells.py finds the tiles. Writes data/raw/ob/NAME.npy."""

import json, os

os.environ.update(GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR', GDAL_HTTP_MAX_RETRY='4', GDAL_HTTP_TIMEOUT='90')
import rasterio, numpy as np
from rasterio.enums import Resampling
from concurrent.futures import ThreadPoolExecutor
from grid import *

TOWNS = ('costa', 'vicuna', 'pisco', 'mamalluca')
R = 2


def town(k):
    o = RAW / f'ob/{k}.npy'
    if o.exists():
        return
    b = NEAR[k]
    x0, y0, x1, y1 = b[0] + C[0], b[1] + C[1], b[2] + C[0], b[3] + C[1]
    A = np.zeros((2, (b[3] - b[1]) // R, (b[2] - b[0]) // R), 'f4')

    def one(a):
        n, _, t = a
        l, lo, r, hi = max(t[0], x0), max(t[1], y0), min(t[2], x1), min(t[3], y1)
        if l >= r or lo >= hi:
            return
        with rasterio.open('https://storage.googleapis.com/open-buildings-temporal-data/' + n) as s:
            w = rasterio.windows.from_bounds(l, lo, r, hi, s.transform)
            v = s.read(
                [2, 3], window=w, out_shape=(2, round((hi - lo) / R), round((r - l) / R)), resampling=Resampling.average
            )
        y, x = round((y1 - hi) / R), round((l - x0) / R)
        q = A[:, y : y + v.shape[1], x : x + v.shape[2]]
        np.maximum(q, np.nan_to_num(v)[:, : q.shape[1], : q.shape[2]], out=q)

    with ThreadPoolExecutor(8) as e:
        list(e.map(one, json.load(open(RAW / 'ob/tiles.json'))))
    np.save(o, A.astype('f2'))
    print(k, A.shape, 'built', round(float((A[1] > 0.3).mean()), 3), flush=True)


if __name__ == '__main__':
    for k in TOWNS:
        town(k)
