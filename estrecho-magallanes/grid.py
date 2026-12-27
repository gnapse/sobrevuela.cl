"""The grid of the Strait of Magellan: metres on a transverse Mercator of its own, centred on the strait, because it crosses UTM zones 18 and 19. Boxes are x and y (north) of the corners."""

from pathlib import Path
import numpy as np

HERE = Path(__file__).parent
RAW = HERE / 'data/raw'
WORK = HERE / 'data/work'
WEB = HERE / 'data/web'
CRS = '+proj=tmerc +lat_0=-53.4 +lon_0=-71.5 +k=1 +datum=WGS84 +units=m'
MID = (-232000, -152000, 224000, 136000)  # from Cabo Pilar to Punta Dungeness, and south to the Cordillera Darwin
FAR = (-430000, -330000, 430000, 330000)  # the horizon
# Boxes with a finer image and finer heights
NEAR = dict(
    sur=(-35000, -150000, 64000, -30000),  # Cabo Froward, Isla Clarence, Isla Dawson and Monte Sarmiento
    arenas=(22000, 10000, 52000, 46000),  # Punta Arenas and its airport
    oeste=(-125000, -66000, -35000, 84000),  # Isla Santa Inés, Paso Largo and Gran Campo Nevado
)
JOB = dict(mid=(MID, 40), **{k: (b, 10 if k == 'arenas' else 20) for k, b in NEAR.items()})  # box, metres per pixel


def utm(lon, lat):
    from pyproj import Transformer

    x, y = Transformer.from_crs(4326, CRS, always_xy=True).transform(lon, lat)
    return np.asarray(x), np.asarray(y)


def lonlat(x, y):
    from pyproj import Transformer

    return Transformer.from_crs(CRS, 4326, always_xy=True).transform(np.asarray(x), np.asarray(y))
