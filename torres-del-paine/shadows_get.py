"""Every clear date of Sentinel-2 over the massif (blue, red, near infrared, 10 m), for the heights measured from shadows."""

import json, os, numpy as np

os.environ.update(GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR', GDAL_HTTP_MAX_RETRY='4', GDAL_HTTP_TIMEOUT='40')
import rasterio
from rasterio.windows import from_bounds
from concurrent.futures import ThreadPoolExecutor
from grid import *

B = (-14000, -12000, 10000, 12000)


def one(f):
    p = f['properties']
    k = p['datetime'][:10] + f['id'][:3]
    o = RAW / f'sh/{k}.npy'
    if not o.exists():
        a = []
        for b in ('blue', 'red', 'nir'):
            with rasterio.open(f['assets'][b]['href']) as d:
                w = from_bounds(B[0] + C[0], B[1] + C[1], B[2] + C[0], B[3] + C[1], d.transform)
                a.append(d.read(1, window=w.round_offsets().round_lengths(), boundless=True, fill_value=0))
        np.save(o, np.stack(a))
    return k, p['datetime']


if __name__ == '__main__':
    (RAW / 'sh').mkdir(exist_ok=True)
    F = [f for f in json.load(open(RAW / 's2_items.json')) if f['properties']['eo:cloud_cover'] < 13]
    with ThreadPoolExecutor(12) as e:
        R = dict(e.map(one, F))
    json.dump(R, open(RAW / 'sh_dates.json', 'w'))
    print(len(R))
