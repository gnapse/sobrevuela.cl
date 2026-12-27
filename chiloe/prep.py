"""Makes the files of the Castro sample from the raw data: heights, ground colour, houses as rectangles, trees. fetch.py goes first.

prep.py [terrain ground trees houses]: without names, all of them, in this order. Writes data/web/. land.py goes before it: the edges of Castro take the heights of the landscape."""

import json, sys, duckdb, numpy as np
from PIL import Image
from rasterio.features import rasterize
from rasterio.transform import from_origin
from scipy import ndimage as nd
from shapely import STRtree, box as rect, distance, from_wkb, line_locate_point, transform, union_all, points
from shapely.geometry import LineString, Point, Polygon
from shapely.affinity import rotate
from grid import *

R4 = 4  # metres between two heights of the sample
STREET = 3.0  # height of the street and the floors of Gamboa above high tide. An estimate from photos
CHURCH = 43.0
DECK = 4.8  # road of the bridge of Gamboa above high tide. An estimate from photos
# The bridge is a part of a circle, from its outline on the map: centre, radius of its middle line, first and last angle from the north, clockwise
ARC = (-573.28, -44.32, 107.8, -0.2112, 0.3636)
# The streets at both ends of the bridge: half their width, and x, y and height of their points. The height model reads the trees and stands up to 9 m too high here; the heights come from photos
WAYS = [
    (9, [(-596, 61.5, DECK), (-610, 57, DECK), (-628, 45, 5.6), (-648, 20, 7), (-660, -6, 8.6), (-671, -34, 10.3)]),
    (7, [(-671, -34, 10.3), (-682, -63, 12), (-692, -91, 13.6), (-700, -112, 14.4)]),
    (4, [(-607, 58, DECK), (-609, 46, 4.3), (-612, 24, STREET)]),
    (
        4.5,
        [
            (-607, 58, DECK),
            (-603, 78, 4.9),
            (-600, 91, 5),
            (-601, 121, 5.4),
            (-605, 131, 5.6),
            (-622, 168, 7.6),
            (-638, 193, 10),
        ],
    ),
    (12, [(-628, 66, 6.6), (-659, 128, 7.4)]),  # the school
    (8.5, [(-535, 58.4, DECK), (-521, 49, 5.2), (-506, 40, 6.1), (-492, 32, 7.1)]),
]
# The two pieces of ground painted in more detail, metres per pixel
FINE = {'plaza': ((-70, -140, 116, 64), 0.2), 'gamboa': ((-740, -340, -500, 100), 0.25)}
q = duckdb.connect()
q.execute('load spatial')


def read(k, s, w='true'):
    r = q.execute(f"select {s},ST_AsWKB(geom) from '{RAW}/{k}.parquet' where {w}").fetchall()
    g = transform(from_wkb([bytes(x[-1]) for x in r]), lambda c: np.column_stack(utm(c[:, 0], c[:, 1])))
    return [x[:-1] for x in r], g


tr = lambda b, r: from_origin(b[0], b[3], r, r)
shape = lambda b, r: (round((b[3] - b[1]) / r), round((b[2] - b[0]) / r))


def mask(gs, b, r):
    gs = [(g, 1) for g in gs if not g.is_empty]
    return (
        rasterize(gs, out_shape=shape(b, r), transform=tr(b, r), dtype='u1').astype('f4')
        if gs
        else np.zeros(shape(b, r), 'f4')
    )


