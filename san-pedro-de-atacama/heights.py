"""Reads an open height model of data/raw onto the local grid."""

import rasterio, numpy as np
from rasterio.merge import merge
from rasterio.warp import reproject, Resampling
from rasterio.transform import from_origin
from grid import *


def dem(k, x0, y0, x1, y1, r, rs=Resampling.cubic):
    s = [rasterio.open(p) for p in sorted(RAW.glob(k + '_*.tif'))]
    a, t = merge(s, resampling=Resampling.nearest)
    o = np.zeros((round((y1 - y0) / r), round((x1 - x0) / r)), 'f4')
    reproject(
        a[0].astype('f4'),
        o,
        src_transform=t,
        src_crs=4326,
        dst_transform=from_origin(x0 + C[0], y1 + C[1], r, r),
        dst_crs=CRS,
        resampling=rs,
    )
    return o


if __name__ == '__main__':
    WORK.mkdir(exist_ok=True)
    for k in ('cop', 'aw'):
        np.save(WORK / f'{k}10.npy', dem(k, -16000, -10000, 12000, 14000, 10))
