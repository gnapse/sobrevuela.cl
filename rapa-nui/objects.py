"""Houses, trees, statues and stones as lists of numbers. x is east and z is south of the origin, in metres."""

import json, numpy as np
from shapely import minimum_rotated_rectangle, contains_xy, union_all
from scipy import ndimage as nd
from grid import *
from coast import layer, burn
from sites import *
from ground import WD
import pack

g = np.random.default_rng(4)


def houses():
    o = []
    for (_, h), q in layer('b', 'true', 'id,height'):
        if q.area < 14:
            continue
        c = np.asarray(minimum_rotated_rectangle(q).exterior.coords)
        a, b = c[1] - c[0], c[2] - c[1]
        l, w = np.hypot(*a), np.hypot(*b)
        u = a if l >= w else b
        l, w = max(l, w), min(l, w)
        k = min(1, (q.area / (l * w)) ** 0.5)
        m = c[:4].mean(0)
        o.append(
            (
                m[0],
                -m[1],
                np.degrees(np.arctan2(u[1], u[0])) % 180,
                l * (k + 1) / 2,
                w * (k + 1) / 2,
                (5.5 if q.area > 900 else 3.6 if q.area > 250 else 2.7),
            )
        )
    return np.array(o)


def trees():
    M = np.load(WORK / 'mean5.npy')
    d = np.load(WORK / 'coast.npy').reshape(shape(5)[0], 2, -1, 2).mean((1, 3))
    l = M[:3].mean(0)
    nv = (M[3] - M[0]) / (M[3] + M[0] + 1e-4)
    back = nd.median_filter(l[::4, ::4], 15).repeat(4, 0).repeat(4, 1)[: l.shape[0], : l.shape[1]]
    wood = burn(
        [q for _, q in layer('land', "class in('wood','forest','scrub','tree_row')") if q.area > 0]
        + [q for _, q in layer('use', "class in('forest','orchard')") if q.area > 0],
        5,
    ).astype(bool)
    built = burn([q.buffer(2) for _, q in layer('b', 'true', 'id')], 5).astype(bool)
    road = burn([q.buffer(WD.get(c, 3) / 2 + 3) for (c,), q in layer('roads', 'true', 'class')], 5).astype(bool)
    air = burn(
        [q for _, q in layer('use', "class in('airfield','aerodrome','airport','runway')") if q.area > 0], 5
    ).astype(bool)
    dark = (l < back * 0.80) & (nv > 0.45) & (l < 0.062)
    lake = np.zeros_like(wood)
    y, x = np.mgrid[0 : l.shape[0], 0 : l.shape[1]]
    E = X0 - C[0] + x * 5 + 2.5
    N = Y1 - C[1] - y * 5 - 2.5
    lake |= np.hypot(E + 8985, N + 7032) < 560
    lake |= np.hypot(E - 5600, N + 60) < 260
    lake |= np.hypot(E - 5790, N + 400) < 330
    for a in AHU:
        if a['c']:
            lake |= np.hypot(E - a['c'][0], N - a['c'][1]) < dict(tongariki=230, akivi=110).get(a['id'], 45)
    ok = (d > 25) & ~built & ~road & ~air & ~lake
    p = np.where(wood & (l < 0.075), 0.62, np.where(dark, 0.5, 0)) * ok
    p = np.where(~wood & ~nd.binary_opening(dark, iterations=1), p * 0.55, p)
    s = []
    for _ in range(2):
        r, c = np.nonzero(g.random(p.shape) < p * 0.45)
        s.append(
            np.column_stack(
                [
                    E[r, c] + g.uniform(-2.5, 2.5, len(r)),
                    -N[r, c] + g.uniform(-2.5, 2.5, len(r)),
                    np.where(wood[r, c], g.uniform(7, 13, len(r)), g.uniform(4, 9, len(r))),
                ]
            )
        )
    return np.concatenate(s)


