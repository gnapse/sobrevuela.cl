"""The ground of the square of Chonchi and of its church, painted by hand over the image: chonchi.avif, and chonchi.json with the beds of the square. land.py goes first.

Measures: the map, and photos from the air and from the street whose cameras were solved with the map. The bands of the paving were read from three of those photos, laid flat on the ground: they can be a metre off."""

import json
import numpy as np, shapely
from scipy import ndimage as nd
from shapely.geometry import LineString, Point, Polygon, box as rect
from grid import *
import pack
from land import band, read
from prep import noise, save, soft

R = 0.16
# Its edges are on the lines of the 40 m grid of the ground
BOX_ = (-1040, -15880, -800, -15720)
# The kerb of the square, and the space in front of the church
SQUARE = [
    (-918.2, -15790), (-920.5, -15795.3), (-930, -15814.6), (-930.3, -15816.8), (-929, -15819), (-925.6, -15820.2), (-846, -15820.2),
    (-832, -15816), (-828, -15801), (-838.5, -15798.5), (-869.2, -15788.8), (-884, -15785.5), (-909.7, -15777.6), (-913, -15779.5),
]  # fmt: skip
FRONT = [
    (-964, -15786), (-961.5, -15789.5), (-959.6, -15797.6), (-957.4, -15806), (-956.6, -15809.6), (-950.5, -15825.5), (-948.4, -15831), (-948, -15833),
    (-944.6, -15832.6), (-940.8, -15826), (-927.2, -15788), (-924.5, -15782), (-942, -15781), (-946, -15781.5), (-957, -15780),
]  # fmt: skip
STREET = [
    (-918, -15770), (-927.2, -15788), (-940.8, -15826), (-945.5, -15833.5), (-952.5, -15846), (-941.5, -15846.5), (-937.5, -15837), (-935, -15832.4),
    (-931, -15830), (-926, -15829.4), (-845, -15829.4), (-838, -15822), (-846, -15820), (-925.6, -15820.2), (-929, -15819), (-930.3, -15816.8),
    (-930, -15814.6), (-920.5, -15795.3), (-918.2, -15790), (-909, -15770),
]  # fmt: skip
# Light bands between the slabs
BANDS = [
    [(-919.8, -15800), (-919.6, -15806), (-918.6, -15812), (-917.2, -15817)],
    [(-926.2, -15814), (-923, -15808), (-920, -15804.5)],
    [(-924, -15808.4), (-920, -15807.4)],
    [(-919.6, -15799.6), (-914, -15793), (-912, -15788)],
    [(-916, -15810), (-912, -15803.4), (-910.4, -15800.6)],
    [(-919.4, -15805.6), (-915, -15807.2), (-911.6, -15810.4), (-906.6, -15813.4), (-902, -15813), (-901.4, -15816), (-905.4, -15820)],
    [(-905.4, -15797), (-905, -15801), (-904, -15804.6), (-907.4, -15808), (-912, -15811), (-917, -15818)],
    [(-904, -15804.6), (-898.6, -15797)],
    [(-905.6, -15808.8), (-902, -15808), (-897, -15804), (-893, -15800), (-887, -15792)],
    [(-897, -15812.8), (-894.6, -15811), (-892, -15813.6), (-888, -15817)],
    [(-896, -15820), (-896, -15811)],
    [(-890.4, -15820), (-886, -15814), (-880.6, -15807), (-876, -15802)],
    [(-888.6, -15800), (-887, -15807)],
    [(-875.4, -15814), (-874, -15810.6), (-877.4, -15806.4), (-883, -15805.4)],
    [(-874, -15809.6), (-868, -15805.8), (-862.4, -15806)],
    [(-855, -15814), (-850, -15808.4), (-849, -15803.4), (-843, -15801)],
    [(-859, -15811), (-863.6, -15818)],
    [(-858, -15800.4), (-855.6, -15796)],
    [(-869, -15816.6), (-863, -15811.4)],
    [(-882.6, -15799), (-880.6, -15805)],
    [(-871, -15797), (-870, -15802.6)],
]  # fmt: skip
WAYS = [
    [(-962, -15788.6), (-955, -15788.6)],
    [(-960.6, -15793.5), (-950.5, -15794.8), (-941, -15797)],
    [(-957, -15789), (-955.4, -15797), (-952, -15800), (-952.6, -15812)],
    [(-957.6, -15803.4), (-951.6, -15797.8)],
    [(-957.6, -15801.4), (-953, -15805.6)],
    [(-956, -15807.6), (-951, -15808.6), (-947, -15801), (-941, -15797)],
    [(-954.4, -15812.2), (-945, -15813.6), (-939, -15814.8)],
    [(-951, -15809), (-944.6, -15817), (-947, -15821), (-943, -15825)],
    [(-949.2, -15820.4), (-946.4, -15824.4), (-944, -15819)],
    [(-949.2, -15825.4), (-945.4, -15823)],
    [(-948, -15826.6), (-943.4, -15827.6), (-941.8, -15822), (-939.6, -15819.4)],
    [(-952.2, -15817), (-949.4, -15819.8)],
    [(-947, -15801), (-938.6, -15806.4), (-934, -15806)],
    [(-938.6, -15806.4), (-941.4, -15813.6)],
    [(-941, -15797), (-932, -15800)],
    [(-941, -15797), (-937, -15787), (-928, -15789)],
    [(-955, -15788.6), (-948, -15783), (-937, -15787)],
]
OCHRE = [(-958.8, -15791.5), (-958.6, -15797.4), (-954.4, -15806.7), (-950, -15810.8), (-951.2, -15815.5), (-946.4, -15820.2), (-942.4, -15824.3), (-940.6, -15792), (-934.6, -15795.6)]  # fmt: skip
GOLD = [
    (-922.3, -15805.2, 1.4), (-916.2, -15803.6, 1.5), (-913.6, -15802, 1.8), (-917.4, -15800, 1.6), (-914.6, -15798.8, 1.7), (-920, -15811, 1.8), (-916.4, -15812.6, 1.6),
    (-914.6, -15790.8, 1.4), (-906.4, -15803.4, 1.5), (-905, -15806.4, 1.4), (-903.6, -15801.8, 1.4), (-901.6, -15804.4, 1.6), (-908.4, -15813, 1.9), (-905, -15815.6, 1.9),
    (-894.6, -15805.2, 1.7), (-891.6, -15803.4, 1.7), (-889.6, -15806.6, 1.5), (-893, -15808, 1.3), (-887, -15795.6, 1.5), (-884, -15794, 1.2), (-848, -15800.4, 1.5), (-881, -15789, 1.2),
]  # fmt: skip
# The beds: middle, half a side, and turn in degrees
BEDS = [
    (-908.8, -15797.5, 2.1, 5), (-911, -15807.3, 1.9, 40), (-896.4, -15800, 2.2, 38), (-899.3, -15810.3, 2.3, 5), (-884.9, -15802, 2.1, 0), (-888.3, -15812.8, 1.9, 40),
    (-877.6, -15799, 2, 35), (-881, -15809.6, 2.3, 32), (-876.5, -15816.7, 2.1, 4), (-873.4, -15805.6, 1.9, 38), (-865.8, -15800, 2.4, 28), (-868.8, -15813.3, 1.9, 35),
    (-862.4, -15809, 2.3, 0), (-857.6, -15815.4, 2.1, 38), (-850.4, -15812.7, 2.4, 38), (-841.6, -15806.4, 2.5, 30),
]  # fmt: skip


