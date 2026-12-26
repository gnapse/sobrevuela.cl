"""Buildings with a shape of their own, seen in photos. Those with walls and windows go with all the others into buildings.bin; round and sloped parts are in pieces.js, from what shapes() writes in pieces.json."""

import numpy as np, shapely
import shapely.affinity
from grid import *

FLAT, GABLE, HIP = 0, 1, 2
PLAIN, HOUSE, TOWER, STONE = 0, 1, 2, 3  # kinds of wall; STONE: rows of tall windows and a cornice on every floor
srgb = lambda *c: (np.array(c, 'f4') / 255) ** 2.2
CREAM, GREY = srgb(222, 208, 178), srgb(120, 118, 114)
# By the start of the id: height, wall, roof
AS = {
    '83cb8699': (17.5, srgb(176, 190, 206), srgb(112, 118, 124), STONE),  # Armada, plaza Sotomayor
    'bab55739': (15, srgb(226, 212, 176), srgb(70, 74, 80), STONE),  # its old front, with a glass box on top
    '5aeae704': (17, srgb(230, 214, 178), srgb(158, 150, 134), STONE),  # Congreso, low wings
    'bc2e096c': (15, srgb(230, 214, 178), srgb(158, 150, 134), STONE),
    '460fa75e': (16, srgb(236, 226, 202), srgb(226, 214, 184), STONE),  # casino of Viña
    '71118792': (24, srgb(236, 226, 202), srgb(214, 206, 190), STONE),
    '7ff9ec34': (23, srgb(206, 184, 146), srgb(126, 118, 108), STONE),  # Edificio Edwards, of the Turri clock
    '321e1969': (18, srgb(238, 234, 224), srgb(196, 190, 178), TOWER),  # Hotel Sheraton Miramar
    'b8a6dc19': (9, srgb(236, 230, 214), srgb(150, 92, 70), STONE),  # Palacio Presidencial, Cerro Castillo
    'aa60eacf': (11, srgb(236, 232, 222), srgb(170, 164, 152), STONE),  # Cap Ducal
    'eb726b0d': (8, srgb(206, 200, 186), srgb(168, 156, 134), PLAIN),  # terrace of the Palacio Baburizza
}
# Drawn in another way
SKIP = {
    'da86208b',
    'd35ca56a',
    'b5ec944e',
    '226d3da6',
    '8ee68f56',
    '4e4f4ee8',
    'f515182b',
    '31556439',
    'ff3c4f0d',
    'de7e4880',
    '62cacf7b',
    'f65b1102',
    'adf487fa',
    'c96392d4',
    'bf938798',
    'db39d3cd',
    '3c0dadc1',
    '1b7a6853',
    'a5ee342c',
    '2599fa08',
    '89f8ae31',
}


def rect(x, z, w, d, a):
    """Corners in x and north, counterclockwise. a: direction of w, as in pieces.js: x east, z south."""
    c, s = np.cos(a), np.sin(a)
    p = np.array([(-w, d), (w, d), (w, -d), (-w, -d)]) / 2
    return np.column_stack([x + c * p[:, 0] - s * p[:, 1], -(z + s * p[:, 0] + c * p[:, 1])])


def blocks(Z):
    """(corners, base, main floor, height, kind, wall kind, wall, roof, seed) as in buildings.py."""
    o = []

    def add(p, base, h, wall, top, cls=STONE, kind=FLAT, lift=False):
        if shapely.LinearRing(p).is_ccw is False:
            p = p[::-1]
        g = Z(p[:, 0], p[:, 1])
        o.append((p, base if lift else min(base, g.min() - 0.6), base, h, kind, cls, wall, top, 60))

    # Congreso Nacional: a gate 55 m tall
    a = -0.21
    x, z, y = -1298, 2140, float(Z(np.array([-1298.0]), np.array([-2140.0]))[0])
    at = lambda u, v: (x + np.cos(a) * u - np.sin(a) * v, z + np.sin(a) * u + np.cos(a) * v)
    wall, top = srgb(236, 222, 186), srgb(178, 168, 146)
    for u in (-26, 26):
        add(rect(*at(u, 0), 26, 22, a), y, 55, wall, top)
    add(rect(*at(0, 0), 26, 22, a), y + 41, 14, wall, top, lift=True)
    add(rect(*at(0, 0), 26, 20, a), y, 14, wall, top)
    add(rect(*at(-27, 0), 18, 16, a), y + 55, 5, srgb(92, 88, 82), srgb(80, 78, 74), PLAIN, lift=True)
    add(rect(*at(20, 0), 30, 9, a), y + 55, 3.5, srgb(150, 142, 128), srgb(130, 124, 112), PLAIN, lift=True)
    # Palacio Baburizza, on its terrace: its roofs are in pieces.js
    y = float(Z(np.array([-3510.0]), np.array([-1326.0]))[0])
    add(rect(-3512, 1328, 21, 17, -0.77), y + 7.4, 12, srgb(234, 230, 216), srgb(116, 130, 114), lift=True)
    return o


