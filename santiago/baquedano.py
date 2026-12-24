"""Plaza Baquedano as it is since the works that opened in March 2026: the ground drawn over the terrain, the monuments, the works of metro line 7,
and the Edificios Turri with the signs on their roofs.
From OpenStreetMap (mapped in April 2026): the outlines of the plaza, the lawn, the flower beds, the works and the buildings, the lines of streets, crossings and cycle lanes, the trees, and the heights of the obelisk (24 m) and of the monument to Gabriela Mistral (7.5 to 10 m).
From photos of 2026: colours, statues, signs, crane and huts, with estimated sizes. Estimated: the width of the streets (from their lanes), the painted lines, and the beds and most of the trees in front of the Turri buildings."""

import json, os, time, urllib.request as U, urllib.parse as Q
from functools import lru_cache
import numpy as np, shapely as sh, mapbox_earcut as ec
from pyproj import Transformer
from shapely import affinity as af
from shapely.geometry import LineString, Point, Polygon, box
from shapely.geometry.polygon import orient
from shapely.ops import substring, unary_union
from churches import Frame, Wall, A3, DARK
from heritage import ccw, lid

C = np.array([350602, 6301337])
F = 'data/osm/baquedano.json'
WINDOW = box(-2662, -2378, -2366, -2168)
PLAZA, EXPLANADA, WORKS, STATUE, MISTRAL = 26103793, 14988082, 1076727561, 741798695, 1462299888
WORKS2 = 1201211157  # the other site of line 7, in the Parque Bustamante
RAMP = 1215857497  # walls of the road that goes down to the motorway
TURRI = 'bba1ce85-fdf7-4f19-9f77-b2fb037633c1'
# Shapes of the map that this file draws, or that are not buildings: huts, the obelisk, the walls round the statues
IDS = {
    TURRI,
    '16d771f1-6a56-4fbc-acc6-e4f695271430',
    '241c3fea-02a5-4286-9595-3b062f29219a',
    '1c095c53-ad62-431f-aa6a-c145b8eb5c33',
    '15470894-5202-4ca3-8cb8-bdb214235651',
    'a87e27c5-262b-4083-838a-f16944fc3834',
    'd2f1cecd-b1d7-49c4-8a72-1558ff097cca',
    'c24669ce-4384-42f4-9bbf-2fd48c431b12',
    '85dc33dc-2c7a-4577-b80f-dc2918f7fa57',
}
OBELISK = (-2393.7, -2194.6)
SHAFT = (-2486.0, -2246.6)
TOPS = [
    *[(x, y, 12, 37) for x, y in ((-2557, -2350), (-2519, -2342), (-2480, -2334))],
    (-2535, -2259, 3, 11),
    (*OBELISK, 3, 25),
    (-2472, -2219, 9, 11),
    (-2470, -2247, 4, 42),
]


def osm():
    if not os.path.exists(F):
        a = '(around:230,-33.4370,-70.6343)'
        q = f'[out:json][timeout:50];(way{a};node{a}[~"."~"."];relation{a}[type=multipolygon];);out meta geom;'
        for i in range(9):  # the servers fail often
            try:
                h = ('overpass-api.de', 'overpass.kumi.systems', 'overpass.private.coffee')[i % 3]
                d = json.load(
                    U.urlopen(
                        U.Request(
                            f'https://{h}/api/interpreter',
                            data=Q.urlencode({'data': q}).encode(),
                            headers={'User-Agent': 'map-data-check/1.0'},
                        ),
                        timeout=60,
                    )
                )
                break
            except Exception as e:
                print(i, e)
                time.sleep(5)
        else:
            raise SystemExit('Overpass does not answer')
        json.dump(d, open(F, 'w'))
    return json.load(open(F))['elements']


