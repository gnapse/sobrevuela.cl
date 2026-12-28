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
    """Copernicus of 30 m: heights."""
    J = []
    for a in (47, 48):
        for o in (72, 73, 74):
            n = f'Copernicus_DSM_COG_10_S{a}_00_W{o:03d}_00'
            u = S3.format(n=n)
            J.append((f'cop_{a}_{o:03d}.tif', f'{u}{n}_DEM.tif'))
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
    A = '(-47.04,-73.04,-46.30,-71.52)'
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
    A = '(-47.04,-73.04,-46.30,-71.52)'
    ask('osm_water.json', f'way{A}[natural=water];rel{A}[natural=water]', 'geom')


def near():
    ask('north.json', 'node(-46.33,-72.9,-46,-71.6)[place~"town|hamlet|village|city"][name]')
    A = '(-47.04,-73.04,-46.30,-71.52)'
    ask(
        'towns.json',
        f'way{A}[highway~"primary|residential|tertiary|secondary|unclassified|service|trunk|living_street|pedestrian"];nwr{A}[place~"island|islet"][name];nwr{A}[amenity~"health_post|doctors|hospital|townhall|police|fire_station"];nwr{A}[leisure~"pitch|stadium"];way{A}[aeroway=runway]',
    )
    ask(
        'sites.json',
        f'nwr{A}[aeroway];nwr{A}[historic];nwr{A}[man_made=pier];nwr{A}[bridge];nwr{A}[amenity~"hospital|ferry_terminal|bus_station|school|clinic"];nwr{A}[leisure~"stadium|marina"];nwr{A}[natural~"cave_entrance|rock"];nwr{A}[tourism=hotel]',
    )
    ask('chapel.json', 'nwr(-46.69,-72.66,-46.59,-72.54)[~"."~"."]')
    ask('peaks.json', 'node(-47.9,-74,-45.5,-71)[natural~"peak|volcano"][name]')


if __name__ == '__main__':
    RAW.mkdir(parents=True, exist_ok=True)
    ALL = dict(heights=heights, osm=osm, near=near, water=water)
    for k in sys.argv[1:] or ALL:
        ALL[k]()
