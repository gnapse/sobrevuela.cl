"""The grid of Chiloé: UTM zone 18S, metres. The origin is the church of San Francisco of Castro. Boxes are x and y (north) of the corners."""

from pathlib import Path
import numpy as np

HERE = Path(__file__).parent
RAW = HERE / 'data/raw'
WORK = HERE / 'data/work'
WEB = HERE / 'data/web'
CRS = 32718
C = (601540, 5296020)  # origin: x east and z south of this point, close to the church
BOX = (-1700, -1500, 1500, 1500)  # Castro, in detail
AROUND = (-9000, -9000, 9000, 9000)  # the image and the heights Castro is made from
MID = (-14000, -24000, 36000, 22000)  # the middle of the island, its channels and islands
FAR = (-90000, -130000, 170000, 170000)  # the horizon, with the volcanoes of the mainland


def utm(lon, lat):
    from pyproj import Transformer

    x, y = Transformer.from_crs(4326, CRS, always_xy=True).transform(lon, lat)
    return np.asarray(x) - C[0], np.asarray(y) - C[1]


def grid(box, r):
    from rasterio.transform import from_origin

    return from_origin(box[0] + C[0], box[3] + C[1], r, r), (round((box[3] - box[1]) / r), round((box[2] - box[0]) / r))
