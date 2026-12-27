"""Downloads the data of the whole landscape to data/raw/wide: Sentinel-2, Copernicus, Overture. Existing files are kept.

wide.py [s2] [heights] [overture] [horizon]: only those."""

import os, sys, time

os.environ.update(
    GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR', GDAL_HTTP_MAX_RETRY='4', GDAL_HTTP_RETRY_DELAY='2', GDAL_HTTP_TIMEOUT='60'
)
import numpy as np, rasterio
from rasterio.enums import Resampling as RS
from rasterio.transform import from_bounds, from_origin
from rasterio.vrt import WarpedVRT
from rasterio.warp import reproject
from rasterio.windows import Window
from concurrent.futures import ThreadPoolExecutor
from grid import *

W = RAW / 'wide'
S2 = 'https://e84-earth-search-sentinel-data.s3.us-west-2.amazonaws.com/sentinel-2-c1-l2a/18/G/{0}/2026/12/S2B_T18G{0}_20261203T145139_L2A/{1}.tif'  # 3 December 2026, no clouds
DEM = 'https://copernicus-dem-30m.s3.amazonaws.com/{n}_DEM/'
DEM90 = 'https://copernicus-dem-90m.s3.amazonaws.com/Copernicus_DSM_COG_30_S{a:02d}_00_W{o:03d}_00_DEM/Copernicus_DSM_COG_30_S{a:02d}_00_W{o:03d}_00_DEM.tif'
YEAR = 'https://esa-worldcover-s2.s3.eu-central-1.amazonaws.com/rgbnir/2021/S{a:02d}/ESA_WorldCover_10m_2021_v200_S{a:02d}W{o:03d}_S2RGBNIR.tif'
REL = 's3://overturemaps-us-west-2/release/2026-12-16.0'
LL = (-73.95, -42.70, -73.30, -42.27)
OV = {
    'b': (
        'theme=buildings/type=building',
        'id,names.primary AS name,height,num_floors,class,[x.dataset for x in sources] src,geometry geom',
    ),
    'roads': (
        'theme=transportation/type=segment',
        'id,subtype,class,subclass,names.primary AS name,road_surface[1].value AS surface,geometry geom',
    ),
    'water': ('theme=base/type=water', 'id,names.primary AS name,class,subtype,geometry geom'),
    'use': ('theme=base/type=land_use', 'id,names.primary AS name,class,subtype,geometry geom'),
    'infra': ('theme=base/type=infrastructure', 'id,names.primary AS name,class,subtype,geometry geom'),
    'land': ('theme=base/type=land', 'id,names.primary AS name,class,subtype,geometry geom'),
    'place': ('theme=divisions/type=division', 'id,names.primary AS name,class,subtype,population,geometry geom'),
}
t0 = time.time()
say = lambda *a: print(round(time.time() - t0), 's', *a, flush=True)


def keep(name, f):
    o = W / name
    if not o.exists():
        a = f()
        np.save(o, a)
        say(name, a.shape, np.percentile(a, [1, 50, 99]).round(2))


def s2():
    """The grid of the images is ours: no resampling."""
    H, L = (MID[3] - MID[1]) // 10, (MID[2] - MID[0]) // 10

    def one(j):
        t, b = j

        def f():
            with rasterio.open(S2.format(t, b)) as d:
                c, r = round((MID[0] + C[0] - d.bounds.left) / 10), round((d.bounds.top - MID[3] - C[1]) / 10)
                return d.read(1, window=Window(c, r, L, H), boundless=True, fill_value=0)

        keep(f's2_{t}_{b}.npy', f)

    with ThreadPoolExecutor(8) as e:
        list(e.map(one, [(t, b) for b in ('B02', 'B03', 'B04', 'B08') for t in ('WU', 'WT', 'XU', 'XT')]))


def heights():
    n = 'Copernicus_DSM_COG_10_S43_00_W074_00'
    t, s = grid(MID, 20)

    def f(u, how):
        with (
            rasterio.open(u) as d,
            WarpedVRT(d, crs=f'EPSG:{CRS}', transform=t, height=s[0], width=s[1], resampling=how) as v,
        ):
            return v.read(1).astype('f4')

    keep('dem.npy', lambda: f(f'{DEM.format(n=n)}{n}_DEM.tif', RS.cubic))


def overture():
    import duckdb

    def one(k):
        f = W / f'{k}.parquet'
        if f.exists():
            return
        q = duckdb.connect()
        q.execute(
            "INSTALL httpfs;LOAD httpfs;INSTALL spatial;LOAD spatial;SET s3_region='us-west-2';SET enable_progress_bar=false"
        )
        t, s = OV[k]
        w = f'bbox.xmax>{LL[0]} AND bbox.xmin<{LL[2]} AND bbox.ymax>{LL[1]} AND bbox.ymin<{LL[3]}'
        p = f.with_suffix('.part')
        q.execute(f"COPY (SELECT {s} FROM read_parquet('{REL}/{t}/*') WHERE {w}) TO '{p}' (FORMAT parquet)")
        p.rename(f)
        say(k, q.execute(f"select count(*) from '{f}'").fetchone())

    with ThreadPoolExecutor(4) as e:
        list(e.map(one, OV))


def horizon():
    """Heights every 200 m and colours every 100 m. Tiles with only sea do not exist."""

    def read(j):
        k, a, o = j
        f = W / f'far_{k}_{a}_{o}.npy'
        for i in range(5):
            if f.exists():
                return j, np.load(f)
            try:
                with rasterio.open((YEAR if k == 's' else DEM90).format(a=a, o=o)) as d:
                    n = 1500 if k == 's' else 1200
                    v = d.read(
                        [1, 2, 3] if k == 's' else [1],
                        out_shape=(3 if k == 's' else 1, n, n),
                        resampling=RS.average,
                    )
                np.save(f, v.astype('f4'))
            except rasterio.errors.RasterioIOError as e:
                if '404' in str(e):
                    return j, None
                time.sleep(2 + i * 2)
        raise OSError(f'horizon {j}')

    if (W / 'far_c.npy').exists():
        return
    with ThreadPoolExecutor(8) as e:
        R = dict(e.map(read, [(k, a, o) for k in 'sd' for a in range(41, 45) for o in range(71, 76)]))
    print('no tile', [j for j, v in R.items() if v is None])

    def warp(k, r, b=0):
        t, n = grid(FAR, r)
        out = np.zeros(n, 'f4')
        for (q, a, o), v in R.items():
            if q == k and v is not None:
                i = np.full(n, -999, 'f4')
                reproject(
                    v[b],
                    i,
                    src_transform=from_bounds(-o, -a, -o + 1, -a + 1, v.shape[2], v.shape[1]),
                    src_crs=4326,
                    dst_transform=t,
                    dst_crs=CRS,
                    resampling=RS.bilinear,
                    dst_nodata=-999,
                )
                out = np.where(i > -900, i, out)
        return out

    keep('far_z.npy', lambda: warp('d', 200))
    keep('far_c.npy', lambda: np.stack([warp('s', 100, b) for b in range(3)]))


if __name__ == '__main__':
    W.mkdir(parents=True, exist_ok=True)
    for k in sys.argv[1:] or ('heights', 's2', 'overture', 'horizon'):
        globals()[k]()
