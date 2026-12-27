"""The falls of Petrohué by hand: rock, water, paths and trees inside a box of 520 by 720 m. The outlines of the river and of the bare rock are from OpenStreetMap; the shape of the lava, the levels of the water and the drop are from photos taken on the ground. Writes data/web/saltos.bin, saltos-m.bin, saltos.avif and saltos-m.avif."""

import json, numpy as np, shapely
from PIL import Image
from scipy import ndimage as nd
from scipy.sparse import coo_matrix
from scipy.sparse.linalg import spsolve
from scipy.spatial import cKDTree
from grid import *
from terrain import cells, part, sample, BOX, STEP
import pack
from export import avif, srgb, smooth

R = 0.5
S = (3600, -8120, 4120, -7400)
X, Y = cells(S, R)
H, W = X.shape
# The edge where the river falls, from the gorge under the bridge to the wall on the east
LIP = [
    (3870, -7752),
    (3888, -7747),
    (3902, -7745),
    (3916, -7712),
    (3922, -7692),
    (3936, -7687),
    (3953, -7676),
    (3966, -7667),
    (3982, -7658),
    (3998, -7643),
    (4035, -7618),
]


def ragged_edge(p, r=1.2, size=2.0, seed=5):
    """The edge every r metres, in and out like broken lava. The ends stay where they are."""
    l = shapely.LineString(p)
    t = np.arange(0, l.length, r)
    q = np.array([l.interpolate(v).coords[0] for v in t])
    d = np.gradient(nd.gaussian_filter1d(q, 3, axis=0, mode='nearest'), axis=0)
    d /= np.hypot(*d.T)[:, None]
    g = np.random.default_rng(seed)
    w = sum(
        k * nd.gaussian_filter1d(g.standard_normal(len(t)), s) * np.sqrt(s) * 1.9 for s, k in ((6, 0.8), (2.2, 0.35))
    )
    w *= size * np.clip(np.minimum(t, l.length - t) / 10, 0, 1)
    return [(round(float(a), 2), round(float(b), 2)) for a, b in q + np.column_stack([-d[:, 1], d[:, 0]]) * w[:, None]]


LIP = ragged_edge(LIP)
# Rocks that split the water at the edge and over it: x, y, radius along and across, turn, height over the upper water
ROCKS = [
    (3921, -7699, 5.5, 6, 60, 1.2),
    (3943, -7682, 11, 6.5, 32, 1.9),
    (3974, -7661, 5, 4, 40, 0.7),
    (3957, -7650, 6, 3, 70, 0.9),
    (3943, -7655, 5, 3.4, 20, 1.0),
    (3968, -7634, 4, 2.4, 60, 0.6),
    (3950, -7622, 6, 3, 75, 0.8),
    (3890, -7689, 4, 3, 10, 0.9),
    (3897, -7672, 3.6, 2.4, 40, 0.7),
    (3892, -7650, 5, 2.6, 80, 0.9),
    (3884, -7628, 5, 3, 70, 0.8),
    (3972, -7600, 5, 2.5, 60, 0.5),
]
G = np.random.default_rng(7)


def noise(sizes, seed, r=R, shape=(H, W)):
    """Smooth noise: pairs of size in metres and weight. About -1 to 1."""
    g, o = np.random.default_rng(seed), np.zeros(shape, 'f4')
    for s, w in sizes:
        k = max(s / r / 4, 1)
        a = nd.gaussian_filter(g.standard_normal((int(shape[0] / k) + 6, int(shape[1] / k) + 6)).astype('f4'), 1.2)
        a = nd.zoom(a, k, order=1)[: shape[0], : shape[1]]
        o += w * a / a.std() / 2
    return o


