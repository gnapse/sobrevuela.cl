"""The Valdivia grid: UTM zone 18S, metres, with a local origin in the middle of the city, by the plaza. Boxes are x and y (north) of the corners."""

from pathlib import Path
import numpy as np

HERE = Path(__file__).parent
RAW = HERE / 'data/raw'
WORK = HERE / 'data/work'
WEB = HERE / 'data/web'
CRS = 32718
C = (650000, 5591500)  # origin: x east and z south of this point
MID = (-24000, -17600, 14400, 20800)  # from the sea at Corral to the wetlands of the river Cruces
CITY = (-4736, -5632, 5504, 4608)  # the city, with Isla Teja, Las Ánimas and Collico
BAY = (-17024, -10112, -11904, -4992)  # Niebla, Corral and Isla Mancera
FAR = (-110000, -190000, 170000, 120000)  # the horizon, with the volcanoes: as far as Osorno and Calbuco


def utm(lon, lat):
    from pyproj import Transformer

    x, y = Transformer.from_crs(4326, CRS, always_xy=True).transform(lon, lat)
    return np.asarray(x) - C[0], np.asarray(y) - C[1]


def lonlat(x, y):
    from pyproj import Transformer

    return Transformer.from_crs(CRS, 4326, always_xy=True).transform(np.asarray(x) + C[0], np.asarray(y) + C[1])


def grid(box, r):
    from rasterio.transform import from_origin

    return from_origin(box[0] + C[0], box[3] + C[1], r, r), (round((box[3] - box[1]) / r), round((box[2] - box[0]) / r))
