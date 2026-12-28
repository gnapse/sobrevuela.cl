"""The centre of Valdivia painted from OpenStreetMap, at half a metre: streets, pavements, crossings, lawns, flower beds, the square and the costanera. Writes data/web/centro.avif and centro.bin (heights every 2 m, the quay and what stands on the ground)."""

import json, sys
from PIL import Image
from shapes import *
from ground import fill
from export import avif, half, pic
import pack

BOX = (-560, -480, 464, 544)
R = 0.5
COL = dict(
    yard=(0.150, 0.138, 0.118),
    pave=(0.235, 0.225, 0.205),
    slab=(0.255, 0.235, 0.205),
    concrete=(0.190, 0.186, 0.176),
    asphalt=(0.082, 0.081, 0.082),
    lawn=(0.058, 0.100, 0.028),
    bed=(0.070, 0.066, 0.032),
    soil=(0.120, 0.090, 0.058),
    white=(0.62, 0.62, 0.60),
    marsh=(0.060, 0.075, 0.030),
)
LANE = dict(
    primary=3.6, secondary=3.5, tertiary=3.6, residential=3.7, living_street=4.0, tertiary_link=4.0, service=3.6
)
QUAY = 1.9  # metres over the water


def street(t):
    """Width of the roadway in metres."""
    try:
        return float(t['width'])
    except (KeyError, ValueError):
        pass
    n = int(t.get('lanes') or (1 if t['highway'] == 'service' else 2))
    return LANE.get(t['highway'], 3.6) * n + (0 if t['highway'] == 'service' else 0.8)


