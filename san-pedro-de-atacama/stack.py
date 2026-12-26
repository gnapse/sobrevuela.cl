"""Ground colour from clear dates of Sentinel-2: the median of the dates, so clouds and glints go. Writes c_NAME.npy to data/work: 'mid' at 16 m, the salt range and the places at 10 m, the surroundings of the far places at 12 m.

stack.py [NAME ...]"""

import json, os, sys, time, urllib.request

os.environ.update(GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR', GDAL_HTTP_MAX_RETRY='4', GDAL_HTTP_TIMEOUT='40')
import rasterio, numpy as np
from rasterio.enums import Resampling
from rasterio.windows import from_bounds
from concurrent.futures import ThreadPoolExecutor
from grid import *

DAYS = ('2024-11-03', '2024-11-13', '2024-12-18')
JOBS = dict(
    mid=(MID, 16),
    salt=(SALT, 10),
    **{k + '-w': (b, 12) for k, b in AWAY.items()},
    **{k: (v[0], 10) for k, v in PLACES.items()},
)
BANDS = ('red', 'green', 'blue')


def tiles(box):
    """The squares of 100 km of Sentinel-2 (zone 19K) that the box touches."""
    E, N = [(C[0] + v) // 100000 for v in (box[0], box[2] - 1)], [(C[1] + v) // 100000 for v in (box[1], box[3] - 1)]
    return {
        '19K' + 'BCDEFGH'[e - 2] + {73: 'P', 74: 'Q', 75: 'R'}[n]
        for e in range(E[0], E[1] + 1)
        for n in range(N[0], N[1] + 1)
    }


def items():
    f = RAW / 's2_all.json'
    if not f.exists():
        q = dict(
            collections=['sentinel-2-c1-l2a'],
            bbox=[-68.4, -23.95, -67.5, -22.2],
            datetime='2024-11-01T00:00:00Z/2024-12-31T00:00:00Z',
            limit=400,
        )
        r = urllib.request.Request(
            'https://earth-search.aws.element84.com/v1/search',
            json.dumps(q).encode(),
            {'Content-Type': 'application/json', 'User-Agent': 'flyover-builder/1.0'},
        )
        f.write_bytes(urllib.request.urlopen(r, timeout=90).read())
    return json.loads(f.read_text())['features']


def colour(name):
    t = time.time()
    box, r = JOBS[name]
    H, W = round((box[3] - box[1]) / r), round((box[2] - box[0]) / r)
    F = []
    for q in tiles(box):
        a = [f for f in items() if q in f['id']]
        k = [f for f in a if f['properties']['datetime'][:10] in DAYS]
        # elsewhere: the six clearest dates
        F += k if len(k) >= 3 else sorted(a, key=lambda f: f['properties']['eo:cloud_cover'])[:6]

    def one(j):
        f, b = j
        with rasterio.open(f['assets'][b]['href']) as d:
            w = from_bounds(box[0] + C[0], box[1] + C[1], box[2] + C[0], box[3] + C[1], d.transform)
            return d.read(1, window=w, boundless=True, fill_value=0, out_shape=(H, W), resampling=Resampling.average)

    out = []
    with ThreadPoolExecutor(8) as e:
        for b in BANDS:
            a = np.stack(list(e.map(one, [(f, b) for f in F]))).astype('f4')
            a[a <= 0] = np.nan
            with np.errstate(all='ignore'):
                out.append(np.nan_to_num(np.nanmedian(a, 0) * 1e-4 - 0.1))
    np.save(WORK / f'c_{name}.npy', np.stack(out).astype('f4'))
    print(name, (W, H), len(F), 'images', round(time.time() - t), 's', flush=True)


if __name__ == '__main__':
    for k in sys.argv[1:] or JOBS:
        colour(k)
