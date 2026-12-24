"""How far every point of the city is from the edge of the nearest street: the page draws sharp streets and pavements from it, at any distance.
Red: from the edge of the roadway. Green: from the outer edge of the pavement, or of a path. Negative inside. A pixel is 2 m."""

import json
from concurrent.futures import ProcessPoolExecutor
import numpy as np, shapely as sh
from PIL import Image

C = (350602, 6301337)
X0, X1, Y0, Y1 = -13500, 10500, -14000, 6500
RES = 2
LOW, SPAN = -6, 14  # metres: the byte 0, and from 0 to 255
WALK = 2.5
# Widths by class, estimated: the map has only centre lines
WD = {
    'motorway': 15,
    'trunk': 14,
    'primary': 13,
    'secondary': 11,
    'tertiary': 9.5,
    'residential': 7.5,
    'unclassified': 7.5,
    'living_street': 6,
    'unknown': 5,
    'service': 4.5,
    'pedestrian': 5,
}
NARROW = -2.8  # streets under 11 m never go below this, so that the page can tell which ones have lanes


def segments():
    """x0, y0, x1, y1, half width of the roadway (or 0) and of the roadway with its pavements (or 0)."""
    import duckdb
    from pyproj import Transformer
    from park import park

    T = Transformer.from_crs(4326, 32719, always_xy=True).transform
    q = duckdb.connect()
    q.execute('load spatial')
    rows = q.execute("select class,flags,ST_AsWKB(geom) from 'data/overture/roads.parquet'").fetchall()
    geo = sh.transform(
        sh.from_wkb([bytes(r[2]) for r in rows]), lambda c: np.column_stack(T(c[:, 0], c[:, 1])) - np.array(C)
    )
    PK = park()
    S = []
    for (c, f, _), g in zip(rows, geo):
        if c in ('footway', 'path', 'cycleway', 'track'):
            if not PK.intersects(g):
                continue
            g, w = g.intersection(PK), (0, 1.5)
        elif c not in WD or (f and 'is_tunnel' in f):
            continue
        elif c == 'pedestrian':
            w = (0, WD[c] / 2)
        else:
            w = (WD[c] / 2, 0 if c in ('service', 'motorway') else WD[c] / 2 + WALK)
        for p in getattr(g, 'geoms', [g]):
            if p.geom_type == 'LineString':
                a = np.asarray(p.segmentize(60).coords)[:, :2]
                S.append(np.column_stack([a[:-1], a[1:], np.full((len(a) - 1, 2), w)]))
    return np.concatenate(S)


def strip(a):
    """The rows from r0 to r1."""
    S, r0, r1 = a
    n = (X1 - X0) // RES
    D = np.full((2, r1 - r0, n), LOW + SPAN, 'f4')
    m = LOW + SPAN
    for x0, y0, x1, y1, h, k in S:
        r = max(h, k) + m
        i0 = max(int((Y1 - max(y0, y1) - r) / RES), r0)
        i1 = min(int((Y1 - min(y0, y1) + r) / RES) + 1, r1)
        j0 = max(int((min(x0, x1) - r - X0) / RES), 0)
        j1 = min(int((max(x0, x1) + r - X0) / RES) + 1, n)
        if i0 >= i1 or j0 >= j1:
            continue
        x = X0 + (np.arange(j0, j1, dtype='f4') + 0.5) * RES - x0
        y = (Y1 - (np.arange(i0, i1, dtype='f4') + 0.5) * RES - y0)[:, None]
        dx, dy = x1 - x0, y1 - y0
        t = np.clip((x * dx + y * dy) / (dx * dx + dy * dy + 1e-9), 0, 1)
        d = np.hypot(x - t * dx, y - t * dy)
        if h:
            v = D[0, i0 - r0 : i1 - r0, j0:j1]
            np.minimum(v, d - h if h >= 5.5 else np.maximum(d - h, NARROW), out=v)
        if k:
            v = D[1, i0 - r0 : i1 - r0, j0:j1]
            np.minimum(v, d - k, out=v)
    return D


def byte(d):
    return np.round((np.clip(d, LOW, LOW + SPAN) - LOW) / SPAN * 255).astype('u1')


def main():
    S = segments()
    H = (Y1 - Y0) // RES
    e = np.linspace(0, H, 41).astype(int)
    lo, hi = np.minimum(S[:, 1], S[:, 3]) - 20, np.maximum(S[:, 1], S[:, 3]) + 20
    jobs = [(S[(hi > Y1 - b * RES) & (lo < Y1 - a * RES)], a, b) for a, b in zip(e, e[1:])]
    with ProcessPoolExecutor(8) as x:
        D = np.concatenate(list(x.map(strip, jobs)), axis=1)
    for name, d in (('roads', D), ('roads-m', D.reshape(2, H // 2, 2, -1, 2).mean((2, 4)))):
        z = np.zeros((*d.shape[1:], 3), 'u1')
        z[..., 0], z[..., 1] = byte(d[0]), byte(d[1])
        z[..., 2] = z[..., 0]
        Image.fromarray(z).save(f'data/scene/{name}.png', compress_level=1)
    print(len(S), 'segments', D.shape)


if __name__ == '__main__':
    main()
