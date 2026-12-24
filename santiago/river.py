"""The Mapocho as a real channel: data/web/river.bin. The ground is cut open along the river, with walls or sloping banks, the bed, the water and the bridges.
Outline of the water: Overture. Bridges, centre line and the path beside the water: OpenStreetMap. Depths, slopes and the shape of the bridges: see README.md."""

import json, os, time, urllib.request as U, urllib.parse as Q
import numpy as np, duckdb, shapely as sh
import mapbox_earcut as ec
from pyproj import Transformer
from scipy.ndimage import gaussian_filter1d
from shapely.geometry import LineString, MultiPoint, Point, Polygon, box
from shapely.ops import linemerge, unary_union
from shapely.prepared import prep
from pack import manifest, write, planes, diff

C = np.array([350602, 6301337])
T = Transformer.from_crs(4326, 32719, always_xy=True).transform
AREA = box(-12800, -3000, 9900, 6400)
# The walled channel runs from the Canal San Carlos to Autopista Central. Beyond both ends the banks slope
WALL_FROM, WALL_TO = (72, 714), (-5129, -1498)
DEEP, SHALLOW = (
    5.0,
    3.8,
)  # street to water. 5 m: Alfredo Edwards, engineer, in Emol, 27 September 2026. 3.8 m: estimated
BENCH = 1.2  # the path beside the water, above it (from photos)
PLAIN, STONE, WATER, GRAVEL, GRASS, PATH = range(6)  # surfaces, drawn by the shader in scene.js
F = 'data/osm/mapocho.json'


def osm():
    if not os.path.exists(F):
        b = '(-33.4460,-70.7600,-33.3500,-70.5200)'
        q = f"""[out:json][timeout:90];(way["bridge"]["highway"]{b};way["bridge"]["railway"]{b};way["man_made"="bridge"]{b};
way["highway"="cycleway"]{b};way["waterway"="river"]["name"="Río Mapocho"](-33.5,-70.9,-33.3,-70.3););out body geom;"""
        for i in range(9):  # the servers fail often
            try:
                h = ('overpass-api.de', 'overpass.kumi.systems', 'overpass.private.coffee')[i % 3]
                r = U.Request(
                    f'https://{h}/api/interpreter',
                    data=Q.urlencode({'data': q}).encode(),
                    headers={'User-Agent': 'map-data-check/1.0'},
                )
                d = json.load(U.urlopen(r, timeout=100))
                break
            except Exception as e:
                print(i, e)
                time.sleep(5)
        else:
            raise SystemExit('Overpass does not answer')
        os.makedirs('data/osm', exist_ok=True)
        json.dump(d, open(F, 'w'))
    return [
        (e['id'], e.get('tags', {}), np.array([T(p['lon'], p['lat']) for p in e['geometry']]) - C)
        for e in json.load(open(F))['elements']
    ]


def over(sql):
    q = duckdb.connect()
    q.execute('load spatial')
    r = q.execute(sql).fetchall()
    g = sh.transform(sh.from_wkb([bytes(x[-1]) for x in r]), lambda c: np.column_stack(T(c[:, 0], c[:, 1])) - C)
    return [(x[:-1], a) for x, a in zip(r, g) if a.intersects(AREA)]


def polys(g):
    if g.is_empty:
        return []
    return [p for p in getattr(g, 'geoms', [g]) if p.geom_type == 'Polygon' and p.area > 0.02]


def lines(g):
    if g.is_empty:
        return []
    if g.geom_type == 'MultiLineString':
        g = linemerge(g)
    return [p for p in getattr(g, 'geoms', [g]) if p.geom_type in ('LineString', 'LinearRing') and p.length > 0.05]


# ---- the ground as the page draws it: triangles between points 20 m apart, or 40 m on phones
_t = json.load(open('data/scene/terrain.json'))['near']
E0, N0, ST = _t['e0'], _t['n0'], _t['step']
_z = np.fromfile('data/scene/near_z.bin', '<f4').reshape(_t['rows'], _t['cols']).round(1)


