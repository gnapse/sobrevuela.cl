"""CBERS-4A images from INPE, cut to BAY. The server gives 0.25 MB/s for each connection, so the rows are read in strips, 4 at a time.

cbers.py 2023|2025 BAND ...: band 0 is grey at 2 m, 1 to 4 are blue, green, red and near infrared at 8 m."""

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
from fetch import CBERS, INPE

N = 4


def one(y, b):
    o = RAW / f'cbers/{y}_{b}.npz'
    if o.exists():
        return
    t0 = time.time()
    u = INPE + CBERS[y] + f'{b}.tif'
    with rasterio.open(u) as d:
        w = from_bounds(BAY[0] + C[0] - 200, BAY[1] + C[1] - 200, BAY[2] + C[0] + 200, BAY[3] + C[1] + 200, d.transform)
        w = w.round_offsets().round_lengths()
        T, crs = d.window_transform(w), d.crs.to_epsg()
    h, S = int(w.height), 24
    (RAW / 'cbers/part').mkdir(exist_ok=True)

    def strip(i):
        f = RAW / f'cbers/part/{y}_{b}_{i}.npy'
        if f.exists():
            return np.load(f)
        for k in range(6):
            try:
                with rasterio.open(u) as d:
                    a, e = h * i // S, h * (i + 1) // S
                    x = d.read(1, window=Window(w.col_off, w.row_off + a, w.width, e - a), boundless=True, fill_value=0)
                np.save(f, x)
                return x
            except Exception as ex:
                print(i, str(ex)[:90], flush=True)
                time.sleep(4)
        raise SystemExit('failed')

    with ThreadPoolExecutor(N) as e:
        a = np.concatenate(list(e.map(strip, range(S))))
    np.savez(o, a=a, T=np.array(T)[:6], crs=crs)
    print(y, b, a.shape, crs, 'empty', round((a == 0).mean(), 3), round(time.time() - t0), 's', flush=True)


if __name__ == '__main__':
    for b in sys.argv[2:]:
        one(sys.argv[1], int(b))
