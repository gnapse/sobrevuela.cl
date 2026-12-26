"""How far every point is from the edge of the nearest street, as in santiago/prep_roads.py. Red: roadway. Green: pavement, or the edge of steps and paths. Negative inside. 2 m over BAY."""

from concurrent.futures import ProcessPoolExecutor
import numpy as np
from PIL import Image
from terrain import read, tab
from grid import *

RES = 2
LOW, SPAN = -6, 14
X0, Y0, X1, Y1 = BAY
WD = dict(
    motorway=15,
    trunk=14,
    primary=12,
    secondary=9.5,
    tertiary=7.5,
    residential=6,
    unclassified=6,
    living_street=5,
    unknown=4.5,
    service=4,
)


def segments():
    rows, G = read(f"select class,flags,ST_AsWKB(geom) from {tab('roads')} where subtype='road'")
    S = []
    for (c, f), g in zip(rows, G):
        if f and 'is_tunnel' in f:
            continue
        if c in WD:
            w = (WD[c] / 2, WD[c] / 2 + (1.6 if c not in ('motorway', 'service', 'unknown') else 0.4))
        else:
            w = (0, dict(steps=1.4, pedestrian=2.8, footway=1.0).get(c, 0.8))
        for p in getattr(g, 'geoms', [g]):
            a = np.asarray(p.segmentize(60).coords)[:, :2]
            S.append(np.column_stack([a[:-1], a[1:], np.full((len(a) - 1, 2), w)]))
    return np.concatenate(S)


def strip(a):
    S, r0, r1 = a
    n = (X1 - X0) // RES
    m = LOW + SPAN
    D = np.full((2, r1 - r0, n), m, 'f4')
    for x0, y0, x1, y1, h, k in S:
        r = max(h, k) + m
        i0, i1 = max(int((Y1 - max(y0, y1) - r) / RES), r0), min(int((Y1 - min(y0, y1) + r) / RES) + 1, r1)
        j0, j1 = max(int((min(x0, x1) - r - X0) / RES), 0), min(int((max(x0, x1) + r - X0) / RES) + 1, n)
        if i0 >= i1 or j0 >= j1:
            continue
        x = X0 + (np.arange(j0, j1, dtype='f4') + 0.5) * RES - x0
        y = (Y1 - (np.arange(i0, i1, dtype='f4') + 0.5) * RES - y0)[:, None]
        dx, dy = x1 - x0, y1 - y0
        t = np.clip((x * dx + y * dy) / (dx * dx + dy * dy + 1e-9), 0, 1)
        d = np.hypot(x - t * dx, y - t * dy)
        for c, w in enumerate((h, k)):
            if w:
                v = D[c, i0 - r0 : i1 - r0, j0:j1]
                np.minimum(v, d - w, out=v)
    return D


if __name__ == '__main__':
    S = segments()
    H = (Y1 - Y0) // RES
    e = np.linspace(0, H, 33).astype(int)
    lo, hi = np.minimum(S[:, 1], S[:, 3]) - 20, np.maximum(S[:, 1], S[:, 3]) + 20
    J = [(S[(hi > Y1 - b * RES) & (lo < Y1 - a * RES)], a, b) for a, b in zip(e, e[1:])]
    with ProcessPoolExecutor(6) as x:
        D = np.concatenate(list(x.map(strip, J)), axis=1)
    b = np.round((np.clip(D, LOW, LOW + SPAN) - LOW) / SPAN * 255).astype('u1')
    np.save(WORK / 'roads.npy', b)
    print(len(S), 'segments', b.shape)