def ground(p):
    p = np.asarray(p, float).reshape(-1, 2)
    c, r = (p[:, 0] - E0) / ST, (N0 - p[:, 1]) / ST
    j, i = np.floor(c).astype(int), np.floor(r).astype(int)
    a, b = c - j, r - i
    q, u, l, d = _z[i, j], _z[i, j + 1], _z[i + 1, j], _z[i + 1, j + 1]
    return np.where(a + b < 1, q + a * (u - q) + b * (l - q), d + (1 - a) * (l - d) + (1 - b) * (u - d))


def node(r, most=10.0):
    """Points of a ring, with extra ones where it crosses the edges of the ground's triangles, so that both meet without gaps."""
    r = np.asarray(r)[:, :2]
    out = []
    for p, q in zip(r[:-1], r[1:]):
        t = {0.0}
        a, b = [np.array([(v[0] - E0) / ST, (N0 - v[1]) / ST]) for v in (p, q)]
        for f in (lambda v: v[0], lambda v: v[1], lambda v: v[0] + v[1]):
            u, v = f(a), f(b)
            for k in range(int(np.ceil(min(u, v))), int(np.floor(max(u, v))) + 1):
                if abs(v - u) > 1e-9:
                    t.add((k - u) / (v - u))
        t = np.array(sorted(x for x in t if 0 <= x < 1))
        L = np.hypot(*(q - p))
        t = t[np.concatenate([[True], np.diff(t) * L > 0.02])]
        e = np.append(t, 1)
        t = np.concatenate([np.linspace(x, y, int(np.ceil((y - x) * L / most)) + 1)[:-1] for x, y in zip(e, e[1:])])
        out.append(p + (q - p) * t[:, None])
    return np.concatenate(out)


def noded(g, most=10.0):
    return unary_union(
        [Polygon(node(p.exterior.coords, most), [node(i.coords, most) for i in p.interiors]) for p in polys(g)]
    )


def tri(p):
    """Triangles of a polygon, counter-clockwise seen from above."""
    R = [np.array(r.coords)[:-1, :2] for r in [p.exterior, *p.interiors]]
    A = np.concatenate(R)
    t = ec.triangulate_float64(A, np.cumsum([len(r) for r in R]).astype('u4')).reshape(-1, 3).astype(int)
    a, b, c = A[t[:, 0]], A[t[:, 1]], A[t[:, 2]]
    s = (b[:, 0] - a[:, 0]) * (c[:, 1] - a[:, 1]) - (b[:, 1] - a[:, 1]) * (c[:, 0] - a[:, 0])
    t[s < 0] = t[s < 0][:, ::-1]
    return A, t[abs(s) > 1e-6]


