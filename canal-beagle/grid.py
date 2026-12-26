"""The Canal Beagle grid: UTM zone 19S, metres, with a local origin south of Navarino. Boxes are x and y (north) of the corners."""

from pathlib import Path
import numpy as np

HERE = Path(__file__).parent
RAW = HERE / 'data/raw'
WORK = HERE / 'data/work'
WEB = HERE / 'data/web'
CRS = 32719
C = (540000, 3880000)  # origin: x east and z south of this point
MID = (-108000, -98000, 96000, 84000)  # from the Cordillera Darwin to the islands east of Navarino, and Cabo de Hornos
TOWN = (45600, 29200, 51600, 34000)  # Puerto Williams, the hotel and the aerodrome, inside navarino
FAR = (-200000, -190000, 200000, 180000)  # the horizon
# Boxes with finer heights (30 m between points)
NEAR = dict(
    darwin=(-90000, 26000, -22000, 82000),  # the glaciers, from Marinelli to Yendegaia
    navarino=(34000, 8000, 60000, 38000),  # Puerto Williams and the Dientes
    hornos=(54000, -96000, 84000, -72000),
)


def utm(lon, lat):
    from pyproj import Transformer

    x, y = Transformer.from_crs(4326, CRS, always_xy=True).transform(lon, lat)
    return np.asarray(x) - C[0], np.asarray(y) - C[1]


def lonlat(x, y):
    from pyproj import Transformer

    return Transformer.from_crs(CRS, 4326, always_xy=True).transform(np.asarray(x) + C[0], np.asarray(y) + C[1])
