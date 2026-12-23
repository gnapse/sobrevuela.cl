"""The map grid that all scripts share. Degrees, west and south negative."""

import json, functools
from pathlib import Path

WIDE = (-80, -59, -58, -14)  # west, south, east, north of the coarse layer
TW, TH = 2, 1.5  # width and height of one fine tile
N = 2048  # pixels per side of one fine tile, 81 m north to south
TOP = -17  # north edge of the first row


@functools.cache
def chile():
    from shapely.geometry import shape, box

    f = json.loads((Path(__file__).parent / 'data/raw/countries.geojson').read_text())['features']
    return shape(next(x for x in f if x['properties']['ADM0_A3'] == 'CHL')['geometry']).intersection(
        box(-76.5, -56.5, -66, -17)
    )


@functools.cache
def tiles():
    """South-west corners of the fine tiles: mainland Chile, 25 km around it, and about 90 km more to the east, which the flight looks at"""
    from shapely.geometry import box
    from shapely.affinity import translate

    c = chile().buffer(0.25).union(translate(chile(), 1.2))
    out = []
    for r in range(27):
        s = TOP - (r + 1) * TH
        out += [(w, s) for w in range(-78, -62, TW) if box(w, s, w + TW, s + TH).intersects(c)]
    return out
