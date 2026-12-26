"""Downloads Sentinel-2, Open Buildings and Overture, cut to BAY. cells.py goes first, cbers.py gets the images of 2 m. Skips what is already there. The Overture part takes about three minutes."""

import os, json

os.environ.update(
    GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR', GDAL_HTTP_MAX_RETRY='4', GDAL_HTTP_RETRY_DELAY='2', GDAL_HTTP_TIMEOUT='90'
)
import rasterio, numpy as np
from rasterio.vrt import WarpedVRT
from rasterio.enums import Resampling
from concurrent.futures import ThreadPoolExecutor
from grid import *

REL = 's3://overturemaps-us-west-2/release/2026-12-16.0'
W = 'bbox.xmax>-71.70 AND bbox.xmin<-71.44 AND bbox.ymax>-33.12 AND bbox.ymin<-32.94'
OV = {
    'b': (
        'theme=buildings/type=building',
        'id,names.primary AS name,height,num_floors,min_height,has_parts,roof_shape,roof_material,roof_color,facade_color,facade_material,class,subtype,[x.dataset for x in sources] src,[x.update_time for x in sources] upd,geometry geom',
    ),
    'p': (
        'theme=buildings/type=building_part',
        'id,building_id,names.primary AS name,height,num_floors,min_height,min_floor,roof_shape,facade_color,geometry geom',
    ),
    'roads': (
        'theme=transportation/type=segment',
        'id,subtype,class,subclass,names.primary AS name,to_json(road_flags)::varchar flags,geometry geom',
    ),
    'water': ('theme=base/type=water', 'id,names.primary AS name,class,subtype,geometry geom'),
    'use': ('theme=base/type=land_use', 'id,names.primary AS name,class,subtype,geometry geom'),
    'cover': ('theme=base/type=land_cover', 'id,subtype,geometry geom'),
    'infra': ('theme=base/type=infrastructure', 'id,names.primary AS name,class,subtype,geometry geom'),
    'land': ('theme=base/type=land', 'id,names.primary AS name,class,subtype,geometry geom'),
}
INPE = 'https://data.inpe.br/bdc/data/'
CBERS = {
    '2023': 'CB4A-WPM-L4-DN/2023_07/CBERS_4A_WPM_RAW_2023_07_03.14_59_45_ETC2/231_155_0/4_BC_UTM_WGS84/CBERS_4A_WPM_20230703_231_155_L4_BAND',
    '2025': 'CB4A-WPM-L2-DN/2025_11/CBERS_4A_WPM_RAW_2025_11_17.14_29_20_ETC2/231_155_0/2_BC_UTM_WGS84/CBERS_4A_WPM_20251117_231_155_L2_BAND',
}
S2 = 'https://e84-earth-search-sentinel-data.s3.us-west-2.amazonaws.com/sentinel-2-c1-l2a/19/H/BD/2025/12/S2C_T19HBD_20251223T144217_L2A/%s.tif'


def overture():
    import duckdb

    q = duckdb.connect()
    q.execute(
        "INSTALL httpfs;LOAD httpfs;INSTALL spatial;LOAD spatial;SET s3_region='us-west-2';SET enable_progress_bar=false"
    )
    for k, (t, s) in OV.items():
        f = RAW / f'{k}.parquet'
        if not f.exists():
            q.execute(f"COPY (SELECT {s} FROM read_parquet('{REL}/{t}/*') WHERE {W}) TO '{f}'")
            print(k, flush=True)


def warp(url, box, r, how=Resampling.bilinear, dtype='f4'):
    t, s = grid(box, r)
    with (
        rasterio.open(url) as d,
        WarpedVRT(d, crs=f'EPSG:{CRS}', transform=t, height=s[0], width=s[1], resampling=how) as v,
    ):
        return v.read(1).astype(dtype)


def save(name, f):
    o = RAW / name
    if o.exists():
        return
    a = f()
    np.save(o, a)
    print(name, a.shape, np.percentile(a, [1, 50, 99]).round(2), flush=True)


def ob():
    """Google Open Buildings 2.5D of 30 June 2023: height and presence every 2 m. cells.py finds the tiles."""
    R = 2
    x0, y0, x1, y1 = BAY[0] + C[0], BAY[1] + C[1], BAY[2] + C[0], BAY[3] + C[1]
    A = np.zeros((2, round((y1 - y0) / R), round((x1 - x0) / R)), 'f4')

    def one(a):
        n, _, b = a
        l, lo, r, t = max(b[0], x0), max(b[1], y0), min(b[2], x1), min(b[3], y1)
        with rasterio.open('https://storage.googleapis.com/open-buildings-temporal-data/' + n) as s:
            a = s.read(
                [2, 3],
                window=rasterio.windows.from_bounds(l, lo, r, t, s.transform),
                out_shape=(2, round((t - lo) / R), round((r - l) / R)),
                resampling=Resampling.average,
            )
        y, x = round((y1 - t) / R), round((l - x0) / R)
        w = A[:, y : y + a.shape[1], x : x + a.shape[2]]
        np.maximum(w, np.nan_to_num(a), out=w)

    with ThreadPoolExecutor(8) as e:
        list(e.map(one, json.load(open(RAW / 'ob/tiles.json'))))
    return A


if __name__ == '__main__':
    for d in ('ob', 'dem', 's2'):
        (RAW / d).mkdir(parents=True, exist_ok=True)
    for b in ('B02', 'B03', 'B04', 'B08'):
        save(f's2/{b}.npy', lambda b=b: warp(S2 % b, BAY, 10))
    save('ob/bay.npy', ob)
    overture()
