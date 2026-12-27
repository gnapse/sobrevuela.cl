"""Downloads the raw data to data/raw. Existing files are kept.

fetch.py [heights] [sky] [osm] [overture]: only those."""

import json, sys, time, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor
from grid import *

UA = {'User-Agent': 'flyover-builder/1.0'}
S3 = 'https://copernicus-dem-30m.s3.amazonaws.com/{n}_DEM/'
DAY = '2018-03-15'  # clear from the sea to the Andes, green vineyards and Puclaro full
REL = 's3://overturemaps-us-west-2/release/2026-12-16.0'
# La Serena and Coquimbo; the valley from Puclaro to Pisco Elqui
# one query for each area: with both in one, the server reads the whole world
AREAS = dict(coast=(-71.42, -30.08, -71.16, -29.82), valley=(-70.92, -30.27, -70.44, -29.95))
OV = dict(
    b=(
        'theme=buildings/type=building',
        'id,names.primary AS name,height,num_floors,class,subtype,[x.dataset for x in sources] src,geometry geom',
    ),
)


def web(u, data=None, **h):
    for t in range(4):
        try:
            return urllib.request.urlopen(urllib.request.Request(u, data, headers={**UA, **h}), timeout=90).read()
        except urllib.error.HTTPError as e:
            if e.code in (403, 404):
                return None
            err = e
        except Exception as e:
            err = e
        time.sleep(2 * (t + 1))
    raise err


def save(j):
    f, u = j
    f = RAW / f
    if not f.exists():
        b = web(u)
        print(f.name, 'missing' if b is None else round(len(b) / 1e6, 1), flush=True)
        if b:
            f.write_bytes(b)


def heights():
    """Copernicus of 30 m: heights and water (WBM)."""
    J = []
    for a in (30, 31):
        for o in (70, 71, 72):
            n = f'Copernicus_DSM_COG_10_S{a}_00_W{o:03d}_00'
            u = S3.format(n=n)
            J.append((f'cop_{a}_{o:03d}.tif', f'{u}{n}_DEM.tif'))
            J.append((f'wbm_{a}_{o:03d}.tif', f'{u}AUXFILES/{n.replace("_COG", "")}_WBM.tif'))
    with ThreadPoolExecutor(12) as e:
        list(e.map(save, J))


def sky():
    """The list of images of Sentinel-2 of the chosen day."""
    f = RAW / 's2.json'
    if not f.exists():
        q = dict(
            collections=['sentinel-2-c1-l2a'],
            bbox=[-71.6, -30.3, -70.3, -29.9],
            datetime=f'{DAY}T00:00:00Z/{DAY}T23:59:59Z',
            limit=50,
        )
        f.write_bytes(
            web(
                'https://earth-search.aws.element84.com/v1/search',
                json.dumps(q).encode(),
                **{'Content-Type': 'application/json'},
            )
        )


def osm():
    A = '(-30.30,-71.45,-29.80,-70.35)'
    q = ';'.join(
        [
            f'nwr{A}[natural~"peak|bay|beach|cape|peninsula"][name]',
            f'nwr{A}[place~"island|islet|town|village|hamlet|city|locality|suburb"][name]',
            f'nwr{A}[man_made~"lighthouse|telescope|observatory"]',
            f'nwr{A}[amenity=place_of_worship][name]',
            f'nwr{A}[historic][name]',
            f'nwr{A}[tourism~"museum|attraction|viewpoint"][name]',
            f'way{A}[waterway=dam]',
            f'nwr{A}[building=observatory]',
        ]
    )
    f = RAW / 'osm.json'
    if not f.exists():
        d = urllib.parse.urlencode(dict(data=f'[out:json][timeout:80];({q};);out tags geom;'))
        b = web('https://overpass-api.de/api/interpreter', d.encode())
        json.loads(b)
        f.write_bytes(b)
        print(f.name, round(len(b) / 1e6, 1))


def overture():
    import duckdb

    def one(a):
        f = RAW / f'b_{a}.parquet'
        if f.exists():
            return
        t, s = OV['b']
        x0, y0, x1, y1 = AREAS[a]
        q = duckdb.connect()
        q.execute(
            "INSTALL httpfs;LOAD httpfs;INSTALL spatial;LOAD spatial;SET s3_region='us-west-2';SET enable_progress_bar=false"
        )
        w = f'bbox.xmax>{x0} AND bbox.xmin<{x1} AND bbox.ymax>{y0} AND bbox.ymin<{y1}'
        p = f.with_suffix('.part')
        q.execute(f"COPY (SELECT {s} FROM read_parquet('{REL}/{t}/*') WHERE {w}) TO '{p}' (FORMAT parquet)")
        p.rename(f)
        print(a, flush=True)

    with ThreadPoolExecutor(2) as e:
        list(e.map(one, AREAS))


if __name__ == '__main__':
    RAW.mkdir(parents=True, exist_ok=True)
    ALL = dict(heights=heights, sky=sky, osm=osm, overture=overture)
    for k in sys.argv[1:] or ALL:
        ALL[k]()
