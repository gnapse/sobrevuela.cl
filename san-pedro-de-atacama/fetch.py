"""Downloads the raw data to data/raw. Existing files are kept.

fetch.py [heights] [osm] [images] [pan]: only those."""

import json, ssl, sys, time, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor
import certifi
from grid import *

UA = {'User-Agent': 'flyover-builder/1.0'}
CA = ssl.create_default_context(cafile=certifi.where())  # the list of the system may lack the one of OpenTopography
TILES = [(a, o) for a in (23, 24) for o in (68, 69)]  # the south-west corners: 22 to 24 S, 67 to 69 W
AREA = '(-24.0,-68.7,-22.2,-67.5)'
INPE = 'https://data.inpe.br/bdc/stac/v1/'


def web(u, data=None, **h):
    for t in range(5):
        try:
            r = urllib.request.Request(u, data, headers={**UA, **h})
            return urllib.request.urlopen(r, timeout=300, context=CA).read()
        except Exception as e:
            if t == 4:
                raise
            print(u[:70], e, '- trying again')
            time.sleep(5 * (t + 1))


def save(j):
    f, u = j
    f = RAW / f
    if not f.exists():
        f.write_bytes(web(u))
        print(f.name)


def heights():
    """Copernicus, ALOS and NASADEM, one degree each file."""
    J = []
    for a, o in TILES:
        n = f'Copernicus_DSM_COG_10_S{a}_00_W{o:03d}_00'
        J += [
            (f'cop_{a}_{o:03d}.tif', f'https://copernicus-dem-30m.s3.amazonaws.com/{n}_DEM/{n}_DEM.tif'),
            (
                f'aw_{a:03d}_{o:03d}.tif',
                f'https://opentopography.s3.sdsc.edu/raster/AW3D30/AW3D30_global/ALPSMLC30_S{a:03d}W{o:03d}_DSM.tif',
            ),
        ]
    # NASADEM: the images of INPE were put on the map with heights like these
    if not all((RAW / f'nasa_{a}_{o:03d}.tif').exists() for a, o in TILES):
        key = json.loads(web('https://planetarycomputer.microsoft.com/api/sas/v1/token/nasadem'))['token']
        q = dict(collections=['nasadem'], bbox=[-68.7, -23.9, -67.5, -22.2])
        r = web(
            'https://planetarycomputer.microsoft.com/api/stac/v1/search',
            json.dumps(q).encode(),
            **{'Content-Type': 'application/json'},
        )
        for f in json.loads(r)['features']:
            k = f['id'][-7:].lower()  # s23w069
            J.append((f'nasa_{k[1:3]}_{k[4:]}.tif', f['assets']['elevation']['href'] + '?' + key))
    with ThreadPoolExecutor(4) as e:
        list(e.map(save, J))


def overpass(f, q):
    if not (RAW / f).exists():
        r = web('https://overpass-api.de/api/interpreter', urllib.parse.urlencode(dict(data=q)).encode())
        json.loads(r)
        (RAW / f).write_bytes(r)
        print(f)


def osm():
    """Peaks, lakes, salt flats, roads, places."""
    q = [f'nwr{AREA}[natural~"peak|volcano|water|cliff|ridge|valley|sand|dune|hot_spring|geyser|saddle|rock|arch"]']
    q += [f'nwr{AREA}[{k}]' for k in ('place', 'tourism', 'historic', 'man_made=telescope', 'landuse=salt_pond')]
    q += [
        f'way{AREA}[highway~"trunk|primary|secondary|tertiary|unclassified|track"]',
        f'way{AREA}[waterway~"river|stream"]',
    ]
    overpass('osm.json', '[out:json][timeout:180];(' + ';'.join(q) + ';);out tags geom;')


if __name__ == '__main__':
    RAW.mkdir(parents=True, exist_ok=True)
    ALL = dict(heights=heights, osm=osm)
    for k in sys.argv[1:] or ALL:
        ALL[k]()