@lru_cache(1)
def plan():
    """Everything flat, as shapes in metres east and north of Costanera Center."""
    import river

    T = Transformer.from_crs(4326, 32719, always_xy=True).transform
    P = lambda g: np.array([T(p['lon'], p['lat']) for p in g]) - C
    ways, trees, rel = {}, [], {}
    for e in osm():
        t = e.get('tags', {})
        if e['type'] == 'way':
            ways[e['id']] = (t, P(e['geometry']))
        elif e['type'] == 'node' and t.get('natural') == 'tree':
            trees.append(np.array(T(e['lon'], e['lat'])) - C)
        elif e['type'] == 'relation':
            rel[e['id']] = [LineString(P(m['geometry'])) for m in e['members'] if m['role'] == 'outer']
    poly = lambda i: Polygon(ways[i][1]).buffer(0)
    works2 = poly(WORKS2)
    window = WINDOW.difference(river.outline().buffer(0.6))
    plaza, works = poly(PLAZA), poly(WORKS)
    esp = unary_union(list(sh.polygonize(rel[EXPLANADA]).geoms)).buffer(0)
    roads, lines = [], []
    for i, (t, p) in ways.items():
        h = t.get('highway')
        if h not in ('primary', 'secondary', 'residential', 'secondary_link', 'motorway_link') or t.get('tunnel'):
            continue
        n = int(t.get('lanes', 2 if h == 'residential' else 1))
        l = LineString(p)
        roads.append(l.buffer(n * 1.65 + 0.4, cap_style='flat', join_style='round'))
        lines.append((t.get('name', ''), n, l, t.get('oneway') == 'yes'))
    keep = unary_union([plaza, esp, works, works2])
    road = unary_union(roads).buffer(0.05).buffer(5).buffer(-5).difference(keep)
    ring = Point(OBELISK).buffer(25.5, 32)
    b = [Polygon(p) for t, p in ways.values() if t.get('building') and len(p) > 3]
    area = unary_union([road.buffer(5), keep, ring, box(-2590, -2345, -2470, -2285)])
    area = area.buffer(3).buffer(-3).intersection(window).difference(unary_union([x.buffer(0) for x in b]))
    area = unary_union([area, works2])
    area = max(getattr(area, 'geoms', [area]), key=lambda g: g.area)
    area = Polygon(area.exterior, [h for h in area.interiors if Polygon(h).area > 4000])
    paved = area.difference(road).buffer(-0.4).buffer(0.4)
    grass = [Polygon(p) for i, (t, p) in ways.items() if t.get('landuse') == 'grass' and len(p) > 3]
    # The lawn is the big oval. Inside it, round the statue, the ground is paved
    ovals = [
        Polygon(p)
        for t, p in ways.values()
        if len(p) > 12 and (p[0] == p[-1]).all() and Polygon(p).contains(Point(-2535, -2259)) and not t.get('leisure')
    ]
    ovals = sorted((o for o in ovals if 150 < o.area < 5000), key=lambda o: o.area)
    lawn = ovals[-1]
    circle = ovals[0] if len(ovals) > 1 else Point(-2535.4, -2258.6).buffer(12.4)
    beds = [Polygon(p).buffer(0) for t, p in ways.values() if t.get('landuse') == 'flowerbed' and len(p) > 3]
    cross = [LineString(p) for t, p in ways.values() if t.get('footway') == 'crossing']
    bike = [LineString(p) for t, p in ways.values() if t.get('highway') == 'cycleway']
    # Small beds, each with a young tree, in two groups in front of the Turri buildings
    rg = np.random.default_rng(26)
    ux, uy = np.array([0.977, 0.213]), np.array([-0.213, 0.977])
    small, young = [], []
    for x0, x1 in ((-46, -8), (8, 47)):
        for j in range(5):
            for x in np.arange(x0 + (j % 2) * 2.7, x1, 5.4):
                p = np.array([-2528.0, -2316.5]) + ux * (x + rg.uniform(-0.7, 0.7)) + uy * (j * 4.3 - 8.5)
                w = rg.uniform(1.5, 2.1)
                q = Polygon(
                    [p + ux * a * w + uy * b * 0.75 + ux * b * 0.5 for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
                )
                if esp.buffer(-2.5).contains(q):
                    small.append(q)
                    if (j + round((x - x0) / 5.4)) % 2:
                        young.append(p)
    # The tip of the Parque Bustamante: paved, with lawns and hedges (photos), whose shapes are estimated
    tip = [g for g in getattr(paved, 'geoms', [paved]) if g.contains(Point(-2440, -2310))]
    tip = [b.buffer(-0.9).buffer(0.0) for g in tip for b in split(g.buffer(-5.5), (0.92, 0.39), (-2440, -2310))]
    trees = [p for p in trees if area.contains(Point(p)) and not any(np.hypot(*(p - q)) < 3 for q in young)]
    return dict(
        area=area,
        road=road.intersection(area),
        paved=paved,
        plaza=plaza,
        esp=esp,
        works=works,
        works2=works2,
        ramp=poly(RAMP).intersection(area),
        tip=tip,
        ring=ring,
        grass=[g.buffer(0) for g in grass if g.area < 700],
        lawn=lawn.difference(circle),
        rim=lawn.buffer(0.9).difference(lawn),
        beds=beds,
        small=small,
        cross=cross,
        bike=bike,
        lines=lines,
        trees=trees,
        young=young,
        ways=ways,
    )


def split(g, d, c):
    """Cuts a shape in four with a cross through c."""
    d, c = np.array(d), np.array(c)
    e = np.array([-d[1], d[0]])
    q = lambda a, b: Polygon([c, c + d * a * 200, c + d * a * 200 + e * b * 200, c + e * b * 200])
    return [g.intersection(q(a, b)) for a in (-1, 1) for b in (-1, 1)]


def bare(e, n):
    """True where this file draws the ground: the only trees there are those of trees()."""
    return sh.contains_xy(plan()['area'].buffer(2), e, n)


def trees():
    """x, height (filled in by nobody: the page finds the ground), z, size."""
    p = plan()
    rg = np.random.default_rng(7)
    r = [(x, 0, -y, rg.uniform(4.2, 6.0)) for x, y in p['trees']]
    return np.array(r + [(x, 0, -y, rg.uniform(3.0, 3.3)) for x, y in p['young']], '<f4')


class Land:
    """The ground as the page draws it: triangles of 20 m, or 40 m on phones. This takes the higher of both, so that nothing sinks."""

    def __init__(s):
        t = json.load(open('data/scene/terrain.json'))['near']
        z = np.round(np.fromfile('data/scene/near_z.bin', '<f4').reshape(t['rows'], t['cols']) * 10) / 10
        s.e, s.n, s.st = t['e0'], t['n0'], t['step']
        k = z.copy()
        k[::2, 1:-1:2] = (z[::2, :-2:2] + z[::2, 2::2]) / 2
        k[1:-1:2, ::2] = (z[:-2:2, ::2] + z[2::2, ::2]) / 2
        k[1:-1:2, 1:-1:2] = (z[:-2:2, 2::2] + z[2::2, :-2:2]) / 2
        s.z = np.maximum(z, k)

    def at(s, x, y):
        u, v = (np.asarray(x) - s.e) / s.st, (s.n - np.asarray(y)) / s.st
        j, i = np.floor(u).astype(int), np.floor(v).astype(int)
        a, b, z = u - j, v - i, s.z
        A, B, D, E = z[i, j], z[i, j + 1], z[i + 1, j], z[i + 1, j + 1]
        return np.where(a + b < 1, A + a * (B - A) + b * (D - A), E + (1 - a) * (D - E) + (1 - b) * (B - E))

    def cover(s, m, g, h, col, side=None, depth=0.5):
        """Lays a flat shape on the ground, h above it. side: colour of its edge."""
        if g.is_empty:
            return
        x0, y0, x1, y1 = g.bounds
        for i in range(int((s.n - y1) / s.st), int((s.n - y0) / s.st) + 1):
            for j in range(int((x0 - s.e) / s.st), int((x1 - s.e) / s.st) + 1):
                X, Y, d = s.e + j * s.st, s.n - i * s.st, s.st
                if not g.intersects(box(X, Y - d, X + d, Y)):
                    continue
                for t in ([(X, Y), (X + d, Y), (X, Y - d)], [(X + d, Y - d), (X, Y - d), (X + d, Y)]):
                    k = g.intersection(Polygon(t))
                    for p in getattr(k, 'geoms', [k]):
                        if p.geom_type != 'Polygon' or p.area < 0.004:
                            continue
                        rs = [np.asarray(r.coords)[:-1, :2] for r in (p.exterior, *p.interiors)]
                        A = np.concatenate(rs)
                        z = s.plane(t, A) + h
                        for a, b, c in ec.triangulate_float64(A, np.cumsum([len(r) for r in rs]).astype('u4')).reshape(
                            -1, 3
                        ):
                            u, v = A[b] - A[a], A[c] - A[a]
                            if u[0] * v[1] - u[1] * v[0] < 0:
                                b, c = c, b
                            m.quad([(*A[q], z[q]) for q in (a, b, c, c)], col)
        if side is not None:
            for p in getattr(g, 'geoms', [g]):
                for r in (orient(p).exterior, *orient(p).interiors):
                    q = np.asarray(r.segmentize(12).coords)
                    z = s.at(q[:, 0], q[:, 1]) + h
                    for a in range(len(q) - 1):
                        b = a + 1
                        m.quad([(*q[a], z[a] - depth), (*q[b], z[b] - depth), (*q[b], z[b]), (*q[a], z[a])], side)

    def plane(s, t, A):
        """Heights on one triangle, also exactly on its edges."""
        t = np.array(t, float)
        c = np.array([s.z[int(round((s.n - y) / s.st)), int(round((x - s.e) / s.st))] for x, y in t])
        M = np.linalg.solve(np.column_stack([t, np.ones(3)]), c)
        return A @ M[:2] + M[2]


def surface(m, L):
    p = plan()
    ASPHALT = A3((0.088, 0.088, 0.092))
    KERB = A3((0.36, 0.35, 0.33))
    STREET = A3((0.255, 0.24, 0.22))
    STONE = A3((0.41, 0.40, 0.375))
    SOIL = A3((0.125, 0.11, 0.085))
    DIRT = A3((0.30, 0.25, 0.185))
    LAWN = A3((0.075, 0.115, 0.034))
    WHITE = A3((0.55, 0.55, 0.53))
    YELLOW = A3((0.56, 0.36, 0.04))
    BLUE = A3((0.03, 0.22, 0.40))
    H = 0.35  # the pavement, over streets at 0.2
    L.cover(m, p['area'], 0.2, ASPHALT, ASPHALT, 0.6)
    new = unary_union([p['plaza'], p['esp']]).intersection(p['paved'])
    ring = p['ring'].intersection(p['paved']).difference(new)
    L.cover(
        m,
        p['paved'].difference(unary_union([new, ring, p['works'], p['works2'], p['ramp'], *p['tip']])),
        H,
        STREET,
        KERB,
        0.2,
    )
    holes = unary_union([*p['beds'], *p['small'], p['lawn'], p['rim'], *p['grass']])
    L.cover(m, new.difference(unary_union([holes, p['works']])), H, STONE, KERB, 0.2)
    for g in ('works', 'works2'):
        L.cover(m, p[g].intersection(p['area']), H - 0.05, A3((0.24, 0.205, 0.16)))
    L.cover(m, unary_union(p['tip']), H + 0.05, LAWN, A3((0.20, 0.19, 0.17)), 0.1)
    # The ramp to the motorway, under a grille
    r = p['ramp'].difference(p['road'].buffer(-1))
    L.cover(m, r.intersection(box(-2540, -2230, -2478, -2190)), H, STREET)
    r = r.intersection(box(-2478, -2230, -2430, -2180))
    L.cover(m, r, H - 0.05, A3((0.03, 0.03, 0.032)))
    x0, y0, x1, y1 = r.bounds
    bars = unary_union([LineString([(x, y0), (x - 5, y1)]).buffer(0.13) for x in np.arange(x0, x1 + 5, 1.6)])
    L.cover(m, r.intersection(bars), H + 0.02, A3((0.28, 0.28, 0.27)))
    disc = Point(OBELISK).buffer(13, 32)
    walk = p['ring'].difference(Point(OBELISK).buffer(19.5, 32)).intersection(box(-2430, -2230, -2380, -2160))
    L.cover(m, ring.difference(unary_union([disc, walk])), H, DIRT, KERB, 0.2)
    L.cover(m, ring.intersection(unary_union([disc, walk])), H + 0.03, STONE, STONE, 0.05)
    L.cover(m, p['lawn'], H + 0.1, LAWN)
    rg = np.random.default_rng(3)  # worn patches
    for k in range(26):
        t, d = rg.uniform(0, 6.28), rg.uniform(1.2, 4.2)
        c = np.array(p['lawn'].centroid.coords[0]) + (np.cos(t) * rg.uniform(0, 27), np.sin(t) * rg.uniform(0, 17))
        g = af.scale(Point(c).buffer(1, 3), d * 1.5, d).intersection(p['lawn'].buffer(-0.5))
        L.cover(m, g, H + 0.12 + k * 0.002, A3(LAWN, (0.86, 0.93, 1.08)[k % 3]) if k % 4 else A3((0.11, 0.115, 0.042)))
    L.cover(m, p['rim'], H + 0.12, A3(STONE, 0.72), A3(STONE, 0.8), 0.15)
    # The joints of the paving, wide apart, as in the photos: bands of darker stone that run to the east
    core = p['plaza'].difference(unary_union([holes, p['works']])).buffer(-0.3)
    bands = unary_union([box(-2620, y, -2380, y + 0.35) for y in np.arange(-2283, -2206, 7.5)])
    L.cover(m, core.intersection(af.rotate(bands, 12, (-2520, -2245))), H + 0.02, A3(STONE, 0.86))
    rg = np.random.default_rng(12)
    GREEN = [A3(c) for c in ((0.05, 0.095, 0.03), (0.075, 0.115, 0.04), (0.13, 0.14, 0.055), (0.10, 0.075, 0.12))]
    for b in [*p['beds'], *p['small'], *p['grass']]:
        b = b.intersection(p['area']).difference(p['lawn'])
        if b.is_empty or b.area < 1:
            continue
        L.cover(m, b, H + 0.04, SOIL if b.area < 900 else A3(SOIL, 0.9), A3((0.20, 0.19, 0.17)), 0.1)
        x0, y0, x1, y1 = b.bounds
        n = int((x1 - x0) * (y1 - y0) * 0.42)
        q = np.column_stack([rg.uniform(x0, x1, n), rg.uniform(y0, y1, n)])
        for x, y in q[sh.contains_xy(b.buffer(-0.35), q[:, 0], q[:, 1])][: 60 + int(b.area * 0.16)]:
            z, r, h, c = (
                L.at(x, y) + H,
                rg.uniform(0.6, 1.25),
                rg.uniform(0.35, 0.75),
                GREEN[rg.choice(4, p=(0.4, 0.33, 0.17, 0.1))],
            )
            t = rg.uniform(0, 6.3) + np.arange(6) * 2 * np.pi / 5
            e = [(x + np.cos(v) * r, y + np.sin(v) * r, z) for v in t]
            u = [(x + np.cos(v + 0.5) * r * 0.6, y + np.sin(v + 0.5) * r * 0.6, z + h) for v in t]
            for a in range(5):
                m.quad([e[a], e[a + 1], u[a], u[a]], c)
                m.quad([e[a + 1], u[a + 1], u[a], u[a]], c)
            m.quad([u[0], u[1], u[2], u[3]], c)
            m.quad([u[0], u[3], u[4], u[4]], c)
    # Paint. Lanes stop where two streets meet
    road = p['road'].buffer(-0.3)
    lanes = [(n, l.buffer(n * 1.65)) for _, n, l, _ in p['lines']]
    zebra, dash, edge = [], [], []
    for c in p['cross']:
        k = c.intersection(p['road'])
        for g in getattr(k, 'geoms', [k]):
            if g.geom_type != 'LineString' or g.length < 4:
                continue
            for a in np.arange(0.5, g.length - 0.5, 1.15):
                zebra.append(substring(g, a, a + 0.55).buffer(1.9, cap_style='flat'))
    stop = unary_union([c.buffer(5) for c in p['cross']])
    for name, n, l, one in p['lines']:
        for k in range(1, n):
            o = l.parallel_offset(abs(k - n / 2) * 3.3, 'left' if k > n / 2 else 'right') if k != n / 2 else l
            solid = name == 'Avenida Providencia' and k == 1
            for s in getattr(o, 'geoms', [o]):
                for a in np.arange(0, s.length - 3, 3.0 if solid else 8.0):
                    g = substring(s, a, a + 3)
                    if g.length < 1 or sum(b.contains(g.centroid) for _, b in lanes) > 1 or stop.intersects(g):
                        continue
                    (edge if solid else dash).append(g.buffer(0.13, cap_style='flat'))
    for g, c, h in ((dash, WHITE, 0.24), (edge, YELLOW, 0.24), (zebra, WHITE, 0.26)):
        L.cover(m, unary_union(g).intersection(road), h, c)
    b = unary_union([l.buffer(1.1, cap_style='flat') for l in p['bike']]).intersection(p['area'])
    L.cover(m, b.intersection(road).difference(unary_union(zebra)), 0.25, BLUE)
    L.cover(
        m, b.intersection(p['paved']).difference(unary_union([holes, p['works']])), H + 0.03, A3((0.13, 0.13, 0.135))
    )


def blob(m, c, r, col, yaw=0.0, pitch=0.0, n=8, k=5):
    """An ellipsoid: half sizes along, across and up. yaw: direction it points to, pitch: how much it looks up."""
    cy, sy, cp, sp = np.cos(yaw), np.sin(yaw), np.cos(pitch), np.sin(pitch)

    def at(i, j):
        t, f = 2 * np.pi * i / n, np.pi * (j / k - 0.5)
        x, y, z = r[0] * np.cos(f) * np.cos(t), r[1] * np.cos(f) * np.sin(t), r[2] * np.sin(f)
        x, z = x * cp - z * sp, x * sp + z * cp
        return c[0] + x * cy - y * sy, c[1] + x * sy + y * cy, c[2] + z

    for i in range(n):
        for j in range(k):
            m.quad([at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)], col)


