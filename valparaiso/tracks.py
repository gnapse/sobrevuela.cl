"""The slope under the funiculars, which the satellite heights make too gentle, and level ground under the stadiums. Writes data/work/z_val_t.npy and z_bay_t.npy."""

import numpy as np, shapely
from scipy import ndimage as nd
from terrain import read, tab
from grid import *

# Metres from the lower to the upper station, from their length and slope in Wikipedia in Spanish
RISE = {'Ascensor Concepción': 42, 'Ascensor el Peral': 39, 'Ascensor Reina Victoria': 31}
# National monuments whose line is in OpenStreetMap without the class of a funicular. Several are closed
MORE = ['Artillería', 'Villaseca', 'Florida', 'Mariposa', 'Monjas', 'Larraín', 'Lecheros']
# Outlines, by the start of their id: where the ground is level inside
PADS = {'playaancha': 'bf938798', 'sausalito': '1b7a6853'}


def on(z, box, r, x, y):
    return float(nd.map_coordinates(z, [[(box[3] - y) / r - 0.5], [(x - box[0]) / r - 0.5]], order=1)[0])


def funiculars():
    names = ','.join(f"'Ascensor {n}'" for n in MORE)
    r, g = read(
        f"select name,ST_AsWKB(geom) from {tab('roads')} where class='funicular' or (name in ({names}) and class='unknown')"
    )
    z = {k: np.load(WORK / f'z_{k}.npy') for k in ('val', 'bay')}
    L, seen = [], set()
    for (n,), q in zip(r, g):
        if (n and 'Condominium' in n) or (n and n in seen):
            continue
        seen.add(n)
        c = np.array([q.coords[0][:2], q.coords[-1][:2]])
        k = (
            'val'
            if (
                (c[:, 0] > VAL[0] + 40) & (c[:, 0] < VAL[2] - 40) & (c[:, 1] > VAL[1] + 40) & (c[:, 1] < VAL[3] - 40)
            ).all()
            else 'bay'
        )
        h = [on(z[k], *((VAL, 4) if k == 'val' else (BAY, 8)), *p) for p in c]
        if h[0] > h[1]:
            c, h = c[::-1], h[::-1]
        if n in RISE:
            h[0] = max(5.5, h[1] - RISE[n])
        L.append(
            dict(name=n, a=[*c[0].round(1).tolist(), round(h[0], 1)], b=[*c[1].round(1).tolist(), round(h[1], 1)], k=k)
        )
    return L


def quinta():
    """Height of the stage of the Quinta Vergara, and how high the ground can be under its seats at a point. The bowl is in pieces.js."""
    y = round(on(np.load(WORK / 'z_bay.npy'), BAY, 8, 3600, 26), 1)

    def top(X, Y):
        r = np.hypot(X - 3608, Y - 26)
        d = np.maximum(0, np.hypot(X - 3627, Y - 26) - 60)
        return y + np.interp(r, [0, 10, 38, 39, 72], [-1.5, -1.5, 5, 8, 22]) + d * 0.9

    return y, top


def outline(i):
    _, g = read(f"select ST_AsWKB(geom) from {tab('b')} where id like '{i}%'")
    return g[0]


def mesh(box, r, s):
    return np.meshgrid(box[0] + (np.arange(s[1]) + 0.5) * r, box[3] - (np.arange(s[0]) + 0.5) * r)


if __name__ == '__main__':
    F = funiculars()
    for f in F:
        print(f)
    for k, box, r in (('val', VAL, 4), ('bay', BAY, 8)):
        z = np.load(WORK / f'z_{k}.npy')
        X, Y = mesh(box, r, z.shape)
        for f in F:
            if f['k'] != k:
                continue
            a, b = np.array(f['a']), np.array(f['b'])
            i0, i1 = sorted(int((box[3] - v) / r) for v in (a[1], b[1]))
            j0, j1 = sorted(int((v - box[0]) / r) for v in (a[0], b[0]))
            w = np.s_[max(0, i0 - 20) : i1 + 20, max(0, j0 - 20) : j1 + 20]
            x, y, q = X[w], Y[w], z[w]
            d = b[:2] - a[:2]
            l = np.hypot(*d)
            t = ((x - a[0]) * d[0] + (y - a[1]) * d[1]) / l**2
            off = np.abs((x - a[0]) * d[1] - (y - a[1]) * d[0]) / l
            out = np.hypot(off, np.maximum(0, -t) * l)
            h = a[2] + (b[2] - a[2]) * t.clip(0, 1) - 1.2
            # an open cut: its sides rise with the distance
            q = np.where(t < 1, np.minimum(q, h + np.maximum(0, out - r * 1.5) * 0.8), q)
            e = np.clip((r + 5 - off) / 5, 0, 1) * (t > 0) * (t < 1)
            z[w] = np.maximum(q, h * e + q * (1 - e))
        if k == 'bay':
            for n, i in PADS.items():
                g = shapely.Polygon(outline(i).exterior)
                x0, y0, x1, y1 = g.bounds
                w = np.s_[
                    int((box[3] - y1) / r) - 6 : int((box[3] - y0) / r) + 6,
                    int((x0 - box[0]) / r) - 6 : int((x1 - box[0]) / r) + 6,
                ]
                p = shapely.points(X[w], Y[w])
                d = shapely.distance(g, p)
                h = np.median(z[w][shapely.distance(g.buffer(-35), p) == 0])
                e = np.clip(1 - d / 30, 0, 1)
                z[w] = h * e + z[w] * (1 - e)
                print(n, 'level at', h.round(1))
            w = np.hypot(X - 3627, Y - 26) < 110
            z[w] = np.minimum(z[w], quinta()[1](X[w], Y[w]))
        np.save(WORK / f'z_{k}_t.npy', z.astype('f4'))
