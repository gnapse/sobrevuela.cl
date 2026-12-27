"""The ground of the square of Achao and the streets around it, painted by hand over the image: achao.avif, and achao.json with the beds. land.py goes first.

Measures: the map (streets, outline of the church, paths of the square) and photos from the street up to 2024. No photo from above was found: the shape of the beds follows the mapped paths."""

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
BOX_ = (22640, 640, 22840, 880)
# The square: middle, and its turn against the north. p: to the east side, q: to the north side
MID_, TURN = (22746.5, 798.75), 0.2
# The church: middle of its front. u: to the west, v: out of the front
CH, CT = (22745.75, 754.5), 0.166
PQ = lambda P: [
    (MID_[0] + p * np.cos(TURN) + q * np.sin(TURN), MID_[1] - p * np.sin(TURN) + q * np.cos(TURN)) for p, q in P
]
UV = lambda P: [(CH[0] - u * np.cos(CT) + v * np.sin(CT), CH[1] + u * np.sin(CT) + v * np.cos(CT)) for u, v in P]
quad = lambda a, b, c, d: [(a, b), (c, b), (c, d), (a, d)]


def beds():
    """What the paths leave: a wedge on each side."""
    I = rect(-15.2, -29.5, 14.2, 31.5)
    paths = shapely.union_all(
        [
            LineString([(-18.9, -34), (18.4, 35)]).buffer(2.3),
            LineString([(18.4, -34), (-18.9, 35)]).buffer(2.3),
            Point(0, 0.5).buffer(8),
        ]
    )
    g = I.difference(paths).buffer(-0.5).buffer(0.5)
    out = {}
    for q in g.geoms:
        c = q.centroid
        out['EWNS'[(0 if c.x > 0 else 1) if abs(c.x) > 6 else (2 if c.y > 0 else 3)]] = q.simplify(0.05)
    return out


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

    # Yards of grass, with earth and gravel near the houses
    built = nd.gaussian_filter(soft([g for g in read('b', 'id')[1] if g.intersects(B)], b, r), 3 / r)
    yard = np.clip((n1 * 0.6 + n2 * 0.4 - 0.42) * 6, 0, 1)
    lay(np.full(s, 0.85, 'f4'), (0.085, 0.118, 0.04), 1, 0.5)
    lay(np.clip(built * 3, 0, 0.8) * yard, (0.18, 0.165, 0.135), 1, 0.4)
    # Streets with their pavements. The ones around the square by hand
    rows, g = read('roads', 'class', "subtype='road'")
    wide = dict(secondary=7.5, tertiary=7, residential=6.4, living_street=6, service=4)
    road = [l.buffer(wide[c] / 2, cap_style='round') for (c,), l in zip(rows, g) if c in wide and l.intersects(B)]
    ring = Polygon(PQ(quad(-26.6, -43.3, 27.2, 43.2)))
    street = shapely.union_all(road).difference(ring.buffer(-0.5))
    walk = street.buffer(2.1).buffer(3).buffer(-3)
    concrete, slab = (0.2, 0.195, 0.182), (0.30, 0.285, 0.255)
    lay(shapely.union_all([walk, ring.buffer(2.2)]), slab, 1, 0.25)
    lay(shapely.union_all([street, ring]), concrete, 1, 0.2)
    # In front of the church, pale paving from the steps to the square
    lay(Polygon(PQ(quad(-22, -43.4, 19.6, -33.5))), (0.31, 0.275, 0.19), 0.85, 0.25)
    # Beside the church: a path along the wall, grass down to the kerb
    lay(Polygon(UV(quad(-12.1, -58, -7.2, 1))), (0.115, 0.15, 0.045), 1, 0.6)
    lay(Polygon(UV(quad(-9.3, -52, -7.2, -3))), (0.2, 0.18, 0.15), 1, 0.4)
    lay(LineString(UV([(-12.1, -58), (-12.1, -3)])).buffer(0.12), (0.33, 0.32, 0.29))
    lay(Polygon(UV(quad(-7.2, -62, 11, -46))), (0.10, 0.155, 0.04), 1, 0.6)
    lay(Polygon(UV(quad(7.3, -46, 33, -1.5))), (0.095, 0.13, 0.042), 0.8, 0.6)
    # The square
    sq = rect(-18.9, -34, 18.4, 35)
    B4 = beds()
    lay(Polygon(PQ(sq.exterior.coords)), (0.40, 0.355, 0.295), 1, 0.12)
    red = (0.205, 0.115, 0.09)
    k = np.random.default_rng(4)
    free = sq.buffer(-0.6).difference(shapely.union_all([q.buffer(0.9) for q in B4.values()]))
    strips = []
    for p in np.arange(-18, 18.5, 1.6):
        for q in np.arange(-33, 34, 3.2):
            if k.random() < 0.2:
                l = k.uniform(1.8, 4.6)
                strips.append(rect(p - 0.2, q, p + 0.2, q + l))
    strips.append(Point(0, 0.5).buffer(6.2).difference(Point(0, 0.5).buffer(5.5)))
    strips.append(sq.buffer(-0.5).difference(sq.buffer(-0.95)))
    st = shapely.union_all(strips).intersection(free.union(sq.difference(sq.buffer(-1))))
    turn = lambda g: shapely.transform(g, lambda c: np.array(PQ(c)))
    lay(turn(st), red, 0.9, 0.3)
    joints = [LineString([(p, -34), (p, 35)]).buffer(0.03) for p in np.arange(-18.9, 18.4, 1.2)]
    joints += [LineString([(-18.9, q), (18.4, q)]).buffer(0.03) for q in np.arange(-34, 35, 1.2)]
    lay(turn(shapely.union_all(joints)), (0.24, 0.21, 0.175), 0.5)
    for k_, q in B4.items():
        lay(turn(q.buffer(0.22)), (0.31, 0.3, 0.27))
        lay(turn(q), (0.13, 0.165, 0.048) if k_ in 'WN' else (0.10, 0.105, 0.045), 1, 0.7)
    # Crossings
    for (p0, q0, p1, q1), n, along in (
        ((-26, -32.5, -19.6, -29.5), 6, 0),
        ((20.2, -32.5, 26.8, -29.5), 6, 0),
        ((20.2, 31, 26.8, 34), 6, 0),
        ((-23, -42.6, -20, -34.4), 7, 1),
    ):
        for i in range(n):
            t0, t1 = i / n, (i + 0.5) / n
            z = (
                (p0, q0 + (q1 - q0) * t0, p1, q0 + (q1 - q0) * t1)
                if along
                else (p0 + (p1 - p0) * t0, q0, p0 + (p1 - p0) * t1, q1)
            )
            lay(Polygon(PQ(quad(*z))), (0.52, 0.52, 0.49), 0.75, 0.6)
    # Joints of the concrete slabs
    J = [LineString(PQ([(p, -43), (p, 43)])).buffer(0.05) for p in (23.3, -22.7)]
    J += [LineString(PQ([(19.8, q), (27, q)])).buffer(0.05) for q in range(-40, 43, 5)]
    lay(shapely.union_all(J).difference(Polygon(PQ(sq.exterior.coords))), (0.1, 0.095, 0.085), 0.5)
    a *= (0.80 + 0.24 * n1 + 0.16 * n2)[..., None]
    save('achao.avif', a, 66)
    json.dump(
        dict(
            box=[b[0], -b[3], b[2] - b[0], b[3] - b[1]],
            beds={k_: [[round(v, 2) for v in p] for p in q.exterior.coords[:-1]] for k_, q in B4.items()},
        ),
        open(WEB / 'achao.json', 'w'),
        separators=(',', ':'),
    )
    print({k_: (round(q.area), len(q.exterior.coords)) for k_, q in B4.items()})


if __name__ == '__main__':
    paint()
    pack.manifest()