def baquedano(m, L):
    """The general on his horse, facing west, on the stepped plinth of the map."""
    G = A3((0.17, 0.19, 0.12))
    B = A3((0.035, 0.033, 0.03))
    p = Polygon(plan()['ways'][STATUE][1])
    x, y = p.centroid.coords[0]
    z = float(L.at(x, y)) + 0.35
    yaw = np.pi - 0.23
    f = Frame(m, z, (x, y), (np.cos(yaw + np.pi / 2), np.sin(yaw + np.pi / 2)))  # x to the back of the horse
    for s, h0, h1 in ((1, -0.5, 0.5), (0.8, 0.5, 1.0), (0.62, 1.0, 1.5)):
        r = ccw(np.asarray(af.scale(p, s, s).exterior.coords)[:-1])
        lid(m, [r], z + h1, G)
        for a, b in zip(r, np.roll(r, -1, 0)):
            m.quad([(*a, z + h0), (*b, z + h0), (*b, z + h1), (*a, z + h1)], A3(G, 0.85))
    for a, b, h0, h1, k in (
        (2.6, 1.75, 1.5, 2.3, 1),
        (2.05, 1.25, 2.3, 5.2, 0.9),
        (2.3, 1.5, 5.2, 5.5, 1.1),
        (2.15, 1.35, 5.5, 5.8, 1),
    ):
        f.box(-a, a, -b, b, h0, h1, A3(G, k))
    for s in (-1, 1):
        w = Wall(f, (-2.05, -1.25), (2.05, -1.25)) if s < 0 else Wall(f, (2.05, 1.25), (-2.05, 1.25))
        w.rect(0.6, 3.5, 2.8, 4.8, 0.05, A3(G, 0.6))
    d = np.array([np.cos(yaw), np.sin(yaw)])
    e = np.array([-d[1], d[0]])
    at = lambda a, b, h: (*(np.array([x, y]) + d * a + e * b), z + 5.8 + h)
    blob(m, at(0, 0, 1.75), (1.15, 0.42, 0.48), B, yaw)
    blob(m, at(0.75, 0, 1.85), (0.5, 0.4, 0.55), B, yaw)
    blob(m, at(-0.8, 0, 1.85), (0.55, 0.44, 0.5), B, yaw)
    blob(m, at(1.3, 0, 2.45), (0.72, 0.2, 0.33), B, yaw, 0.95)
    blob(m, at(1.85, 0, 2.85), (0.42, 0.14, 0.18), B, yaw, -0.75)
    blob(m, at(-1.45, 0, 1.45), (0.65, 0.13, 0.16), B, yaw, 1.3)
    for a, b, k in ((0.85, 0.22, 0.15), (0.8, -0.22, 0.0), (-0.85, 0.24, -0.3), (-0.8, -0.24, -0.1)):
        m.bar(at(a, b, 1.6), at(a + k * 0.5, b, 0.8), 0.24, B)
        m.bar(at(a + k * 0.5, b, 0.8), at(a + k, b, 0.0), 0.16, B)
    blob(m, at(0.0, 0, 2.65), (0.25, 0.3, 0.55), B, yaw)
    blob(m, at(0.03, 0, 3.38), (0.17, 0.15, 0.2), B, yaw)
    blob(m, at(0.05, 0, 3.55), (0.2, 0.17, 0.09), B, yaw)
    for s in (-1, 1):
        m.bar(at(0.0, s * 0.3, 2.2), at(0.35, s * 0.46, 1.75), 0.24, B)
        m.bar(at(0.35, s * 0.46, 1.75), at(0.2, s * 0.48, 1.1), 0.18, B)
        m.bar(at(0.0, s * 0.33, 3.0), at(0.45, s * 0.15, 2.5), 0.15, B)


