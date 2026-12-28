"""The grid of the flyover: UTM zone 18S, metres, with the origin in the crater of the Villarrica. Boxes are x and y (north) of the corners."""

from pathlib import Path
import numpy as np

HERE = Path(__file__).parent
RAW = HERE / 'data/raw'
WORK = HERE / 'data/work'
WEB = HERE / 'data/web'
CRS = 32718
C = (763460, 5632090)  # origin: x east and z south of this point
MID = (-38000, -28000, 44000, 28000)  # from the river Toltén to the Lanín, and from Coñaripe to lake Caburgua
VILLA = (-27136, 13184, -22016, 18304)  # the town of Villarrica and the start of the river Toltén
PUCON = (-3840, 13056, 1280, 18176)  # Pucón, its beach and its peninsula
FAR = (-150000, -130000, 150000, 130000)  # the horizon
TOWNS = dict(villa=VILLA, pucon=PUCON)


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
