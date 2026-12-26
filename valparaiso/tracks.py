"""The slope under the funiculars, which the satellite heights make too gentle. Writes data/work/z_val_t.npy."""

import numpy as np
from scipy import ndimage as nd
from terrain import read, tab
from grid import *

# Metres from the lower to the upper station, from their length and slope in Wikipedia in Spanish
RISE = {'Ascensor Concepción': 42, 'Ascensor el Peral': 39, 'Ascensor Reina Victoria': 31}


def funiculars():
    r, g = read(f"select name,ST_AsWKB(geom) from {tab('roads')} where class='funicular'")
    z = np.load(WORK / 'z_val.npy')
    L = []
    for (n,), q in zip(r, g):
        c = np.array([q.coords[0][:2], q.coords[-1][:2]])
        if not (
            (c[:, 0] > VAL[0] + 40) & (c[:, 0] < VAL[2] - 40) & (c[:, 1] > VAL[1] + 40) & (c[:, 1] < VAL[3] - 40)
        ).all():
            continue
        h = [
            float(nd.map_coordinates(z, [[(VAL[3] - y) / 4 - 0.5], [(x - VAL[0]) / 4 - 0.5]], order=1)[0]) for x, y in c
        ]
        if h[0] > h[1]:
            c, h = c[::-1], h[::-1]
        if n in RISE:
            h[0] = max(5.5, h[1] - RISE[n])
        L.append(dict(name=n, a=[*c[0].round(1).tolist(), round(h[0], 1)], b=[*c[1].round(1).tolist(), round(h[1], 1)]))
    return L


if __name__ == '__main__':
    z = np.load(WORK / 'z_val.npy')
    X, Y = np.meshgrid(VAL[0] + (np.arange(z.shape[1]) + 0.5) * 4, VAL[3] - (np.arange(z.shape[0]) + 0.5) * 4)
    for f in funiculars():
        print(f)
        a, b = np.array(f['a']), np.array(f['b'])
        d = b[:2] - a[:2]
        l = np.hypot(*d)
        t = ((X - a[0]) * d[0] + (Y - a[1]) * d[1]) / l**2
        off = np.abs((X - a[0]) * d[1] - (Y - a[1]) * d[0]) / l
        out = np.hypot(off, np.maximum(0, -t) * l)
        h = a[2] + (b[2] - a[2]) * t.clip(0, 1) - 1.2
        # an open cut: its sides rise with the distance
        z = np.where(t < 1, np.minimum(z, h + np.maximum(0, out - 6) * 0.8), z)
        k = np.clip((9 - off) / 5, 0, 1) * (t > 0) * (t < 1)
        z = np.maximum(z, h * k + z * (1 - k))
    np.save(WORK / 'z_val_t.npy', z.astype('f4'))