def moai():
    P = json.load(open(WORK / 'patches.json'))
    o = []
    Z = np.load(WORK / 'z10.npy')
    gy, gx = np.gradient(nd.gaussian_filter(Z, 2))
    KIND = {'': 0, 'p': 1, 'k': 1, 'c': 2, 'pe': 3, 'b': 4, 't': 5, 's': 6}
    for a in AHU:
        if a['c'] is None:
            a['c'] = tuple(float(v) for v in utm(*a['node']))
        for x, n, h, w, k in statues(a):
            o.append((x, -n, h, w, a['face'], KIND[k], 0))
    hd = np.array(P['heads'])
    node = [
        e
        for e in json.load(open(RAW / 'osm.json'))['elements']
        if e['tags'].get('artwork_type') == 'statue' and e['type'] == 'node'
    ]
    en = np.column_stack(utm([e['lon'] for e in node], [e['lat'] for e in node]))
    for x, n, h, f in hd:
        o.append((x, -n, max(2.6, min(h * 1.15, 6.5)), 0.5, f + g.normal(0, 14), 7, g.normal(0, 7)))
    q, lie, cut = 0, 0, 0
    for x, n in en:
        if (
            min(np.hypot(x - a['c'][0], n - a['c'][1]) - a['core'][0] / 2 for a in AHU) < 12
            or np.hypot(hd[:, 0] - x, hd[:, 1] - n).min() < 6
        ):
            continue
        r, c = int((Y1 - C[1] - n) / 10), int((x - X0 + C[0]) / 10)
        f = np.degrees(np.arctan2(-gx[r, c], gy[r, c])) % 360
        if (
            np.hypot(x - 5700, n + 400) < 560
        ):  # the quarry: about two thirds stand, the rest lie; those on the steep rock are unfinished and left out
            if np.hypot(gx[r, c], gy[r, c]) > 4.2:
                cut += 1
                continue
            if g.random() < 0.62:
                o.append((x, -n, g.uniform(2.6, 5), 0.5, f + g.normal(0, 16), 7, g.normal(0, 8)))
                q += 1
            else:
                o.append((x, -n, g.uniform(4, 7), 0.42, f + g.normal(0, 30), 8, 0))
                lie += 1
        else:
            o.append((x, -n, g.uniform(3, 5.2), 0.44, g.uniform(0, 360), 8, 0))
            lie += 1
    print(
        'moai on platforms',
        sum(len(a['m']) for a in AHU),
        'quarry from the drone model',
        len(hd),
        'more in the quarry',
        q,
        'lying',
        lie,
        'left out on steep rock',
        cut,
    )
    return np.array(o)


def main():
    h, t, m = houses(), trees(), moai()
    print('houses', len(h), 'trees', len(t))
    cell = ((t[:, 0] + 13000) // 1200).astype(int) * 100 + ((t[:, 1] + 10000) // 1200).astype(int)
    i = np.lexsort(
        (pack.morton(((t[:, 0] + 13000) % 1200 / 8).astype('i8'), ((t[:, 1] + 10000) % 1200 / 8).astype('i8')), cell)
    )
    t = t[i]
    _, n = np.unique(cell[i], return_counts=True)
    h = h[np.argsort(pack.morton(((h[:, 0] + 13000) / 20).astype('i8'), ((h[:, 1] + 10000) / 20).astype('i8')))]
    A = [
        dict(
            id=a['id'],
            x=round(a['c'][0], 1),
            z=round(-a['c'][1], 1),
            face=a['face'],
            core=a['core'],
            wing=a['wing'],
            ramp=a['ramp'],
            red=a.get('red', False),
        )
        for a in AHU
    ]
    pack.write(
        'objects.bin',
        dict(houses=len(h), trees=len(t), tiles=n.tolist(), moai=[[round(float(v), 2) for v in r] for r in m], ahu=A),
        [
            pack.diff(np.round(h[:, 0] * 4), 3),
            pack.diff(np.round(h[:, 1] * 4), 3),
            pack.planes(np.round(h[:, 2]), 1),
            pack.planes(np.round(h[:, 3] * 2).clip(0, 65535), 2),
            pack.planes(np.round(h[:, 4] * 2).clip(0, 65535), 2),
            pack.planes(np.round(h[:, 5] * 10), 1),
            pack.diff(np.round(t[:, 0] * 2), 3),
            pack.diff(np.round(t[:, 1] * 2), 3),
            pack.planes(np.round(t[:, 2] * 10), 1),
        ],
    )


if __name__ == '__main__':
    main()