def bed(x, y, h, a, g=0.0):
    t = np.radians(np.array([45, 135, 225, 315]) + a)
    return [(x + (h + g) * 2**0.5 * np.cos(u), y + (h + g) * 2**0.5 * np.sin(u)) for u in t]


def paint():
    b, r = BOX_, R
    H, W = round((b[3] - b[1]) / r), round((b[2] - b[0]) / r)
    y, x = np.meshgrid(
        (MID[3] - b[3] + (np.arange(H) + 0.5) * r) / 10 - 0.5,
        (b[0] - MID[0] + (np.arange(W) + 0.5) * r) / 10 - 0.5,
        indexing='ij',
    )
    a = np.stack([nd.map_coordinates(band(k), [y, x], order=1) for k in ('B04', 'B03', 'B02')], -1) * 1.5
    s, B = a.shape[:2], rect(*b).buffer(20)
    n1, n2, n3 = noise(s, 60, 1), noise(s, 16, 2), noise(s, 4, 3)

    def lay(g, c, k=1.0, grain=0.0):
        nonlocal a
        m = soft(g if isinstance(g, list) else [g], b, r) if not isinstance(g, np.ndarray) else g
        m = (m * k)[..., None]
        a = a * (1 - m) + np.array(c, 'f4') * (1 + grain * (n3 - 0.5))[..., None] * m

    line = lambda P, w: LineString(P).buffer(w / 2, cap_style='flat', join_style='mitre')
    grass, worn = (0.1, 0.15, 0.042), (0.16, 0.15, 0.075)
    # Yards of grass, with earth and gravel near the houses
    built = nd.gaussian_filter(soft([g for g in read('b', 'id')[1] if g.intersects(B)], b, r), 3 / r)
    yard = np.clip((n1 * 0.6 + n2 * 0.4 - 0.42) * 6, 0, 1)
    lay(np.full(s, 0.85, 'f4'), (0.078, 0.112, 0.038), 1, 0.5)
    lay(np.clip(built * 3, 0, 0.8) * yard, (0.18, 0.165, 0.135), 1, 0.4)
    # Streets and pavements
    rows, g = read('roads', 'class', "subtype='road'")
    wide = dict(secondary=7.5, tertiary=7.5, residential=6.6, living_street=6, service=4)
    sq, fr = Polygon(SQUARE), Polygon(FRONT)
    # Not the tracks beside the church and in front of the town hall
    off = [Point(-985, -15803).buffer(22), Point(-842, -15797).buffer(6)]
    road = [
        l.buffer(wide[c] / 2, cap_style='round')
        for (c,), l in zip(rows, g)
        if c in wide and l.intersects(B) and not (c == 'service' and any(l.intersects(o) for o in off))
    ]
    street = shapely.union_all([*road, Polygon(STREET).buffer(0)]).buffer(2).buffer(-2).difference(sq).difference(fr)
    concrete, slab = (0.2, 0.193, 0.178), (0.265, 0.252, 0.228)
    lay(street.buffer(2.1).buffer(3).buffer(-3), slab, 0.95, 0.25)
    lay(street, concrete, 1, 0.2)
    # At the edges it takes the dark grey of the roads of the landscape
    u, w = np.meshgrid(np.arange(W) * r, np.arange(H) * r)
    out = np.clip((24 - np.minimum(np.minimum(u, W * r - u), np.minimum(w, H * r - w))) / 20, 0, 1).astype('f4')
    lay(soft([street], b, r) * out, (0.1, 0.1, 0.1), 0.85, 0.2)
    joints = []
    for l in g:
        if l.intersects(B):
            for d in np.arange(2, l.length, 4.2):
                p, q = l.interpolate(d - 0.2), l.interpolate(d + 0.2)
                t = np.array([q.y - p.y, p.x - q.x])
                t = t / (np.hypot(*t) or 1) * 3.6
                joints.append(LineString([(p.x - t[0], p.y - t[1]), (p.x + t[0], p.y + t[1])]).buffer(0.04))
            joints.append(l.buffer(0.04))
    lay(shapely.union_all(joints).intersection(street), (0.1, 0.095, 0.085), 0.5)
    # Oil and tyres, in the middle of the lanes
    lay(
        shapely.union_all([l.buffer(2.4).difference(l.buffer(1.1)) for l in g if l.intersects(B)]).intersection(street),
        (0.13, 0.126, 0.118),
        0.28,
        0.6,
    )
    # The church: grass at its sides, two tracks of concrete to the house of the priest
    lot = Polygon([(-1006, -15822), (-998, -15843), (-953, -15830), (-950, -15827), (-956.6, -15809.6), (-957.4, -15806), (-959.6, -15799), (-985, -15807)])  # fmt: skip
    lay(lot, grass, 0.92, 0.6)
    lay(soft([lot], b, r) * np.clip((n2 * 0.5 + n1 * 0.5 - 0.52) * 5, 0, 0.8), worn, 1, 0.5)
    lay(
        Polygon([(-947.6, -15833.5), (-951, -15828), (-997, -15842.5), (-994, -15850), (-956, -15839)]),
        (0.088, 0.125, 0.042),
        0.9,
        0.8,
    )
    for o in (0, 2):
        lay(
            line([(-958.6, -15800.6 - o), (-986, -15809 - o), (-1000, -15812.4 - o)], 0.85), (0.23, 0.22, 0.2), 0.9, 0.3
        )
    lay(Polygon([(-957, -15780), (-964, -15786), (-960, -15797.6), (-967, -15799), (-972, -15783)]), grass, 0.9, 0.6)
    # In front of it: old slabs, grey and green, with lighter bands and pieces of ochre
    lay(fr, (0.158, 0.155, 0.132), 1, 0.35)
    fm = soft([fr], b, r)
    lay(fm * np.clip((n1 - 0.5) * 5, 0, 0.6), (0.135, 0.15, 0.112), 1, 0.4)
    lay([line(p, 1.05).intersection(fr) for p in WAYS], (0.27, 0.26, 0.235), 0.9, 0.3)
    lay([Polygon(bed(*p, 0.62, 20 * i)) for i, p in enumerate(OCHRE)], (0.27, 0.21, 0.115), 0.7, 0.5)
    lay(line([(-940.8, -15826), (-927.2, -15788)], 0.35), (0.29, 0.28, 0.255), 0.8)
    # The square: green slabs between light bands, with stains of ochre and five dark squares
    lay(sq, (0.232, 0.222, 0.2), 1, 0.25)
    cell = [Polygon(p) for p in ([(-931, -15821), (-919, -15796.5), (-912, -15797), (-905, -15796.5), (-897, -15796), (-893, -15799), (-886, -15791), (-882.5, -15791), (-877.6, -15796), (-866, -15794.6), (-852, -15798), (-838, -15802), (-831, -15816), (-846, -15821)], [(-919.5, -15794), (-917.5, -15786.6), (-913, -15784.5), (-911.8, -15795)])]  # fmt: skip
    green = shapely.union_all(cell).intersection(sq.buffer(-1.4))
    gm = soft([green], b, r)
    lay(gm, (0.19, 0.216, 0.13), 0.95, 0.35)
    lay(gm * np.clip((n1 - 0.45) * 6, 0, 0.7), (0.165, 0.212, 0.108), 1, 0.3)
    lay(gm * np.clip((0.42 - n1) * 6, 0, 0.6), (0.225, 0.222, 0.165), 1, 0.3)
    rng = np.random.default_rng(5)
    # Old joints cross the slabs
    J = [
        line([(-930 + 4.4 * i, -15821), (-930 + 4.4 * i + 26 * t, -15785)], 0.05) for i in range(-6, 24) for t in (0.6,)
    ]
    lay(shapely.union_all(J).intersection(green), (0.12, 0.115, 0.095), 0.45)
    lay(
        [Polygon(bed(u, v, h * 0.55, rng.uniform(0, 90))).intersection(sq) for u, v, h in GOLD],
        (0.3, 0.232, 0.12),
        0.55,
        0.9,
    )
    for u, v, h, t in ((-925.5, -15816.3, 2.0, 25), (-913.9, -15817.7, 1.7, 12), (-918.4, -15795.4, 1.8, 30), (-848, -15800, 2.0, 5), (-850.5, -15787, 1.6, 20)):  # fmt: skip
        lay(Polygon(bed(u, v, h, t)).intersection(sq), (0.135, 0.13, 0.12), 0.95, 0.3)
        lay(Polygon(bed(u, v, h * 0.42, t + 40)).intersection(sq), (0.3, 0.225, 0.1), 0.85, 0.5)
    lay([line(p, 1.0).intersection(sq) for p in BANDS], (0.31, 0.297, 0.268), 0.9, 0.25)
    lay(sq.difference(sq.buffer(-0.28)), (0.36, 0.345, 0.315), 0.85)
    # Dark asphalt in front of the big house and of the town hall
    lay(Polygon([(-912, -15779), (-884, -15786.5), (-888, -15790), (-901, -15791.5), (-909, -15785), (-914, -15784)]), (0.16, 0.152, 0.135), 0.8, 0.4)  # fmt: skip
    for q in BEDS:
        lay(Polygon(bed(*q, 0.55)), (0.262, 0.25, 0.225), 0.8)
        lay(Polygon(bed(*q)), (0.105, 0.083, 0.052), 1, 0.7)
        lay(soft([Polygon(bed(*q))], b, r) * np.clip((n2 - 0.45) * 5, 0, 0.8), (0.075, 0.1, 0.038), 1, 0.7)
    # The corner garden: a lawn, paths of small stones between the roses
    gd = Polygon(
        [
            (-925, -15832.6),
            (-933.6, -15833.6),
            (-936.6, -15840),
            (-939, -15849),
            (-921, -15849),
            (-914, -15846),
            (-914, -15832.6),
        ]
    )
    lay(gd, grass, 0.95, 0.6)
    path = Polygon([(-924, -15835.4), (-932, -15835.8), (-934.6, -15842), (-935.6, -15847), (-923, -15847)])
    lay(path, (0.14, 0.13, 0.112), 0.85, 0.8)
    lay([Point(u, v).buffer(1.1) for u, v in ((-926, -15838), (-929.6, -15838), (-932, -15841.4), (-927, -15842), (-931.6, -15845))], grass, 1, 0.9)  # fmt: skip
    # Crossings and lines
    white = (0.52, 0.52, 0.49)
    lay([line([(-943.4 + 0.92 * i - 0.75, -15832 - 0.4 * i - 1.9), (-943.4 + 0.92 * i + 0.75, -15832 - 0.4 * i + 1.9)], 0.48) for i in range(8)], white, 0.8, 0.5)  # fmt: skip
    lay([line([(-930, -15821.8 - 1.05 * i), (-926.4, -15821.8 - 1.05 * i)], 0.5) for i in range(7)], white, 0.75, 0.6)
    lay(
        [line(p, 0.3) for p in ([(-942.5, -15829.2), (-939.7, -15830.4)], [(-941.6, -15836.4), (-938, -15837.8)])],
        white,
        0.7,
        0.5,
    )
    lay(
        [line([(-935.4, -15818.6), (-938, -15826)], 0.12), line([(-944.4, -15841.5), (-947.6, -15849)], 0.12)],
        white,
        0.6,
        0.5,
    )
    lay(line([(-941.5, -15846.5), (-937.5, -15837), (-935, -15832.4)], 0.2), (0.42, 0.32, 0.06), 0.7, 0.6)
    # Trees and bushes for the yards, away from the streets and the houses
    busy = shapely.union_all([
        street.buffer(3.4), sq.buffer(2), fr.buffer(2), lot.buffer(1), gd.buffer(1), Point(-833, -15796).buffer(13), Point(-967, -15790).buffer(13),
        *[q.buffer(2.6) for q in read('b', 'id')[1] if q.intersects(B)],
    ])  # fmt: skip
    # Behind the big house nobody cuts them
    wild = Polygon([(-893, -15740), (-905, -15764), (-880, -15772), (-867, -15772), (-856, -15766)])
    plants = []
    for u, v in rng.uniform((b[0] + 4, b[1] + 4), (b[2] - 4, b[3] - 4), (1500, 2)):
        thick, p = wild.contains(Point(u, v)), Point(u, v)
        if busy.contains(p) or not (thick or n1[int((b[3] - v) / r), int((u - b[0]) / r)] > 0.5):
            continue
        if any(np.hypot(u - q[0], v - q[1]) < (1.6 if thick else 3.4) for q in plants):
            continue
        big = rng.random() < 0.3
        plants.append(
            [
                round(u, 1),
                round(v, 1),
                round(rng.uniform(4.5, 8.5) if big else rng.uniform(1.4, 3.4), 1),
                0 if big else 4,
            ]
        )
    print(len(plants), 'plants')
    a *= (0.80 + 0.24 * n1 + 0.16 * n2)[..., None]
    save('chonchi.avif', a, 66)
    json.dump(
        dict(beds=[[[round(u, 2), round(v, 2)] for u, v in bed(*q)] for q in BEDS], plants=plants),
        open(WEB / 'chonchi.json', 'w'),
        separators=(',', ':'),
    )


if __name__ == '__main__':
    paint()
    pack.manifest()
