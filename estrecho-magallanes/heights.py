"""Copernicus heights on the grid."""

import numpy as np, rasterio
from rasterio.warp import reproject, transform_bounds, Resampling
from rasterio.transform import from_origin
from grid import *


def dem(k, x0, y0, x1, y1, r, how='cubic'):
    """k: cop, flm or wbm. Rows from north to south, 0 where there is no tile (sea)."""
    n = round((y1 - y0) / r), round((x1 - x0) / r)
    out = np.full(n, 1 if k == 'wbm' else 0, 'f4')
    for f in sorted(RAW.glob(k + '_*.tif')):
        with rasterio.open(f) as d:
            # only the part of the grid that the tile covers
            b = transform_bounds(d.crs, CRS, *d.bounds, densify_pts=21)
            c0, c1 = max(0, int((b[0] - x0) / r) - 2), min(n[1], int((b[2] - x0) / r) + 3)
            r0, r1 = max(0, int((y1 - b[3]) / r) - 2), min(n[0], int((y1 - b[1]) / r) + 3)
            if c1 <= c0 or r1 <= r0:
                continue
            a = np.full((r1 - r0, c1 - c0), -999, 'f4')
            reproject(
                rasterio.band(d, 1),
                a,
                dst_transform=from_origin(x0 + c0 * r, y1 - r0 * r, r, r),
                dst_crs=CRS,
                dst_nodata=-999,
                resampling=Resampling[how if k == 'cop' else 'nearest'],
                num_threads=4,
            )
        p = out[r0:r1, c0:c1]
        p[a > -900] = a[a > -900]
    return out