def cells(g, d):
    """Cut into squares in step with the ground, so that long shapes follow the slope of the river."""
    x0, y0, x1, y1 = g.bounds
    pg = prep(g)
    for i in range(int((x0 - E0) // d), int((x1 - E0) // d) + 1):
        for j in range(int((y0 - N0) // d), int((y1 - N0) // d) + 1):
            b = box(E0 + i * d, N0 + j * d, E0 + (i + 1) * d, N0 + (j + 1) * d)
            if pg.intersects(b):
                yield from polys(g.intersection(b))


class River:
    def __init__(s):
        s.osm = osm()
        s.R = linemerge([LineString(c) for _, t, c in s.osm if t.get('waterway') == 'river'])
        assert s.R.geom_type == 'LineString'
        s.sa, s.sb = s.R.project(Point(WALL_FROM)), s.R.project(Point(WALL_TO))
        W = [
            g
            for (c,), g in over("select class,ST_AsWKB(geom) from 'data/overture/water.parquet' where class='river'")
            if g.geom_type.endswith('Polygon') and g.distance(s.R) < 40
        ]
        s.W = W = unary_union(W).intersection(AREA)
        town = s.R.segmentize(20)
        k = [q for q in town.coords if s.sa < s.R.project(Point(q)) < s.sb]
        s.town = Z = LineString(k).buffer(150, cap_style='flat')
        # The path beside the water: cycleways within reach of the water's edge, on the south side. Those on the north side are up on the street
        cyc = [LineString(c) for _, t, c in s.osm if t.get('highway') == 'cycleway' and 'bridge' not in t]
        near = W.buffer(7.5)
        cyc = [
            g
            for c in cyc
            for g in lines(c.intersection(near).intersection(Z).difference(W))
            if g.length > 30 and s.st(g.interpolate(0.5, normalized=True).coords)[1][0] > 0
        ]
        s.path = unary_union([c.buffer(4.2, cap_style='flat') for c in cyc])
        s.path = (
            s.path.buffer(30, join_style='mitre').buffer(-30, join_style='mitre').difference(W)
        )  # on under the bridges
        walled = W.intersection(Z).union(s.path).buffer(2.5, join_style='mitre').buffer(-2.5, join_style='mitre')
        # Sloping banks: up to 14 m past the water, but clear of streets and buildings
        w = W.difference(Z)
        pts = np.concatenate([np.array(r.coords) for p in polys(w.segmentize(4)) for r in [p.exterior, *p.interiors]])
        S = sh.line_locate_point(s.R, sh.points(pts))
        away = np.maximum(s.sa - S, S - s.sb)
        wide = unary_union([w, *sh.buffer(sh.points(pts), np.clip(away / 8, 0.5, 14))])
        WD = dict(motorway=15, trunk=14, primary=13, secondary=11, tertiary=9.5, residential=7.5, unclassified=7.5)
        keep = [
            g.buffer(WD.get(c, 5) / 2 + 2)
            for (c, f), g in over("select class,flags,ST_AsWKB(geom) from 'data/overture/roads.parquet'")
            if not (f and ('is_tunnel' in f or 'is_bridge' in f))
            and g.distance(w) < 25
            and c not in ('footway', 'path', 'steps')
        ]
        keep += [
            g.buffer(3)
            for _, g in over("select id,ST_AsWKB(geom) from 'data/overture/b.parquet' where ST_YMax(geom)>-33.45")
            if g.distance(w) < 25
        ]
        wide = wide.difference(unary_union(keep)).buffer(-1).buffer(1).union(w.buffer(0.4))
        P = wide.difference(Z).union(walled).buffer(0.6).buffer(-0.6)
        P = unary_union([Polygon(p.exterior) for p in polys(P) if p.area > 900]).simplify(0.25)
        s.P = P = noded(P.intersection(AREA))
        s.pb = P.boundary
        F_ = P.buffer(-0.9).intersection(Z).union(P.buffer(-6).union(W).difference(Z))
        s.F = F_.intersection(P.buffer(-0.35)).buffer(-0.2).buffer(0.2).simplify(0.15).segmentize(9)
        s.path = s.path.buffer(3).intersection(s.F.buffer(0.25)).difference(W.buffer(0.05)).buffer(-0.3).buffer(0.3)
        s.path = unary_union([p for p in polys(s.path) if p.area > 150]).segmentize(9)
        s.level()

    def st(s, p):
        """Distance along the river and across it (left bank positive)."""
        p = np.asarray(p, float).reshape(-1, 2)
        d = sh.line_locate_point(s.R, sh.points(p))
        a, b = (sh.get_coordinates(sh.line_interpolate_point(s.R, d + k)) for k in (-4, 4))
        t = (b - a) / np.hypot(*(b - a).T)[:, None]
        q = p - (a + b) / 2
        return d, t[:, 0] * q[:, 1] - t[:, 1] * q[:, 0]

    def level(s):
        """Water level along the river: below the lower bank, smoothed, and never uphill."""
        v = np.concatenate([np.array(r.coords)[:-1] for p in polys(s.P) for r in [p.exterior]])
        d, t = s.st(v)
        h = ground(v)
        s.S = np.arange(d.min() - 20, d.max() + 20, 10)
        lo = np.full((2, len(s.S)), np.nan)
        for k, m in enumerate((t > 0, t <= 0)):
            for i, x in enumerate(s.S):
                q = m & (abs(d - x) < 25)
                if q.any():
                    lo[k, i] = h[q].mean()
        lo = np.nanmin(lo, 0)
        lo = np.interp(s.S, s.S[np.isfinite(lo)], lo[np.isfinite(lo)])
        k = np.clip(np.maximum(s.sa - s.S, s.S - s.sb) / 300, 0, 1)
        y = gaussian_filter1d(lo - DEEP + (DEEP - SHALLOW) * k, 6)
        s.Y = np.minimum.accumulate(np.minimum(y, lo - 2.5))
        g = lo - s.Y
        c = (s.S > s.sa) & (s.S < s.sb)
        print(
            'depth, walled',
            np.percentile(g[c], [0, 5, 50, 95, 100]).round(1),
            'sloping',
            np.percentile(g[~c], [0, 5, 50, 95, 100]).round(1),
        )

    def y(s, p):
        return np.interp(s.st(p)[0], s.S, s.Y)


class Out:
    def __init__(s, r):
        s.r = r
        s.v = []
        s.i = []
        s.n = 0

    def add(s, p, y, t, col, kind, snap=False, u=None):
        """p: east, north. y: height above sea level, or above the ground with snap. u: along the river, and a second number for the surface"""
        n = len(p)
        e = np.zeros((n, 10))
        e[:, :2] = p
        e[:, 2] = y
        e[:, 3] = snap
        e[:, 4:7] = col
        e[:, 7] = kind
        if u is not None:
            e[:, 8:] = np.column_stack(u)
        s.v.append(e)
        s.i.append(np.asarray(t).reshape(-1, 3) + s.n)
        s.n += n

    def quads(s, a, b, ya, yb, col, kind=PLAIN, snap=False):
        """Upright band between two rows of points."""
        n = len(a)
        t = np.arange(n - 1)[:, None]
        s.add(
            np.concatenate([a, b]),
            np.concatenate([np.broadcast_to(ya, n), np.broadcast_to(yb, n)]),
            np.concatenate([t + [[0, 1, n]], t + [[1, n + 1, n]]]),
            col,
            kind,
            snap,
        )

    def kerb(s, l, w, y0, y1, col, snap=False):
        """Low wall along a line. y0, y1: numbers, or heights per point."""
        c = np.array(l.coords)[:, :2]
        d = np.gradient(c, axis=0)
        n = np.stack([-d[:, 1], d[:, 0]], 1) / np.maximum(np.hypot(*d.T), 1e-6)[:, None] * w / 2
        s.quads(c - n, c - n, y0, y1, col, snap=snap)
        s.quads(c + n, c + n, y1, y0, col, snap=snap)
        s.quads(c - n, c + n, y1, y1, col, snap=snap)

    def mesh(s, m):
        """From landmarks.Mesh, which holds finished corners."""
        v, i = m.done()
        s.add(np.stack([v[:, 0], -v[:, 2]], 1), v[:, 1], i, v[:, 8:11], PLAIN)


def channel(r, o):
    on = lambda A, g, e=0.02: sh.distance(sh.points(A), g) < e
    zone = prep(r.town)

    def foot(A):
        t = np.array([zone.contains(q) for q in sh.points(A)])
        return r.y(A) + np.where(t, -0.4, np.minimum(0.9, 0.13 * sh.distance(sh.points(A), r.W)) - 0.1)

    for p in cells(r.P.difference(r.F), 2 * ST):
        A, t = tri(p)
        if not len(t):
            continue
        top = on(A, r.pb)
        y = np.where(top, 0, foot(A))
        g, w = ground(A), r.y(A)
        kind = STONE if zone.contains(p.representative_point()) else GRASS
        d, _ = r.st(A)
        k = np.where(top, g - w, y - w)
        # corners at the top follow the ground the page draws; the others have a height of their own
        n = len(o.v)
        o.add(A, y, t, (0.30, 0.27, 0.22) if kind == STONE else (0.13, 0.13, 0.065), kind, False, (d, k))
        o.v[n][:, 3] = top
    wet = r.F.intersection(r.town).difference(r.path).union(r.F.intersection(r.W))
    for g, kind, col in (
        (wet, WATER, (0.20, 0.17, 0.13)),
        (r.F.difference(wet).difference(r.path), GRAVEL, (0.25, 0.23, 0.195)),
    ):
        for q in polys(g.buffer(-0.02).buffer(0.02)):
            for p in cells(q, 2 * ST):
                A, t = tri(p)
                if len(t):
                    o.add(A, r.y(A) if kind == WATER else foot(A), t, col, kind, False, r.st(A))
    for q in polys(r.path):
        for p in cells(q, 2 * ST):
            A, t = tri(p)
            if len(t):
                o.add(A, r.y(A) + BENCH, t, (0.36, 0.345, 0.32), PATH, False, r.st(A))
    edge = r.path.boundary.intersection(r.F.buffer(-0.6)).simplify(0.05)
    for l in lines(edge):
        if l.length > 5:
            l = l.segmentize(10)
            y = r.y(np.array(l.coords))
            o.kerb(l, 0.35, y - 0.5, y + BENCH + 0.75, (0.50, 0.48, 0.44))


LANE, FLAG, BEAM, RAIL, MARK = (
    (0.055, 0.056, 0.062),
    (0.30, 0.285, 0.26),
    (0.34, 0.325, 0.30),
    (0.22, 0.22, 0.21),
    (0.36, 0.355, 0.33),
)
RACAMALAC = 29213269


def width(t):
    if 'railway' in t:
        return 5.5
    if t.get('highway') in ('footway', 'cycleway', 'path', 'steps', 'pedestrian', 'service'):
        return dict(pedestrian=12.65, service=5).get(t['highway'], 3.0)
    return int(t.get('lanes', 2)) * 3.2 + 1.2


class Decks:
    """Height of a bridge at any point: from bank to bank, a little arched."""

    def __init__(s, r):
        s.r = r
        d, t = r.st(sh.get_coordinates(r.pb.segmentize(3)))
        q = sh.get_coordinates(r.pb.segmentize(3))
        s.bank = [MultiPoint(q[m]) for m in (t > 0, t <= 0)]

    def y(s, A, near, camber=0.55):
        P = sh.points(np.asarray(A)[:, :2])
        a, b = near
        da, db = sh.distance(P, a), sh.distance(P, b)
        ga, gb = (
            ground(sh.get_coordinates(sh.line_interpolate_point(sh.shortest_line(P, k), 1, normalized=True)))
            for k in (a, b)
        )
        f = da / np.maximum(da + db, 0.1)
        inside = sh.contains(s.r.P, P) & (np.minimum(da, db) > 0.3)
        return np.where(inside, ga * (1 - f) + gb * f + camber * 4 * f * (1 - f), ground(A)) + 0.18


def bridges(r, o):
    D = Decks(r)
    ways = [
        (i, t, LineString(c))
        for i, t, c in r.osm
        if t.get('bridge') and ('highway' in t or 'railway' in t) and len(c) > 1 and i != RACAMALAC
    ]
    ways = [w for w in ways if w[2].intersects(r.P)]
    plates = [Polygon(c) for _, t, c in r.osm if t.get('man_made') == 'bridge' and len(c) > 3]
    lot = unary_union([l.buffer(width(t) / 2 + 0.6, cap_style='flat') for _, t, l in ways])
    race = next(LineString(c) for i, t, c in r.osm if i == RACAMALAC)
    lot = lot.union(
        unary_union([p.buffer(0) for p in plates if p.intersects(lot.intersection(r.P)) and p.distance(race) > 5])
    )
    lot = (
        lot.buffer(0.7, join_style='mitre')
        .buffer(-0.7, join_style='mitre')
        .intersection(r.P.buffer(1.6, join_style='mitre'))
    )
    cars = [
        (t, l) for _, t, l in ways if t.get('highway') not in ('footway', 'cycleway', 'path', 'pedestrian', 'steps')
    ]
    lane = unary_union([l.buffer(max(3, width(t) - 0.8) / 2, cap_style='flat') for t, l in cars if 'highway' in t])
    mark = unary_union([l.buffer(0.3) for t, l in cars if int(t.get('lanes', 1)) > 1])
    done = []
    for p in polys(lot):
        p = p.simplify(0.12)
        if min(p.distance(b) for b in D.bank) > 1:
            print('not across:', [round(v) for v in p.centroid.coords[0]], round(p.area))
            continue
        over_ = p.intersection(r.P)
        w = [l.intersection(p) for _, t, l in ways if l.intersects(over_)]
        if not w:
            print('no road:', [round(v) for v in p.centroid.coords[0]], round(p.area))
            continue
        c = p.centroid.buffer(max(140, p.length / 2))
        near = [b.intersection(c) for b in D.bank]
        h = lambda A: D.y(A, near)
        for g, col in (
            (p.intersection(lane).difference(mark), LANE),
            (p.intersection(lane).intersection(mark), MARK),
            (p.difference(lane), FLAG),
        ):
            for q in polys(g):
                for e in cells(q, 10):
                    A, t = tri(e)
                    if len(t):
                        o.add(A, h(A), t, col, PLAIN)
        for q in cells(over_, 20):
            A, t = tri(q)
            if len(t):
                o.add(A, h(A) - 1.25, t[:, ::-1], np.array(BEAM) * 0.6, PLAIN)
        side = p.boundary.intersection(r.P.buffer(0.4))
        for l in lines(side):
            if l.length < 8:
                continue
            l = l.segmentize(6)
            A = np.array(l.coords)[:, :2]
            y = h(A)
            o.quads(A, A, y - 1.35, y + 0.12, BEAM)
            o.quads(A, A, y + 0.12, y - 1.35, BEAM)
            o.kerb(l, 0.22, y, y + 0.95, RAIL)
        # Piers only under the long ones: their number and place are estimated
        L = max(w, key=lambda l: l.length).intersection(r.P).length
        done.append(([round(v) for v in p.centroid.coords[0]], round(L), round(p.area)))
        if L > 52:
            for i in range(1, n := int(np.ceil(L / 32))):
                for l in w:
                    if l.geom_type != 'LineString' or l.length < 0.8 * L:
                        continue
                    k = l.intersection(r.P)
                    if k.geom_type != 'LineString':
                        continue
                    a, b = (np.array(k.interpolate(i / n + e, normalized=True).coords[0]) for e in (-0.02, 0.02))
                    v = (b - a) / np.hypot(*(b - a))
                    x = np.array([-v[1], v[0]])
                    c_ = (a + b) / 2
                    ring = np.array(
                        [c_ + v * e * 0.7 + x * f * 2.6 for e, f in ((-1, -1), (1, -1), (1, 1), (-1, 1), (-1, -1))]
                    )
                    o.quads(ring, ring, r.y(ring) - 1, np.full(5, h(c_[None])[0] - 1.2), np.array(BEAM) * 0.85)
    print('bridges', len(done), done)
    r.lot = lot
    special(r, o, D, {i: l for i, t, l in ways}, race)


def special(r, o, D, way, race):
    """Superstructure of five bridges, from photos. Lengths follow the map, heights are estimated."""
    from landmarks import Mesh

    class Span:
        def __init__(s, l, off=0.0, end=0.0):
            k = max(lines(l.intersection(r.P)), key=lambda q: q.length)
            a, b = np.array(k.coords[0]), np.array(k.coords[-1])
            s.L = np.hypot(*(b - a)) + 2 * end
            s.u = (b - a) / np.hypot(*(b - a))
            s.n = np.array([-s.u[1], s.u[0]])
            s.a = a - s.u * end + s.n * off
            m = Point((a + b) / 2).buffer(120)
            s.near = [q.intersection(m) for q in D.bank]
            s.m = Mesh()

        def at(s, x, y, h):
            p = s.a + s.u * x + s.n * y
            return (*p, float(D.y(p[None], s.near)[0]) + h)

        def bar(s, p, q, w, c):
            s.m.bar(s.at(*p), s.at(*q), w, c)

        def quad(s, P, c):
            s.m.quad([s.at(*p) for p in P], c)

    def truss(s, y, H, n, c, skip=2, w=0.35):
        """Flat truss: upright posts, and slanting bars that cross `skip` bays and lean to the middle."""
        X = np.linspace(0, s.L, n + 1)
        for h, k in ((0.2, 0.55), (H, 0.5)):
            for a, b in zip(X, X[1:]):
                s.bar((a, y, h), (b, y, h), k, c)
        for i, x in enumerate(X):
            s.bar((x, y, 0), (x, y, H), w * (1.5 if i in (0, n) else 1), c)
            j = i + skip if i < n / 2 else i - skip
            if 0 <= j <= n:
                s.bar((x, y, H if i not in (0, n) else H), (X[j], y, 0.2), w * 0.8, c)

    def hoops(s, y, H, n, rise, c, w=0.22):
        for x in np.linspace(0, s.L, n + 1):
            t = np.linspace(0, np.pi, 9)
            q = [(x, -y * np.cos(a), H + rise * np.sin(a)) for a in t]
            for a, b in zip(q, q[1:]):
                s.bar(a, b, w, c)

    # Los Carros, 1889: grey Whipple truss with lattice hoops over the walkway
    G = (0.36, 0.345, 0.285)
    s = Span(way[112315475], end=0.6)
    for y in (-3.1, 3.1):
        truss(s, y, 4.3, 12, G)
    hoops(s, 3.1, 4.3, 12, 2.0, G)
    o.mesh(s.m)
    # Purísima, 1890: two bridges side by side, rust red, with low bows between the trusses
    P = (0.17, 0.075, 0.042)
    for i in (8000035, 26103755):
        s = Span(way[i], end=0.6)
        for y in (-3.6, 3.6):
            truss(s, y, 4.9, 12, P, 2, 0.4)
        hoops(s, 3.6, 4.9, 6, 0.8, P, 0.28)
        o.mesh(s.m)
    # Vicente Huidobro, 1891: bowstring trusses, now a theatre with a dark roof
    B, K = (0.15, 0.052, 0.036), (0.022, 0.023, 0.026)
    s = Span(way[370100205], end=1.0)
    n = 12
    X = np.linspace(0, s.L, n + 1)
    top = lambda x: 2.2 + 3.4 * (1 - (2 * x / s.L - 1) ** 2)
    for y in (-6, 6):
        for a, b in zip(X, X[1:]):
            s.bar((a, y, 0.1), (b, y, 0.1), 0.7, B)
            s.bar((a, y, top(a)), (b, y, top(b)), 0.6, B)
            s.bar((a, y, 0.1), (b, y, top(b)), 0.35, B)
            s.bar((a, y, top(a)), (b, y, 0.1), 0.35, B)
            q = [(a, y * 0.93, 0), (b, y * 0.93, 0), (b, y * 0.93, top(b)), (a, y * 0.93, top(a))]
            s.quad(q if y < 0 else q[::-1], (0.06, 0.07, 0.075))
        for x in X:
            s.bar((x, y, 0), (x, y, top(x)), 0.45, B)
    for a, b in zip(X, X[1:]):
        s.quad([(a, -6.4, top(a) + 0.4), (b, -6.4, top(b) + 0.4), (b, 6.4, top(b) + 0.4), (a, 6.4, top(a) + 0.4)], K)
    for x, f in ((0, 1), (s.L, -1)):
        s.quad([(x, 6 * f, 0), (x, -6 * f, 0), (x, -6 * f, top(x) + 0.4), (x, 6 * f, top(x) + 0.4)], K)
    o.mesh(s.m)
    # Arzobispo, 1929: two white concrete arches over the roadway, joined at the top
    N = (0.62, 0.61, 0.58)
    s = Span(way[605345575], end=0.5)
    arch = lambda x: 0.3 + 5.6 * (1 - (2 * x / s.L - 1) ** 2)
    X = np.linspace(0, s.L, 17)
    for y in (-4.6, 4.6):
        for a, b in zip(X, X[1:]):
            s.bar((a, y, arch(a)), (b, y, arch(b)), 1.0, N)
        for x in X[2:-2]:
            s.bar((x, y, 0), (x, y, arch(x)), 0.45, N)
    for x in X[[6, 8, 10]]:
        s.bar((x, -4.6, arch(x) + 0.2), (x, 4.6, arch(x) + 0.2), 0.5, N)
    o.mesh(s.m)
    # Racamalac (Condell): a white arch that you walk over, from park to park
    c = np.array(race.coords)
    a, b = c[0], c[-1]
    L = np.hypot(*(b - a))
    u = (b - a) / L
    n = np.array([-u[1], u[0]])
    x = np.linspace(0, L, 25)
    g = np.interp(x, [0, L], ground(np.array([a, b])))
    y = g + 0.1 + 7.2 * (1 - (2 * x / L - 1) ** 2)
    low = g - 0.4 + 6.6 * (1 - (2 * x / L - 1) ** 2)
    m = a + u * x[:, None]
    l, k = m - n * 1.9, m + n * 1.9
    o.quads(l, k, y, y, (0.24, 0.20, 0.17))
    o.quads(k, l, low, low, (0.10, 0.06, 0.04))
    for q, f in ((l, 1), (k, -1)):
        o.quads(q, q, low if f > 0 else y, y if f > 0 else low, (0.60, 0.58, 0.54))
        for h in (0.55, 1.1):
            o.quads(q, q, y + h - 0.07, y + h + 0.07, (0.035, 0.07, 0.065))
        for i in range(0, 25):
            o.quads(
                np.array([q[i] - u * 0.08, q[i] + u * 0.08]),
                np.array([q[i] - u * 0.08, q[i] + u * 0.08]),
                y[i],
                y[i] + 1.1,
                (0.035, 0.07, 0.065),
            )


def edges(r, o):
    """Low kerb on top of the walls, open at the bridges."""
    e = r.pb.intersection(r.town).difference(r.lot.buffer(0.1))
    for l in lines(e):
        if l.length > 4:
            o.kerb(l, 0.5, -0.4, 0.55, (0.42, 0.40, 0.36), True)


def holes(P, K):
    """The squares of the ground that the river touches, and what is left of them. Two triangles per square, like the page"""
    d = ST * K
    cols = (_t['cols'] - 1) // K + 1
    pp, V, I, L = prep(P), [], [], []
    n = 0
    for q in polys(P):
        x0, y0, x1, y1 = q.bounds
        for r in range(int((N0 - y1) // d), int((N0 - y0) // d) + 1):
            for c in range(int((x0 - E0) // d), int((x1 - E0) // d) + 1):
                x, y = E0 + c * d, N0 - r * d
                b = box(x, y - d, x + d, y)
                k = r * cols + c
                if k in L or not pp.intersects(b) or P.intersection(b).area < 1e-6:
                    continue
                L.append(k)
                for t in ([(x, y), (x, y - d), (x + d, y)], [(x + d, y), (x, y - d), (x + d, y - d)]):
                    for g in polys(Polygon(t).difference(P)):
                        A, i = tri(g)
                        V.append(A)
                        I.append(i.ravel() + n)
                        n += len(A)
    return np.array(sorted(L)), np.concatenate(V), np.concatenate(I)


def outline():
    """The opening in the ground, for prep_city.py: no trees stand there."""
    return River().P


if __name__ == '__main__':
    r = River()
    o = Out(r)
    channel(r, o)
    bridges(r, o)
    edges(r, o)
    v, i = np.concatenate(o.v), np.concatenate(o.i)
    xz = lambda p: [diff(np.round((p[:, 0] - E0) * 100), 3), diff(np.round((N0 - p[:, 1]) * 100), 3)]
    head, parts = dict(v=len(v), i=i.size, top=float(r.S[0])), xz(v)
    parts += [
        diff(np.round(v[:, 2] * 100), 3),
        planes(v[:, 3] * 128 + v[:, 7], 1),
        *[planes(np.round(v[:, k].clip(0, 1) * 255), 1) for k in (4, 5, 6)],
        diff(np.round((v[:, 8] - r.S[0]) * 10), 3),
        diff(np.round(v[:, 9] * 10), 3),
        diff(i.ravel(), 3),
    ]
    head['cut'] = []
    for K in (1, 2):
        L, V, I = holes(r.P, K)
        head['cut'].append([len(L), len(V), len(I)])
        parts += [diff(L, 3), *xz(V), diff(I, 3)]
    write('river.bin', head, parts)
    manifest()
    print(head)
