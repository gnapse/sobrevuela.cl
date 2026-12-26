"""The San Pedro de Atacama grid: UTM zone 19S, metres, with a local origin between the Valle de la Luna and the town. Boxes are x and y (north) of the corners."""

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
SALT = (-9000, -6496, 7008, 8504)  # the salt range and the town
MID = (-14000, -55000, 66000, 23000)  # from the salt range to the Láscar
FAR = (-120000, -150000, 120000, 110000)  # the horizon
# Places too far from the rest: heights of their own
AWAY = dict(tatio=(14000, 52000, 36000, 76000), miscanti=(38000, -104000, 60000, -80000))
# Images that load when somebody goes there: box, metres of a pixel, image of CBERS-4A
PLACES = dict(
    lagunas=((-3000, -27000, 8000, -13000), 4, '20260828_230_142'),
    chaxa=((5000, -49000, 13000, -41000), 3, '20260828_230_142'),
    toconao=((23000, -33000, 28400, -27600), 3, '20260527_230_142'),
    licancabur=((35000, 6000, 41999, 12999), 3, '20260527_230_142'),
    lascar=((49500, -53500, 57000, -46000), 3, '20250419_230_142'),
    alma=((48500, -14500, 54500, -8500), 2, '20251027_229_142'),
    tatio=((22000, 60000, 29500, 67500), 3, '20261129_230_141'),
    miscanti=((44000, -98000, 54000, -86000), 4, '20261204_229_143'),
)


def utm(lon, lat):
    from pyproj import Transformer

    x, y = Transformer.from_crs(4326, CRS, always_xy=True).transform(lon, lat)
    return np.asarray(x) - C[0], np.asarray(y) - C[1]


def lonlat(x, y):
    from pyproj import Transformer

    return Transformer.from_crs(CRS, 4326, always_xy=True).transform(np.asarray(x) + C[0], np.asarray(y) + C[1])
