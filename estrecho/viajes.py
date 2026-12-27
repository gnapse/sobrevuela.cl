"""The routes of the historical voyages (data/web/viajes.json). Their texts and views are in viajes.mjs.

The stops come from the sources in README.md. Between them no source gives a track: the line is the shortest way that keeps off the coast, over water for ships and along the shore for the march of Sarmiento.
For each voyage: line, [x, z, x, z, ...] in metres; stops, how far along the line each one is, in metres."""

import json
import numpy as np
from scipy import ndimage as nd
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import dijkstra
from grid import *

R = 200  # metres
FOOT = {'sarmiento': 1}  # how many of its first legs go over land
# Degrees. Without a name: only a point the way goes through
STOPS = dict(
    magallanes=[
        ('boca', -52.45, -68.33),
        ('posesion', -52.32, -69.2),
        ('isabel', -52.82, -70.57),
        ('todos', -53.35, -70.6),
        ('sardinas', -53.715, -72.01),
        ('deseado', -52.69, -74.79),
    ],
    sarmiento=[('jesus', -52.3325, -68.4029), ('felipe', -53.6135, -70.935), ('maria', -52.42, -68.3)],
    beagle=[
        ('entrada', -52.47, -68.45),
        ('gregorio', -52.64, -70.17),
        ('hambre', -53.62, -70.88),
        ('turn', -54.4022, -71.0667),
        ('cockburn', -54.346, -71.63),
        ('furias', -54.63, -72.24),
    ],
    ancud=[
        ('fairway', -52.75, -73.74),
        ('salva', -53.277, -73.22),
        ('borja', -53.545, -72.51),
        ('froward', -53.96, -71.27),
        ('aguila', -53.79, -70.94),
        ('hambre', -53.62, -70.88),
        ('gregorio', -52.62, -70.15),
        ('angostura', -52.47, -69.53),
        ('isabel', -52.85, -70.6),
        ('arenas', -53.155, -70.87),
        ('bulnes', -53.63, -70.89),
    ],
)


def graph(cost):
    """Each cell joined to its eight neighbours, for the ones it can be at."""
    n = np.arange(cost.size).reshape(cost.shape)
    I, J, V = [], [], []
    for dy, dx in ((0, 1), (1, 0), (1, 1), (1, -1)):
        a = np.s_[: n.shape[0] - dy, max(0, -dx) : n.shape[1] - max(0, dx)]
        b = np.s_[dy:, max(0, dx) : n.shape[1] + min(0, dx)]
        v = (cost[a] + cost[b]) / 2 * np.hypot(dx, dy)
        ok = np.isfinite(v)
        I.append(n[a][ok]), J.append(n[b][ok]), V.append(v[ok])
    return coo_matrix((np.concatenate(V), (np.concatenate(I), np.concatenate(J))), (cost.size,) * 2).tocsr()


def ends_stay(p, k):
    """Smooth, turned round each end so that the ends do not move."""
    n = min(4 * k, len(p) - 1)
    q = np.concatenate([2 * p[0] - p[n:0:-1], p, 2 * p[-1] - p[-2 : -n - 2 : -1]])
    return nd.gaussian_filter1d(q, k, axis=0)[n : n + len(p)]


def main():
    w = np.load(WORK / 'w_mid.npy') == 1
    k = R // JOB['mid'][1]
    n = w.shape[0] // k, w.shape[1] // k
    part = w[: n[0] * k, : n[1] * k].reshape(n[0], k, n[1], k).mean((1, 3))
    sea, land = part > 0.95, part < 0.3
    # a ship keeps some 3 km off if it can. On foot, near the beach
    off = nd.distance_transform_edt(sea) * R
    dry = nd.distance_transform_edt(land) * R
    cost = {
        0: np.where(sea, 1 + 6 * np.exp(-off / 900), np.inf),
        1: np.where(land, 1 + np.clip(dry - 600, 0, None) / 1500, np.inf),
    }
    net = {k: graph(v) for k, v in cost.items()}
    out = {}
    for name, S in STOPS.items():
        line, at = [], [0]
        for i, ((_, *a), (_, *b)) in enumerate(zip(S, S[1:])):
            foot = int(i < FOOT.get(name, 0))
            ends = []
            for lat, lon in (a, b):
                x, y = utm(lon, lat)
                c = int((MID[3] - y) / R), int((x - MID[0]) / R)
                # the nearest place it can be at
                ok = np.isfinite(cost[foot])
                d, near = nd.distance_transform_edt(~ok, return_indices=True)
                if d[c] > 0:
                    print(name, lat, lon, f'moved {d[c] * R:.0f} m')
                ends.append(tuple(near[:, c[0], c[1]]))
            start, end = (np.ravel_multi_index(e, n) for e in ends)
            total, prev = dijkstra(net[foot], directed=False, indices=start, return_predecessors=True)
            assert np.isfinite(total[end]), (name, a, b)
            p = [end]
            while p[-1] != start:
                p.append(prev[p[-1]])
            p = np.stack(np.unravel_index(p[::-1], n), 1).astype(float)
            xz = np.stack([MID[0] + (p[:, 1] + 0.5) * R, -(MID[3] - (p[:, 0] + 0.5) * R)], 1)
            # wide curves in open water, and only the steps of the grid go away near the coast. The ends stay
            f, big = (ends_stay(xz, k) for k in (3, 16))
            c = ((MID[3] + big[:, 1]) / R).astype(int), ((big[:, 0] - MID[0]) / R).astype(int)
            free = nd.minimum_filter1d(((off if not foot else dry)[c] > (1200 if not foot else 1)).astype(float), 31)
            free = nd.gaussian_filter1d(free, 5)[:, None]
            f = f + (big - f) * free
            line += list(f if not line else f[1:])
            at.append(len(line) - 1)
        line = np.array(line)
        s = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(line, axis=0).T))])
        # a point every 400 m
        t = np.unique(np.concatenate([np.arange(0, s[-1], 400), s[at]]))
        q = np.stack([np.interp(t, s, line[:, i]) for i in (0, 1)], 1)
        out[name] = dict(line=[int(round(v)) for v in q.ravel()], stops=[int(round(v)) for v in s[at]])
        c = ((MID[3] + q[:, 1]) / R).astype(int), ((q[:, 0] - MID[0]) / R).astype(int)
        print(
            name,
            f'{s[-1] / 1000:.0f} km',
            'legs',
            (np.diff(s[at]) / 1000).round(),
            f'on land {100 * np.mean(~sea[c]):.0f} %',
        )
    (WEB / 'viajes.json').write_text(json.dumps(out, separators=(',', ':')))
    print((WEB / 'viajes.json').stat().st_size, 'bytes')


main()
