"""Finds the tiles of Open Buildings 2.5D (30 June 2023) that touch BAY. Writes data/raw/ob/tiles.json."""

import json, os, urllib.request

os.environ.update(GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR')
import rasterio
from concurrent.futures import ThreadPoolExecutor
from grid import *

L = 'https://storage.googleapis.com/storage/v1/b/open-buildings-temporal-data/o?prefix=v1/geotiffs/%s&maxResults=1000&fields=%s'
get = lambda u: json.load(urllib.request.urlopen(u, timeout=60))


def cells(p):
    return [x for x in get(L % (p, 'prefixes') + '&delimiter=/').get('prefixes', []) if '2023_06_30' in x]


def tiles(p):
    return [
        x['name']
        for x in get(L % (p.removeprefix('v1/geotiffs/'), 'items(name)')).get('items', [])
        if x['name'].endswith('.tif')
    ]


def box(n):
    with rasterio.open('https://storage.googleapis.com/open-buildings-temporal-data/' + n) as s:
        return n, s.crs.to_epsg(), tuple(s.bounds)


if __name__ == '__main__':
    with ThreadPoolExecutor(32) as e:
        P = sum(e.map(cells, ['966', '967', '968', '969']), [])
        print([p[13:18] for p in P])
        T = list(e.map(tiles, P))
        first = [t[0] for t in T if t]
        B = [(f, c, b) for f, c, b in e.map(box, first)]
        X = (BAY[0] + C[0], BAY[1] + C[1], BAY[2] + C[0], BAY[3] + C[1])
        # cells whose first tile is within 150 km: look at all their tiles
        near = [
            i for i, (f, c, b) in enumerate(B) if c == CRS and abs(b[0] - X[0]) < 150e3 and abs(b[1] - X[1]) < 150e3
        ]
        print([first[i][13:18] for i in near])
        A = list(
            e.map(
                box, sum([[n for n in T[next(j for j, t in enumerate(T) if t and t[0] == first[i])]] for i in near], [])
            )
        )
    hit = [a for a in A if a[1] == CRS and a[2][0] < X[2] and a[2][2] > X[0] and a[2][1] < X[3] and a[2][3] > X[1]]
    print(hit)
    json.dump(hit, open(RAW / 'ob/tiles.json', 'w'))