def soft(gs, b, r):
    """The same with smooth edges."""
    a = mask(gs, b, r / 2)
    return a.reshape(a.shape[0] // 2, 2, a.shape[1] // 2, 2).mean((1, 3))


def sea():
    _, g = read('water', 'class', "class in ('ocean','river') and ST_Area(geom)>0")
    return union_all(g).intersection(rect(*[v * 1.6 for v in BOX]))


def gamboa():
    """The street of the palafitos: x of its middle for a given y."""
    rows, g = read('roads', 'name,class', "subtype='road'")
    b = rect(-700, -300, -600, 30)
    c = [
        l
        for (n, k), l in zip(rows, g)
        if l.intersects(b) and k in ('residential', 'tertiary', 'secondary', 'unclassified')
    ]
    P = np.concatenate([np.array(l.segmentize(4).coords) for l in c])
    return P[(P[:, 0] > -672) & (P[:, 0] < -604) & (P[:, 1] > -330) & (P[:, 1] < 50)]


def street(P, y):
    """The street closest to the water, at each y."""
    k = np.arange(-330, 50, 6)
    x = [P[abs(P[:, 1] - v) < 8, 0] for v in k]
    ok = [i for i, a in enumerate(x) if len(a)]
    return np.interp(y, k[ok], [x[i].max() for i in ok])


def smooth(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def bridge(z, X, Y):
    """The ground at both ends of the bridge of Gamboa: level under the streets, low in front of its walls."""
    far, to = np.full(z.shape, 1e9), np.zeros(z.shape)
    at = points(X.ravel(), Y.ravel())
    for w, way in WAYS:
        l = LineString([p[:2] for p in way])
        d = distance(l, at).reshape(z.shape) - w
        h = np.interp(line_locate_point(l, at), [l.project(Point(p[:2])) for p in way], [p[2] for p in way])
        k = d < far
        far, to = np.where(k, d, far), np.where(k, h.reshape(z.shape), to)
    cx, cy, R, a, b = ARC
    s = (np.arctan2(X - cx, Y - cy) - a) * R  # along the bridge
    o = abs(np.hypot(X - cx, Y - cy) - R)  # across it
    end = (b - a) * R
    to = nd.gaussian_filter(to, 1)
    k = 1 - smooth(0, 1, far / np.where(to < z, 26, 7))
    wet = (s > -4) & (s < end + 4) & (o < 15)
    out = np.where(wet, z, z + (to - z) * k)
    low = np.minimum(out, 0.5 - np.maximum(np.minimum(s, end - s), 0) * 0.2)
    return np.where(wet, out + (low - out) * (1 - smooth(9.5, 15, o)), out)


def terrain():
    H, W = shape(BOX, R4)
    x = BOX[0] + np.arange(W + 1) * R4
    y = BOX[3] - np.arange(H + 1) * R4
    at = lambda a, r: nd.map_coordinates(
        a, np.meshgrid((BOX[3] - y) / r - 0.5, (x - BOX[0]) / r - 0.5, indexing='ij'), order=1, mode='nearest'
    )
    ob = np.load(RAW / 'ob/box.npy')
    roofs = nd.gaussian_filter(np.minimum(ob[0], 9) * (ob[1] > 0.3), 6)
    z = at(np.load(RAW / 'dem/box.npy'), 5) - 0.72 * at(roofs, 2)
    z = nd.gaussian_filter(z, 2.2)
    S = sea()
    w = mask([S], BOX, 2)
    d = at((nd.distance_transform_edt(w == 0) - nd.distance_transform_edt(w > 0)) * 2, 2)  # + on land
    X, Y = np.meshgrid(x, y)
    z = np.where(d > 0, np.minimum(np.maximum(z, 1.2), 0.25 + d * 0.42), -0.35 - np.minimum(-d, 160) * 0.055)
    # Under the palafitos the shore starts at the street, not at the mapped coast, which follows the platforms
    s = X - street(gamboa(), Y)
    # Distance in from the mapped front: water, the mud under the floors, and a bank up to the street
    bank = np.interp(d, [-12, 0, 8, 14], [-3.4, -2.3, -0.1, STREET - 0.15])
    k = smooth(-330, -290, Y) * (1 - smooth(14, 40, Y)) * (1 - smooth(44, 60, s))
    z = np.where(s > -5, z * (1 - k) + bank * k, z + (STREET - z) * k * (1 - smooth(5, 44, -s)))
    z = bridge(z, X, Y)
    # Level ground for the church and its square
    m = nd.gaussian_filter(((abs(X - 62) < 34) & (Y > -36) & (Y < 40)).astype('f4'), 1.4)
    z = z * (1 - m) + CHURCH * m
    # The edges meet the landscape
    e = np.minimum.reduce([X - BOX[0], BOX[2] - X, Y - BOX[1], BOX[3] - Y])
    wide = np.load(WORK / 'z_mid.npy')
    wide = nd.map_coordinates(wide, [(MID[3] - Y) / 20, (X - MID[0]) / 20], order=1, mode='nearest')
    z = (wide + (z - wide) * smooth(0, 160, e)).astype('f4')
    np.save(WORK / 'z.npy', z)
    (z * 50).round().astype('<i2').tofile(WEB / 'terrain.bin')
    print('terrain', z.shape, z.min(), z.max(), 'church', height(z, 65, 0), 'street', height(z, -640, -100))


def height(z, x, y):
    return nd.map_coordinates(
        z,
        [np.atleast_1d((BOX[3] - np.asarray(y, float)) / R4), np.atleast_1d((np.asarray(x, float) - BOX[0]) / R4)],
        order=1,
        mode='nearest',
    )


def s2(b, r, clean):
    """Colour of the ground, as reflectance. clean: takes out what stands on it, with the colour of the open ground around."""
    f = [
        ((np.load(RAW / f's2/{k}.npy') - 1000) / 10000).clip(0.003) for k in ('B04', 'B03', 'B02')
    ]  # 1000: offset of ESA since 2022
    if clean:
        i, j = round((AROUND[3] - BOX[3]) / 10), round((BOX[0] - AROUND[0]) / 10)
        h, w = shape(BOX, 10)
        o = np.load(RAW / 'ob/box.npy')[1]
        o = nd.gaussian_filter(o, 3)[::5, ::5][:h, :w]
        k = np.ones_like(f[0])
        k[i : i + h, j : j + w] = np.clip(1 - 2.2 * o, 0.004, 1) ** 2
        k *= np.where(np.load(RAW / 's2/B08.npy') < np.load(RAW / 's2/B03.npy'), 0.0005, 1)
        f = [
            nd.gaussian_filter(c * k, 1.6) / nd.gaussian_filter(k, 1.6) * (1 - q_) + c * q_
            for c in f
            for q_ in [np.clip(k * 1.4 - 0.5, 0, 1)]
        ]
    H, W = shape(b, r)
    y, x = (
        (AROUND[3] - b[3] + (np.arange(H) + 0.5) * r) / 10 - 0.5,
        (b[0] - AROUND[0] + (np.arange(W) + 0.5) * r) / 10 - 0.5,
    )
    g = np.meshgrid(y, x, indexing='ij')
    return np.stack([nd.map_coordinates(c, g, order=3, mode='nearest') for c in f], -1).clip(0.004, 1).astype('f4')


WIDE = dict(
    motorway=9,
    trunk=8.4,
    primary=9,
    secondary=9.5,
    tertiary=8.6,
    residential=7,
    unclassified=6.6,
    living_street=6,
    service=4,
    track=3.2,
)


def noise(s, n, k=0):
    g = nd.zoom(np.random.default_rng(k).random((s[0] // n + 3, s[1] // n + 3)), n, order=1)
    return g[: s[0], : s[1]].astype('f4')


def save(name, a, q_=62):
    a = np.clip(a, 0, 1)
    a = np.where(a <= 0.0031308, a * 12.92, 1.055 * a ** (1 / 2.4) - 0.055)
    Image.fromarray((a * 255 + 0.5).astype('u1')).save(WEB / name, quality=q_)
    print(name, a.shape, (WEB / name).stat().st_size)


def paint(b, r, fine=False):
    a = s2(b, r, True) * 1.5
    s = a.shape[:2]
    B = rect(*b).buffer(20)
    rows, g = read('roads', 'class,subclass', "subtype='road'")
    road, foot = [], []
    for (c, sub), l in zip(rows, g):
        if l.intersects(B):
            (road if c in WIDE else foot).append(l.buffer(WIDE.get(c, 2.2) / 2, cap_style='round'))
    road, foot = union_all(road), union_all(foot)
    walk = union_all([road.buffer(2.2 if fine else 2.0).buffer(4).buffer(-4)])
    uk, ug = read('use', 'class,subtype')
    green = [x for (c, t), x in zip(uk, ug) if c in ('grass', 'park') and x.intersects(B)]
    pitch = [x for (c, t), x in zip(uk, ug) if c == 'pitch' and x.intersects(B)]
    _, bg = read('b', 'id')
    built = nd.gaussian_filter(mask([x for x in bg if x.intersects(B)], b, r), 9 / r)
    n1, n2 = noise(s, max(2, round(9 / r)), 1), noise(s, max(2, round(2.4 / r)), 2)

    def lay(m, c, k=1.0):
        nonlocal a
        m = (m * k)[..., None]
        a = a * (1 - m) + np.array(c, 'f4') * m

    # Yards: earth, gravel and grass, as in the aerial photos
    yard = np.where(n1 * 0.6 + n2 * 0.4 > 0.5, 1.0, 0.0)
    yard = nd.gaussian_filter(yard, 0.8 / r) if r < 1 else yard
    lay(np.clip(built * 3, 0, 0.75), (0.17, 0.155, 0.125))
    lay(np.clip(built * 3, 0, 0.75) * yard, (0.075, 0.11, 0.038))
    lay(soft(green, b, r), (0.07, 0.125, 0.032), 0.8)
    lay(soft(pitch, b, r), (0.12, 0.17, 0.07), 0.6)
    town = nd.gaussian_filter(built, 20 / r) if r >= 1 else built * 0 + 0.3
    lay(soft([walk], b, r) * np.clip(town * 6, 0, 1), (0.31, 0.3, 0.275))
    if not fine:
        lay(soft([foot], b, r), (0.24, 0.22, 0.19), 0.8)
    lay(soft([road], b, r), (0.185, 0.18, 0.17))  # concrete, worn
    a *= (0.86 + 0.28 * n2)[..., None]
    if fine:
        x0 = lambda *p: soft([rect(*p)], b, r)
        yy, xx = np.meshgrid(b[3] - (np.arange(s[0]) + 0.5) * r, b[0] + (np.arange(s[1]) + 0.5) * r, indexing='ij')
        if b[0] > -100:  # the square and the church, from the aerial photo
            # Edges of the pavements, measured on the photo with the church as the ruler
            curve = [
                (-46, -34.4),
                (64, -34.2),
                (70, -34.6),
                (74.2, -35.9),
                (77.2, -38.2),
                (78.6, -40.6),
                (79, -44),
                (79, -150),
            ]
            sq = Polygon([*curve, (-46, -150)])
            corner = [(-46, -25.4), (78, -25.4), (81, -24), (83, -21), (83.9, -16), (83.9, 66)]
            east = [(90.6, 66), (90.6, -14), (91.5, -19), (94, -22.5), (98, -24.3), (116, -24.6)]
            way = Polygon(
                [
                    *corner,
                    *east,
                    (116, -34.4),
                    (92, -34.4),
                    (89, -37),
                    (88.4, -41),
                    (88.4, -150),
                    (79, -150),
                    *curve[-2::-1],
                ]
            )
            lay(soft([way], b, r), (0.2, 0.193, 0.18))
            walks = [
                rect(-46, -25.4, 84, -19.4).difference(way),
                rect(77.4, -25, 80.9, 66),
                rect(90.6, -21, 93.4, 66).difference(way),
                Polygon([(90.6, -14), (98.2, -14), (98.2, -19), (116, -19), *east[:0:-1]]),
            ]
            lay(soft(walks, b, r), (0.33, 0.29, 0.22))
            m = soft([sq], b, r)[..., None]  # the square: worn concrete. Its tiles are drawn by the shader
            a = a * (1 - m) + np.array([0.235, 0.217, 0.192]) * m
            beds = [
                Polygon(p)
                for p in (
                    [(-28, -52), (4, -52), (-28, -78)],
                    [(-30, -57), (-30, -120), (-4, -92)],
                    [(24, -56), (58, -56), (30, -80)],
                    [(70, -62), (70, -120), (40, -92)],
                )
            ]
            lay(soft([x.buffer(-1.5).buffer(1.5) for x in beds], b, r), (0.062, 0.115, 0.03), 0.95)
            lay(x0(-36, -43.2, 48, -38), (0.12, 0.1, 0.075))  # earth under the row of trees
            lay(x0(27, -18.8, 52.4, 22), (0.066, 0.135, 0.028))  # garden beside the church
            lay(x0(28, -19.6, 52.2, -18.2), (0.05, 0.08, 0.025))
            lay(x0(75.0, -17, 77.4, 40), (0.06, 0.1, 0.03))
            lay(x0(80.9, -13, 83.7, 66), (0.085, 0.105, 0.04))  # strip of roses beside the street
            line = lambda *p, w=0.16: soft([LineString(p).buffer(w / 2)], b, r)
            lay(line(*[(x, y + 0.12) for x, y in curve[:-1]], w=0.2), (0.5, 0.36, 0.06), 0.8)
            for q in (
                [(80, -17.4), (90.4, -17.4)],
                [(80, -14.6), (90.4, -14.6)],
                [(75, -26), (75, -34)],
                [(72, -26), (72, -34)],
            ):
                lay(line(*q, w=0.25), (0.45, 0.45, 0.42), 0.45)
            for k in range(-140, 64, 7):
                if not -40 < k < -10:
                    lay(x0(87.15, k, 87.3, k + 3.2), (0.5, 0.48, 0.4), 0.6)
            a *= (0.93 + 0.14 * noise(s, 3, 5))[..., None]
        else:
            P = gamboa()
            sx = xx - street(P, yy)
            k = smooth(4.5, 7, sx) * smooth(-330, -300, yy) * (1 - smooth(14, 30, yy)) * (1 - smooth(44, 56, sx))
            mud = np.array([0.115, 0.098, 0.074]) * (0.6 + 0.8 * n2)[..., None]
            a = a * (1 - k[..., None]) + mud * k[..., None]
    return a


def ground():
    save('land.avif', paint(BOX, 1.0), 60)
    for k, (b, r) in FINE.items():
        save(k + '.avif', paint(b, r, True), 66)


def trees():
    """Trees where the image is dark green, away from roofs and streets. x, y, height and kind: 0 round, 1 willow, 2 tall and dark."""
    z = np.load(WORK / 'z.npy')
    b = {k: ((np.load(RAW / f's2/{k}.npy') - 1000) / 10000).clip(0.003) for k in ('B03', 'B04', 'B08')}
    print({k: np.percentile(v, [5, 25, 50, 75, 95]).round(3).tolist() for k, v in b.items()})
    nd_ = (b['B08'] - b['B04']) / (b['B08'] + b['B04'])
    wood = nd.gaussian_filter(((nd_ > 0.74) & (b['B03'] < 0.046)).astype('f4'), 0.6)
    green = nd.gaussian_filter((nd_ > 0.5).astype('f4'), 0.6)
    rows, g = read('roads', 'class', "subtype='road'")
    no = union_all([l.buffer(WIDE.get(c, 2) / 2 + 1.5) for (c,), l in zip(rows, g) if l.intersects(rect(*BOX))])
    _, bg = read('b', 'id')
    stop = np.maximum(mask([no], BOX, 2), mask([x.buffer(1.6) for x in bg if x.intersects(rect(*BOX))], BOX, 2))
    stop = np.maximum(stop, mask([sea().buffer(5)], BOX, 2))
    stop = np.maximum(stop, mask([rect(-46, -60, 92, 60), rect(-720, -330, -590, 20)], BOX, 2))
    r = np.random.default_rng(7)
    n = 90000
    x, y = r.uniform(BOX[0], BOX[2], n), r.uniform(BOX[1], BOX[3], n)
    pick = lambda a, res, B: a[
        ((B[3] - y) // res).astype(int).clip(0, a.shape[0] - 1), ((x - B[0]) // res).astype(int).clip(0, a.shape[1] - 1)
    ]
    w, v, o = pick(wood, 10, AROUND), pick(green, 10, AROUND), pick(stop, 2, BOX)
    k = (o < 0.5) & (r.random(n) < np.clip(w * 1.0 + v * 0.05, 0, 1))
    x, y, w = x[k], y[k], w[k]
    h = np.where(w > 0.5, r.uniform(8, 19, len(x)), r.uniform(3, 9, len(x)))
    kind = np.where((r.random(len(x)) < 0.16) & (h > 7), 2, 0)
    T = [np.stack([x, y, h, kind], 1)]
    # The slope behind the second row of Gamboa: willows at its foot and woods above, as in the photos
    P = gamboa()
    rows = []
    hill = union_all([x_.buffer(1.5) for x_ in bg if x_.intersects(rect(-800, -340, -600, 40))])
    for yy in np.arange(-178, -4, 4.6):  # west of the upper road. They grow into one another, with a few gaps
        if r.random() < 0.86 and not -152 < yy < -138:
            rows.append((-657 + yy * 0.34 - r.uniform(12, 24), yy + r.uniform(-2, 2), r.uniform(8, 14.5), 1))
    for _ in range(1500):
        yy = r.uniform(-230, 30)
        rows.append((-657 + yy * 0.34 - r.uniform(24, 110), yy, r.uniform(6, 19), 0 if r.random() < 0.88 else 2))
    for _ in range(2600):
        yy = r.uniform(-330, 40)
        rows.append((-657 + yy * 0.34 - r.uniform(-34, 100), yy, r.uniform(1.6, 4.2), 4))
    e = np.array(rows)
    e = e[[not hill.intersects(p) and not no.intersects(p) for p in points(e[:, :2])]]
    # The square: round trees along its sides, from the aerial photo
    s = [(x_, -41.4 + (i_ % 2) * 1.6) for i_, x_ in enumerate(range(-34, 48, 10))] + [
        (-26, -56),
        (-14, -56),
        (-2, -56),
        (30, -56),
        (44, -56),
        (68, -55),
        (-27, -70),
        (-27, -84),
        (-27, -98),
        (-27, -112),
        (68, -70),
        (68, -84),
        (68, -98),
        (68, -112),
        (-12, -72),
        (50, -74),
        (-10, -104),
        (48, -106),
        (4, -122),
        (32, -122),
    ]
    s = np.array([(*p, r.uniform(10, 14), 3) for p in s])
    more = np.array(
        [
            (47, 28, 11, 0),
            (40, 22, 9, 0),
            (30, 20, 7, 0),
            (81, -11.5, 4.2, 0),
            (81.6, 53, 4.6, 0),
            (49, 12, 11, 2),
            *[(82.4, y_, 1.3 + (y_ % 3) * 0.25, 4) for y_ in np.arange(-8, 50, 2.3)],
            *[(76.3, y_, 1.1 + (y_ % 2) * 0.3, 4) for y_ in np.arange(-15, 38, 2.9)],
            *[(x_, -18.9, 1.25 + (x_ % 1.7) * 0.2, 4) for x_ in np.arange(29, 52, 0.95)],
            (70.6, -37.4, 1.5, 3),
            (57.2, -37, 1.4, 3),
        ],
        float,
    )
    T = np.concatenate([*T, e, s, more])
    T = T[(T[:, 0] > BOX[0] + 5) & (T[:, 0] < BOX[2] - 5) & (abs(T[:, 1]) < 1490)]
    out = (
        np.column_stack([T[:, 0] * 10, T[:, 1] * 10, height(z, T[:, 0], T[:, 1]) * 10, T[:, 2] * 10, T[:, 3]])
        .round()
        .astype('<i2')
    )
    out.tofile(WEB / 'trees.bin')
    print('trees', len(out), np.bincount(out[:, 4]))


def cut(p, res=0.8):
    """An outline as one to four rectangles (x, y, length, width, angle)."""
    m = np.array(p.minimum_rotated_rectangle.exterior.coords)
    e = np.diff(m, axis=0)[:2]
    l = np.hypot(*e.T)
    a = np.arctan2(*e[l.argmax()][::-1])
    c = m[:4].mean(0)
    if p.area > 0.84 * l.prod():
        return [(*c, l.max(), l.min(), a)]
    g = rotate(p, -a, origin=tuple(c), use_radians=True)
    b = g.bounds
    M = rasterize(
        [(g, 1)],
        out_shape=(int((b[3] - b[1]) / res) + 1, int((b[2] - b[0]) / res) + 1),
        transform=from_origin(b[0], b[3], res, res),
        dtype='u1',
    )
    out = []
    for _ in range(4):
        best, w = 0, np.zeros(M.shape[1], int)
        for i, row in enumerate(M):  # largest full rectangle
            w = np.where(row, w + 1, 0)
            st = []
            for j in range(len(w) + 1):
                v = w[j] if j < len(w) else 0
                k = j
                while st and st[-1][1] > v:
                    k, u = st.pop()
                    if u * (j - k) > best:
                        best, R = u * (j - k), (i - u + 1, i + 1, k, j)
                if v and (not st or st[-1][1] < v):
                    st.append((k, v))
        if best * res * res < 12:
            break
        i0, i1, j0, j1 = R
        M[i0:i1, j0:j1] = 0
        x, y, w_, h_ = b[0] + (j0 + j1) / 2 * res, b[3] - (i0 + i1) / 2 * res, (j1 - j0) * res, (i1 - i0) * res
        d = np.array([x, y]) - c
        X = c + [d[0] * np.cos(a) - d[1] * np.sin(a), d[0] * np.sin(a) + d[1] * np.cos(a)]
        out.append((*X, max(w_, h_), min(w_, h_), a + (np.pi / 2 if h_ > w_ else 0)))
    return out or [(*c, l.max(), l.min(), a)]


def houses():
    """x, y, length, width, angle, height of the walls, colour of the roof (r, g, b, or 0 0 0 when it is not known)."""
    z = np.load(WORK / 'z.npy')
    ob = np.load(RAW / 'ob/box.npy')
    rgb = s2(BOX, 10, False)
    rows, g = read('b', 'id,num_floors')
    P = gamboa()
    out, row = [], []
    for (i, fl), p in zip(rows, g):
        if not p.within(rect(*BOX).buffer(-6)) or p.area < 9:
            continue
        c = p.centroid
        if 55 < c.x < 73 and -10 < c.y < 15 and p.area > 600:
            continue  # the church
        r0, c0 = (BOX[3] - c.y) / 2, (c.x - BOX[0]) / 2
        b = p.bounds
        w = ob[0][
            int((BOX[3] - b[3]) / 2) : int((BOX[3] - b[1]) / 2) + 1,
            int((b[0] - BOX[0]) / 2) : int((b[2] - BOX[0]) / 2) + 1,
        ]
        h = np.percentile(w, 70) if w.size else 0
        h = float(fl) * 2.8 if fl else (h if h > 2 else 3.2)
        # Open Buildings reads too high here: next to the church, 5 m in houses of one floor. Fitted by eye to the aerial photo
        h = min(max(0.5 * h + 0.9, 2.5), 5.6) if p.area < 220 else min(max(0.62 * h + 0.6, 3), 9)
        if (
            -735 < c.x < -620 and -330 < c.y < 30 and 28 < p.area < 220
        ):  # behind the row of Gamboa: two and three floors, close together
            h = 4.6 + (abs(c.x * 7.3 + c.y * 3.1) % 1) * 3.2
        k = p.buffer(-7)
        col = (0, 0, 0)
        if k.area > 60:
            m = mask([k], BOX, 10) > 0
            if m.sum():
                col = tuple((np.median(rgb[m], 0) * 500).round().clip(1, 250).astype(int).tolist())
        s = c.x - street(P, c.y)
        side = -305 < c.y < 14 and 4 < s < 50
        for x, y, l, wd, a in cut(p):
            zz = float(min(height(z, [x + dx for dx in (0, l * 0.3, -l * 0.3)], [y, y, y])))
            (row if side else out).append([round(float(v), 2) for v in (x, y, zz, l, wd, a, h)] + list(col))
    json.dump(
        {'houses': out, 'row': row, 'street': [[round(float(street(P, y)), 2), int(y)] for y in range(-330, 50, 10)]},
        open(WEB / 'houses.json', 'w'),
        separators=(',', ':'),
    )
    print('houses', len(out), 'over the water', len(row))


if __name__ == '__main__':
    for d in (WORK, WEB):
        d.mkdir(parents=True, exist_ok=True)
    for k in sys.argv[1:] or ('terrain', 'ground', 'trees', 'houses'):
        globals()[k]()
