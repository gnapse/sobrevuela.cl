"""Downloads the raw data to data/raw. Existing files are kept.

fetch.py [heights] [osm] [near] [water]: only those."""

import json, sys, time, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor
from grid import *

UA = {'User-Agent': 'flyover-builder/1.0'}
S3 = 'https://copernicus-dem-30m.s3.amazonaws.com/{n}_DEM/'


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
    for a in (41, 42):
        for o in (72, 73, 74):
            n = f'Copernicus_DSM_COG_10_S{a}_00_W{o:03d}_00'
            u = S3.format(n=n)
            J.append((f'cop_{a}_{o:03d}.tif', f'{u}{n}_DEM.tif'))
            J.append((f'wbm_{a}_{o:03d}.tif', f'{u}AUXFILES/{n.replace("_COG", "")}_WBM.tif'))
    with ThreadPoolExecutor(12) as e:
        list(e.map(save, J))


def ask(name, q, out='tags geom'):
    f = RAW / name
    if not f.exists():
        d = urllib.parse.urlencode(dict(data=f'[out:json][timeout:80];({q};);out {out};'))
        b = web('https://overpass-api.de/api/interpreter', d.encode())
        json.loads(b)
        f.write_bytes(b)
        print(f.name, round(len(b) / 1e6, 1), flush=True)


def osm():
    A = '(-41.39,-73.12,-40.92,-72.05)'
    ask(
        'osm.json',
        ';'.join(
            [
                f'nwr{A}[natural~"peak|volcano|bay|beach|cape|peninsula|glacier|bare_rock|scree"]',
                f'nwr{A}[place~"island|islet|town|village|hamlet|city|locality"][name]',
                f'nwr{A}[tourism~"museum|attraction|viewpoint"][name]',
                f'way{A}[aerialway]',
                f'way{A}[highway~"primary|secondary|tertiary|trunk|motorway"]',
                f'way{A}[waterway=river]',
                f'wr{A}[natural=water][name]',
            ]
        ),
    )


def water():
    """Lakes and wide rivers, with their outlines."""
    A = '(-41.39,-73.12,-40.92,-72.05)'
    ask('osm_water.json', f'way{A}[natural=water];rel{A}[natural=water]', 'geom')


def near():
    """Everything drawn around the falls of Petrohué, the ski centre, the church of Puerto Varas and the theatre of Frutillar."""
    ask(
        'osm_saltos.json',
        'way(-41.19,-72.465,-41.16,-72.43);node(-41.19,-72.465,-41.16,-72.43)[~"."~"."];rel(-41.19,-72.465,-41.16,-72.43)[natural=water]',
    )
    ask('osm_ski.json', 'way(-41.155,-72.56,-41.11,-72.49);node(-41.155,-72.56,-41.11,-72.49)[~"."~"."]')
    for n, b in (
        ('varas', '(-41.3242,-72.9910,-41.3170,-72.9811)'),
        ('frutillar', '(-41.1430,-73.0305,-41.1358,-73.0205)'),
    ):
        ask(f'osm_{n}.json', f'way{b};node{b}[natural=tree];node{b}[highway=street_lamp]')


if __name__ == '__main__':
    RAW.mkdir(parents=True, exist_ok=True)
    ALL = dict(heights=heights, osm=osm, near=near, water=water)
    for k in sys.argv[1:] or ALL:
        ALL[k]()
