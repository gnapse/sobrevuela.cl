"""Downloads the raw data to data/raw: open height models, map data, the list of satellite images and the photos from the space station. About 0.35 GB. Existing files are kept.
shadows_get.py, stack.py and far.py download the satellite images themselves, about 5.5 GB more.

fetch.py [heights] [osm] [trails] [images] [photos]: only those."""

import json, ssl, sys, time, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor
import certifi
from grid import *

UA = {'User-Agent': 'flyover-builder/1.0'}
CA = ssl.create_default_context(cafile=certifi.where())  # the list of the system may lack the one of OpenTopography
TILES = [(a, o) for a in (51, 52) for o in (73, 74)]
AREA = '(-51.4,-73.6,-50.7,-72.4)'
PHOTOS = '''ISS015-E-32741 ISS020-E-39045 ISS020-E-39154 ISS020-E-39155 ISS021-E-19018 ISS022-E-83925 ISS022-E-83926 ISS022-E-83927 ISS029-E-20666 ISS029-E-20667 ISS029-E-20668 ISS029-E-20669 ISS029-E-20670 ISS029-E-25526 ISS034-E-32787 ISS034-E-32790 ISS034-E-32791 ISS038-E-35633 ISS038-E-35634 ISS047-E-132722 ISS049-E-7663 ISS060-E-58833 ISS060-E-58834 '''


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
    """Copernicus with its water mask (WBM), ALOS and NASADEM, one degree each file."""
    J = []
    for a, o in TILES:
        n = f'Copernicus_DSM_COG_10_S{a}_00_W{o:03d}_00'
        b = f'https://copernicus-dem-30m.s3.amazonaws.com/{n}_DEM/'
        J += [
            (f'cop_{a}_{o:03d}.tif', f'{b}{n}_DEM.tif'),
            (f'WBM_{a}_{o:03d}.tif', f'{b}AUXFILES/{n}_WBM.tif'),
            (
                f'aw_{a:03d}_{o:03d}.tif',
                f'https://opentopography.s3.sdsc.edu/raster/AW3D30/AW3D30_global/ALPSMLC30_S{a:03d}W{o:03d}_DSM.tif',
            ),
        ]
    if not all((RAW / f'nasa_{a}_{o:03d}.tif').exists() for a, o in TILES):
        key = json.loads(web('https://planetarycomputer.microsoft.com/api/sas/v1/token/nasadem'))['token']
        q = dict(collections=['nasadem'], bbox=[-73.6, -51.4, -72.4, -50.7])
        r = web(
            'https://planetarycomputer.microsoft.com/api/stac/v1/search',
            json.dumps(q).encode(),
            **{'Content-Type': 'application/json'},
        )
        for f in json.loads(r)['features']:
            k = f['id'][-7:].lower()  # s51w073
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
    """Lakes, glaciers, peaks, roads and trails."""
    q = [f'nwr{AREA}[natural~"peak|glacier|cliff|ridge|arete|saddle|water|bare_rock|scree|wood|volcano"]']
    q += [f'nwr{AREA}[{k}]' for k in ('place', 'tourism', 'route=hiking')]
    q += [f'way{AREA}[{k}]' for k in ('highway', 'waterway', 'building')]
    overpass('osm.json', '[out:json][timeout:90];(' + ';'.join(q) + ';);out tags geom;')


def trails():
    """The routes of the W and the O."""
    overpass('trails.json', '[out:json][timeout:90];(relation(2203617);relation(7705906););out body;>;out body qt;')


def images():
    """The list of Sentinel-2 dates with few clouds. A new list has newer dates too."""
    f = RAW / 's2_items.json'
    if f.exists():
        return
    F = []
    q = dict(
        collections=['sentinel-2-c1-l2a'],
        bbox=[-73.15, -51.02, -72.9, -50.92],
        query={'eo:cloud_cover': {'lt': 25}},
        limit=250,
    )
    while q:
        r = json.loads(
            web(
                'https://earth-search.aws.element84.com/v1/search',
                json.dumps(q).encode(),
                **{'Content-Type': 'application/json'},
            )
        )
        F += r['features']
        q = next((l['body'] for l in r.get('links', []) if l['rel'] == 'next' and r['features']), None)
    f.write_text(json.dumps(F))
    print(f.name, len(F), 'images')


def photos():
    """Photos from the International Space Station, for the scripts in photos/."""
    (RAW / 'iss').mkdir(exist_ok=True)
    u = 'https://eol.jsc.nasa.gov/DatabaseImages/ESC/large/{}/{}.JPG'
    with ThreadPoolExecutor(4) as e:
        list(e.map(save, [(f'iss/large_{i}.jpg', u.format(i.split('-')[0], i)) for i in PHOTOS.split()]))


if __name__ == '__main__':
    RAW.mkdir(parents=True, exist_ok=True)
    ALL = dict(heights=heights, osm=osm, trails=trails, images=images, photos=photos)
    for k in sys.argv[1:] or ALL:
        ALL[k]()
