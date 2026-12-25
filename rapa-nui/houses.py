"""Houses as rectangles with a roof each. A house with wings becomes several rectangles that overlap, one per wing, so its roofs meet as on a real house.
Outlines come from the map; the colour of larger roofs from the satellite image; the rest of the look is invented."""

import json, numpy as np
from shapely import LineString, Point, Polygon, STRtree, contains_xy, minimum_rotated_rectangle
from grid import *
from coast import layer

ROOF = 'zinc white grey red brown green cream blue dark'.split()
WALL = 'white cream ochre blue green terracotta wood grey stone'.split()


def mapped():
    """Everything in the town download, as (tags, points in x east and y north)."""
    for e in json.load(open(RAW / 'town.json'))['elements']:
        if e['type'] == 'node':
            p = [(e['lon'], e['lat'])]
        elif e['type'] == 'way':
            p = [(q['lon'], q['lat']) for q in e['geometry']]
        else:
            continue
        a = np.array(p)
        yield e['tags'], np.column_stack(utm(a[:, 0], a[:, 1]))


def named(n):
    return next(Polygon(p) for t, p in mapped() if t.get('name') == n and len(p) > 3)


def special():
    """Buildings drawn one by one (town.py), as outlines with the way they are drawn."""
    hotel = Polygon(next(p for t, p in mapped() if t.get('name') == 'Hotel Haŋaroa')).buffer(-3)
    o = []
    for t, p in mapped():
        if 'building' not in t or len(p) < 4:
            continue
        q = Polygon(p)
        n = t.get('name', '')
        k = (
            'church'
            if n == 'Iglesia de la Santa Cruz'
            else 'market'
            if n in ('Mercado de Artesania', 'Feria Agrícola Artesanal Hare Umanga')
            else 'hospital'
            if n == 'Hospital Hanga Roa' or (q.area > 900 and q.centroid.distance(Point(-7550, -3080)) < 110)
            else 'airport'
            if t['building'] == 'airport_terminal'
            else 'tower'
            if n == 'Torre DE Control Aeropuerto'
            else 'tank'
            if t.get('man_made') == 'storage_tank' and q.area > 90
            else 'explora'
            if n == 'Explora Rapa Nui'
            else 'eco'
            if hotel.contains(q.centroid)
            else None
        )
        if k:
            o.append((k, q.buffer(0)))
    h = [q for _, q in layer('b', 'true', 'id') if q.area > 2500 and q.centroid.distance(Point(-7580, -3080)) < 120]
    return o + [('hospital', q if q.geom_type == 'Polygon' else max(q.geoms, key=lambda v: v.area)) for q in h]


def rects(q):
    """An outline as overlapping rectangles: (centre x, y, angle, length, width), the largest first."""
    c = np.asarray(q.simplify(0.5).exterior.coords)
    m = np.asarray(minimum_rotated_rectangle(q).exterior.coords)
    a, b = m[1] - m[0], m[2] - m[1]
    l, w = np.hypot(*a), np.hypot(*b)
    u = a if l >= w else b
    fill = q.area / (l * w)
    one = [
        (
            *m[:4].mean(0),
            np.degrees(np.arctan2(u[1], u[0])),
            max(l, w) * (1 + fill**0.5) / 2,
            min(l, w) * (1 + fill**0.5) / 2,
        )
    ]
    if fill > 0.88 or len(c) < 7:
        return one
    d = np.diff(c, axis=0)
    s = np.hypot(*d.T)
    t = np.angle((s * np.exp(4j * np.arctan2(d[:, 1], d[:, 0]))).sum()) / 4
    r = np.array([[np.cos(t), np.sin(t)], [-np.sin(t), np.cos(t)]])
    e = d @ r.T
    if (np.maximum(abs(e[:, 0]), abs(e[:, 1])) / np.maximum(s, 1e-6) * s).sum() / s.sum() < 0.97:
        return one
    g = c @ r.T
    p = Polygon(g).buffer(0)

    def cuts(v):
        o = []
        for x in np.sort(v):
            if not o or x - o[-1] > 0.9:
                o.append(x)
        return np.array(o)

    X, Y = cuts(g[:, 0]), cuts(g[:, 1])
    if len(X) < 2 or len(Y) < 2 or len(X) * len(Y) > 400:
        return one
    mx, my = np.meshgrid((X[1:] + X[:-1]) / 2, (Y[1:] + Y[:-1]) / 2)
    f = contains_xy(p, mx, my)
    left, o = f.copy(), []
    A = np.outer(np.diff(Y), np.diff(X))
    while (A * left).sum() > 0.05 * q.area and len(o) < 6:
        best = (0,)
        for i in range(len(Y) - 1):
            for j in range(len(X) - 1):
                n = len(X) - 1
                for k in range(i, len(Y) - 1):
                    if not f[k, j]:
                        break
                    run = 0
                    while j + run < n and f[k, j + run]:
                        run += 1
                    n = j + run
                    v = (A * left)[i : k + 1, j:n].sum() + 0.15 * A[i : k + 1, j:n].sum() * bool(
                        left[i : k + 1, j:n].any()
                    )
                    if v > best[0]:
                        best = (v, i, k + 1, j, n)
        if not best[0]:
            break
        _, i, k, j, n = best
        left[i:k, j:n] = False
        dx, dy = X[n] - X[j], Y[k] - Y[i]
        if min(dx, dy) < 1.6:
            continue
        x, y = np.array([(X[n] + X[j]) / 2, (Y[k] + Y[i]) / 2]) @ r
        o.append((x, y, np.degrees(t) + (0 if dx >= dy else 90), max(dx, dy), min(dx, dy)))
    return o or one


