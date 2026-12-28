"""Where the wildfire of January 2026 burnt houses, to the east of the bay: the page must not draw what is gone. Compares Sentinel-2 of 28 December 2025 and 6 February 2026 (near and short-wave infrared, 20 m).

Writes data/work/burnt.npy: how much the index fell, on the grid of 20 m of MID."""

import os

os.environ.update(GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR', GDAL_HTTP_MAX_RETRY='4', GDAL_HTTP_TIMEOUT='40')
import rasterio, numpy as np
from rasterio.warp import reproject, Resampling
from rasterio.windows import from_bounds
from concurrent.futures import ThreadPoolExecutor
from scipy import ndimage as nd
from grid import *
from stack import find

DAYS = '2025-12-28', '2026-02-06'


def one(j):
    f, b = j
    B = MID[0] + C[0], MID[1] + C[1], MID[2] + C[0], MID[3] + C[1]
    o = np.zeros((2400, 1760), 'f4')
    with rasterio.open(f['assets'][b]['href']) as s:
        w = from_bounds(*B, s.transform)
        a = s.read(1, window=w, boundless=True, fill_value=0, out_shape=o.shape, resampling=Resampling.average)
    return a.astype('f4')


def main():
    N = []
    for d in DAYS:
        F = [f for f in find(d) if 'nir08' in f['assets']]
        with ThreadPoolExecutor(6) as e:
            A = list(e.map(one, [(f, b) for f in F for b in ('nir08', 'swir22')]))
        n, s = (np.max(A[i::2], 0) for i in (0, 1))
        ok = (n > 0) & (s > 0)
        n, s = n * 1e-4 - 0.1, s * 1e-4 - 0.1
        N.append(np.where(ok, (n - s) / (n + s + 1e-3), np.nan))
    o = np.nan_to_num(N[0] - N[1])
    o[nd.zoom(np.load(WORK / 'sd_mid.npy')[::2, ::2], 1, order=0) < 20] = 0
    o = nd.gaussian_filter(o, 1)
    np.save(WORK / 'burnt.npy', o.astype('f4'))
    print('burnt', (o > 0.25).mean().round(3), 'without data', np.isnan(N[0] + N[1]).mean().round(3))


if __name__ == '__main__':
    main()
