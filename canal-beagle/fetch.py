"""Downloads the raw data to data/raw. Existing files are kept.

fetch.py [heights] [sky] [osm]: only those."""

import json, sys, time, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor
from grid import *

UA = {'User-Agent': 'flyover-builder/1.0'}
TILES = [(a, o) for a in (55, 56, 57) for o in range(66, 73)]  # the south-west corners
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
        print(f.name, 'missing: only sea' if b is None else round(len(b) / 1e6, 1), flush=True)
        if b:
            f.write_bytes(b)


def heights():
    """Copernicus of 30 m: heights, where they were filled from other models (FLM), and water (WBM)."""
    J = []
    for a, o in TILES:
        n = f'Copernicus_DSM_COG_10_S{a}_00_W{o:03d}_00'
        u = S3.format(n=n)
        m = n.replace('_COG', '')
        J.append((f'cop_{a}_{o:03d}.tif', f'{u}{n}_DEM.tif'))
        if o < 71 and a < 57:
            J.append((f'flm_{a}_{o:03d}.tif', f'{u}AUXFILES/{n}_FLM.tif'))
        J.append((f'wbm_{a}_{o:03d}.tif', f'{u}AUXFILES/{n}_WBM.tif'))
    with ThreadPoolExecutor(12) as e:
        list(e.map(save, J))


def sky():
    """The list of images of Sentinel-2 of the two clear days, 6 and 8 February 2020."""
    f = RAW / 's2_2020.json'
    if not f.exists():
        q = dict(
            collections=['sentinel-2-c1-l2a'],
            bbox=[-70.9, -56.2, -66.8, -54.4],
            datetime='2020-02-05T00:00:00Z/2020-02-09T00:00:00Z',
            limit=100,
        )
        f.write_bytes(
            web(
                'https://earth-search.aws.element84.com/v1/search',
                json.dumps(q).encode(),
                **{'Content-Type': 'application/json'},
            )
        )


def osm():
    """Names and positions, and the buildings and streets of Puerto Williams, Puerto Toro and around. No building of Argentina."""
    A = '(-56.05,-70.8,-54.3,-66.5)'
    P = '(-55.1,-67.95,-54.9,-67.0)'
    Q = dict(
        names=[
            f'nwr{A}[natural~"glacier|peak|bay|cape|strait|peninsula|mountain_range"][name]',
            f'nwr{A}[place~"island|islet|town|village|hamlet|city|locality|sea|archipelago"][name]',
            f'nwr{A}[man_made=lighthouse]',
            f'nwr{A}[historic]',
            f'nwr{A}[tourism][name]',
            f'nwr{A}[aeroway=aerodrome]',
            f'nwr{A}[boundary~"national_park|protected_area"][name]',
        ],
        town=[f'way{P}[building]', f'way{P}[highway]', f'way{P}[aeroway]', f'way{P}[man_made~"pier|breakwater"]'],
    )
    for k, q in Q.items():
        f = RAW / f'osm_{k}.json'
        if f.exists():
            continue
        d = urllib.parse.urlencode(
            dict(
                data='[out:json][timeout:80];('
                + ';'.join(q)
                + ';);out tags '
                + ('center;' if k == 'names' else 'geom;')
            )
        )
        b = web('https://overpass-api.de/api/interpreter', d.encode())
        json.loads(b)
        f.write_bytes(b)
        print(f.name, round(len(b) / 1e6, 1))


if __name__ == '__main__':
    RAW.mkdir(parents=True, exist_ok=True)
    ALL = dict(heights=heights, sky=sky, osm=osm)
    for k in sys.argv[1:] or ALL:
        ALL[k]()
