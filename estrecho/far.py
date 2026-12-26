"""The horizon, 860 by 660 km: heights from Copernicus 90 m, colour from the yearly Sentinel-2 mosaic of ESA WorldCover. Tiles with only sea do not exist."""

import os, time, numpy as np

os.environ.update(GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR', GDAL_HTTP_MAX_RETRY='4', GDAL_HTTP_TIMEOUT='200')
import rasterio
from rasterio.warp import reproject, Resampling
from rasterio.transform import from_origin, from_bounds as fb
from rasterio.enums import Resampling as RS
from concurrent.futures import ThreadPoolExecutor
from grid import *

S2 = 'https://esa-worldcover-s2.s3.eu-central-1.amazonaws.com/rgbnir/2021/S{a:02d}/ESA_WorldCover_10m_2021_v200_S{a:02d}W{o:03d}_S2RGBNIR.tif'
DM = 'https://copernicus-dem-90m.s3.amazonaws.com/Copernicus_DSM_COG_30_S{a:02d}_00_W{o:03d}_00_DEM/Copernicus_DSM_COG_30_S{a:02d}_00_W{o:03d}_00_DEM.tif'
T = [(a, o) for a in range(50, 58) for o in range(64, 79)]


def read(j):
    k, a, o = j
    f = RAW / f'far/{k}_{a}_{o}.npy'
    if f.exists():
        return j, np.load(f)
    for t in range(6):
        try:
            with rasterio.open((S2 if k == 's' else DM).format(a=a, o=o)) as d:
                n = 1500 if k == 's' else 1200
                v = d.read(
                    [1, 2, 3] if k == 's' else 1, out_shape=(3, n, n) if k == 's' else (n, n), resampling=RS.average
                ).astype('f4')
            np.save(f, v)
            return j, v
        except rasterio.errors.RasterioIOError as e:
            if '404' in str(e):
                break
            time.sleep(2 + 2 * t)
    print('missing', j)
    return j, None


def main():
    WORK.mkdir(exist_ok=True, parents=True)
    (RAW / 'far').mkdir(exist_ok=True)
    with ThreadPoolExecutor(8) as e:
        R = dict(e.map(read, [(k, a, o) for k in 'sd' for a, o in T]))

    def warp(k, r, b=None):
        n = (FAR[3] - FAR[1]) // r, (FAR[2] - FAR[0]) // r
        out = np.zeros(n, 'f4')
        for (q, a, o), v in R.items():
            if q != k or v is None:
                continue
            v = v if b is None else v[b]
            t = np.full(n, -999, 'f4')
            reproject(
                v,
                t,
                src_transform=fb(-o, -a, -o + 1, -a + 1, v.shape[1], v.shape[0]),
                src_crs=4326,
                dst_transform=from_origin(FAR[0], FAR[3], r, r),
                dst_crs=CRS,
                resampling=Resampling.bilinear,
                dst_nodata=-999,
            )
            out = np.where(t > -900, t, out)
        return out

    np.save(WORK / 'far_z.npy', warp('d', 200))
    np.save(WORK / 'far_c.npy', np.stack([warp('s', 200, b) for b in range(3)]))


if __name__ == '__main__':
    main()
