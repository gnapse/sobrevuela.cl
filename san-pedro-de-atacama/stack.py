"""Ground colour around the salt range, 10 m, from clear dates of Sentinel-2: the median of the dates, so clouds and glints go."""

import json, os, urllib.request

os.environ.update(GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR', GDAL_HTTP_MAX_RETRY='4', GDAL_HTTP_TIMEOUT='40')
import rasterio, numpy as np
from rasterio.windows import from_bounds
from concurrent.futures import ThreadPoolExecutor
from grid import *

BOX = (-14000, -14000, 46000, 22000)
DAYS = ('2024-11-03', '2024-11-13', '2024-12-18')


def main():
    (RAW / 's2').mkdir(exist_ok=True)
    q = dict(
        collections=['sentinel-2-c1-l2a'],
        bbox=[-68.35, -23.1, -67.8, -22.75],
        datetime='2024-11-01T00:00:00Z/2024-12-20T00:00:00Z',
        limit=200,
    )
    r = urllib.request.Request(
        'https://earth-search.aws.element84.com/v1/search',
        json.dumps(q).encode(),
        {'Content-Type': 'application/json', 'User-Agent': 'flyover-builder/1.0'},
    )
    F = json.load(urllib.request.urlopen(r, timeout=90))['features']
    J = [
        (f['id'], b, f['assets'][b]['href'])
        for f in F
        if f['properties']['datetime'][:10] in DAYS and ('19KEQ' in f['id'] or '19KFQ' in f['id'])
        for b in ('red', 'green', 'blue')
    ]
    for i in sorted({j[0] for j in J}):
        print(i, next(f['properties']['eo:cloud_cover'] for f in F if f['id'] == i))
    H, W = (BOX[3] - BOX[1]) // 10, (BOX[2] - BOX[0]) // 10

    def one(j):
        i, b, u = j
        o = RAW / f's2/{i}_{b}.npy'
        if not o.exists():
            with rasterio.open(u) as d:
                w = from_bounds(BOX[0] + C[0], BOX[1] + C[1], BOX[2] + C[0], BOX[3] + C[1], d.transform)
                np.save(o, d.read(1, window=w.round_offsets().round_lengths(), boundless=True, fill_value=0))
        return i, b, np.load(o)[:H, :W]

    with ThreadPoolExecutor(8) as e:
        R = list(e.map(one, J))
    I = sorted({r[0] for r in R})
    out = []
    for b in ('red', 'green', 'blue'):
        a = np.stack([next(v for i, c, v in R if i == k and c == b) for k in I]).astype('f4')
        out.append(np.nan_to_num(np.nanmedian(np.where(a > 0, a * 1e-4 - 0.1, np.nan), 0)))
    np.save(WORK / 'mid_c.npy', np.stack(out).astype('f4'))


if __name__ == '__main__':
    main()
