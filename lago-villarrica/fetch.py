"""Downloads the raw data to data/raw, cut to MID. Existing files are kept.

fetch.py [heights] [overture] [osm]: only those. The heights of houses come with cells.py."""

import json, os, sys, time, urllib.parse, urllib.request

os.environ.update(
    GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR', GDAL_HTTP_MAX_RETRY='4', GDAL_HTTP_RETRY_DELAY='2', GDAL_HTTP_TIMEOUT='90'
)
from concurrent.futures import ThreadPoolExecutor
from grid import *

UA = {'User-Agent': 'flyover-builder/1.0'}
S3 = 'https://copernicus-dem-30m.s3.amazonaws.com/{n}_DEM/'
REL = 's3://overturemaps-us-west-2/release/2026-12-16.0'
W = 'bbox.xmax>-72.40 AND bbox.xmin<-71.41 AND bbox.ymax>-39.69 AND bbox.ymin<-39.15'
OV = {
    'b': (
        'theme=buildings/type=building',
        'id,names.primary AS name,height,num_floors,min_height,has_parts,roof_shape,roof_material,roof_color,facade_color,class,subtype,[x.dataset for x in sources] src,geometry geom',
    ),
    'p': (
        'theme=buildings/type=building_part',
        'id,building_id,names.primary AS name,height,num_floors,min_height,min_floor,roof_shape,facade_color,geometry geom',
    ),
    'roads': (
        'theme=transportation/type=segment',
        'id,subtype,class,subclass,names.primary AS name,to_json(road_flags)::varchar flags,to_json(road_surface)::varchar surface,geometry geom',
    ),
    'water': ('theme=base/type=water', 'id,names.primary AS name,class,subtype,geometry geom'),
    'use': ('theme=base/type=land_use', 'id,names.primary AS name,class,subtype,geometry geom'),
    'infra': ('theme=base/type=infrastructure', 'id,names.primary AS name,class,subtype,geometry geom'),
    'land': ('theme=base/type=land', 'id,names.primary AS name,class,subtype,geometry geom'),
}


def web(u, data=None):
    for t in range(4):
        try:
            return urllib.request.urlopen(urllib.request.Request(u, data, headers=UA), timeout=120).read()
        except urllib.error.HTTPError as e:
            if e.code in (403, 404):
                return None
            err = e
        except Exception as e:
            err = e
        time.sleep(3 * (t + 1))
    raise err


def heights():
    """Copernicus of 30 m: heights."""
    for a, o in ((40, 71), (40, 72), (40, 73)):
        n = f'Copernicus_DSM_COG_10_S{a}_00_W{o:03d}_00'
        u = S3.format(n=n)
        for k, v in (('cop', f'{u}{n}_DEM.tif'),):
            f = RAW / f'dem/{k}_{a}_{o:03d}.tif'
            if not f.exists():
                f.write_bytes(web(v))
                print(f.name, flush=True)


def overture():
    import duckdb

    def one(a):
        k, (t, s) = a
        f = RAW / f'{k}.parquet'
        if f.exists():
            return
        q = duckdb.connect()
        q.execute(
            "INSTALL httpfs;LOAD httpfs;INSTALL spatial;LOAD spatial;SET s3_region='us-west-2';SET enable_progress_bar=false;SET threads=4"
        )
        q.execute(f"COPY (SELECT {s} FROM read_parquet('{REL}/{t}/*') WHERE {W}) TO '{f}'")
        print(k, q.execute(f"select count(*) from '{f}'").fetchone(), flush=True)

    with ThreadPoolExecutor(3) as e:
        list(e.map(one, OV.items()))


def ask(name, q):
    f = RAW / name
    if not f.exists():
        d = urllib.parse.urlencode(dict(data=f'[out:json][timeout:80];({q};);out tags geom;'))
        b = web('https://overpass-api.de/api/interpreter', d.encode())
        json.loads(b)
        f.write_bytes(b)
        print(f.name, round(len(b) / 1e6, 1), flush=True)


def osm():
    A = '(-39.69,-72.40,-39.15,-71.41)'
    ask(
        'osm_water.json',
        f'way{A}[natural~"water|wetland|coastline"];rel{A}[natural~"water|wetland"];way{A}[waterway=riverbank]',
    )
    ask(
        'osm.json',
        f'nwr{A}[historic];nwr{A}[place][name];nwr{A}[tourism][name];nwr{A}[natural~"peak|volcano|beach|bay|cape|peninsula|glacier|cave_entrance|hot_spring"][name];way{A}[aerialway];way{A}[waterway~"river|stream"][name];nwr{A}[aeroway~"aerodrome|runway|terminal"];nwr{A}[amenity~"hospital|bus_station|clinic|townhall|ferry_terminal"][name];nwr{A}[leisure~"golf_course|sports_centre"][name];nwr{A}[shop~"mall|supermarket"][name];nwr{A}[bridge][name];way{A}["man_made"="bridge"];nwr{A}[leisure~"park|nature_reserve|garden|stadium|marina"][name];nwr{A}[amenity~"university|marketplace|theatre|place_of_worship"][name];way{A}[route=ferry]',
    )
    # Everything drawn in the two towns, and the climb to the volcano
    for n, b in (
        ('villa', '(-39.300,-72.245,-39.275,-72.205)'),
        ('pucon', '(-39.300,-71.990,-39.262,-71.935)'),
        ('cono', '(-39.450,-71.985,-39.375,-71.890)'),
    ):
        ask(f'osm_{n}.json', f'nwr{b}[~"."~"."]')
    # Summits and places farther away, for the names of the horizon
    F = '(-40.6,-73.6,-38.2,-70.3)'
    ask(
        'osm_far.json',
        f'node{F}[natural~"volcano|peak"][name][ele];node{F}[place~"city|town"][name];node{F}[natural=volcano][name]',
    )


if __name__ == '__main__':
    for d in ('dem', 'ob', 's2', 'far'):
        (RAW / d).mkdir(parents=True, exist_ok=True)
    WORK.mkdir(exist_ok=True)
    for k in sys.argv[1:] or ('heights', 'overture', 'osm'):
        globals()[k]()
