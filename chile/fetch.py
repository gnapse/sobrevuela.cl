"""Download colour and height for Chile, one 1-degree cell at a time, into data/raw/. Run again to continue after a failure.
python chile/fetch.py [lat0 lat1]   limits it to a band, for example -45 -40"""

import json, os, sys, urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

os.environ.update(
    GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR',
    GDAL_HTTP_TIMEOUT='40',
    GDAL_HTTP_CONNECTTIMEOUT='15',
    GDAL_HTTP_MAX_RETRY='4',
    GDAL_HTTP_RETRY_DELAY='1',
    GDAL_CACHEMAX='512',
)
import numpy as np, rasterio
from grid import *

RAW = Path(__file__).parent / 'data/raw'
RAW.mkdir(parents=True, exist_ok=True)
S2 = 'https://esa-worldcover-s2.s3.eu-central-1.amazonaws.com/rgbnir/{y}/S{a:02d}/ESA_WorldCover_10m_{y}_v{v}_S{a:02d}W{o:03d}_S2RGBNIR.tif'
DEM = 'https://copernicus-dem-90m.s3.amazonaws.com/Copernicus_DSM_COG_30_S{a:02d}_00_W{o:03d}_00_DEM/Copernicus_DSM_COG_30_S{a:02d}_00_W{o:03d}_00_DEM.tif'


def missing(e):
    return any(s in str(e) for s in ('404', 'does not exist', 'not recognized'))


def read(url, bands, shape):
    try:
        with rasterio.open('/vsicurl/' + url) as d:
            return d.read(bands, out_shape=shape, resampling=rasterio.enums.Resampling.average)
    except rasterio.errors.RasterioIOError as e:
        if missing(e):
            return None
        raise


def job(j):
    kind, lat, lon, n = j
    f = RAW / f'{kind}_{lat}_{lon}_{n}.npy'
    if f.exists():
        return 0
    try:
        if kind == 'dem':
            z = read(DEM.format(a=-lat, o=-lon), 1, (n, n))
            z = None if z is None else np.round(np.clip(z, -100, 7000) * 4).astype('i2')
        else:
            y = int(kind[2:])
            z = read(S2.format(y=y, v={2020: 100, 2021: 200}[y], a=-lat, o=-lon), [1, 2, 3], (3, n, n))
    except Exception as e:
        print('FAILED', j, str(e)[:90], flush=True)
        return 1
    # An empty file means open sea: the source has no cell there
    np.save(f.with_suffix('.part.npy'), np.zeros(0, 'i2') if z is None else z)
    f.with_suffix('.part.npy').rename(f)
    return 0


if __name__ == '__main__':
    ne = RAW / 'countries.geojson'
    if not ne.exists():
        urllib.request.urlretrieve(
            'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/v5.1.2/geojson/ne_10m_admin_0_countries.geojson',
            ne,
        )
    lo, hi = map(int, sys.argv[1:3]) if len(sys.argv) > 2 else (WIDE[1], WIDE[3])
    near = {
        (a, o)
        for t in tiles()
        for a in range(int(np.floor(t[1])), int(np.ceil(t[1] + TH)))
        for o in range(int(t[0]), int(t[0] + TW))
    }
    jobs = []
    for a in range(lo, hi):
        for o in range(WIDE[0], WIDE[2]):
            c = (a, o) in near
            jobs += [('dem', a, o, 1200 if c else 300), ('s22021', a, o, 1500 if c else 250)]
            if c:
                jobs.append(('s22020', a, o, 1500))
    print(len(tiles()), 'tiles,', len(near), 'near cells,', len(jobs), 'files')
    n = 0
    bad = 0
    with ThreadPoolExecutor(24) as p:
        for r in p.map(job, jobs):
            n += 1
            bad += r
            if n % 50 == 0:
                print(n, '/', len(jobs), flush=True)
    print('done, failed:', bad)
    sys.exit(bad > 0)
