"""Downloads to data/raw. Existing files are kept. Copernicus of 30 m: heights, where they were filled from other models (FLM), and water (WBM). Sentinel-2: the list of images of the four clear days, which stack.py reads."""

import json, time, urllib.error, urllib.request
from concurrent.futures import ThreadPoolExecutor
from grid import *

UA = {'User-Agent': 'flyover-builder/1.0'}
TILES = [(a, o) for a in (52, 53, 54, 55) for o in range(68, 77)]  # the south-west corners
S3 = 'https://copernicus-dem-30m.s3.amazonaws.com/{n}_DEM/'


def save(j):
    f, u = RAW / j[0], j[1]
    if f.exists():
        return
    for t in range(4):
        try:
            b = urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=90).read()
            break
        except urllib.error.HTTPError as e:
            if e.code in (403, 404):
                return print(f.name, 'missing: only sea')
            err = e
        except Exception as e:
            err = e
        time.sleep(2 * (t + 1))
    else:
        raise err
    f.write_bytes(b)


def sky():
    f = RAW / 's2.json'
    if f.exists():
        return
    out = []
    for d in ('2025-10-27', '2021-10-31', '2026-10-23', '2026-09-28'):
        q = dict(
            collections=['sentinel-2-c1-l2a'],
            bbox=[-75.2, -54.85, -68.1, -52.1],
            datetime=f'{d}T00:00:00Z/{d}T23:59:59Z',
            limit=200,
            query={'eo:cloud_cover': {'lt': 55}},
        )
        r = urllib.request.Request(
            'https://earth-search.aws.element84.com/v1/search',
            json.dumps(q).encode(),
            {**UA, 'Content-Type': 'application/json'},
        )
        for x in json.load(urllib.request.urlopen(r, timeout=90))['features']:
            href = {k: x['assets'][k]['href'] for k in ('red', 'green', 'blue', 'nir', 'scl')}
            out.append(dict(id=x['id'], day=d, href=href))
    f.write_text(json.dumps(out))


if __name__ == '__main__':
    RAW.mkdir(parents=True, exist_ok=True)
    sky()
    J = []
    for a, o in TILES:
        n = f'Copernicus_DSM_COG_10_S{a}_00_W{o:03d}_00'
        u = S3.format(n=n)
        m = n.replace('_COG', '')
        J.append((f'cop_{a}_{o:03d}.tif', f'{u}{n}_DEM.tif'))
        for k in ('FLM', 'WBM'):
            J.append((f'{k.lower()}_{a}_{o:03d}.tif', f'{u}AUXFILES/{n}_{k}.tif'))
    with ThreadPoolExecutor(16) as e:
        list(e.map(save, J))
