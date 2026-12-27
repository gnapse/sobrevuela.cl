"""Ground colour from Sentinel-2 of 15 March 2018, a day without clouds from the sea to the Andes. Writes c_mid.npy (red, green, blue, near infrared) at 10 m to data/work."""

import json, os, time

os.environ.update(GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR', GDAL_HTTP_MAX_RETRY='4', GDAL_HTTP_TIMEOUT='60')
import rasterio, numpy as np
from rasterio.windows import from_bounds
from concurrent.futures import ThreadPoolExecutor
from grid import *

R = 10


def main():
    t = time.time()
    H, W = (MID[3] - MID[1]) // R, (MID[2] - MID[0]) // R
    (RAW / 's2').mkdir(exist_ok=True)
    out = np.zeros((4, H, W), 'f4')
    F = [f for f in json.loads((RAW / 's2.json').read_text())['features'] if f['id'].split('_')[1][4:] in ('BG', 'CG')]
    N = 8

    def one(j):
        f, i, k = j
        with rasterio.open(f['assets'][('red', 'green', 'blue', 'nir')[i]]['href']) as s:
            y1 = MID[3] - (MID[3] - MID[1]) * k // N
            y0 = MID[3] - (MID[3] - MID[1]) * (k + 1) // N
            w = from_bounds(MID[0] + C[0], y0 + C[1], MID[2] + C[0], y1 + C[1], s.transform)
            return i, k, s.read(1, window=w.round_offsets().round_lengths(), boundless=True, fill_value=0)

    def keep(j):
        f, i, k = j
        o = RAW / f"s2/{f['id'].split('_')[1]}_{i}_{k}.npy"
        if not o.exists():
            np.save(o, one(j)[2])
            print(o.name, round(time.time() - t), 's', flush=True)
        return i, k, np.load(o)

    with ThreadPoolExecutor(12) as e:
        for i, k, a in e.map(keep, [(f, i, k) for f in F for i in range(4) for k in range(N)]):
            q = out[i, H * k // N : H * k // N + a.shape[0]]
            q[:] = np.where(q > 0, q, a)
    print('empty', round(float((out[0] == 0).mean()), 4))
    np.save(WORK / 'c_mid.npy', np.where(out > 0, out * 1e-4 - 0.1, 0).astype('f2'))
    print(out.shape, round(time.time() - t), 's')


if __name__ == '__main__':
    main()
