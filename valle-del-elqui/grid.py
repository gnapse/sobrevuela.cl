"""The grid of the Elqui valley: UTM zone 19S, metres, with a local origin near the Puclaro dam. Boxes are x and y (north) of the corners."""

from pathlib import Path
import numpy as np

HERE = Path(__file__).parent
RAW = HERE / 'data/raw'
WORK = HERE / 'data/work'
WEB = HERE / 'data/web'
CRS = 32719
C = (320000, 6672000)  # origin: x east and z south of this point
MID = (-58000, -26000, 50000, 27000)  # from the sea to the mountains over Pisco Elqui, with Tololo and Pachón
FAR = (-150000, -140000, 170000, 140000)  # the horizon
# Boxes with an image of 2 m, or of 4 m, and finer heights
NEAR = dict(
    puclaro=(-2000, 5400, 4000, 9400),
    pachon=(9800, -21200, 14800, -17200),
    tololo=(4600, -12400, 7800, -9400),
    vicuna=(12000, 2200, 18400, 6800),
    pisco=(34000, -8000, 38000, 0),
    mamalluca=(16000, 8000, 19000, 10600),
    costa=(-50000, 4000, -34000, 21000),  # La Serena and Coquimbo, at 4 m
    # Right around the models, at 0.5 m: see close.py
    rubin=(11440, -19500, 12040, -18900),
    gemini=(12700, -18950, 13400, -18250),
    cumbre=(5800, -11200, 6400, -10600),
    faro=(-40088, 17006, -39088, 18006),
    cruz=(-47050, 11700, -46050, 12700),
    cupulas=(17130, 8900, 17730, 9500),  # the observatory of Mamalluca
)


def utm(lon, lat):
    from pyproj import Transformer

    x, y = Transformer.from_crs(4326, CRS, always_xy=True).transform(lon, lat)
    return np.asarray(x) - C[0], np.asarray(y) - C[1]


def lonlat(x, y):
    from pyproj import Transformer

    return Transformer.from_crs(CRS, 4326, always_xy=True).transform(np.asarray(x) + C[0], np.asarray(y) + C[1])