def stones(size, seed, warp=0.35, turn=0, long=1):
    """Lava broken in blocks: 0 in the cracks to 1 in the middle of each block, and a number of its own for each."""
    g = np.random.default_rng(seed)
    n = int((S[2] - S[0]) / size) + 3, int((S[3] - S[1]) / size) + 3
    i, j = np.mgrid[0 : n[0], 0 : n[1]].reshape(2, -1)
    p = np.column_stack([S[0] + (i - 1 + g.random(len(i))) * size, S[1] + (j - 1 + g.random(len(j))) * size])
    c, k = np.cos(np.radians(turn)), np.sin(np.radians(turn))

    def bed(x, y):
        """Blocks longer in one direction than across it."""
        x, y = x - 3900, y + 7700
        return np.column_stack([(x * c + y * k) / long, -x * k + y * c])

    p = bed(*p.T)
    q = bed(
        (X + size * warp * noise([(size * 1.5, 1)], seed + 1)).ravel(),
        (Y + size * warp * noise([(size * 1.5, 1)], seed + 2)).ravel(),
    )
    d, k = cKDTree(p).query(q, k=2, workers=-1)
    return (1 - (d[:, 0] / d[:, 1]) ** 2).reshape(H, W).astype('f4'), g.random(len(p))[k[:, 0]].reshape(H, W).astype(
        'f4'
    )


def line(e):
    return np.column_stack(utm([p['lon'] for p in e['geometry']], [p['lat'] for p in e['geometry']]))


def drawn():
    E = json.loads((RAW / 'osm_saltos.json').read_text())['elements']
    river = rock = None
    rocks, paths, homes = [], [], []
    for e in E:
        t = e.get('tags', {})
        if e['type'] != 'way':
            continue
        p = line(e)
        if t.get('natural') == 'bare_rock':
            rocks.append(shapely.make_valid(shapely.Polygon(p)))
        elif t.get('water') == 'river' and (p[:, 0] > 3900).any():
            river = shapely.make_valid(shapely.Polygon(p))
        elif 'building' in t:
            homes.append(shapely.Polygon(p))
        elif t.get('highway') in ('footway', 'path', 'steps', 'tertiary', 'service', 'cycleway'):
            paths.append((t, shapely.LineString(p)))
    return river, rocks, paths, homes


def inside(g, a):
    """Metres from the edge of a mask: more than 0 inside."""
    return (nd.distance_transform_edt(a) - nd.distance_transform_edt(~a)) * R


