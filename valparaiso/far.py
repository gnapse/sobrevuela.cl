"""The horizon: colour from the yearly Sentinel-2 mosaic of ESA WorldCover, every 100 m. The heights are in terrain.py."""

import os, numpy as np

os.environ.update(GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR', GDAL_HTTP_MAX_RETRY='4', GDAL_HTTP_TIMEOUT='40')
import rasterio
from rasterio.warp import reproject, Resampling
from rasterio.transform import from_bounds as fb
from rasterio.enums import Resampling as RS
from concurrent.futures import ThreadPoolExecutor
from grid import *

S2 = 'https://esa-worldcover-s2.s3.eu-central-1.amazonaws.com/rgbnir/2021/S{a:02d}/ESA_WorldCover_10m_2021_v200_S{a:02d}W{o:03d}_S2RGBNIR.tif'
T = [(a, o) for a in (32, 33, 34) for o in (70, 71, 72)]


def read(j):
    f = RAW / f'far/{j[0]}_{j[1]}.npy'
    if f.exists():
        return j, np.load(f)
    try:
        with rasterio.open(S2.format(a=j[0], o=j[1])) as d:
            v = d.read([1, 2, 3], out_shape=(3, 1500, 1500), resampling=RS.average).astype('f4')
    except rasterio.errors.RasterioIOError as e:
        print('missing', j, str(e)[:80])
        return j, None
    np.save(f, v)
    return j, v


if __name__ == '__main__':
    (RAW / 'far').mkdir(exist_ok=True)
    with ThreadPoolExecutor(9) as e:
        R = list(e.map(read, T))
    t, s = grid(FAR, 100)
    o = np.zeros((3, *s), 'f4')
    for (a, w), v in R:
        if v is None:
            continue
        q = np.full((3, *s), -999, 'f4')
        reproject(
            v,
            q,
            src_transform=fb(-w, -a, -w + 1, -a + 1, 1500, 1500),
            src_crs=4326,
            dst_transform=t,
            dst_crs=CRS,
            resampling=Resampling.bilinear,
            dst_nodata=-999,
        )
        o = np.where(q > -900, q, o)
    np.save(WORK / 'far_c.npy', o)
    print(o.shape, np.percentile(o, [5, 50, 95]))
