"""CBERS-4A WPM from INPE. Panchromatic crop of Iquique, 6 March 2026."""

import os, time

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
from pathlib import Path

RAW = Path("data/raw")
U = 'https://data.inpe.br/bdc/data/CB4A-WPM-L4-DN/2026_03/CBERS_4A_WPM_RAW_2026_03_06.14_29_12_ETC2/234_138_0/4_BC_UTM_WGS84/CBERS_4A_WPM_20260306_234_138_L4_BAND0.tif'
BOX = (378100, 7756900, 382800, 7766700)


def one(name, box):
    o = RAW / f'cbers/{name}.npz'
    if o.exists():
        return
    t0 = time.time()
    u = U
    with rasterio.open(u) as d:
        w = from_bounds(*box, d.transform).round_offsets().round_lengths()
        T, crs = d.window_transform(w), d.crs.to_epsg()
    h, S = int(w.height), max(4, round(int(w.height) / 354))
    (RAW / 'cbers/part').mkdir(exist_ok=True, parents=True)

    def strip(i):
        f = RAW / f'cbers/part/{name}_{i}.npy'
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
    print(a.shape, crs, 'empty', round((a == 0).mean(), 3), round(time.time() - t0), 's', flush=True)


if __name__ == "__main__":
    one("city", BOX)
    one("pampa", (383400, 7754000, 388400, 7762000))