def monuments(m, L):
    S = A3((0.42, 0.40, 0.36))
    # Obelisk to President Balmaceda, 24 m
    x, y = OBELISK
    z = float(L.at(x, y)) + 0.3
    f = Frame(m, z, (x, y), (0.42, -0.91))
    f.square(
        0,
        0,
        [
            (3.4, -0.5, S),
            (3.4, 0.6, S),
            (2.6, 0.61, S),
            (2.6, 3.6, S),
            (2.1, 3.9, S),
            (1.75, 4.0, S),
            (1.1, 22.4, S),
            (0, 24, S),
        ],
    )
    # Genio de la Libertad: a winged figure and a lion on a plinth
    B = A3((0.05, 0.055, 0.045))
    x, y = -2590.0, -2221.6
    z = float(L.at(x, y)) + 0.3
    f = Frame(m, z, (x, y), (0.2, 0.98))
    f.box(-4.5, 4.5, -2.5, 2.5, -0.5, 0.5, S)
    f.box(-2.2, 2.2, -1.2, 1.2, 0.5, 3.6, S)
    blob(m, (x, y, z + 4.2), (1.3, 0.5, 0.6), B, 0.2)
    blob(m, (x + 1.3, y + 0.25, z + 4.6), (0.5, 0.45, 0.5), B, 0.2)
    blob(m, (x - 0.5, y, z + 5.6), (0.35, 0.35, 1.2), B)
    blob(m, (x - 0.5, y, z + 6.9), (0.22, 0.2, 0.27), B)
    for s in (-1, 1):
        m.quad(
            [
                (x - 0.6, y, z + 6.2),
                (x - 1.2 + s, y + s * 0.6, z + 7.4),
                (x - 1.3 + s * 1.2, y + s * 0.8, z + 6.0),
                (x - 0.6, y, z + 5.2),
            ],
            B,
        )
    # Gabriela Mistral: 16 upright steel fins, 10 m at the west end and 7.5 m at the east end, with her face drawn across both sides
    q = plan()['ways'][MISTRAL][1]
    x, y = q[:4].mean(0)
    z = float(L.at(x, y)) + 0.35
    f = Frame(m, z, (x, y), (0.035, 0.999))
    f.box(-10.6, 10.6, -1.7, 1.7, -0.4, 0.45, S)
    f.box(-10.2, 10.2, -1.0, 1.0, 0.45, 1.3, S)
    for k in range(16):
        a = -9.2 + k * 1.225
        top = 7.5 + 2.5 * (1 - k / 15) ** 1.6
        c, s = np.cos(0.62) * 0.62, np.sin(0.62) * 0.62
        hs = np.linspace(1.3, top, 15)
        for side in (-1, 1):
            p0, p1 = (a - c, -s), (a + c, s)
            n = np.array([-s, c]) * 0.12 / 0.62 * side
            for h0, h1 in zip(hs, hs[1:]):
                h, u = (h0 + h1) / 2 - 1.3, (a / 9.8) * -side
                v = 0.60
                r = np.hypot((u - 0.05) / 0.52, (h - 5.0) / 3.0)
                face = np.hypot((u + 0.08) / 0.34, (h - 4.3) / 2.1)
                if r < 1:
                    v = 0.09
                if face < 1:
                    v = 0.42 if u < 0.05 else 0.26
                    if abs(h - 4.9) < 0.3 and 0.25 < abs(u + 0.08) / 0.34 < 0.75:
                        v = 0.07
                    if abs(h - 3.0) < 0.25 and abs(u + 0.08) < 0.13:
                        v = 0.13
                elif h < 2.3 and abs(u) < 0.75 - 0.18 * h:
                    v = 0.07
                P, R = (np.array(p0) + n, np.array(p1) + n) if side < 0 else (np.array(p1) + n, np.array(p0) + n)
                f.quad([(*P, h0), (*R, h0), (*R, h1), (*P, h1)], A3((v, v, v * 0.98)))
        n = np.array([-s, c]) * 0.12 / 0.62
        for e in ((a - c, -s), (a + c, s)):
            P, R = np.array(e) + n, np.array(e) - n
            if e[0] > a:
                P, R = R, P
            f.quad([(*P, 1.3), (*R, 1.3), (*R, top), (*P, top)], A3((0.5, 0.5, 0.49)))
        f.quad(
            [
                (a - c - n[0], -s - n[1], top),
                (a + c - n[0], s - n[1], top),
                (a + c + n[0], s + n[1], top),
                (a - c + n[0], -s + n[1], top),
            ],
            A3((0.5, 0.5, 0.49)),
        )


