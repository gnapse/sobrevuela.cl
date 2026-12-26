"""Downloads the salt range from CBERS-4A, the grey image at 2 m, cut to BOX, from the copy of INPE's images on Amazon.

pan.py DATE_PATH ...: such as 20260522_231."""

import os, sys, time

os.environ.update(GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR', GDAL_HTTP_MAX_RETRY='4', GDAL_HTTP_TIMEOUT='60')
import rasterio, numpy as np
from rasterio.windows import from_bounds
from concurrent.futures import ThreadPoolExecutor
from grid import *

BOX = (-10000, -7504, 9000, 9496)
URL = 'https://brazil-eosats.s3.us-west-2.amazonaws.com/CBERS4A/WPM/{p}/142/CBERS_4A_WPM_{k}_142_L4/CBERS_4A_WPM_{k}_142_L4_BAND0'


def one(k):
    o = RAW / f'cbers/{k}_BAND0.npy'
    if o.exists():
        return
    t = time.time()
    u = URL.format(k=k, p=k[-3:])
    N = 6  # strips, read at the same time

    def strip(i):
        with rasterio.open(u + '.tif') as d:
            w = from_bounds(BOX[0] + C[0], BOX[1] + C[1], BOX[2] + C[0], BOX[3] + C[1], d.transform)
            w = w.round_offsets().round_lengths()
            h = int(w.height)
            a, b = h * i // N, h * (i + 1) // N
            q = rasterio.windows.Window(w.col_off, w.row_off + a, w.width, b - a)
            return d.read(1, window=q, boundless=True, fill_value=0)

    with ThreadPoolExecutor(N) as e:
        a = np.concatenate(list(e.map(strip, range(N))))
    np.save(o, a)
    print(k, a.shape, 'empty', round((a == 0).mean(), 3), round(time.time() - t), 's', flush=True)


if __name__ == '__main__':
    (RAW / 'cbers').mkdir(exist_ok=True)
    for k in sys.argv[1:]:
        one(k)
