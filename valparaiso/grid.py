"""The Valparaíso grid: UTM zone 19S, metres, with a local origin in the middle of the bay. Boxes are x and y (north) of the corners."""

from pathlib import Path
import numpy as np

HERE = Path(__file__).parent
RAW = HERE / 'data/raw'
WORK = HERE / 'data/work'
WEB = HERE / 'data/web'
CRS = 32719
C = (258000, 6342500)  # origin: x east and z south of this point
BAY = (
    -9600,
    -10240,
    14080,
    12800,
)  # from Playa Ancha to the river Aconcagua, and inland to the edge of Quilpué: the drawn city
FAR = (-90000, -110000, 190000, 110000)  # the horizon, with the Andes
VAL = (-4400, -2400, -2352, -352)  # sample: cerros Alegre and Concepción, the flat part and the port
VIN = (2000, 600, 4048, 2648)  # sample: the shore of Viña


def utm(lon, lat):
    from pyproj import Transformer

    x, y = Transformer.from_crs(4326, CRS, always_xy=True).transform(lon, lat)
    return np.asarray(x) - C[0], np.asarray(y) - C[1]


def grid(box, r):
    from rasterio.transform import from_origin

    return from_origin(box[0] + C[0], box[3] + C[1], r, r), (round((box[3] - box[1]) / r), round((box[2] - box[0]) / r))
