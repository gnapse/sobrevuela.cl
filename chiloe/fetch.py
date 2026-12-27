"""Downloads the raw data for the Castro sample: Overture, Open Buildings, Copernicus, Sentinel-2. Skips what is already there.

fetch.py [overture|ob|dem|s2]: without a name, all of them."""

import json, os, sys, urllib.request

os.environ.update(
    GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR', GDAL_HTTP_MAX_RETRY='4', GDAL_HTTP_RETRY_DELAY='2', GDAL_HTTP_TIMEOUT='90'
)
import rasterio, numpy as np
from rasterio.vrt import WarpedVRT
from rasterio.enums import Resampling
from concurrent.futures import ThreadPoolExecutor
from grid import *

REL = 's3://overturemaps-us-west-2/release/2026-12-16.0'
W = 'bbox.xmax>-73.80 AND bbox.xmin<-73.735 AND bbox.ymax>-42.505 AND bbox.ymin<-42.462'
OV = {
    'b': (
        'theme=buildings/type=building',
        'id,names.primary AS name,height,num_floors,class,[x.dataset for x in sources] src,geometry geom',
    ),
    'roads': (
        'theme=transportation/type=segment',
        'id,subtype,class,subclass,names.primary AS name,to_json(road_flags)::varchar flags,geometry geom',
    ),
    'water': ('theme=base/type=water', 'id,names.primary AS name,class,subtype,geometry geom'),
    'use': ('theme=base/type=land_use', 'id,names.primary AS name,class,subtype,geometry geom'),
    'infra': ('theme=base/type=infrastructure', 'id,names.primary AS name,class,subtype,geometry geom'),
    'land': ('theme=base/type=land', 'id,names.primary AS name,class,subtype,geometry geom'),
}
S2 = 'https://e84-earth-search-sentinel-data.s3.us-west-2.amazonaws.com/sentinel-2-c1-l2a/18/G/{0}/2026/12/S2B_T18G{0}_20261203T145139_L2A/{1}.tif'  # 3 December 2026, no clouds
DEM = 'https://copernicus-dem-30m.s3.amazonaws.com/Copernicus_DSM_COG_10_S43_00_W074_00_DEM/Copernicus_DSM_COG_10_S43_00_W074_00_DEM.tif'
OB = 'https://storage.googleapis.com/open-buildings-temporal-data/'
LS = 'https://storage.googleapis.com/storage/v1/b/open-buildings-temporal-data/o?prefix=v1/geotiffs/%s&maxResults=1000&fields=%s'


def one(k):
    import duckdb

    f = RAW / f'{k}.parquet'
    if f.exists():
        return
    q = duckdb.connect()
    q.execute(
        "INSTALL httpfs;LOAD httpfs;INSTALL spatial;LOAD spatial;SET s3_region='us-west-2';SET enable_progress_bar=false"
    )
    t, s = OV[k]
    q.execute(f"COPY (SELECT {s} FROM read_parquet('{REL}/{t}/*') WHERE {W}) TO '{f}'")
    print(k, q.execute(f"select count(*) from '{f}'").fetchone(), flush=True)


def overture():
    with ThreadPoolExecutor(3) as e:
        list(e.map(one, OV))


def warp(url, box, r, how):
    t, s = grid(box, r)
    with (
        rasterio.open(url) as d,
        WarpedVRT(d, crs=f'EPSG:{CRS}', transform=t, height=s[0], width=s[1], resampling=how) as v,
    ):
        return v.read(1).astype('f4')


def save(name, f):
    o = RAW / name
    if o.exists():
        return
    a = f()
    np.save(o, a)
    print(name, a.shape, np.percentile(a, [1, 50, 99]).round(2), flush=True)


def s2():
    """Four tiles of the same day meet near Castro."""

    def one(b):
        return np.max([warp(S2.format(t, b), AROUND, 10, Resampling.nearest) for t in ('WU', 'WT', 'XU', 'XT')], 0)

    with ThreadPoolExecutor(4) as e:
        list(e.map(lambda b: save(f's2/{b}.npy', lambda: one(b)), ('B02', 'B03', 'B04', 'B08')))


def dem():
    save('dem/far.npy', lambda: warp(DEM, AROUND, 30, Resampling.cubic))
    save('dem/box.npy', lambda: warp(DEM, BOX, 5, Resampling.cubic))


def ob():
    """Height and presence of buildings every 2 m on 30 June 2023. The S2 cell of Castro is looked up in the list."""
    get = lambda u: json.load(urllib.request.urlopen(u, timeout=60))
    t, s = grid(BOX, 2)
    x0, y0, x1, y1 = BOX[0] + C[0], BOX[1] + C[1], BOX[2] + C[0], BOX[3] + C[1]
    cells = lambda p: [x for x in get(LS % (p, 'prefixes') + '&delimiter=/').get('prefixes', []) if '2023_06_30' in x]
    tiles = lambda p: [
        x['name']
        for x in get(LS % (p.removeprefix('v1/geotiffs/'), 'items(name)')).get('items', [])
        if x['name'].endswith('.tif')
    ]

    def box(n):
        with rasterio.open(OB + n) as d:
            return n, d.crs.to_epsg(), tuple(d.bounds)

    with ThreadPoolExecutor(24) as e:
        P = sum(e.map(cells, ['960', '961', '962', '963', '964', '965', '966', '967']), [])
        T = [t for t in e.map(tiles, P) if t]
        B = list(e.map(lambda t: box(t[0]), T))
        near = [t for t, (_, c, b) in zip(T, B) if c == CRS and abs(b[0] - x0) < 200e3 and abs(b[1] - y0) < 200e3]
        A = list(e.map(box, sum(near, [])))
    hit = [n for n, c, b in A if c == CRS and b[0] < x1 and b[2] > x0 and b[1] < y1 and b[3] > y0]
    print('open buildings', len(P), len(near), hit, flush=True)
    o = np.zeros((2, *s), 'f4')
    for n in hit:
        with rasterio.open(OB + n) as d, WarpedVRT(d, crs=f'EPSG:{CRS}', transform=t, height=s[0], width=s[1]) as v:
            o = np.maximum(o, np.nan_to_num(v.read([2, 3])))
    return o


if __name__ == '__main__':
    for d in ('ob', 'dem', 's2'):
        (RAW / d).mkdir(parents=True, exist_ok=True)
    for k in sys.argv[1:] or ('dem', 's2', 'ob', 'overture'):
        save('ob/box.npy', ob) if k == 'ob' else globals()[k]()