def quay(W):
    """The bank of the centre: the shoreline from the south of the submarine to the end of the costanera, walking north."""
    g = shapely.node(W.boundary)
    g = shapely.line_merge(g)
    L = [q for q in getattr(g, 'geoms', [g])]
    c = np.array(max(L, key=lambda q: q.length).coords)
    if np.allclose(c[0], c[-1]):
        c = c[:-1]
    # from the point near (-189,-480) to the one near (462,408)
    a = np.hypot(c[:, 0] + 189, c[:, 1] + 480).argmin()
    c = np.roll(c, -a, 0)
    b = np.hypot(c[:, 0] - 462, c[:, 1] - 408).argmin()
    p, q = c[: b + 1], np.vstack([c[b:], c[:1]])[::-1]
    return shapely.LineString(min((p, q), key=lambda v: abs(v[len(v) // 2, 0] + 60)))


def main():
    fast = 'ground' in sys.argv  # only the heights and what stands on the ground
    rg = np.random.default_rng(3)
    E = elements('osm_centro.json')
    big = shapely.box(BOX[0] - 60, BOX[1] - 60, BOX[2] + 60, BOX[3] + 60)
    E = [(t, g) for t, g in E if g.intersects(big)]
    H = W = round((BOX[2] - BOX[0]) / R)
    X, Y = cells(BOX, R)
    noise = lambda s: nd.gaussian_filter(rg.standard_normal((H, W)), s, mode='wrap') * s * 3.5
    # what the satellite sees, for the places the map says nothing about
    sat = np.stack([sample(v, CITY, 2.5, X, Y) for v in np.load(WORK / 'g_city.npy').astype('f4')])
    A = np.array(COL['yard'])[:, None, None] * 0.45 + sat * 0.55
    line = lambda t, g: g.geom_type in ('LineString', 'MultiLineString')
    flat = lambda g, w: g.buffer(w / 2, cap_style='flat', join_style='round')

    def paint(G, c, q=1.0, k=3):
        nonlocal A
        if fast:
            return
        m = cover(list(G), BOX, R, k) * q
        A = A * (1 - m) + np.array(COL[c] if isinstance(c, str) else c)[:, None, None] * m

    P = {k: [] for k in ('lawn', 'bed', 'pave', 'slab', 'parking', 'marsh')}
    for t, g in E:
        if line(t, g) or g.geom_type == 'Point':
            continue
        k = (
            'lawn'
            if t.get('landuse') == 'grass' or t.get('leisure') in ('garden', 'pitch')
            else 'bed'
            if t.get('landuse') == 'flowerbed' or t.get('natural') in ('shrubbery', 'scrub')
            else 'parking'
            if t.get('amenity') == 'parking' and t.get('parking', 'surface') in ('surface', 'street_side', 'lane')
            else 'slab'
            if t.get('highway') in ('pedestrian', 'footway') or t.get('place') == 'square'
            else 'marsh'
            if t.get('natural') == 'wetland'
            else None
        )
        if k:
            P[k].append(g)
    parks = [g for t, g in E if t.get('leisure') == 'park' and g.geom_type != 'Point' and g.area < 40000]
    squares = [g for t, g in E if t.get('leisure') == 'park' and t.get('name', '').startswith('Plaza')]
    roads = [(t, g) for t, g in E if line(t, g) and 'highway' in t and t.get('bridge') is None]
    cars = [(t, g) for t, g in roads if t['highway'] in LANE]
    feet = [(t, g) for t, g in roads if t['highway'] in ('footway', 'pedestrian', 'path', 'cycleway', 'steps')]
    main_ = [(t, g) for t, g in cars if t['highway'] != 'service']
    paint([flat(g, street(t) + 5.6) for t, g in main_], 'pave')
    paint(parks, 'lawn', 0.75)
    paint(squares, 'slab')
    paint(P['marsh'], 'marsh', 0.8)
    paint(P['slab'], 'slab')
    paint([flat(g, float(t.get('width', 2.4) or 2.4) if t['highway'] != 'pedestrian' else 5) for t, g in feet], 'slab')
    wq = shapely.union_all(water())
    q = quay(wq.intersection(shapely.box(*BOX)))
    # the walk along the river
    walk = shapely.LineString([p for p in q.coords if -330 < p[1] and not (p[0] > 200 and p[1] < 470)])
    paint([walk.buffer(5.5)], 'slab')
    paint(P['lawn'], 'lawn')
    paint(P['bed'], 'bed')
    paint(P['parking'], 'asphalt', 0.85)
    paint([flat(g, street(t)) for t, g in cars if t['highway'] == 'service'], 'concrete')
    hard = lambda t: t.get('surface') in ('asphalt',)
    paint([flat(g, street(t)) for t, g in main_ if not hard(t)], 'concrete')
    paint([flat(g, street(t)) for t, g in main_ if hard(t)], 'asphalt')
    # joints of the concrete: slabs of 3.5 m. Marks between lanes
    for t, g in main_:
        for l in getattr(g, 'geoms', [g]):
            n = int(t.get('lanes') or 2)
            if l.length < 12:
                continue
            w = street(t)
            for k in range(1, n):
                o = l.offset_curve(w * (k / n - 0.5))
                if o.is_empty:
                    continue
                D = [shapely.ops.substring(o, a, a + 2.5) for a in np.arange(6, o.length - 8, 7)]
                paint([flat(d, 0.22) for d in D if d.length > 1], 'white', 0.55, 4)
    # zebra crossings
    Z = []
    for t, g in feet:
        if t.get('footway') == 'crossing' or t.get('crossing') in ('marked', 'zebra', 'traffic_signals'):
            for l in getattr(g, 'geoms', [g]):
                Z += [flat(shapely.ops.substring(l, a, a + 0.55), 3.0) for a in np.arange(0.8, l.length - 0.8, 1.15)]
    paint(Z, 'white', 0.62, 4)
    sd = shore(BOX, R)
    d = np.load(WORK / 'sd_city.npy')
    if not fast:
        lawn = (A[1] - np.maximum(A[0], A[2])) / A[1].clip(0.01) > 0.12
        A = A * (1 + np.where(lawn, 0.10, 0.045) * noise(1.4) + 0.07 * noise(7) + 0.05 * noise(24))
        w = np.stack([sample(v, CITY, 2.5, X, Y) for v in np.load(WORK / 'g_city.npy').astype('f4')])
        ok = sd < -5
        w = fill(w, ok, ((6, 1.0), (24, 0.01), (80, 1e-4)))
        m = np.clip(0.5 - sd / 0.6, 0, 1)
        A = A * (1 - m) + w * m
        im = pic(A.clip(0.003), sd, 8)
        avif('centro', im, 80)
        avif('centro-m', half(im), 74)
    print('quay', round(q.length), 'm', np.round(q.coords[0]), np.round(q.coords[-1]))
    rg = np.random.default_rng(8)
    # Cars, on the right side of the streets. Some of them parked
    cars_ = []
    for t, g in main_:
        for l in getattr(g, 'geoms', [g]):
            for a in np.arange(rg.uniform(4, 40), l.length - 6, 9):
                if rg.random() > 0.24:
                    continue
                e = rg.choice([-1, 1]) if t.get('oneway') != 'yes' else 1
                p0, p1 = np.array(l.interpolate(a).coords[0]), np.array(l.interpolate(a + 1).coords[0])
                u = (p1 - p0) * e
                o = street(t) * rg.choice([0.22, 0.40])
                x, y = p0 + np.array([u[1], -u[0]]) * o
                if BOX[0] + 8 < x < BOX[2] - 8 and BOX[1] + 8 < y < BOX[3] - 8:
                    cars_.append([round(x, 1), round(-y, 1), round(float(np.arctan2(u[1], u[0])), 2)])
    print(len(cars_), 'cars')
    # --- Heights. By the quay the ground is level, and falls straight to the water under the walk of the page
    for sfx, s in (('', 2), ('-m', 4)):
        gx, gy = np.arange(BOX[0], BOX[2] + 1, s), np.arange(BOX[3], BOX[1] - 1, -s)
        x, y = np.meshgrid(gx, gy)
        z = nd.gaussian_filter(sample(np.load(WORK / 'z_city.npy'), CITY, 5, x, y), 5 / s)
        dl = nd.map_coordinates(sd, [(BOX[3] - y) / R - 0.5, (x - BOX[0]) / R - 0.5], order=1, mode='nearest')
        dl = np.where(np.abs(dl) > 15, sample(d, CITY, 2.5, x, y), dl)
        Q = shapely.distance(shapely.points(x, y), q)
        east = (Q < np.abs(dl) + 6) & (dl > -6)
        k = np.clip((dl - 4) / 30, 0, 1)
        e = nd.gaussian_filter(east.astype('f4'), 4 / s)
        lev = QUAY + (np.maximum(z, QUAY) - QUAY) * k * k * (3 - 2 * k)
        z = z * (1 - e) + lev * e
        z = np.where(
            Q < 9, np.where(dl < (2.7 if s == 2 else 5), -1.2, z), np.where(dl < 1.2 * s / 2, np.minimum(z, 0), z)
        )
        # The horizon of the patch joins the ground around it
        b = np.minimum.reduce([x - BOX[0], BOX[2] - x, y - BOX[1], BOX[3] - y])
        z0 = sample(np.load(WORK / 'z_city.npy'), CITY, 5, x, y)
        t = np.clip(b / 40, 0, 1)
        z = z0 * (1 - t) + z * t
        base = -2
        G = dict(x0=BOX[0], z0=-BOX[3], step=s, rows=z.shape[0], cols=z.shape[1], unit=0.02, base=base)
        F = lambda c: [[round(g.x, 1), round(-g.y, 1)] for t, g in E if g.geom_type == 'Point' and c(t)]
        head = dict(
            ground=G,
            quay=[[round(a, 2), round(-b, 2)] for a, b in q.simplify(0.15).coords],
            level=QUAY,
            bridges=[
                b for b in json.loads((WORK / 'bridges.json').read_text()) if b['name'] != 'Puente Pedro de Valdivia'
            ],
            cars=cars_,
            lamps=F(lambda t: t.get('highway') == 'street_lamp'),
            benches=F(lambda t: t.get('amenity') == 'bench'),
            forts=[
                [[round(a, 1), round(-b, 1)] for a, b in g.simplify(0.6).coords]
                for q in forts()[0]
                for g in getattr(q, 'geoms', [q])
            ],
        )
        pack.write(f'centro{sfx}.bin', head, [pack.grid(z - base, 0.02)])
    pack.manifest()


if __name__ == '__main__':
    import shapely.ops

    main()
