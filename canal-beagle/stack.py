"""Ground colour from two clear days of Sentinel-2, 6 and 8 February 2020. Writes c_NAME.npy (red, green, blue, near infrared) to data/work, and s_NAME.npy, how clear each point is.

stack.py NAME ..."""

import json, os, sys, time

os.environ.update(GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR', GDAL_HTTP_MAX_RETRY='4', GDAL_HTTP_TIMEOUT='40')
import rasterio, numpy as np
from rasterio.enums import Resampling
from rasterio.windows import from_bounds
from scipy import ndimage as nd
from concurrent.futures import ThreadPoolExecutor
from grid import *

JOBS = dict(mid=(MID, 25), **{k: (b, 10) for k, b in NEAR.items()})
BANDS = ('red', 'green', 'blue', 'nir', 'scl')
SQUARES = 'FDU FDV FEU FEV FFU FFV FCU FCV EDT EET EFT'.split()


def day(d, box, r):
    """One day over the box: the squares of 100 km joined."""
    H, W = round((box[3] - box[1]) / r), round((box[2] - box[0]) / r)
    F = [f for f in json.loads((RAW / 's2_2020.json').read_text())['features'] if d in f['id']]
    # squares that share pixels are equal there: the order does not matter
    out = np.zeros((5, H, W), 'f4')

    def one(j):
        f, i = j
        with rasterio.open(f['assets'][BANDS[i]]['href']) as s:
            b = s.bounds
            a = box[0] + C[0], box[1] + C[1], box[2] + C[0], box[3] + C[1]
            if a[0] >= b[2] or a[2] <= b[0] or a[1] >= b[3] or a[3] <= b[1]:
                return i, None
            w = from_bounds(*a, s.transform)
            how = Resampling.nearest if i == 4 else Resampling.average if r > 10 else Resampling.nearest
            return i, s.read(1, window=w, boundless=True, fill_value=0, out_shape=(H, W), resampling=how)

    with ThreadPoolExecutor(12) as e:
        for i, a in e.map(one, [(f, i) for f in F if 'T19' + f['id'][7:10] or 1 for i in range(5)]):
            if a is not None:
                out[i] = np.where(a > 0, a, out[i])
    return out


def colour(name):
    t = time.time()
    box, r = JOBS[name]
    A, W = [], []
    x = (np.arange(round((box[2] - box[0]) / r)) * r + box[0])[None]
    for d, east in (('20200206', 0), ('20200208', 1)):
        a = day(d, box, r)
        got = a[:4].min(0) > 0
        bad = ~got | np.isin(a[4], (0, 1, 3, 8, 9, 10))
        # small specks marked as cloud are bright ice or beaches
        k = max(1, round(60 / r))
        bad = nd.binary_opening(bad, iterations=k)
        far = nd.distance_transform_edt(~bad) * r
        w = np.clip(far / 1200, 0, 1) + 1e-3 * got
        # 6 February in the west and 8 February in the east, where both are clear
        s = np.clip((x + 20000) / 25000 + 0.5, 0, 1)
        w = w * np.where(east, 0.02 + s, 1.02 - s) * got
        A.append(a[:4] * 1e-4 - 0.1)
        W.append(w.astype('f4'))
        print(name, d, 'clear', round(float(1 - bad.mean()), 3), flush=True)
    T = W[0] + W[1]
    c = (A[0] * W[0] + A[1] * W[1]) / np.maximum(T, 1e-6)
    np.save(WORK / f'c_{name}.npy', np.where(T > 0, c, 0).astype('f2'))
    np.save(WORK / f's_{name}.npy', T.astype('f2'))
    print(name, c.shape, round(time.time() - t), 's', flush=True)


if __name__ == '__main__':
    WORK.mkdir(exist_ok=True)
    for k in sys.argv[1:] or JOBS:
        colour(k)
