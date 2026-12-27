"""The ground of two places seen from close by: the church of Puerto Varas and the Teatro del Lago of Frutillar, each a square of 512 m. Streets, parks, beaches and trees are from OpenStreetMap, the houses from Overture. Their levels, the gardens and the colours are by hand, from photos taken on the ground and from looking at aerial pictures. Writes data/web/iglesia.bin, teatro.bin and their images, with a small version of each for phones."""

import json, sys, numpy as np, shapely
from PIL import Image
from scipy import ndimage as nd
from scipy.interpolate import RBFInterpolator
from grid import *
from terrain import cells, outlines, part, sample, BOX, STEP
import pack
from export import avif, srgb, smooth

R = 0.25
N = 256  # half a side
LAKE = 48.0
# Middle of each place: x, y (north) in the scene. In this file the metres are from there: x east, z south
AT = dict(iglesia=(-41643.4, -22904.1), teatro=(-44487.5, -2716.4))
OSM = dict(iglesia='osm_varas', teatro='osm_frutillar')
GRASS, DRY, SOIL, WOOD = (0.082, 0.104, 0.036), (0.145, 0.132, 0.066), (0.110, 0.090, 0.062), (0.026, 0.036, 0.013)
ASPHALT, CONCRETE, WALK, GRAVEL, PAVE, SAND, CLAY = (
    (0.092, 0.092, 0.095),
    (0.205, 0.198, 0.186),
    (0.270, 0.260, 0.240),
    (0.215, 0.198, 0.172),
    (0.400, 0.335, 0.245),
    (0.158, 0.142, 0.118),
    (0.270, 0.110, 0.070),
)
WIDE = dict(tertiary=9, secondary=9.5, residential=7.6, living_street=5.5, unclassified=7, service=4.2, pedestrian=5)

