"""The Concepción grid: UTM zone 18S, metres, with a local origin by the plaza de la Independencia. Boxes are x and y (north) of the corners."""

from pathlib import Path
import numpy as np

HERE = Path(__file__).parent
RAW = HERE / 'data/raw'
WORK = HERE / 'data/work'
WEB = HERE / 'data/web'
CRS = 32718
C = (673800, 5922600)  # origin: x east and z south of this point
MID = (-22400, -16000, 12800, 32000)  # from Lota's side of the coast to the tip of Tumbes and the bay
CITY = (-11520, -6400, 4480, 14720)  # the Biobío with its bridges, Concepción, San Pedro, Hualpén and Talcahuano
FAR = (-110000, -130000, 190000, 150000)  # the horizon, with the volcanoes of the Andes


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
