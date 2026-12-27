"""Images of 2 m of CBERS-4A, only the boxes of NEAR, from the copy of INPE's images on Amazon: 17 November 2025 for the valley and the observatories, 12 November 2025 for the coast.

cbers.py [NAME ...]: writes data/raw/cbers/NAME_BAND.npz. Band 0 is grey at 2 m, 1 to 4 are blue, green, red and near infrared at 8 m."""

import os, sys, time

os.environ.update(GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR', GDAL_HTTP_MAX_RETRY='4', GDAL_HTTP_TIMEOUT='60')
import rasterio, numpy as np
from rasterio.windows import from_bounds, Window
from concurrent.futures import ThreadPoolExecutor
from grid import *

AWS = 'https://brazil-eosats.s3.us-west-2.amazonaws.com/CBERS4A/WPM/{p}/151/CBERS_4A_WPM_{d}_{p}_151_L4/CBERS_4A_WPM_{d}_{p}_151_L4_BAND{b}.tif'
DAY = {k: ('20251112', 232) if k in ('costa', 'faro', 'cruz') else ('20251117', 231) for k in NEAR}
M = 300  # extra metres around


def one(j):
    k, b = j
    o = RAW / f'cbers/{k}_{b}.npz'
    if o.exists():
        return
    t = time.time()
    d, p = DAY[k]
    x0, y0, x1, y1 = NEAR[k]
    u = AWS.format(d=d, p=p, b=b)
    with rasterio.open(u) as s:
        assert s.crs.to_epsg() == CRS
        w = from_bounds(x0 + C[0] - M, y0 + C[1] - M, x1 + C[0] + M, y1 + C[1] + M, s.transform)
        w = w.round_offsets().round_lengths()
        T = s.window_transform(w)
        a = s.read(1, window=w, boundless=True, fill_value=0)
    np.savez(o, a=a, T=np.array(T)[:6])
    print(k, b, a.shape, 'empty', round((a == 0).mean(), 3), round(time.time() - t), 's', flush=True)


if __name__ == '__main__':
    (RAW / 'cbers').mkdir(exist_ok=True)
    with ThreadPoolExecutor(10) as e:
        list(e.map(one, [(k, b) for k in sys.argv[1:] or NEAR for b in range(5)]))
