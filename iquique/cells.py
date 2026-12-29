"""Google Open Buildings 2.5D, 30 June 2023. Iquique and Alto Hospicio."""

import os

os.environ.update(GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR', GDAL_HTTP_MAX_RETRY='4')
import numpy as np, rasterio

from rasterio.enums import Resampling
from pathlib import Path

RAW = Path("data/raw")
C = (380000, 7762000)
CRS = 32719
CITY = (-1700, -9500, 8700, 4800)

# Open Buildings S2 cell 91524 covers the entire study. Only four files
# of the June 2023 release intersect this UTM crop.
O = 'https://storage.googleapis.com/open-buildings-temporal-data/v1/geotiffs/91524_2023_06_30/'
TILES = ['H4NnklpMg64', 'h9jIoDAZiJo', 'r-hPCTMTJEs', 'tkstf3-iW-g']


def read(name, BX, R=2):
    x0, y0, x1, y1 = BX[0] + C[0], BX[1] + C[1], BX[2] + C[0], BX[3] + C[1]
    A = np.zeros((2, round((y1 - y0) / R), round((x1 - x0) / R)), 'f4')
    for tile in TILES:
        n = 'tile_' + tile + '.tif'
        with rasterio.open(O + n) as src:
            assert src.crs.to_epsg() == CRS
            b = src.bounds
        l, lo, r, t = max(b[0], x0), max(b[1], y0), min(b[2], x1), min(b[3], y1)
        l, r = x0 + np.ceil((l - x0) / R) * R, x0 + np.floor((r - x0) / R) * R
        lo, t = y1 - np.floor((y1 - lo) / R) * R, y1 - np.ceil((y1 - t) / R) * R
        if r <= l or t <= lo:
            continue
        with rasterio.open(O + n) as s:
            a = s.read(
                [2, 3],
                window=rasterio.windows.from_bounds(l, lo, r, t, s.transform),
                out_shape=(2, round((t - lo) / R), round((r - l) / R)),
                resampling=Resampling.average,
            )
        y, x = round((y1 - t) / R), round((l - x0) / R)
        w = A[:, y : y + a.shape[1], x : x + a.shape[2]]
        np.maximum(w, np.nan_to_num(a), out=w)
    np.save(RAW / f'ob/{name}.npy', A)
    print(name, A.shape, np.percentile(A[0][A[1] > 0.4], [5, 50, 95, 99.9]).round(1))


if __name__ == '__main__':
    (RAW / "ob").mkdir(exist_ok=True, parents=True)
    if not (RAW / 'ob/south.npy').exists():
        read("south", CITY)
