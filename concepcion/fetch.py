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
W = 'bbox.xmax>-73.32 AND bbox.xmin<-72.89 AND bbox.ymax>-37.00 AND bbox.ymin<-36.52'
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
    """Copernicus of 30 m: heights. The whole zone lies between 36 and 37 degrees south."""
    for o in (73, 74):
        n = f'Copernicus_DSM_COG_10_S37_00_W{o:03d}_00'
        f = RAW / f'dem/cop_37_{o:03d}.tif'
        if not f.exists():
            f.write_bytes(web(S3.format(n=n) + f'{n}_DEM.tif'))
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
    A = '(-37.00,-73.32,-36.52,-72.89)'
    ask(
        'osm_water.json',
        f'way{A}[natural~"water|wetland|coastline"];rel{A}[natural~"water|wetland"];way{A}[waterway=riverbank];way{A}[waterway=river]',
    )
    ask(
        'osm.json',
        f'nwr{A}[historic];nwr{A}[place][name];nwr{A}[tourism][name];nwr{A}[natural~"peak|beach|bay|cape|hill"][name];nwr{A}[bridge][name];way{A}["man_made"="bridge"];nwr{A}[leisure~"park|nature_reserve|stadium|marina"][name];nwr{A}[amenity~"university|college|marketplace|theatre|hospital|bus_station|townhall|courthouse|prison|ferry_terminal"][name];nwr{A}[shop~"mall|department_store"][name];nwr{A}[aeroway~"aerodrome|terminal|runway"];nwr{A}[landuse~"military|port|harbour"][name];nwr{A}[industrial][name];nwr{A}[railway=station][name];nwr{A}[man_made~"works|tower|lighthouse|chimney"][name];nwr{A}[building][name]["building:levels"]',
    )
    # Horizon: summits and volcanoes with a height
    ask('osm_far.json', 'node(-38.8,-73.4,-36.0,-70.9)[natural~"volcano|peak"][name][ele]')
    # Everything drawn around the pieces made by hand
    for n, b in (
        ('centro', '(-36.8370,-73.0720,-36.8130,-73.0380)'),
        ('udec', '(-36.8400,-73.0400,-36.8230,-73.0250)'),
        ('huascar', '(-36.7160,-73.1160,-36.6990,-73.0990)'),
        ('puentes', '(-36.8640,-73.1000,-36.8080,-73.0480)'),
        ('talcahuano', '(-36.7300,-73.1280,-36.7050,-73.1000)'),
        ('sanvicente', '(-36.7450,-73.1500,-36.7180,-73.1200)'),
    ):
        ask(f'osm_{n}.json', f'nwr{b}[~"."~"."]')


if __name__ == '__main__':
    for d in ('dem', 'ob', 's2', 'far'):
        (RAW / d).mkdir(parents=True, exist_ok=True)
    WORK.mkdir(exist_ok=True)
    for k in sys.argv[1:] or ('heights', 'overture', 'osm'):
        globals()[k]()
