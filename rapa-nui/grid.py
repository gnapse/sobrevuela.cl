"""The island grid: UTM zone 12S, metres, with a local origin in the middle of the island."""

from pathlib import Path
import numpy as np

HERE = Path(__file__).parent
RAW = HERE / 'data/raw'
WORK = HERE / 'data/work'
WEB = HERE / 'data/web'
CRS = 32712
C = (664000, 6999000)  # origin: x east and z south of this point
X0, Y0, X1, Y1 = 651200, 6988800, 677600, 7008600  # the area the page draws in detail, 26.4 x 19.8 km


def shape(r):
    return (Y1 - Y0) // r if isinstance(r, int) else round((Y1 - Y0) / r), (X1 - X0) // r if isinstance(
        r, int
    ) else round((X1 - X0) / r)


def tf(r):
    from rasterio.transform import from_origin

    return from_origin(X0, Y1, r, r)


def utm(lon, lat):
    from pyproj import Transformer

    x, y = Transformer.from_crs(4326, CRS, always_xy=True).transform(lon, lat)
    return np.asarray(x) - C[0], np.asarray(y) - C[1]
