"""CBERS-4A images from INPE of 11 March 2026, the clearest day found over the whole coast. The files are not tiled and the server gives about 0.25 MB/s for each connection, so the rows are read in strips, 4 at a time.

cbers.py ZONE BAND ...: band 0 is grey at 2 m, 3 is red at 8 m, to place the image over Sentinel-2."""

import os, sys, time

os.environ.update(
    GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR',
    GDAL_HTTP_MAX_RETRY='8',
    GDAL_HTTP_RETRY_DELAY='3',
    GDAL_HTTP_TIMEOUT='120',
    CPL_VSIL_CURL_CHUNK_SIZE='1048576',
    CPL_VSIL_CURL_CACHE_SIZE='268435456',
)
import rasterio, numpy as np
from rasterio.windows import from_bounds, Window
from concurrent.futures import ThreadPoolExecutor
from grid import *

U = 'https://data.inpe.br/bdc/data/CB4A-WPM-L4-DN/2026_03/CBERS_4A_WPM_RAW_2026_03_11.14_25_53_ETC2/233_{p}_0/4_BC_UTM_WGS84/CBERS_4A_WPM_20260311_233_{p}_L4_BAND{b}.tif'
# UTM boxes: west, south, east, north. Two scenes of the same pass
ZONES = dict(sur=(143, (334000, 7370000, 368000, 7404000)), mejillones=(142, (347500, 7442000, 355000, 7447500)))


def one(zone, b):
    o = RAW / f'cbers/{zone}_{b}.npz'
    if o.exists():
        return
    t0 = time.time()
    p, box = ZONES[zone]
    u = U.format(p=p, b=b)
    with rasterio.open(u) as d:
        w = from_bounds(*box, d.transform).round_offsets().round_lengths()
        T, crs = d.window_transform(w), d.crs.to_epsg()
    h, S = int(w.height), max(4, round(int(w.height) / 354))
    (RAW / 'cbers/part').mkdir(exist_ok=True, parents=True)

    def strip(i):
        f = RAW / f'cbers/part/{zone}_{b}_{i}.npy'
        if f.exists():
            return np.load(f)
        for k in range(8):
            try:
                with rasterio.open(u) as d:
                    a, e = h * i // S, h * (i + 1) // S
                    x = d.read(1, window=Window(w.col_off, w.row_off + a, w.width, e - a), boundless=True, fill_value=0)
                np.save(f, x)
                return x
            except Exception as ex:
                print(i, str(ex)[:90], flush=True)
                time.sleep(4 + 6 * k)
        raise SystemExit('failed')

    with ThreadPoolExecutor(4) as e:
        a = np.concatenate(list(e.map(strip, range(S))))
    np.savez(o, a=a, T=np.array(T)[:6], crs=crs)
    print(zone, b, a.shape, crs, 'empty', round((a == 0).mean(), 3), round(time.time() - t0), 's', flush=True)


if __name__ == '__main__':
    for b in sys.argv[2:]:
        one(sys.argv[1], int(b))
