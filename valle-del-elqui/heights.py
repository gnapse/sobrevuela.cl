"""Copernicus heights on the grid."""

import numpy as np, rasterio
from rasterio.warp import reproject, Resampling
from rasterio.transform import from_origin
from grid import *


def dem(k, x0, y0, x1, y1, r, how='cubic'):
    """k: cop, flm or wbm. Rows from north to south, 0 where there is no tile (sea)."""
    n = round((y1 - y0) / r), round((x1 - x0) / r)
    out = np.zeros(n, 'f4')
    if k == 'wbm':
        out += 1
    t = from_origin(C[0] + x0, C[1] + y1, r, r)
    for f in sorted(RAW.glob(k + '_*.tif')):
        a = np.full(n, -999, 'f4')
        with rasterio.open(f) as d:
            reproject(
                rasterio.band(d, 1),
                a,
                dst_transform=t,
                dst_crs=CRS,
                dst_nodata=-999,
                resampling=Resampling[how if k == 'cop' else 'nearest'],
                num_threads=4,
            )
        out = np.where(a > -900, a, out)
    return out