def flow(water):
    """The way the water goes round the rocks: a potential, 1 where it comes in and 0 where it goes out."""
    k = 4  # cells of 2 m
    m = water[: H // k * k, : W // k * k].reshape(H // k, k, W // k, k).mean((1, 3)) > 0.4
    l, n = nd.label(m)
    top = np.bincount(l[0][l[0] > 0]).argmax()
    m = l == top
    n = np.full(m.shape, -1)
    n[m] = np.arange(m.sum())
    I, J, V = [], [], []
    b = np.zeros(m.sum())
    diag = np.zeros(m.sum())
    for dy, dx in ((0, 1), (1, 0)):
        a, c = n[: n.shape[0] - dy, : n.shape[1] - dx], n[dy:, dx:]
        o = (a >= 0) & (c >= 0)
        a, c = a[o], c[o]
        I += [a, c]
        J += [c, a]
        V += [-np.ones(len(a))] * 2
        np.add.at(diag, a, 1)
        np.add.at(diag, c, 1)
    for q, v in ((n[0][n[0] >= 0], 1.0), (n[-1][n[-1] >= 0], 0.0)):
        diag[q] += 10
        b[q] += 10 * v
    I.append(np.arange(len(b)))
    J.append(np.arange(len(b)))
    V.append(diag)
    f = spsolve(coo_matrix((np.concatenate(V), (np.concatenate(I), np.concatenate(J)))).tocsr(), b)
    p = np.zeros(m.shape)
    p[m] = f
    # fill the rocks with the nearest water, so that the slope at the edge is right
    y, x = nd.distance_transform_edt(~m, return_distances=False, return_indices=True)
    p = nd.gaussian_filter(p[y, x], 0.8)
    gy, gx = np.gradient(p)
    v = np.stack([-gx, gy])  # east, north
    s = np.hypot(*v)
    v = v / (np.percentile(s[m], 80) + 1e-9)
    v = np.stack([nd.zoom(nd.gaussian_filter(a, 0.7), k, order=1) for a in v])
    return np.pad(v, ((0, 0), (0, H - v.shape[1]), (0, W - v.shape[2])), 'edge').astype('f4')


def main():
    river, rocks, paths, homes = drawn()
    wob = noise([(14, 1.6), (5, 0.9), (2, 0.4)], 1)
    # --- where there is water
    riv = inside(None, part([river], S, R, 2) > 0.5) + wob
    rock = np.full((H, W), -1e3, 'f4')
    top = np.zeros((H, W), 'f4')
    for g in rocks:
        d = inside(None, part([g.buffer(1.5)], S, R, 2) > 0.5) + wob
        rock = np.maximum(rock, d)
    lip = shapely.LineString(LIP)
    shapely.prepare(lip)
    e = shapely.distance(lip, shapely.points(X, Y)).astype('f4')
    # which side of the edge: the pool is to the south-east
    pool = shapely.contains_xy(
        shapely.Polygon([*LIP, (4120, -7618), (4120, -8120), (3600, -8120), (3600, -7752)]), X, Y
    )
    drop = np.where(pool, e, -e)  # metres past the edge
    up = 120.6 + 0.0085 * (Y + 7690).clip(0)
    low = 114.0 - 0.006 * (-7930 - Y).clip(0)
    # A chute near the gorge is longer than the big fall
    long = np.where(X < 3915, 11, 4.0) + 2.2 * noise([(14, 1), (5, 0.5)], 4)
    t = np.clip((drop + 0.8) / long.clip(2.5), 0, 1)
    fall = t * t * (1.6 - 0.6 * t)
    level = up + (low - up) * fall
    # The river swells before the edge and boils where it lands
    boil = smooth(1, 5, drop) * smooth(26, 8, drop)
    level = (
        level
        + boil * 0.55 * noise([(5, 1), (2.4, 0.6)], 41)
        + 0.18 * noise([(7, 1), (3, 0.5)], 42) * smooth(-70, -20, drop) * (drop < 12)
        + 0.45 * noise([(8, 1), (3.5, 0.5)], 44) * smooth(-9, -2, drop) * smooth(4, 0, drop)
    )
    small, peak = np.zeros((H, W), 'f4'), np.zeros((H, W), 'f4')

    def stand(d, h):
        """A rock in the water: metres inside its edge, and the height of its top over the upper river."""
        peak[d > small] = h
        np.maximum(small, d, out=small)

    ragged = noise([(5, 0.9), (2.2, 0.5), (1, 0.25)], 2)
    for x, y, a, b, r, h in ROCKS:
        r = np.radians(r)
        u, v = (X - x) * np.cos(r) + (Y - y) * np.sin(r), -(X - x) * np.sin(r) + (Y - y) * np.cos(r)
        stand((1 - np.hypot(u / a, v / b) + ragged * 0.16) * min(a, b), h)
    # broken rock that shows through the falling water
    g = np.random.default_rng(3)
    for x, y, a, h in (
        (3933.5, -7691, 1.7, -2.6),
        (3958, -7674, 2.6, -1.6),
        (3961.5, -7672.5, 1.8, -3.2),
        (3986, -7657, 3.2, -0.6),
        (3990, -7652, 2.0, -2.4),
        (4010, -7641, 2.6, -1.8),
    ):
        q = shapely.LineString(LIP).interpolate(shapely.LineString(LIP).project(shapely.Point(x, y)))
        d = np.hypot((X - q.x - 0.8) * 0.8, (Y - q.y + 0.8) * g.uniform(0.9, 1.3)) / a
        stand((1 - d + ragged * 0.45) * a, h)
    # loose blocks in the river over the falls
    heaps = [
        (3905, -7655),
        (3898, -7610),
        (3938, -7590),
        (3960, -7630),
        (3890, -7575),
        (3975, -7575),
        (3925, -7530),
        (3915, -7490),
    ]
    for i in range(130):
        x, y = np.array(heaps[i % len(heaps)]) + g.standard_normal(2) * (7, 11)
        a = 0.6 + g.exponential(0.8)
        d = (1 - np.hypot(X - x, (Y - y) * g.uniform(0.7, 1.3)) / a + ragged * 0.3) * a
        stand(np.where(drop < -3, d, 0), 0.6)
    land = np.maximum(-riv, rock)
    wet = (land < 0) & (small <= 0)
    # --- ground
    b = BOX['mid']
    r = STEP['mid']
    b = b[0] - 20 * r, b[1] - 20 * r, b[2] + 20 * r, b[3] + 20 * r
    far = sample(np.load(WORK / 'z_mid.npy'), b, r, X, Y, 3).astype('f4')
    # Lava in long smooth backs with deep joints between them. The broken face of the rock itself, half a metre to a block, is in the shader
    s1, id1 = stones(15, 11, 0.5, 70, 1.8)
    s2, id2 = stones(5.5, 21, 0.4, 60, 1.4)
    s3, id3 = stones(1.6, 31, 0.2)
    east = X > np.interp(Y, [-8120, -7950, -7700, -7400], [3700, 3890, 3950, 3990])
    side = np.maximum(up + 1.9, low + 7.5)
    side = np.where(pool & (Y < -7800), low + 7.5 + 2 * smooth(-7800, -7850, Y), side)
    d = land.clip(0)
    # West: a shelf of lava, then the ground of the forest. East: a wall of rock, then the mountain
    shelf = side + 1.0 * noise([(40, 1), (15, 0.6)], 6)
    k = smooth(18, 75, d)
    zw = shelf * (1 - k) + np.maximum(far, shelf - 3) * k
    k = smooth(0, 38, d)
    ze = (low + 8 + 5 * noise([(30, 1)], 8).clip(-0.8)) * (1 - k) + far * k
    z = np.where(east, ze, zw)
    onrock = smooth(-0.5, 2.5, rock)
    crest = up + 1.7 + 1.3 * noise([(28, 1), (11, 0.7)], 9)
    z = z * (1 - onrock) + np.where(east, z, np.maximum(crest, up + 0.5)) * onrock
    back = np.sqrt(1 - (1 - np.minimum(s1 * 1.5, 1)) ** 2)
    lump = (
        2.6 * (back - 0.75)
        + 1.3 * (id1 - 0.5)
        + 0.55 * (np.sqrt(s2) - 0.7)
        + 0.5 * (id2 - 0.5) * smooth(0, 0.3, s2)
        + 0.16 * (s3 - 0.4)
    )
    bare = np.maximum(onrock, smooth(9, 2, d) * (land > 0)) * smooth(0, 1.8, land)
    bare = np.where(east, smooth(14, 6, d) * (land > 0), bare)
    z = z + lump * bare + (1 - bare) * 0.35 * noise([(7, 1), (3, 0.4)], 12)
    # rounded edges, then straight down into the water
    z = z - 2.6 * (1 - np.sqrt(1 - (1 - np.clip(land / 3.4, 0, 1)) ** 2)) * (land > 0)
    bed = level - 2.2
    z = np.where(land > 0, z, bed)
    side_ = smooth(-0.6, 0.6, land)
    z = bed + (z - bed) * side_
    s = small.clip(0)
    # how much of the side of a rock is round: more where it stands in the fall
    tall = 0.9 + 2.6 * smooth(-6, 0, drop)
    z = np.maximum(
        z,
        np.where(
            small > 0,
            np.minimum(up, level + 7)
            + peak * smooth(0, 3, s)
            - tall * (1 - np.sqrt(1 - (1 - np.clip(s / (0.5 + tall), 0, 1)) ** 2))
            + 0.45 * lump * smooth(0, 2, s),
            -99,
        ),
    )
    # paths and floors
    path = np.zeros((H, W), 'f4')
    for tg, l in paths:
        w = 7 if tg['highway'] in ('tertiary', 'service') else 1.7 if tg['highway'] == 'path' else 2.6
        if tg.get('bridge') == 'yes':
            continue
        path = np.maximum(path, nd.gaussian_filter(part([l.buffer(w / 2)], S, R, 2), 0.7))
    near = nd.gaussian_filter((path > 0.4).astype('f4'), 2).clip(0, 0.5) * 2 * (land > 0.5)
    z = z * (1 - near) + nd.gaussian_filter(z, 7) * near
    # the edge of the box is the ground around it
    q = np.minimum(np.minimum(X - S[0], S[2] - X), np.minimum(Y - S[1], S[3] - Y))
    k = smooth(2, 45, q)
    z = far * (1 - k) + z * k
    # there, the river has the level of the big grid in the middle of the river, row by row
    row = np.array([np.percentile(f[m], 30) if m.any() else np.nan for f, m in zip(far, wet)])
    ok = np.isfinite(row)
    row = nd.gaussian_filter(np.interp(np.arange(H), np.flatnonzero(ok), row[ok]), 12)[:, None] + 0.3
    water = level * k + row * (1 - k)
    z = np.where(wet, np.minimum(z, water - 0.8), z)
    print('ground', z.min().round(1), z.max().round(1), 'water', round(float(wet.mean()), 3))
    # --- the water: which way it goes and how white it is
    v = flow(wet)
    n = np.hypot(*v) + 1e-6
    u = v / n
    src = (
        smooth(-0.5, 2.5, drop)
        * smooth(long + 9, long * 0.8, drop)
        * (0.82 + 0.3 * noise([(9, 1), (4, 0.5)], 43)).clip(0.4, 1)
    )
    # white behind every rock and block in the upper river, and in the rapids further down
    edge = smooth(2.6, 0, nd.distance_transform_edt(wet) * R)
    fast = np.clip(n - 0.5, 0, 1.2)
    rapid = (
        smooth(-7600, -7650, Y) * (drop < 0) * 0.10
        + 0.30 * smooth(-7965, -7990, Y) * smooth(-8110, -8060, Y)
        + 0.05 * smooth(-7480, -7520, Y) * (drop < 0)
    )
    src = np.maximum(
        src,
        np.clip(
            edge * fast * 0.6 * (drop < 4)
            + rapid * (0.55 + 0.9 * noise([(12, 1), (5, 0.6)], 14))
            + 0.16 * edge * (drop < 0),
            0,
            0.85,
        ),
    )
    src = np.where(wet, src, 0).astype('f4')
    f = src.copy()
    yy, xx = np.mgrid[0:H, 0:W].astype('f4')
    keep = np.exp(-1.0 / np.where(drop > 0, 12 + 30 * np.clip(n, 0.2, 1.4), 3 + 9 * np.clip(n, 0.2, 1.4)))
    for _ in range(120):
        q1 = nd.map_coordinates(f, [yy + u[1] / R, xx - u[0] / R], order=1, mode='nearest')
        f = np.maximum(src, q1 * keep)
    f = nd.gaussian_filter(f, 0.9)
    np.savez(WORK / 'saltos.npz', z=z, water=water, foam=f, wet=wet)
    # --- the picture of the ground
    grey = np.array([0.168, 0.162, 0.156])[:, None, None]
    tone = (
        0.45
        + 0.55 * smooth(0.02, 0.45, s1)
        + 0.12 * smooth(0, 0.25, s2)
        + 0.22 * (id1 - 0.5)
        + 0.25 * (id2 - 0.5)
        + 0.22 * noise([(3, 0.6), (1.2, 0.6)], 15)
    )
    c = grey * tone.clip(0.2, 1.8)
    # lichen and moss on the top, black where it is wet
    moss = smooth(
        0.0,
        0.9,
        noise([(18, 1), (6, 0.7), (2, 0.5)], 16) + 0.35 * smooth(4, 14, land) + 0.5 * smooth(0.35, 0.05, s1) - 0.3,
    ) * smooth(1.5, 4, land)
    brown = smooth(0.1, 0.9, noise([(9, 1), (3, 0.6)], 17)) * 0.22
    c = c * (1 - brown) + np.array([0.150, 0.118, 0.080])[:, None, None] * tone * brown
    c = c * (1 - moss * 0.75) + np.array([0.075, 0.092, 0.036])[:, None, None] * (0.7 + 0.6 * s3) * moss * 0.75
    bare = np.maximum(bare, small > 0)
    damp = np.maximum(
        smooth(1.7, 0.3, z - water) * (np.maximum(land, small) < 5), smooth(9, 2, np.hypot(X - 3985, Y + 7655))
    )
    c = c * (1 - 0.72 * damp)
    soil = np.array([0.034, 0.046, 0.020])[:, None, None] * (1 + 0.5 * noise([(8, 0.6), (3, 0.5), (1, 0.5)], 18))
    c = c * bare + soil.clip(0.008) * (1 - bare)
    k = np.minimum(path * 1.2, 1) * (land > 0)
    c = c * (1 - k) + np.array([0.150, 0.142, 0.130])[:, None, None] * (1 + 0.12 * noise([(2, 1), (0.8, 1)], 19)) * k
    # cracks between the blocks
    c = c * (0.35 + 0.65 * smooth(0.01, 0.14, s1)) ** bare * (0.7 + 0.3 * smooth(0.01, 0.12, s2)) ** bare
    c = np.where((land < 0) & (small <= 0), np.array([0.05, 0.10, 0.10])[:, None, None], c).clip(0.004)
    a = (srgb(c) * 255 + 0.5).astype('u1').transpose(1, 2, 0)
    # The fourth channel says where the rock is bare: 1 there, 0.82 on soil and moss
    stone = (bare * (1 - 0.7 * moss) * (1 - k)).clip(0, 1)
    im = Image.fromarray(np.dstack([a, (209 + 46 * stone).astype('u1')]))
    avif('saltos', im, 80)
    avif('saltos-m', im.resize((W // 2, H // 2), Image.LANCZOS), 78)
    # --- trees and bushes: x, z, height, kind (0 tree, 1 bush)
    gy, gx = np.gradient(nd.gaussian_filter(z, 4), R)
    slope = np.hypot(gx, gy)
    block = nd.binary_dilation(part([h.buffer(1) for h in homes], S, R, 1) > 0.5, iterations=4) | (path > 0.15)
    P = []
    st = 3.6
    ii, jj = np.mgrid[0 : int(720 / st), 0 : int(520 / st)].reshape(2, -1)
    x, y = S[0] + (jj + G.random(len(jj))) * st, S[3] - (ii + G.random(len(ii))) * st
    i, j = ((S[3] - y) / R).astype(int).clip(0, H - 1), ((x - S[0]) / R).astype(int).clip(0, W - 1)
    g = G.random(len(x))
    ld, br, ea = land[i, j], bare[i, j], east[i, j]
    ok = (ld > 1.0) & ~block[i, j]
    tree = ok & (br < 0.35) & (g < np.where(ea, 0.62, 0.72)) & (slope[i, j] < 2.4 + 3.4 * G.random(len(x)))
    hgt = np.where(ea, G.uniform(6, 14, len(x)), G.uniform(4.5, 10.5, len(x))) * (0.55 + 0.45 * smooth(3, 22, ld))
    P.append(np.column_stack([x, -y, hgt, np.zeros(len(x))])[tree])
    islet = shapely.contains_xy(shapely.box(3893, -7756, 3932, -7694), x, y)
    bush = ok & ~tree & (g < np.where(islet, 0.85, np.where(ld > 5, 0.34, 0.14)))
    P.append(
        np.column_stack(
            [x, -y, np.where(islet, G.uniform(1.4, 4.2, len(x)), G.uniform(0.6, 2.2, len(x))), np.ones(len(x))]
        )[bush]
    )
    P = np.concatenate(P)
    P = P[np.lexsort((P[:, 0], P[:, 1] // 30))]
    print('trees', int((P[:, 3] == 0).sum()), 'bushes', int((P[:, 3] == 1).sum()))
    # --- walks: the bridges over the lava, with their rails. x, z, height
    walks = []
    for tg, l in paths:
        if tg.get('bridge') == 'yes' or (
            tg['highway'] == 'footway' and l.intersects(shapely.box(3880, -7755, 3930, -7705))
        ):
            if not shapely.box(*S).contains(l) or l.bounds[0] < 3840:
                continue
            p = np.array(
                [
                    l.interpolate(q).coords[0]
                    for q in np.arange(0, l.length + 0.01, max(l.length / max(1, round(l.length / 2.5)), 0.1))
                ]
            )
            zz = sample(z, S, R, p[:, 0], p[:, 1])
            walks.append((p, zz))
    deck = 124.6
    W_ = [
        [[round(float(a), 2), round(float(-b), 2), round(float(max(deck, q + 0.35)), 2)] for (a, b), q in zip(p, zz)]
        for p, zz in walks
    ]
    print('walks', len(W_), [round(max(q[2] for q in w), 1) for w in W_])
    # --- files
    for sfx, st in (('', 1), ('-m', 2)):

        def pick(a, s, blur=True):
            k = round(s / R)
            a = nd.gaussian_filter(a, k * 0.35) if k > 1 and blur else a
            gx_, gy_ = np.arange(S[0], S[2] + 0.01, s), np.arange(S[3], S[1] - 0.01, -s)
            return sample(a, S, R, *np.meshgrid(gx_, gy_))

        q = pick(z, R * st)
        base = 90
        ground = dict(x0=S[0], z0=-S[3], step=R * st, rows=q.shape[0], cols=q.shape[1], unit=0.02, base=base)
        parts = [pack.grid(q - base, 0.02)]
        s = 1.0 * st
        wz = pick(water, s, False)
        on = pick(nd.binary_dilation(wet, iterations=8).astype('f4'), s, False) > 0.3
        fo, ux, uy = pick(f, s), pick(v[0], s), pick(v[1], s)
        head = dict(x0=S[0], z0=-S[3], step=s, rows=wz.shape[0], cols=wz.shape[1], unit=0.02, base=base)
        parts += [
            pack.grid(wz - base, 0.02),
            pack.planes(on.ravel(), 1),
            pack.planes((fo * 255).clip(0, 255).round().ravel(), 1),
            pack.planes((ux.clip(-1.6, 1.6) * 79 + 128).round().ravel(), 1),
            pack.planes((-uy.clip(-1.6, 1.6) * 79 + 128).round().ravel(), 1),
        ]
        T_ = np.round(np.column_stack([(P[:, 0] - S[0]) * 50, (P[:, 1] + S[3]) * 50, P[:, 2] * 15, P[:, 3]])).astype(
            int
        )
        parts += [
            pack.planes(T_[:, 0], 2),
            pack.planes(T_[:, 1], 2),
            pack.planes(T_[:, 2], 1),
            pack.planes(T_[:, 3], 1),
        ]
        pack.write(
            f'saltos{sfx}.bin',
            dict(ground=ground, water=head, trees=len(P), walks=W_, lip=[[a, -b] for a, b in LIP]),
            parts,
        )


if __name__ == '__main__':
    main()
    pack.manifest()
