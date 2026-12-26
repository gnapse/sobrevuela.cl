"""The San Pedro de Atacama grid: UTM zone 19S, metres, with a local origin between the Valle de la Luna and the town."""

from pathlib import Path
import numpy as np

HERE = Path(__file__).parent
RAW = HERE / 'data/raw'
WORK = HERE / 'data/work'
WEB = HERE / 'data/web'
CRS = 32719
C = (576000, 7465000)  # origin: x east and z south of this point
SPOT = (-4863, 1776, -3801, 3108)  # the Anfiteatro and the Duna Mayor: x and z of the corners, z to the south
FINE = 1.5  # metres between its points


def utm(lon, lat):
    from pyproj import Transformer

    x, y = Transformer.from_crs(4326, CRS, always_xy=True).transform(lon, lat)
    return np.asarray(x) - C[0], np.asarray(y) - C[1]
