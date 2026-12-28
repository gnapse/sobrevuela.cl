"""The Antofagasta grid: UTM zone 19S, metres, with a local origin by the plaza Colón. Boxes are x and y (north) of the corners."""

from pathlib import Path
import numpy as np

HERE = Path(__file__).parent
RAW = HERE / 'data/raw'
WORK = HERE / 'data/work'
WEB = HERE / 'data/web'
CRS = 32719
C = (357500, 7384250)  # origin: x east and z south of this point
MID = (
    -26624,
    -15360,
    9216,
    72704,
)  # from Caleta Coloso to Punta Angamos, with the whole peninsula and 3 km of sea to its west, where the image meets the horizon
CITY = (-4352, -8960, 3840, 17664)  # the city, from its south end to La Portada
MEJILLONES = (-9216, 58368, -3072, 62464)  # the town and the port of Mejillones
FAR = (-90000, -110000, 150000, 150000)  # the horizon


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