def stairs(q, h, Z, wall, top, seed):
    """A building that climbs a slope: slices of 6 m, each one standing on its own ground. None where the ground is too level for that."""
    p = np.array(q.exterior.coords)[:-1]
    g = Z(p[:, 0], p[:, 1])
    drop = g.max() - g.min()
    if drop < 7 or drop < 0.45 * h:
        return None
    M = np.column_stack([p[:, 0], p[:, 1], np.ones(len(p))])
    s = np.linalg.lstsq(M, g, rcond=None)[0][:2]
    d = s / np.hypot(*s)
    t = p @ d
    n = max(2, int(np.ptp(t) // 6))
    up = max(8.55, h - drop)
    o = []
    for i in range(n):
        a, b = t.min() + np.ptp(t) * np.array([i, i + 1]) / n
        m, f, L = d * (a + b) / 2, np.array([-d[1], d[0]]), 500
        c = p.mean(0) - d * (p.mean(0) @ d) + m
        w = (b - a) / 2 + 0.05
        e = q.intersection(
            shapely.Polygon([c + d * w + f * L, c - d * w + f * L, c - d * w - f * L, c + d * w - f * L])
        )
        for r in getattr(e, 'geoms', [e]):
            if r.geom_type != 'Polygon' or r.area < 10:
                continue
            k = np.array(shapely.normalize(r.simplify(0.4)).exterior.coords)[:-1]
            if len(k) < 3:
                continue
            k = k if shapely.LinearRing(k).is_ccw else k[::-1]
            z = Z(k[:, 0], k[:, 1])
            o.append((k, z.min() - 0.6, float(np.median(z)), up, FLAT, TOWER, wall, top, seed))
    return o or None


def shapes(Z):
    """For pieces.js: rings of the stadiums as 96 pairs of points, inner and outer, and boxes of outlines."""
    from tracks import outline, quinta, PADS

    J = {}
    for n, i in PADS.items():
        g = outline(i)
        c = shapely.Polygon(g.interiors[0] if len(g.interiors) else g.exterior).centroid
        R = []
        for a in np.arange(96) * 2 * np.pi / 96:
            ray = shapely.LineString([(c.x, c.y), (c.x + 300 * np.cos(a), c.y - 300 * np.sin(a))])
            far = lambda r: max(np.hypot(p[0] - c.x, p[1] - c.y) for p in shapely.get_coordinates(ray.intersection(r)))
            R.append([round(far(r), 1) for r in (g.interiors[0], g.exterior)])
        J[n] = dict(x=round(c.x, 1), z=round(-c.y, 1), y=round(float(Z(np.array([c.x]), np.array([c.y]))[0]), 1), r=R)
    B = dict(
        armada='83cb8699',
        baburizza='eb726b0d',
        luterana='f65b1102',
        roof_pa='db39d3cd',
        roof_sa='a5ee342c',
        glass='bab55739',
    )
    J['boxes'] = {}
    J['quinta'] = quinta()[0]
    for n, i in B.items():
        p = np.array(shapely.oriented_envelope(outline(i)).exterior.coords)[:4]
        u, v = p[1] - p[0], p[2] - p[1]
        if np.hypot(*u) < np.hypot(*v):
            u, v = v, -u
        c = p.mean(0)
        q = shapely.points(*c)
        J['boxes'][n] = [
            round(float(v), 2)
            for v in (c[0], -c[1], np.hypot(*u), np.hypot(*v), np.arctan2(-u[1], u[0]), Z(p[:, 0], p[:, 1]).mean())
        ]
    return J
