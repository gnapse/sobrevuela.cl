"""Downloads the raw data to data/raw, only the part the scene needs. Existing files are kept.

fetch.py [heights] [images] [osm]: only those."""

import json, os, sys, time, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor

os.environ.update(
    GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR', GDAL_HTTP_MAX_RETRY='4', GDAL_HTTP_RETRY_DELAY='1', GDAL_HTTP_TIMEOUT='60'
)
import rasterio
from grid import *

REMA = 'https://pgc-opendata-dems.s3.us-west-2.amazonaws.com/rema/mosaics/v2.0/'
S2 = 'https://sentinel-cogs.s3.us-west-2.amazonaws.com/sentinel-s2-l2a-cogs/17/C/MM/'
UA = {'User-Agent': 'flyover-builder/1.0'}
# Clear days that cover all of MID, with the sun in the east as in the scene
DAYS = json.loads((HERE / 'days.json').read_text()) if (HERE / 'days.json').exists() else []


def rema(box, r, res, how='bilinear'):
    """Heights over the WGS84 ellipsoid. res: 2m, 10m or 32m, the version of the mosaic. Tiles of 100 km; those of 2 m come in quarters."""
    from pyproj import Transformer

    g = np.meshgrid(np.linspace(box[0], box[2], 40), np.linspace(box[1], box[3], 40))
    x, y = Transformer.from_crs(CRS, 3031, always_xy=True).transform(*g)
    k = 5e4 if res == '2m' else 1e5
    n = set(zip(((y + 3e6) // k).astype(int).ravel(), ((x + 3e6) // k).astype(int).ravel()))
    o = np.full((round((box[3] - box[1]) / r), round((box[2] - box[0]) / r)), np.nan, 'f4')

    def one(j):
        a, b = j
        t = f'{a // 2 + 1:02d}_{b // 2 + 1:02d}' if res == '2m' else f'{a + 1:02d}_{b + 1:02d}'
        q = f'{t}_{a % 2 + 1}_{b % 2 + 1}' if res == '2m' else t
        try:
            return read(f'{REMA}{res}/{t}/{q}_{res}_v2.0_dem.tif', box, r, how=how, nodata=-9999).astype('f4')
        except rasterio.errors.RasterioIOError as e:
            print('missing', q, str(e)[:60])

    with ThreadPoolExecutor(6) as e:
        for a in e.map(one, sorted(n)):
            if a is not None:
                o = np.where(np.isnan(o) & (a > -900), a, o)
    return o


def grow(b, m):
    return b[0] - m, b[1] - m, b[2] + m, b[3] + m


def keep(f, make):
    f = RAW / f
    if not f.exists():
        t = time.time()
        np.save(f, make())
        print(f.name, round(f.stat().st_size / 1e6), 'MB', round(time.time() - t), 's', flush=True)


def heights():
    keep('near_z.npy', lambda: rema(grow(NEAR, 30), 3, '2m'))
    keep('mid_z.npy', lambda: rema(grow(MID, 100), 10, '10m'))
    keep('far_z.npy', lambda: rema(grow(FAR, 400), 100, '32m', 'average'))


def images():
    """Red, green, blue and near infrared, 0 to 10,000: 10 m near the station and 20 m for the rest."""

    def one(j):
        d, k, box, r = j
        u = f'{S2}{d["path"]}/'
        with ThreadPoolExecutor(4) as e:
            z = list(e.map(lambda b: read(f'{u}{b}.tif', box, r, how='cubic'), ('B04', 'B03', 'B02', 'B08')))
        return np.stack(z).astype('u2')

    J = [(d, k, b, r) for d in DAYS for k, b, r in (('near', NEAR, 10), ('mid', MID, 20))]
    with ThreadPoolExecutor(4) as e:
        list(e.map(lambda j: keep(f's2_{j[0]["day"]}_{j[1]}.npy', lambda: one(j)), J))


def osm():
    f = RAW / 'osm.json'
    if f.exists():
        return
    q = '[out:json][timeout:60];(way(-79.95,-84.2,-79.6,-82.0)[aeroway];way(-79.95,-84.2,-79.6,-82.0)[highway];nwr(-79.95,-84.2,-79.6,-82.0)[natural];node(-79.95,-84.2,-79.6,-82.0););out tags geom;'
    r = urllib.request.Request(
        'https://overpass-api.de/api/interpreter', urllib.parse.urlencode(dict(data=q)).encode(), UA
    )
    b = urllib.request.urlopen(r, timeout=90).read()
    json.loads(b)
    f.write_bytes(b)


if __name__ == '__main__':
    RAW.mkdir(parents=True, exist_ok=True)
    ALL = dict(heights=heights, images=images, osm=osm)
    for k in sys.argv[1:] or ALL:
        ALL[k]()
