"""The ground of the square of Dalcahue, the church and the quay, painted by hand over the image: dalcahue.avif, and dalcahue.json with the lawns. land.py goes first.

Measures: the map (streets, lawns, buildings) and photos from the street, 2013 to 2024. No free photo from above was found."""

import json
import numpy as np, shapely
from scipy import ndimage as nd
from shapely.geometry import LineString, Point, Polygon, box as rect
from grid import *
import pack
from land import band, read
from prep import noise, save, soft

R = 0.16
# Its edges are on the lines of the 40 m grid of the ground, so that no gap is left around it
BOX_ = (9640, 10960, 9880, 11280)
# The church: middle of its front. r: to the east, s: out of the front
CH, CT = (9806.7, 11209.4), 0.325
RS = lambda P: [(CH[0] + r * np.cos(CT) + s * np.sin(CT), CH[1] + r * np.sin(CT) - s * np.cos(CT)) for r, s in P]
quad = lambda a, b, c, d: [(a, b), (c, b), (c, d), (a, d)]
SQUARE = [
    (9805.17, 11191.57), (9796.88, 11187.9), (9792.22, 11183.12), (9813.46, 11143.37), (9816.27, 11140.13),
    (9818.98, 11140.33), (9826.82, 11145.16), (9843.05, 11158.56), (9844.18, 11160.25), (9843.81, 11162.89),
    (9843.42, 11164.87), (9835.38, 11180.46), (9827.92, 11195.76), (9824.9, 11197.89), (9821.72, 11197.88),
]  # fmt: skip
BEDS = [
    [(9797.8, 11182.1), (9804.4, 11167.8), (9813.2, 11171.9), (9814.0, 11173.2), (9814.2, 11174.2), (9813.8, 11176.0)],
    [(9798.4, 11186.2), (9814.1, 11178.5), (9819.9, 11181.1), (9819.8, 11182.7), (9820.1, 11186.1), (9820.7, 11188.6), (9823.6, 11195.7), (9822.0, 11195.4), (9805.7, 11189.4)],
    [(9821.5, 11177.6), (9831.8, 11183.5), (9825.9, 11195.8), (9825.0, 11195.1), (9823.9, 11192.3), (9822.6, 11188.0), (9821.6, 11182.8)],
    [(9806.8, 11164.0), (9814.5, 11148.2), (9816.5, 11151.4), (9818.1, 11160.6), (9819.3, 11171.4)],
    [(9822.4, 11169.9), (9819.6, 11154.8), (9819.5, 11150.1), (9821.6, 11145.4), (9824.4, 11146.2), (9825.9, 11147.3), (9828.7, 11149.9), (9835.4, 11155.5), (9838.7, 11157.9), (9842.0, 11161.0), (9841.3, 11162.8), (9839.2, 11163.7)],
    [(9822.4, 11174.3), (9833.0, 11180.9), (9839.8, 11166.8), (9833.5, 11168.6), (9826.9, 11171.6)],
]  # fmt: skip
SHORE = [
    (9600, 10977),
    (9660, 10990.4),
    (9684, 11001),
    (9698, 11011),
    (9714, 11015),
    (9733, 11021),
    (9750, 11013),
    (9763, 11020),
    (9800, 11041),
    (9826, 11062),
    (9855, 11101),
    (9910, 11136),
    (9950, 10900),
    (9600, 10900),
]
LAWN = [(9785.33, 11242.28), (9770.45, 11236.63), (9789.49, 11201.96), (9798.29, 11206.69)]
PLAY = [(9810.31, 11134.93), (9784.17, 11185.41), (9774.24, 11182.47), (9792.05, 11123.53)]
PARK = [(9719.09, 11030.99), (9714.78, 11035.98), (9754.85, 11058.14), (9758.76, 11052.88)]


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

    grass, worn = (0.108, 0.158, 0.043), (0.155, 0.15, 0.075)
    # Yards of grass, with earth and gravel near the houses
    built = nd.gaussian_filter(soft([g for g in read('b', 'id')[1] if g.intersects(B)], b, r), 3 / r)
    yard = np.clip((n1 * 0.6 + n2 * 0.4 - 0.42) * 6, 0, 1)
    lay(np.full(s, 0.85, 'f4'), (0.085, 0.118, 0.04), 1, 0.5)
    lay(np.clip(built * 3, 0, 0.8) * yard, (0.18, 0.165, 0.135), 1, 0.4)
    # Streets and pavements
    rows, g = read('roads', 'class', "subtype='road'")
    wide = dict(secondary=7.5, tertiary=7, residential=6.6, living_street=6, service=4)
    road = [l.buffer(wide[c] / 2, cap_style='round') for (c,), l in zip(rows, g) if c in wide and l.intersects(B)]
    sq = Polygon(SQUARE)
    street = shapely.union_all(road).buffer(2).buffer(-2).difference(sq)
    concrete, slab, dark = (0.2, 0.195, 0.182), (0.27, 0.258, 0.235), (0.105, 0.105, 0.103)
    lay(street.buffer(2.0).buffer(3).buffer(-3), slab, 1, 0.25)
    lay(street, concrete, 1, 0.2)
    joints = []
    for l in g:
        if l.intersects(B):
            for d in np.arange(2, l.length, 4.5):
                p, q = l.interpolate(d - 0.2), l.interpolate(d + 0.2)
                t = np.array([q.y - p.y, p.x - q.x])
                t = t / (np.hypot(*t) or 1) * 3.2
                joints.append(LineString([(p.x - t[0], p.y - t[1]), (p.x + t[0], p.y + t[1])]).buffer(0.04))
    lay(shapely.union_all(joints).intersection(street), (0.1, 0.095, 0.085), 0.5)
    # The quay: grey pavers for the cars and the street, brown ones towards the deck
    quay = Polygon(
        [
            (9630, 10975),
            (9630, 10999),
            (9660, 11013),
            (9707, 11036),
            (9760, 11065),
            (9782, 11074),
            (9800, 11050),
            (9760, 11012),
            (9730, 11000),
        ]
    )
    lay(quay.difference(street), (0.215, 0.205, 0.185), 1, 0.3)
    brown = Polygon([(9676, 10995), (9688, 11026), (9704, 11034), (9716, 11012), (9696, 10994)])
    lay(brown.difference(Polygon(SHORE).buffer(2.5)), (0.235, 0.155, 0.115), 0.95, 0.35)
    lay(
        [Point(9694, 11016).buffer(4.2).difference(Point(9694, 11016).buffer(2.9)), Point(9682, 11008).buffer(2.4)],
        (0.17, 0.165, 0.155),
        0.9,
    )
    p = np.array(PARK)
    lay(
        [LineString([p[0] + (p[3] - p[0]) * t, p[1] + (p[2] - p[1]) * t]).buffer(0.06) for t in np.linspace(0, 1, 17)],
        (0.5, 0.49, 0.45),
        0.7,
    )
    # The mud and gravel that the tide leaves
    lay(
        np.clip(
            nd.gaussian_filter(soft([Polygon(SHORE)], b, r), 1.6 / r) * 1.7
            + (n2 - 0.5) * 0.3 * soft([Polygon(SHORE).buffer(4)], b, r),
            0,
            1,
        ),
        (0.105, 0.09, 0.068),
        1,
        0.6,
    )
    # In front of the church: dark paving stones between yellow lines
    lay(Polygon(RS(quad(-19, -0.6, 19, 17))), slab, 1, 0.2)
    lay(Polygon(RS(quad(-24, 3.4, 26, 11.4))), dark, 1, 0.35)
    for o in (3.4, 11.4):
        lay(LineString(RS([(-18, o), (21, o)])).buffer(0.07), (0.5, 0.36, 0.05), 0.75, 0.6)
    # The square: concrete with joints, six lawns between white kerbs, bushes and flowers at their edges
    lay(sq, (0.225, 0.218, 0.2), 1, 0.2)
    c, e = np.array(CH), 60
    J = [LineString(RS([(u, -e), (u, 80)])).buffer(0.035) for u in np.arange(-30, 50, 1.5)]
    J += [LineString(RS([(-40, v), (60, v)])).buffer(0.035) for v in np.arange(0, 80, 1.5)]
    lay(shapely.union_all(J).intersection(sq), (0.12, 0.115, 0.1), 0.5)
    lay(sq.difference(sq.buffer(-0.35)), (0.4, 0.39, 0.36), 0.9)
    for q in BEDS:
        q = Polygon(q)
        lay(q.buffer(0.16), (0.42, 0.41, 0.38))
        lay(q, grass, 1, 0.6)
        lay(soft([q], b, r) * np.clip((n2 * 0.5 + n1 * 0.5 - 0.5) * 5, 0, 0.8), worn, 1, 0.5)
        lay(q.difference(q.buffer(-0.7)), (0.09, 0.1, 0.045), 0.75, 0.9)
    # Around the church: grass, gravel next to the walls
    lot = Polygon(RS(quad(-17.5, -44, 17, -0.6)))
    lay(lot, grass, 0.9, 0.6)
    lay(Polygon(LAWN), grass, 1, 0.6)
    lay(Polygon(RS(quad(-9.9, -39, 9.9, -0.2))), (0.17, 0.155, 0.12), 0.8, 0.4)
    # The playground: earth and grass, sand in the middle
    pl = Polygon(PLAY)
    lay(pl, grass, 0.9, 0.6)
    lay(pl.buffer(-3), (0.24, 0.21, 0.15), 0.75, 0.4)
    # Crossings
    for p0, p1, w in (((9779.0, 11184.6), (9777.4, 11190.0), 3), ((9786.0, 11181.6), (9791.6, 11184.6), 3), (RS([(15, 3.6)])[0], RS([(15, 11.2)])[0], 3), ((9845.6, 11157.0), (9850.4, 11162.0), 3)):  # fmt: skip
        p0, p1 = np.array(p0), np.array(p1)
        u = (p1 - p0) / np.hypot(*(p1 - p0))
        n = np.array([-u[1], u[0]]) * w / 2
        for t in np.arange(0.3, np.hypot(*(p1 - p0)), 1.0):
            m = p0 + u * t
            lay(LineString([m - n, m + n]).buffer(0.24, cap_style='flat'), (0.52, 0.52, 0.49), 0.7, 0.6)
    a *= (0.80 + 0.24 * n1 + 0.16 * n2)[..., None]
    save('dalcahue.avif', a, 66)
    json.dump(dict(beds=BEDS), open(WEB / 'dalcahue.json', 'w'), separators=(',', ':'))


if __name__ == '__main__':
    paint()
    pack.manifest()