# Levels known by hand: x, z, metres above the sea
LEVELS = dict(
    iglesia=[
        *((x, z, 71.4) for x in (-60, -40, -20, 0, 14) for z in (-14, 5, 25, 45)),
        *((x, -41, y) for x, y in ((-245, 73.4), (-186, 72.6), (-120, 71.6), (-80, 70.2), (-48, 68.4), (-25, 66.4))),
        *((x, -41, y) for x, y in ((-7, 64.8), (20, 61.9), (40, 60.0), (52, 59.2))),
        *(
            (52, z, y)
            for z, y in ((-20, 61.4), (0, 63.6), (20, 65.6), (45, 67.8), (71, 69.4), (110, 70.6), (170, 71.4))
        ),
        *((x, 72, y) for x, y in ((-245, 74.6), (-150, 73.8), (-97, 73.0), (-46, 72.2), (0, 71.2), (25, 70.4))),
        *((x, y_, h) for x, y_, h in ((60, -80, 57.6), (66, -108, 56.8), (76, -161, 56.0), (91, -233, 55.6))),
        *((x, z, y) for x, z, y in ((67, -52, 58.8), (120, -44, 61.5), (194, -32, 68.5), (245, -22, 70.4))),
        *((x, z, 57.6) for x, z in ((30, -90), (30, -65), (5, -90), (-10, -110))),
        *((x, z, y) for x, z, y in ((-20, -52, 62.6), (-60, -52, 66.0), (-100, -60, 67.5), (-150, -55, 71))),
        *((x, z, y) for x, z, y in ((85, -10, 60), (85, 30, 62.5), (100, 71, 66), (150, 124, 62.5), (120, 90, 64.5))),
        *(
            (x, z, y)
            for x, z, y in ((-46, 155, 72.8), (-150, 170, 74), (53, 240, 71.4), (152, 171, 65), (-240, 173, 76))
        ),
    ],
    teatro=[
        *((x, z, 49.7) for x in (-55, -30, 0, 30, 45) for z in (-22, 0, 20)),
        *((x, z, 49.9) for x, z in ((-15, 45), (10, 42), (35, 34))),
        *((x, z, y) for x, z, y in ((9, 157, 51.0), (0, 117, 50.9), (-10, 86, 50.8), (-26, 50, 50.7), (-34, 26, 50.4))),
        *(
            (x, z, y)
            for x, z, y in ((18, 197, 51.0), (44, 250, 51.0), (-40, 15, 50.4), (-94, -96, 50.8), (-105, -140, 51))
        ),
        *((x, z, y) for x, z, y in ((-130, -230, 51.2), (-60, -20, 50.4), (-95, -1, 52.6), (-139, -3, 55.4))),
        *((x, z, y) for x, z, y in ((-190, -2, 57.4), (-231, 5, 58.4), (-159, -90, 53.6), (-250, -88, 58.6))),
        *(
            (x, z, y)
            for x, z, y in ((-128, 93, 54.6), (-190, 126, 56.4), (-80, 66, 52.6), (-111, 158, 54.6), (-50, 158, 52.6))
        ),
        *(
            (x, z, y)
            for x, z, y in ((-107, 245, 55.4), (-230, 60, 59.4), (-215, 165, 57), (-250, -200, 56.8), (-180, -212, 54))
        ),
        *(
            (x, z, 49.2)
            for x, z in ((-45, -50), (-62, -100), (-75, -150), (-90, -210), (0, 62), (15, 90), (35, 140), (50, 190))
        ),
    ],
)
# Flat pieces: polygon, level (or None: only paint), colour, metres of slope at the edge
FLAT = dict(
    iglesia=[
        ([(-13.5, -21), (13, -21), (13, 46), (-13.5, 46)], 71.42, GRASS, 6),
        ([(-55, -34), (-24, -34), (-23, -8), (-30, 13), (-66, 9), (-66, -14), (-55, -14)], 70.75, GRAVEL, 5),
        ([(-24, -34), (-15, -25), (-15, -15), (-22, -10)], 70.9, GRAVEL, 3),
        ([(-13, -29), (12, -29), (12, -22), (-13, -22)], 68.2, WALK, 5),
        (
            [
                (-13, -21.5),
                (13, -21.5),
                (13, -13.5),
                (3.2, -13.5),
                (3.2, -14.6),
                (-4, -14.6),
                (-4, -13.5),
                (-13, -13.5),
            ],
            71.42,
            WALK,
            2,
        ),
        ([(-13, 9), (-10, 9), (-10, 45), (-13, 45)], None, GRAVEL, 0),
        ([(-24, 17), (-10, 17), (-10, 20), (-24, 20)], None, GRAVEL, 0),
        ([(-22, 20), (-17, 20), (-20, 72), (-25, 72)], None, GRAVEL, 0),
        ([(9, -31), (17, -31), (17, -23), (9, -23)], 70.4, GRAVEL, 5),
        ([(23, -33), (43, -33), (43, -4), (23, -4)], None, CONCRETE, 0),
        ([(69, -108), (106, -102), (118, -100), (113, -56), (60, -64)], None, ASPHALT, 0),
        ([(138, -81), (135, -64), (151, -62), (154, -79)], None, ASPHALT, 0),
        ([(74, 154), (138, 154), (139, 171), (70, 171)], None, ASPHALT, 0),
        ([(-126, 2), (-126, 22), (-97, 22), (-97, 2)], None, CLAY, 0),
        ([(-70, 187), (-88, 187), (-88, 217), (-70, 217)], None, CLAY, 0),
        ([(-1, 108), (31, 108), (31, 158), (-1, 158)], None, CONCRETE, 0),
    ],
    teatro=[],
)


def poly(P, n):
    c = AT[n]
    return shapely.Polygon([(c[0] + x, c[1] - z) for x, z in P])


def noise(sizes, seed, n):
    """Smooth noise: pairs of size in metres and weight. About -1 to 1."""
    g, o = np.random.default_rng(seed), np.zeros((n, n), 'f4')
    for s, w in sizes:
        k = max(s / R / 4, 1)
        a = nd.gaussian_filter(g.standard_normal((int(n / k) + 6,) * 2).astype('f4'), 1.2)
        a = nd.zoom(a, k, order=1)[:n, :n]
        o += w * a / a.std() / 2
    return o