def fence(m, L, g, G):
    r = np.asarray(orient(g.buffer(-0.4)).exterior.segmentize(8).coords)
    z = L.at(r[:, 0], r[:, 1]) + 0.2
    for i in range(len(r) - 1):
        d = r[i + 1] - r[i]
        k = np.array([d[1], -d[0]]) / np.hypot(*d) * 0.12
        a, b = [(*(r[i] + o), z[i]) for o in (k, -k)], [(*(r[i + 1] + o), z[i + 1]) for o in (k, -k)]
        up = lambda q: (q[0], q[1], q[2] + 3.4)
        m.quad([a[0], b[0], up(b[0]), up(a[0])], G)
        m.quad([b[1], a[1], up(a[1]), up(b[1])], A3(G, 0.75))
        m.quad([up(a[0]), up(b[0]), up(b[1]), up(a[1])], G)


def works(m, L):
    """The site of metro line 7, there until 2028: a green fence, the shaft, huts and a yellow crane."""
    G = A3((0.085, 0.15, 0.055))
    Y = A3((0.62, 0.34, 0.02))
    W = A3((0.50, 0.52, 0.53))
    for w in ('works', 'works2'):
        fence(m, L, plan()[w], G)
    x, y = SHAFT
    z = float(L.at(x, y))
    K = A3((0.30, 0.28, 0.25))
    m.lathe(
        x,
        y,
        z,
        [
            (8.6, -0.5, K, 0),
            (8.6, 1.3, K, 0),
            (7.9, 1.31, K, 0),
            (7.9, 0.45, A3((0.02, 0.02, 0.02)), 0),
            (0, 0.46, K, 0),
        ],
        32,
    )
    f = Frame(m, float(L.at(-2452, -2247)) + 0.2, (-2452, -2247), (-0.39, 0.92))
    f.box(-8, 12, -5.2, 0.2, 0, 3.0, W, A3((0.62, 0.64, 0.66)))
    f.box(-3, 11, -4.2, -0.6, 3.0, 5.6, W, A3((0.62, 0.64, 0.66)))
    f = Frame(m, float(L.at(-2482, -2258.5)) + 0.2, (-2482, -2258.5), (-0.2, 0.98))
    f.box(-5.5, 4.5, -2.6, 2.6, 0, 3.2, A3((0.02, 0.22, 0.10)))
    f.roof(-5.5, 4.5, -2.6, 2.6, 3.2, 1.3, A3((0.45, 0.46, 0.46)), A3((0.02, 0.22, 0.10)), 0.4)
    # Crane: a lattice mast and its arm, over the shaft
    x, y = -2471.0, -2246.0
    z = float(L.at(x, y))
    T = 37.0

    def lattice(p, d, n, a, b, w, t):
        """n steps of size |d| from p, with corners at +-w along a and b."""
        c = [np.array(p, float) + a * i * w + b * j * w for i, j in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
        for q in c:
            m.bar(q, q + d * n, t, Y)
        for k in range(n):
            for i in range(4):
                u, v = c[i], c[(i + 1) % 4]
                m.bar(u + d * k, v + d * (k + 1), t * 0.6, Y)
                m.bar(u + d * (k + 1), v + d * (k + 1), t * 0.6, Y)

    E3 = np.eye(3)
    lattice((x, y, z), E3[2] * 2.3, 16, E3[0], E3[1], 0.85, 0.22)
    d = np.array([0.93, -0.37, 0.0])
    s = np.array([0.37, 0.93, 0.0])
    lattice(np.array([x, y, z + T + 0.9]) - d * 12, d * 2.4, 22, s, E3[2], 0.6, 0.2)
    top = np.array([x, y, z + T + 6.5])
    for q in (-11, 24, 38):
        m.bar(top, np.array([x, y, z + T + 1.5]) + d * q, 0.12, Y)
    for a in (-0.7, 0.7):
        m.bar(np.array([x, y, z + T]) + s * a, top, 0.22, Y)
    f = Frame(m, z + T, (x, y), (0.37, 0.93))
    f.box(-12, -8.5, -0.9, 0.9, -1.0, 1.2, A3((0.35, 0.35, 0.34)))
    f.box(1.0, 2.6, -2.0, -0.6, -1.2, 1.0, A3((0.5, 0.5, 0.5)))


# --- The signs. Letters drawn by hand, 1 unit high
el = lambda x, y, a, b: af.scale(Point(x, y).buffer(1, 12), a, b)
pen = lambda w, *p: LineString(p).buffer(w / 2, cap_style='flat', join_style='mitre', mitre_limit=3)


def canon():
    c = el(0.66, 0.5, 0.66, 0.58).difference(el(0.86, 0.5, 0.50, 0.46)).difference(box(0.98, 0.16, 2, 0.78))
    c = c.union(Polygon([(0.86, 1.03), (1.24, 1.0), (1.18, 0.66), (1.02, 0.86)])).union(
        Polygon([(1.0, 0.03), (1.26, 0.2), (1.2, 0.27), (0.95, 0.12)])
    )
    n = unary_union(
        [
            box(0.0, 0, 0.28, 0.98),
            box(0.60, 0, 0.88, 0.68),
            el(0.56, 0.66, 0.32, 0.33).difference(el(0.47, 0.6, 0.13, 0.27)).intersection(box(0.2, 0.6, 1, 1.2)),
            box(-0.07, 0, 0.33, 0.07),
            box(0.55, 0, 0.96, 0.07),
            Polygon([(-0.1, 0.9), (0.2, 1.02), (0.2, 0.8)]),
        ]
    )
    a = unary_union(
        [
            box(0.50, 0, 0.78, 0.7),
            el(0.40, 0.67, 0.38, 0.33).difference(el(0.35, 0.62, 0.16, 0.24)).intersection(box(0, 0.62, 1, 1.2)),
            el(0.31, 0.27, 0.32, 0.28).difference(el(0.40, 0.28, 0.12, 0.18)),
            box(0.7, 0, 0.88, 0.09),
        ]
    )
    o = el(0.47, 0.49, 0.47, 0.51).difference(af.rotate(el(0.47, 0.49, 0.17, 0.41), 14))
    x, r = 1.36, [c]
    for g, w in ((a, 0.99), (n, 1.04), (o, 1.04), (n, 1.0)):
        r.append(af.translate(g, x))
        x += w
    return unary_union(r), x


def wom():
    w = pen(0.25, (0, 1.08), (0.20, 0.02), (0.42, 0.75), (0.64, 0.02), (0.84, 1.08))
    o = box(1.26, 0.2, 1.66, 0.8).buffer(0.2).difference(box(1.36, 0.3, 1.56, 0.7).buffer(0.05))
    n = pen(0.25, (2.05, -0.08), (2.14, 0.98), (2.46, 0.3), (2.78, 0.98), (2.87, -0.08))
    return af.rotate(unary_union([w, o, n]).intersection(box(-0.3, 0, 3.2, 1)), 5, (1.4, 0.5)), 2.95


def fintual():
    w = 0.14
    bow = lambda x, y, r, a, b: LineString(
        [(x + r * np.cos(t), y + r * np.sin(t)) for t in np.linspace(a, b, 14)]
    ).buffer(w / 2, cap_style='flat')
    pi = np.pi
    g = [
        box(0, 0, w, 1),
        box(0, 1 - w, 0.56, 1),
        box(0, 0.45, 0.5, 0.45 + w),
        box(0.70, 0, 0.70 + w, 0.7),
        el(0.77, 0.9, 0.09, 0.09),
        box(1.00, 0, 1.00 + w, 0.7),
        bow(1.27, 0.43, 0.20, 0, pi),
        box(1.40, 0, 1.40 + w, 0.45),
        box(1.75, 0.12, 1.75 + w, 0.95),
        box(1.64, 0.58, 2.06, 0.70),
        bow(1.98, 0.18, 0.16, pi, 1.6 * pi),
        box(2.20, 0.25, 2.20 + w, 0.7),
        bow(2.47, 0.27, 0.20, pi, 2 * pi),
        box(2.60, 0, 2.60 + w, 0.7),
        bow(3.13, 0.35, 0.28, 0, 2 * pi),
        box(3.36, 0, 3.36 + w, 0.7),
        box(3.68, 0, 3.68 + w, 1),
    ]
    return unary_union(g), 3.82


def letters(w, g, a0, h0, s, o, col, depth=0.0, o0=0.0):
    """A shape on the wall w, s metres per unit. depth: the letters stand that far out from o0."""
    for p in getattr(g, 'geoms', [g]):
        p = orient(p)
        rs = [np.asarray(r.coords)[:-1] for r in (p.exterior, *p.interiors)]
        A = np.concatenate(rs) * s + (a0, h0)
        for a, b, c in ec.triangulate_float64(A, np.cumsum([len(r) for r in rs]).astype('u4')).reshape(-1, 3):
            u, v = A[b] - A[a], A[c] - A[a]
            if u[0] * v[1] - u[1] * v[0] < 0:
                b, c = c, b
            w.poly([tuple(A[a]), tuple(A[b]), tuple(A[c])], o, col)
        if depth:
            for r in rs:
                q = r * s + (a0, h0)
                for a, b in zip(q, np.roll(q, -1, 0)):
                    w.f.m.quad(
                        [w.at(a[0], o0, a[1]), w.at(b[0], o0, b[1]), w.at(b[0], o, b[1]), w.at(a[0], o, a[1])],
                        A3(col, 0.6),
                    )


def turri(m, L):
    """The three Edificios Turri: cream walls, a grey band under the top floor and brown shutters. Outlines and heights (27 to 28.5 m) from the map."""
    import duckdb

    T = Transformer.from_crs(4326, 32719, always_xy=True).transform
    q = duckdb.connect()
    q.execute('load spatial')
    S = A3((0.50, 0.405, 0.275))
    BAND = A3((0.33, 0.30, 0.25))
    BROWN = A3((0.10, 0.045, 0.025))
    SHOP = A3((0.10, 0.09, 0.08))
    R = A3((0.30, 0.285, 0.26))
    STEEL = A3((0.10, 0.10, 0.10))
    z = float(L.at(-2519, -2333)) + 0.2
    f = Frame(m, z, (-2519, -2340), (0.2, -0.98))
    m.z = z
    rows = q.execute(
        "select height,ST_AsWKB(geom) from 'data/overture/p.parquet' where building_id=?", [TURRI]
    ).fetchall()
    rows = [
        (h, sh.transform(sh.from_wkb(bytes(b)), lambda a: np.column_stack(T(a[:, 0], a[:, 1])) - C)) for h, b in rows
    ]
    courts = unary_union(
        [g.buffer(0.2, join_style='mitre') for h, g in rows if h < 7]
    )  # light wells, open to the plaza
    for h, g in rows:
        if 26 < h < 29:
            g = g.difference(courts)
        r = ccw(np.asarray(orient(g).exterior.simplify(0.15).coords)[:-1])
        lid(m, [r], z + h, R)
        for a, b in zip(r, np.roll(r, -1, 0)):
            w = Wall(f, a, b, world=True)
            w.rect(0, w.L, -2, h, 0, S if h < 29 else A3(S, 0.8))
            if not 26 < h < 29 or w.L < 0.5:
                continue
            w.rect(0, w.L, h - 3.75, h - 3.2, 0.06, BAND)
            w.block(0, w.L, h - 0.15, h + 0.75, 0.05, S, -0.3)
            w.block(-0.05, w.L + 0.05, 3.7, 4.1, 0.25, BAND)
            if w.L > 2:
                w.rect(0.35, w.L - 0.35, 0.2, 3.3, 0.07, SHOP)
            if w.L < 1.9:
                continue
            n = max(1, int(round(w.L / 3.4)))
            for k in range(n):
                c = (k + 0.5) * w.L / n
                wd = min(0.55 if w.L < 2.6 else 0.7, w.L / 2 - 0.3)
                for i in range(7):
                    y = 5.0 + i * (h - 5.4) / 7
                    w.rect(c - wd, c + wd, y, y + 1.55, 0.06, DARK)
                    for s in (-1, 1):
                        if wd > 0.5:
                            w.rect(c + s * wd - 0.22, c + s * wd + 0.22, y - 0.03, y + 1.58, 0.1, BROWN)
    # The awning of the Teatro Universidad de Chile
    w = Wall(f, (-2508.0, -2333.6), (-2529.5, -2338.3), world=True)
    w.block(1.5, w.L - 1.5, 3.2, 4.9, 2.6, A3((0.015, 0.11, 0.27)), 0)

    WHITE = A3((0.74, 0.75, 0.76))
    signs = [
        ((-2466.5, -2326.8), (-2497.6, -2332.6), 27.0, 24.5, 6.0, A3((0.075, 0.012, 0.24))),
        ((-2504.6, -2335.2), (-2535.2, -2341.6), 28.5, 28.0, 6.0, WHITE),
        ((-2541.8, -2343.6), (-2573.0, -2350.3), 28.0, 23.0, 6.2, WHITE),
    ]
    for (p, q, h, wd, ht, col), (g, n) in zip(signs, (wom(), canon(), fintual())):
        w = Wall(f, p, q, world=True)
        a0, h0 = (w.L - wd) / 2, h + 1.1
        w.block(a0, a0 + wd, h0, h0 + ht, -0.9, col, -1.3)
        w.rect(a0 + wd, a0, h0, h0 + ht, -1.34, A3((0.22, 0.22, 0.22)))
        for a in np.linspace(a0 + 0.6, a0 + wd - 0.6, 8):
            m.bar(w.at(a, -1.5, h - 0.2), w.at(a, -1.5, h0 + ht - 0.3), 0.16, STEEL)
            m.bar(w.at(a, -5.0, h - 0.2), w.at(a, -1.5, h0 + ht * 0.8), 0.13, STEEL)
        m.bar(w.at(a0, -1.5, h0), w.at(a0 + wd, -1.5, h0), 0.2, STEEL)
        if col is not WHITE:
            s = 4.6
            letters(w, g, a0 + (wd - n * s) / 2 + 0.3, h0 + 1.7, s, 0.3, A3((0.72, 0.70, 0.64)), 1, -0.5)
        elif wd > 25:
            s = 3.35
            letters(w, g, a0 + (wd - n * s) / 2, h0 + 1.35, s, -0.8, A3((0.52, 0.008, 0.03)))
        else:
            s = 3.5
            a = a0 + 2.6
            letters(w, el(0.62, 0.72, 0.42, 0.42), a, h0 + 1.0, s, -0.85, A3((0.22, 0.52, 0.72)))
            drop = el(0.02, 0.86, 0.72, 0.86).intersection(box(0, 0, 0.75, 0.86))
            letters(w, drop, a, h0 + 1.0, s, -0.8, A3((0.01, 0.12, 0.36)))
            letters(w, g, a + 4.9, h0 + 1.35, s, -0.8, A3((0.03, 0.04, 0.055)))


def furniture(m, L):
    """Lamp posts and the bus shelter on Providencia, placed from photos."""
    K = A3((0.10, 0.13, 0.11))
    for x, y in (
        (-2606, -2262),
        (-2597, -2240),
        (-2581, -2277),
        (-2553, -2225),
        (-2520, -2225),
        (-2502, -2262),
        (-2520, -2281),
        (-2470, -2228),
        (-2440, -2222),
        (-2436, -2207),
        (-2575, -2212),
        (-2412, -2226),
    ):
        z = float(L.at(x, y))
        m.bar((x, y, z), (x, y, z + 11), 0.2, K)
        m.bar((x - 0.9, y, z + 11), (x + 0.9, y, z + 11), 0.26, K)
    f = Frame(m, float(L.at(-2457, -2290)) + 0.35, (-2457.0, -2292.2), (0.33, -0.94))
    W = A3((0.66, 0.67, 0.67))
    f.box(-14, 14, -1.6, 1.6, 2.9, 3.25, W)
    for a in np.linspace(-13, 13, 7):
        f.box(a - 0.1, a + 0.1, 0.9, 1.1, 0, 2.9, A3((0.3, 0.3, 0.3)))
    f.box(-13, 13, 0.98, 1.02, 0.3, 2.4, A3((0.10, 0.13, 0.14)))


def build(m, zat):
    L = Land()
    surface(m, L)
    baquedano(m, L)
    monuments(m, L)
    works(m, L)
    turri(m, L)
    furniture(m, L)
