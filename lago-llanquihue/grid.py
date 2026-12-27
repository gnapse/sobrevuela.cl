"""The grid of the flyover: UTM zone 18S, metres, with the origin at the summit of the Osorno. Boxes are x and y (north) of the corners."""

from pathlib import Path
import numpy as np

HERE = Path(__file__).parent
RAW = HERE / 'data/raw'
WORK = HERE / 'data/work'
WEB = HERE / 'data/web'
CRS = 32718
C = (710200, 5446600)  # origin: x east and z south of this point
MID = (-50000, -30000, 34000, 20000)  # lake Llanquihue, the Osorno, the Calbuco, lake Todos los Santos
FAR = (-160000, -140000, 160000, 140000)  # the horizon


def utm(lon, lat):
    from pyproj import Transformer

    x, y = Transformer.from_crs(4326, CRS, always_xy=True).transform(lon, lat)
    return np.asarray(x) - C[0], np.asarray(y) - C[1]


def lonlat(x, y):
    from pyproj import Transformer

    return Transformer.from_crs(CRS, 4326, always_xy=True).transform(np.asarray(x) + C[0], np.asarray(y) + C[1])