def rects(p):
    """The rectangles that make an outline: one for a plain house, several for a school with wings."""
    e = shapely.oriented_envelope(p)
    q = shapely.get_coordinates(e)[:4]
    u = q[1] - q[0]
    l = np.hypot(*u)
    if l < 0.5:
        return []
    u = u / l
    v = np.array([-u[1], u[0]])
    w = (q[2] - q[1]) @ v
    if p.area / e.area > 0.80:
        return [(*q.mean(0), l, abs(w), u)]
    o, s = q[0], 1.0
    n, m = int(np.ceil(l / s)), int(np.ceil(abs(w) / s))
    I, J = np.meshgrid(np.arange(n) + 0.5, np.arange(m) + 0.5)
    X = o[0] + (I * u[0] + J * v[0] * np.sign(w)) * s
    Y = o[1] + (I * u[1] + J * v[1] * np.sign(w)) * s
    a = shapely.contains_xy(p, X, Y)
    out, tot = [], a.sum()
    while a.sum() > 0.10 * tot and len(out) < 9:
        # the biggest full rectangle: heights of the columns, row by row
        best, h = (0,), np.zeros(n, int)
        for j in range(m):
            h = np.where(a[j], h + 1, 0)
            for i in range(n):
                k = 99
                for t in range(i, n):
                    k = min(k, h[t])
                    if not k:
                        break
                    if k * (t - i + 1) > best[0]:
                        best = k * (t - i + 1), i, t + 1, j - k + 1, j + 1
        if best[0] < 12:
            break
        _, i0, i1, j0, j1 = best
        a[j0:j1, i0:i1] = False
        if min(i1 - i0, j1 - j0) < 3:
            continue
        c = o + u * (i0 + i1) / 2 * s + v * np.sign(w) * (j0 + j1) / 2 * s
        out.append((c[0], c[1], (i1 - i0) * s, (j1 - j0) * s, u))
    return out


def houses(n, S, free):
    """x, z, length, width, turn, height of the walls. free: places that this file or the page fills by hand."""
    import duckdb

    q = duckdb.connect()
    q.execute('load spatial')
    lo, hi = lonlat(S[0], S[1]), lonlat(S[2], S[3])
    D = q.execute(
        f"select ST_AsWKB(geom),height,num_floors from '{RAW}/houses.parquet' where ST_XMax(geom)>{lo[0]} and ST_XMin(geom)<{hi[0]} and ST_YMax(geom)>{lo[1]} and ST_YMin(geom)<{hi[1]}"
    ).fetchall()
    out, G = [], []
    for b, h, f in D:
        p = shapely.from_wkb(bytes(b))
        p = shapely.transform(p, lambda c: np.column_stack(utm(c[:, 0], c[:, 1])))
        if p.geom_type != 'Polygon' or p.area < 14 or not shapely.box(*S).buffer(-4).contains(p.centroid):
            continue
        if any(p.intersection(f_).area > 0.3 * p.area for f_ in free):
            continue
        G.append(p)
        for x, y, l, w, u in rects(p):
            if l < w:
                l, w, u = w, l, np.array([-u[1], u[0]])
            big = p.area > 420
            e = h or (f or 0) * 2.9 or (6.4 if big else 0)
            c = AT[n]
            out.append(
                [round(float(v), 2) for v in (x - c[0], c[1] - y, l, w, np.arctan2(u[1], u[0]) % np.pi, e)] + [int(big)]
            )
    return out, G


def lines(E, n):
    for e in E:
        if e['type'] == 'way' and e.get('geometry'):
            x, y = utm([p['lon'] for p in e['geometry']], [p['lat'] for p in e['geometry']])
            yield e.get('tags', {}), np.column_stack([x, y])