def roof(c, back, nir, area, g):
    """A roof colour. c: what the satellite saw there (red, green, blue), back: the ground around, nir: near infrared, bright where trees cover the roof.
    Small roofs mix with the ground, so theirs is a guess."""
    if area > 110 and nir < 2.1 * c[0]:
        d = (c - back * 0.35) / 0.65
        r, gr, b = np.maximum(d, 0.005)
        l = d.mean()
        if r / gr > 1.45 and l > 0.05:
            return 'red' if r / b > 2.2 else 'brown'
        if gr / r > 1.06 and gr / b > 1.0:
            return 'green'
        if b / r > 1.08:
            return 'blue' if l > 0.09 else 'dark'
        if l > 0.23:
            return 'white'
        if l > 0.13:
            return g.choice(['zinc', 'cream', 'zinc'])
        return g.choice(['grey', 'dark', 'zinc'])
    return g.choice(ROOF, p=[0.27, 0.09, 0.14, 0.15, 0.12, 0.11, 0.04, 0.03, 0.05])


def houses():
    """x, z, angle, length, width, wall height, roof shape (0 gable, 1 hip, 2 shed), roof colour, wall colour. The parts of a house share the last three."""
    g = np.random.default_rng(12)
    S = [q for _, q in special()]
    # The outlines found by a computer in images include parked planes: nothing stands on the runway and the apron
    aero = [
        (
            e['tags']['aeroway'],
            np.column_stack(utm([p['lon'] for p in e['geometry']], [p['lat'] for p in e['geometry']])),
        )
        for e in json.load(open(RAW / 'osm.json'))['elements']
        if e['type'] == 'way' and e['tags'].get('aeroway') in ('runway', 'apron', 'taxiway')
    ]
    S += [Polygon(p).buffer(3) if k == 'apron' else LineString(p).buffer(60 if k == 'runway' else 14) for k, p in aero]
    T = STRtree(S)
    M = np.load(WORK / 'mean5.npy', mmap_mode='r')
    o, n = [], 0
    for (_, h, fl, cl), q in layer('b', 'true', 'id,height,num_floors,class'):
        if q.area < 9 or len(T.query(q.centroid, 'within')):
            continue
        if q.geom_type != 'Polygon':
            q = max(q.geoms, key=lambda v: v.area)
        n += 1
        c = q.centroid
        i, j = int((Y1 - C[1] - c.y) / 5), int((c.x + C[0] - X0) / 5)
        w = np.array(M[:, i - 4 : i + 5, j - 4 : j + 5])
        big = q.area > 380 or cl in ('warehouse', 'hangar')
        col = roof(w[:3, 4, 4], np.median(w[:3].reshape(3, -1), 1), w[3, 4, 4], q.area, g)
        ht = 5.4 if (fl or 1) > 1 else 5.0 if big else 2.5 if q.area > 45 else 2.2
        wall = (
            g.choice(['white', 'grey', 'cream', 'blue'])
            if big
            else g.choice(['wood', 'wood', 'cream', 'grey'])
            if q.area < 45
            else g.choice(WALL, p=[0.24, 0.17, 0.1, 0.07, 0.06, 0.09, 0.15, 0.05, 0.07])
        )
        shape = 0 if big else 2 if q.area < 26 else int(g.random() < 0.3)
        for x, y, a, l, wd in rects(q):
            o.append((x, -y, a % 180, l, wd, ht, shape + 4 * big, ROOF.index(col), WALL.index(wall)))
    print(
        'houses',
        n,
        'parts',
        len(o),
        'roofs',
        {ROOF[i]: int(k) for i, k in enumerate(np.bincount([int(v[7]) for v in o]))},
    )
    return np.array(o)


if __name__ == '__main__':
    houses()
    for k, q in special():
        print(k, round(q.area), [round(v) for v in q.centroid.coords[0]])