def make(n):
    c = AT[n]
    S = c[0] - N, c[1] - N, c[0] + N, c[1] + N
    X, Y = cells(S, R)
    M = len(X)
    x, z = X - c[0], c[1] - Y
    E = json.loads((RAW / (OSM[n] + '.json')).read_text())['elements']
    L = list(lines(E, n))
    on = lambda g, k=1: part(g, S, R, k) if g else np.zeros((M, M), 'f4')
    soft = lambda a, s: nd.gaussian_filter(a, s / R)
    # --- heights: a thin plate through the levels known by hand, over the lowest ground of the big grid
    P = np.array(LEVELS[n], float)
    s = 4
    k = np.arange(-N + s / 2, N, s)
    gx, gz = np.meshgrid(k, k)
    b, r = BOX['mid'], STEP['mid']
    b = b[0] - 20 * r, b[1] - 20 * r, b[2] + 20 * r, b[3] + 20 * r
    zm = np.load(WORK / 'z_mid.npy')
    far = sample(zm, b, r, c[0] + gx, c[1] - gz)
    low = sample(nd.gaussian_filter(nd.percentile_filter(zm, 25, size=3), 0.8), b, r, c[0] + gx, c[1] - gz) - 0.8
    q = low[::12, ::12].ravel(), gx[::12, ::12].ravel(), gz[::12, ::12].ravel()
    d = np.min(np.hypot(q[1][:, None] - P[:, 0], q[2][:, None] - P[:, 1]), 1)
    o = d > 45
    pts = np.concatenate([P[:, :2], np.column_stack(q[1:])[o]])
    val = np.concatenate([P[:, 2], q[0][o]])
    f = RBFInterpolator(pts, val, kernel='linear', smoothing=0.0)
    g = f(np.column_stack([gx.ravel(), gz.ravel()])).reshape(gx.shape)
    edge = np.minimum(N - np.abs(gx), N - np.abs(gz))
    t = smooth(4, 60, edge)
    g = nd.gaussian_filter(g, 0.7) * t + far * (1 - t)
    h = sample(g, (-N, -N, N, N), s, x, -z, 3).astype('f4')
    # --- what covers the ground
    nz = noise([(9, 1), (3.5, 0.6), (1.2, 0.4)], 1, M)
    nb = noise([(40, 1), (15, 0.6)], 2, M)
    fine = noise([(0.8, 1), (0.5, 0.6)], 3, M)
    col = np.array(GRASS)[:, None, None] * (1 + 0.22 * nz)
    mix = lambda a, c_, k_: a * (1 - k_) + np.array(c_)[:, None, None] * k_

    def lay(mask, colour, grain=0.07, tone=0.08):
        nonlocal col
        c_ = np.array(colour)[:, None, None] * (1 + grain * fine + tone * nz)
        col = col * (1 - mask) + c_ * mask

    lay(smooth(0.0, 1.1, nb + 0.4 * nz) * 0.7, DRY)
    lay(smooth(0.5, 1.4, nz - 0.4 * nb) * 0.45, SOIL)
    woods = [
        shapely.Polygon(p)
        for t_, p in L
        if (t_.get('landuse') == 'forest' or t_.get('natural') == 'wood') and len(p) > 3
    ]
    woods = [shapely.make_valid(w) for w in woods]
    extra = []
    water = np.zeros((M, M), 'f4')
    streets, walks = [], []
    for t_, p in L:
        kind = t_.get('highway')
        if not kind or len(p) < 2:
            continue
        l = shapely.LineString(p)
        if not l.intersects(shapely.box(*S)):
            continue
        if kind in WIDE:
            w = WIDE[kind] + (2.5 if t_.get('lanes') == '3' else 0)
            streets.append((l, w, t_))
        elif kind in ('footway', 'steps', 'path'):
            walks.append((l, t_))
    town = [g_ for g_ in streets if g_[2]['highway'] not in ('service', 'pedestrian')]
    side = shapely.union_all([l.buffer(w / 2 + 2.6, cap_style='flat', join_style='mitre') for l, w, _ in town])
    road = shapely.union_all([l.buffer(w / 2, cap_style='round') for l, w, _ in streets])
    # the sidewalks and the streets are level across: the ground takes the height of their middle
    m = on([side])
    flat = nd.gaussian_filter(m * h, 2.2 / R) / nd.gaussian_filter(m, 2.2 / R).clip(1e-3)
    h = h * (1 - m) + flat * m
    lay(on([side], 2), WALK)
    # joints of the sidewalk
    for l, w, t_ in streets:
        s_ = t_.get('surface', '')
        a = on([l.buffer(w / 2)], 2)
        cc = (
            GRAVEL
            if s_ in ('unpaved', 'compacted', 'gravel') or t_['highway'] == 'service'
            else ASPHALT
            if s_ == 'asphalt'
            else CONCRETE
        )
        lay(a, cc, 0.05, 0.06)
    kerb = on([road.buffer(0.18).difference(road.buffer(-0.02)).intersection(side)], 2)
    lay(kerb * 0.6, (0.36, 0.35, 0.33))
    h = h - 0.13 * on([road], 1)
    # slabs of concrete, and patched asphalt
    a = on([road], 1)
    g_ = np.maximum(np.abs(np.mod(x, 4.0) - 2) > 1.94, np.abs(np.mod(z, 4.0) - 2) > 1.94)
    col = col * (1 - 0.18 * nd.gaussian_filter(g_.astype('f4'), 0.6) * a)
    for l, t_ in walks:
        if t_.get('surface') == 'wood':
            continue
        lay(on([l.buffer(1.1)], 2) * (1 - a), WALK if t_['highway'] == 'steps' else GRAVEL)
    trees, free = [], []
    G = np.random.default_rng(3)
    if n == 'iglesia':
        street = h
        for p, lv, cc, e in FLAT[n]:
            p = poly(p, n)
            if lv is not None:
                d_ = nd.distance_transform_edt(on([p]) < 0.5) * R
                k_ = 1 - smooth(0, e, d_)
                h = h * (1 - k_) + lv * k_
            lay(on([p], 2), cc)
        # The slopes of the gardens stop at the sidewalk
        a = on([side])
        h = h * (1 - a) + street * a
        # The track of the school
        d_ = np.hypot((np.abs(x + 136) - 34).clip(0), z - 42)
        lay(((d_ < 17.5) & (d_ > 12)).astype('f4'), (0.045, 0.045, 0.085))
        lay((np.abs(d_ - 11.7) < 0.35).astype('f4'), (0.3, 0.12, 0.08))
        # The park of the grotto, a lawn with gravel paths, and the bank under the street
        park = poly([(12, -92), (52, -88), (46, -62), (22, -62), (14, -70)], n)
        lay(on([park], 1), (0.080, 0.125, 0.036))
        free = [
            poly([(-14, -20), (14, -20), (14, 45), (-14, 45)], n),
            poly([(-160, 24), (-90, 24), (-90, 60), (-160, 60)], n),
        ]
        bank = poly([(-150, -60), (-60, -56), (-20, -49), (0, -49), (20, -56), (6, -92), (-30, -118), (-150, -100)], n)
        lay(on([bank], 1) * 0.8, WOOD)
        woods.append(bank)
        extra += [
            # x, z, height, kind: 0 tree, 1 bush, 2 cypress, 3 cordyline, 4 hydrangea, 5 conifer
            *[
                (float(a_), float(b_), float(hh), 0)
                for a_, b_, hh in (
                    (-43, -31.5, 6),
                    (-46, -30, 6),
                    (-39.5, -30, 6.5),
                    (-35, -31.5, 4.5),
                    (-29, -31, 4),
                    (17, -31, 6),
                    (19.5, -27, 7.5),
                    (19, -22, 8),
                    (20, -17, 7),
                    (19.5, -12, 6),
                    (18.5, -34.5, 5),
                    (13, -35.5, 3.5),
                    (20.5, 24, 6),
                    (20.5, 33, 7),
                    (20, 42, 6),
                    (20.5, 48, 5),
                    (-58, 17, 12),
                    (-61, 25, 13),
                    (-55, 27, 11),
                    (-52, 20, 10),
                    (-64, 32, 12),
                    (-31, 27, 4.5),
                    (-52, 69, 10),
                    (-45, 68, 9),
                    (-60, 67, 11),
                    (-38, 67.5, 8),
                    (-56, 45, 7),
                )
            ],
            (-12, -52, 17, 2),
            (13, -54, 15, 2),
            (-24, -55, 19, 5),
            (1, -53, 14, 5),
            (30, -56, 13, 5),
            (42, -55, 11, 5),
        ]
    else:
        lakes = [g_ for t_, g_ in outlines() if t_.get('name') == 'Lago Llanquihue']
        lake = shapely.union_all(lakes).intersection(shapely.box(*S).buffer(50))
        # What stands on the shore: the ground of the theatre, with its walls
        a_ = np.radians(3.3)
        turn = lambda P_: poly([(u * np.cos(a_) + v * np.sin(a_), -u * np.sin(a_) + v * np.cos(a_)) for u, v in P_], n)
        t_ = np.linspace(-np.pi / 2, np.pi / 2, 40)
        base = turn(
            [
                (-62, -31.5),
                *[(38 + 23.6 * np.cos(q_), 23.6 * np.sin(q_)) for q_ in t_],
                (42, 38),
                (-18, 52),
                (-45, 44),
                (-62, 10),
            ]
        )
        base = base.union(turn([(-14, -31), (-14, -32.6), (37.5, -28.8), (37.5, -20), (-14, -20)]))
        beach = shapely.union_all(
            [shapely.make_valid(shapely.Polygon(p)) for t_, p in L if t_.get('natural') == 'beach']
        )
        # Off the walls of the theatre there is water, also where the map draws a little shore
        moat = turn([(-10, -60), (75, -60), (75, 60), (22, 60), (22, 0), (-10, 0)])
        w = on([lake.union(moat).difference(base)], 2)
        water = (soft(w, 0.4) > 0.5).astype('f4')
        dist = nd.distance_transform_edt(water < 0.5) * R  # metres from the water
        out = nd.distance_transform_edt(water > 0.5) * R  # metres from the shore
        b_ = on([beach], 1)
        b_ = np.maximum(b_, ((dist < 9) & (water < 0.5) & (on([base]) < 0.5)).astype('f4'))
        k_ = soft(b_, 0.6)
        h = h * (1 - k_) + np.minimum(h, LAKE + 0.05 + 0.075 * dist + 0.04 * nz * (dist > 1)) * k_
        lay(k_, SAND, 0.10, 0.10)
        lay(k_ * smooth(3.2, 0.8, dist), (0.070, 0.062, 0.052))
        # stranded reeds and leaves in a line
        lay(k_ * smooth(0.5, 0.1, np.abs(dist - 4.4 - 0.9 * nz)) * 0.45, (0.06, 0.05, 0.035))
        d_ = nd.distance_transform_edt(on([base]) < 0.5) * R
        k_ = (d_ < 0.01) * 1.0
        h = np.where(k_ > 0, np.where(h < 50.2, 49.62, h), h)
        # paving: warm slabs round the building, gravel in the yard to the south
        lay(on([base], 2), PAVE, 0.05, 0.06)
        g_ = np.maximum(np.abs(np.mod(x, 2.4) - 1.2) > 1.13, np.abs(np.mod(z, 2.4) - 1.2) > 1.13)
        col = col * (1 - 0.13 * g_ * on([base]))
        yard = turn([(-16, 28), (41, 28), (41, 37), (-17, 50.5)])
        lay(on([yard], 2), GRAVEL)
        for q_ in (
            [(-57, -22), (-45, -24), (-36, -4), (-44, 6), (-50, 0)],
            [(-22, 28.5), (4, 28.5), (4, 38), (-15, 41)],
            [(-50, -31), (-14, -31), (-14, -27.6), (-50, -26.5)],
        ):
            lay(on([turn(q_)], 2), (0.060, 0.082, 0.024))
        # The promenade, light, between the street and the beach
        prom = [l for l, t_ in walks if t_.get('name', '').startswith('Paseo Peatonal')]
        pm = on([l.buffer(2.7) for l in prom], 2) * (1 - on([base]))
        lay(pm, PAVE)
        free = [base]
        # The water: green and light over the sand, then dark
        deep = smooth(1, 60, out + 8 * nb * smooth(4, 30, out))
        wc = (
            np.array((0.052, 0.066, 0.052))[:, None, None] * (1 - deep)
            + np.array((0.0045, 0.0215, 0.0330))[:, None, None] * deep
        )
        col = np.where(water > 0.5, wc * (1 + 0.12 * nb * (1 - deep)), col)
        h = np.where(water > 0.5, LAKE, h)
        T_ = lambda u, v: (u * np.cos(a_) + v * np.sin(a_), -u * np.sin(a_) + v * np.cos(a_))
        extra += [
            *[(*T_(u, -29.3 + 0.7 * np.sin(u * 3)), 3.6 + 1.3 * np.sin(u * 1.7), 0) for u in np.arange(-47, -13, 3.1)],
            *[(*T_(u, -30.2 + 0.5 * np.sin(u * 5)), 1.2, 1) for u in np.arange(-49, -14, 1.7)],
            *[
                (*T_(u, v), hh, 0)
                for u, v, hh in (
                    (-53, -19, 6),
                    (-49, -17, 5.5),
                    (-47, -11, 6.5),
                    (-44, -6, 6),
                    (-46, 0, 5.5),
                    (-41, -1, 5),
                    (-51, -8, 5),
                    (-43, 12, 5),
                    (-38, 21, 5.5),
                    (-36, 30, 5),
                )
            ],
            *[
                (*T_(u, v), hh, 0)
                for u, v, hh in (
                    (-19, 31, 7),
                    (-14, 32, 8),
                    (-9, 31, 7.5),
                    (-4, 32, 8),
                    (1, 32, 7),
                    (-16, 37, 7),
                    (-10, 37, 7.5),
                    (-3, 36, 7),
                )
            ],
            (44, 84, 8, 0),
            (47, 86, 7, 0),
            (41, 87, 7, 0),
            (45, 81, 6, 0),
            (49, 83, 5, 0),
            (40, 82, 5, 1),
            (46, 90, 4, 1),
            (-116, -222, 16, 5),
            (-113, -205, 15, 5),
            (-110, -214, 13, 0),
        ]
        # the islet to the south
        d_ = np.hypot(x - 44, (z - 84.5) * 1.1)
        isl = smooth(11.5, 8, d_ + 0.8 * nz)
        water = np.where(isl > 0.2, 0, water)
        h = np.maximum(h, LAKE - 0.6 + 1.9 * isl)
        lay(isl, (0.045, 0.060, 0.020))
        lay(smooth(0.05, 0.3, isl) * smooth(0.75, 0.4, isl), (0.10, 0.095, 0.085))
    # --- houses
    H, G_ = houses(n, S, free)
    home = on(G_)
    yard = soft(on([p.buffer(1.4) for p in G_]), 0.4)
    lay(yard * 0.75 * (1 - a) * (water < 0.5), SOIL)
    # the ground under each house is level
    lab, k = nd.label(on([p.buffer(0.6) for p in G_]) > 0.5)
    if k:
        md = nd.mean(h, lab, np.arange(k + 1))
        h = np.where(lab > 0, h * 0.3 + md[lab] * 0.7, h)
    # --- trees: the mapped ones, the woods, and gardens where Sentinel-2 sees leaves
    for e in E:
        if e['type'] == 'node' and e.get('tags', {}).get('natural') == 'tree':
            p = utm(e['lon'], e['lat'])
            trees.append((float(p[0]) - c[0], c[1] - float(p[1]), G.uniform(6, 10), 0))
    lamps = []
    for e in E:
        if e['type'] == 'node' and e.get('tags', {}).get('highway') == 'street_lamp':
            p = utm(e['lon'], e['lat'])
            lamps.append((round(float(p[0]) - c[0], 1), round(c[1] - float(p[1]), 1)))
    wd = on([g_ for g_ in woods if not g_.is_empty])
    lay(soft(wd, 1) * 0.75 * (1 - on([side])) * (water < 0.5), WOOD)
    cm = np.load(WORK / 'c_mid.npy', mmap_mode='r')
    i0, j0 = int((MID[3] - S[3]) / 10) - 2, int((S[0] - MID[0]) / 10) - 2
    w_ = np.asarray(cm[:, i0 : i0 + 56, j0 : j0 + 56]).astype('f4')
    v = (w_[3] - w_[0]) / (w_[3] + w_[0] + 1e-3)
    bx = MID[0] + j0 * 10, MID[3] - (i0 + 56) * 10, MID[0] + (j0 + 56) * 10, MID[3] - i0 * 10
    st = 4.2
    ii, jj = np.mgrid[0 : int(2 * N / st), 0 : int(2 * N / st)].reshape(2, -1)
    tx, tz = -N + (jj + G.random(len(jj))) * st, -N + (ii + G.random(len(ii))) * st
    iy, ix = ((tz + N) / R).astype(int).clip(0, M - 1), ((tx + N) / R).astype(int).clip(0, M - 1)
    nv = sample(v, bx, 10, c[0] + tx, c[1] - tz)
    stop = soft(on([side.buffer(0.8), road.buffer(1.5)] + [p.buffer(1.8) for p in G_] + free) + (water > 0.5), 0.5)
    ok = stop[iy, ix] < 0.1
    if n == 'iglesia':
        # car parks, courts and lawns that this file laid stay open
        cl = on(
            [poly(p, n) for p, *_ in FLAT[n]]
            + [
                poly([(-24, -36), (22, -36), (22, 58), (-24, 58)], n),
                poly([(-190, 22), (-82, 22), (-82, 62), (-190, 62)], n),
                poly([(-68, 32), (22, 32), (22, 58), (-68, 58)], n),
                park,
            ]
        )
        ok &= cl[iy, ix] < 0.1
    else:
        ok &= (on([base, beach, *[l.buffer(4) for l in prom]]) + (dist < 9))[iy, ix] < 0.1
    e = G.random(len(tx))
    wood = wd[iy, ix] > 0.5
    leaf = ok & np.where(wood, e < 0.80, e < 0.62 * smooth(0.52, 0.82, nv))
    hh = np.where(wood, G.uniform(7, 15, len(tx)), G.uniform(3, 8.5, len(tx)))
    kd = np.where(
        wood,
        np.where(G.random(len(tx)) < 0.12, 5, 0),
        np.where(G.random(len(tx)) < 0.3, 1, np.where(G.random(len(tx)) < 0.07, 5, 0)),
    )
    hh = np.where(kd == 1, G.uniform(1, 2.6, len(tx)), hh)
    trees += list(zip(tx[leaf], tz[leaf], hh[leaf], kd[leaf]))
    trees = [t_ for t_ in trees if not any(np.hypot(t_[0] - q_[0], t_[1] - q_[1]) < 2 for q_ in extra)] + extra
    T_ = np.array([t_ for t_ in trees if abs(t_[0]) < N - 3 and abs(t_[1]) < N - 3], float)
    print(n, 'heights', h.min().round(1), h.max().round(1), 'houses', len(H), 'trees', len(T_), 'lamps', len(lamps))
    # --- files. The fourth channel is the water
    # shade on the ground under the trees
    sh = np.zeros((M, M), 'f4')
    iy, ix = ((T_[:, 1] + N) / R).astype(int), ((T_[:, 0] + N) / R).astype(int)
    np.add.at(sh, (iy, ix), T_[:, 2])
    col = col * (1 - 0.35 * np.minimum(soft(sh, 1.6) * 1.2 / R * 0.35, 1) * (water < 0.5))
    rgb = (srgb(col.clip(0.003)) * 255 + 0.5).astype('u1').transpose(1, 2, 0)
    im = Image.fromarray(np.dstack([rgb, 255 - (water * 127).astype('u1')]))
    avif(n, im, 76)
    avif(n + '-m', im.resize((M // 2, M // 2), Image.LANCZOS), 74)
    np.savez_compressed(WORK / f'{n}.npz', h=h, col=rgb)
    for sfx, st in (('', 1), ('-m', 2)):
        k = np.arange(-N, N + 0.01, st)
        a = nd.gaussian_filter(h, st / R * 0.22)
        if n == 'teatro':
            a = np.where(water > 0.5, np.minimum(a, LAKE), a)
        q = sample(a, (-N, -N, N, N), R, *np.meshgrid(k, -k))
        q0 = 40
        ground = dict(x0=c[0] - N, z0=-c[1] - N, step=st, rows=len(k), cols=len(k), unit=0.02, base=q0)
        t_ = np.round(np.column_stack([(T_[:, 0] + N) * 50, (T_[:, 1] + N) * 50, T_[:, 2] * 12, T_[:, 3]])).astype(int)
        pack.write(
            f'{n}{sfx}.bin',
            dict(ground=ground, trees=len(t_), houses=H, lamps=lamps, at=[c[0], -c[1]]),
            [
                pack.grid(q - q0, 0.02),
                pack.planes(t_[:, 0], 2),
                pack.planes(t_[:, 1], 2),
                pack.planes(t_[:, 2], 1),
                pack.planes(t_[:, 3], 1),
            ],
        )


if __name__ == '__main__':
    for n in sys.argv[1:] or AT:
        make(n)
    pack.manifest()
