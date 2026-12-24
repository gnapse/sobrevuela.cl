"""The low parts of Costanera Center and its surroundings, modelled by hand from photos.

The World Trade Center Santiago, on Nueva Tajamar, is a long white slab that stands like a gate: a tower with a curved end in the
west, a narrow pier in the east, and between them, from the twelfth floor up, the slab itself, with rows of teal ribbon windows
under three floors of white wall with punched windows. Under the slab a block of dark glass stands back from both faces, with a
row of white columns over it in a dark recess.

The mall is drawn by its mapped parts: the main body, a lower strip with a glass roof over the galleria, and the block on the south
side. The fronts to the north and south are white panels with bands of teal glass and a row of square windows at the top; the
fronts to the east, towards Vitacura, are grey metal panels with strips of windows. Torre 1, at the west end, is a box of glass
with a row of beige louvres near its top. The covered footbridge leaves the mall by Torre 3 and crosses Vitacura: a deck with
planters under white steel arches and a curved glass roof.
Heights come from the map, and from counting floors in the photos where the map is unsure."""

import numpy as np, mapbox_earcut as ec
from shapely.geometry import Polygon, Point
from shapely.ops import unary_union
from churches import Frame, Wall, A3
from heritage import ccw, lid
from egana import glass

WTC = '49ea1e2c-4d29-4ef4-8686-5b921ef0ac06'
MALL = '43aac515-9feb-4475-b883-692f9dbd295f'
T1 = '010058af-596f-4d94-b509-105598c0b711'
IDS = {WTC, MALL, T1}

# --- World Trade Center: a along the slab from its west face, b across it from its south face
W0 = np.array((45.0, 105.0))
WD = np.array((0.858, -0.514))
WN = np.array((0.514, 0.858))
D, WL = 16.1, 144.0
LEG0, LEG1 = 21.7, 115.3  # the opening under the slab
HW, HS, HC = 75.0, 40.8, 37.4  # top, underside of the slab, top of the glass block
FL = 3.4
BULGE = 6.0


def wp(a, b):
    return W0 + WD * a + WN * b


# --- The mall, its parts and its neighbours (east, north)
OUT = [
    (6.3, -196.4), (-81.3, -145.8), (-79.0, -142.2), (-107.0, -125.7), (-113.1, -122.1), (-112.8, -116.4), (-112.6, -110.5),
    (-112.0, -109.6), (-110.1, -106.9), (-108.9, -105.1), (-94.2, -113.9), (-57.8, -135.3), (-25.1, -80.0), (-61.6, -58.6),
    (-68.6, -70.6), (-72.0, -66.0), (-41.0, -16.7), (-33.2, -15.7), (0.9, -36.6), (14.9, -34.9), (36.8, 0.2), (46.7, 2.9),
    (89.8, -20.2), (71.8, -52.9), (121.9, -80.2), (124.2, -87.3), (126.9, -95.5), (116.7, -126.9), (108.3, -122.5),
    (106.0, -121.2), (101.5, -118.9), (87.7, -144.1), (86.6, -146.0), (81.0, -156.2), (62.4, -189.8), (82.4, -201.4),
    (90.1, -205.8), (91.5, -206.7), (85.1, -226.9), (83.4, -238.7), (78.5, -237.0), (58.1, -226.0), (47.9, -220.4),
]  # fmt: skip
P30 = [
    (8.9, -51.1), (10.6, -48.1), (32.6, -42.9), (101.3, -84.0), (110.3, -118.6), (108.3, -122.5), (106.0, -121.2),
    (101.5, -118.9), (87.7, -144.1), (86.6, -146.0), (68.0, -135.1), (82.6, -110.2), (79.4, -98.5), (41.5, -75.3),
    (30.1, -78.2), (15.8, -103.1), (-10.1, -87.9), (-8.2, -84.6),
]  # fmt: skip
P36 = [
    (8.9, -51.1), (30.9, -45.6), (96.8, -86.4), (106.0, -121.2), (101.5, -118.9), (87.7, -144.1), (77.7, -138.1),
    (89.1, -117.1), (83.7, -96.3), (29.6, -63.0), (18.6, -66.3), (4.5, -91.4), (-8.2, -84.6),
]  # fmt: skip
P41 = [
    (81.0, -156.2), (62.4, -189.8), (82.4, -201.4), (90.1, -205.8), (83.4, -217.0), (33.0, -187.1), (39.7, -175.9),
    (-2.5, -150.8), (-9.2, -162.0), (-38.8, -144.5), (-11.9, -99.6),
]  # fmt: skip
P45 = [(41.1, -140.2), (34.1, -151.2), (23.0, -144.2), (29.9, -133.2)]
P34 = [(-21.6, -52.8), (-29.2, -65.9), (-38.0, -60.8), (-30.4, -47.8)]
T1OUT = [(-25.1, -80.0), (-57.8, -135.3), (-94.2, -113.9), (-68.6, -70.6), (-61.6, -58.6)]
OTHERS = [  # the walls against these are hidden
    [(139.2, -47.7), (128.7, -67.5), (121.9, -80.2), (71.8, -52.9), (89.8, -20.2)],  # Torre 3
    [(90.1, -205.8), (62.4, -189.8), (101.5, -118.9), (116.7, -126.9), (91.5, -206.7)],  # Torre 4
    [(-21.5, 13.5), (-6.8, 33.6), (34.3, 7.3), (8.0, -33.4), (-33.5, -7.4)],  # the Gran Torre
    [(36.8, 0.2), (14.9, -34.9), (8.0, -33.4), (32.7, 4.4)],
    T1OUT,
]
HM = 45.0
H1 = 45.0

# --- The footbridge, from the mall by Torre 3 across Vitacura
BA, BB = np.array((128.7, -67.5)), np.array((201.4, -93.6))

# East, north, radius, height: for the camera and the labels
TOPS = [
    *[(*wp(a, D / 2), 12, HW + 2) for a in (5, 30, 55, 80, 105, 130)],
    (-20, -150, 40, HM + 2),
    (40, -110, 40, HM + 2),
    (40, -40, 25, HM + 2),
    (20, -190, 30, HM + 2),
    (-90, -125, 15, HM + 2),
    (-60, -97, 25, H1 + 2),
    (165, -80, 40, 12),
]

WHITE = A3((0.80, 0.79, 0.75))
TEAL = A3((0.09, 0.25, 0.25))
WIN = A3((0.05, 0.065, 0.075))
DK = A3((0.035, 0.04, 0.045))
GB = A3((0.045, 0.06, 0.06))  # the dark reflecting glass under the slab
PANEL = A3((0.82, 0.82, 0.80))
SILVER = A3((0.58, 0.59, 0.60))
JOINT = A3((0.50, 0.51, 0.52))
STRIP = A3((0.04, 0.07, 0.09))
ROOF = A3((0.42, 0.42, 0.41))


def hquad(m, p, h, col, up=True, a=0.0):
    """Flat quad at one height, facing up or down."""
    p = [np.asarray(q, float) for q in p]
    z = (p[1][0] - p[0][0]) * (p[2][1] - p[0][1]) - (p[1][1] - p[0][1]) * (p[2][0] - p[0][0])
    if (z > 0) != up:
        p = p[::-1]
    m.quad([(*q, h) for q in p], col, a)


def ribbons(w, a0, a1, h0, h1, o=0.06):
    """One teal ribbon window per floor between two heights."""
    for h in np.arange(h0, h1 - 1.0, FL):
        glass(w, a0, a1, h + 1.0, h + 2.4, o, TEAL)


def punched(w, a0, a1, h0, h1, o=0.05, bay=3.3):
    n = max(1, int((a1 - a0) / bay))
    for h in np.arange(h0, h1 - 2.0, FL):
        for k in range(n):
            c = a0 + (k + 0.5) * (a1 - a0) / n
            glass(w, c - 0.8, c + 0.8, h + 1.0, h + 2.5, o, WIN)


def wtc(m, z):
    f = Frame(m, z, tuple(wp(WL / 2, D)), tuple(-WN))
    # The two long faces. u runs along the wall from its left end, so the front reads from east to west
    for p, q, conv in (
        (wp(WL, D), wp(0, D), lambda a: WL - a),
        (wp(0, 0), wp(WL, 0), lambda a: a),
    ):
        w = Wall(f, p, q, world=True)
        u = lambda a0, a1: sorted((conv(a0), conv(a1)))
        for a0, a1 in ((0, LEG0), (LEG1, WL)):  # the legs, full height
            s0, s1 = u(a0, a1)
            w.rect(s0, s1, -3, HW, 0, WHITE)
            glass(w, s0 + 0.6, s1 - 0.6, 0.3, 4.4, 0.06, WIN)
            ribbons(w, s0 + 0.8, s1 - 0.8, 4.6, HW - 13.8)
            punched(w, s0 + 0.8, s1 - 0.8, HW - 13.8, HW)
        s0, s1 = u(LEG0, LEG1)
        w.rect(s0, s1, HS, HW, 0, WHITE)
        ribbons(w, s0, s1, HS, HW - 13.8)
        punched(w, s0, s1, HW - 13.8, HW)
        w.block(s0, s1, HS - 0.4, HS, 0.15, WHITE)
        # The recess: the glass block and the dark row over it, with white columns in front
        glass(w, s0, s1, -3, HC, -4.0, GB, 0.75)
        for a in np.linspace(s0, s1, 32)[1:-1]:
            w.block(a - 0.06, a + 0.06, 0, HC, -3.92, A3((0.20, 0.22, 0.22)), -4.0)
        for h in np.arange(4.4, HC, FL):
            w.block(s0, s1, h - 0.05, h + 0.05, -3.92, A3((0.20, 0.22, 0.22)), -4.0)
        w.rect(s0, s1, HC, HS, -4.0, DK)
        for a in np.linspace(s0 + 3, s1 - 3, 12):
            w.block(a - 0.45, a + 0.45, HC, HS, -0.6, WHITE, -1.5)
        hquad(
            m,
            [w.at(s0, 0, 0)[:2], w.at(s1, 0, 0)[:2], w.at(s1, -4, 0)[:2], w.at(s0, -4, 0)[:2]],
            z + HS,
            WHITE,
            up=False,
        )
        hquad(m, [w.at(s0, -0.1, 0)[:2], w.at(s1, -0.1, 0)[:2], w.at(s1, -4, 0)[:2], w.at(s0, -4, 0)[:2]], z + HC, DK)
        w.block(-0.2, w.L + 0.2, HW - 0.8, HW, 0.25, WHITE)
    # The faces of the legs towards the opening, plain, seen in the recess
    for p, q in (
        (wp(LEG0, D - 4), wp(LEG0, D)),
        (wp(LEG0, 0), wp(LEG0, 4)),
        (wp(LEG1, 4), wp(LEG1, 0)),
        (wp(LEG1, D), wp(LEG1, D - 4)),
    ):
        Wall(f, p, q, world=True).rect(0, 4.0, -3, HS, 0, A3(WHITE, 0.92))
    # The east end: ribbons all the way up
    w = Wall(f, wp(WL, 0), wp(WL, D), world=True)
    w.rect(0, w.L, -3, HW, 0, WHITE)
    ribbons(w, 1.0, w.L - 1.0, 4.6, HW - 1.5)
    w.block(-0.2, w.L + 0.2, HW - 0.8, HW, 0.25, WHITE)
    # The curved west end: a band of teal window round it on every floor
    t = np.linspace(0, np.pi, 13)
    C = [wp(-BULGE * np.sin(v), D / 2 + D / 2 * np.cos(v)) for v in t]
    for p, q in zip(C, C[1:]):
        w = Wall(f, p, q, world=True)
        w.rect(0, w.L, -3, HW, 0, WHITE)
        ribbons(w, -0.02, w.L + 0.02, 4.6, HW - 1.5, 0.04)
        glass(w, 0, w.L, 0.3, 4.4, 0.04, WIN)
        w.block(0, w.L, HW - 0.8, HW, 0.25, WHITE, -0.02)
    R = [wp(0, 0), wp(WL, 0), wp(WL, D), wp(0, D), *C[1:-1]]
    lid(m, [ccw(R)], z + HW, ROOF)
    f.box(-40, -32, 4, 10, HW, HW + 3.5, A3((0.55, 0.55, 0.54)))
    f.box(30, 40, 5, 11, HW, HW + 3.0, A3((0.55, 0.55, 0.54)))
    m.bar((*wp(8, D - 3), z + HW), (*wp(8, D - 3), z + HW + 9), 0.2, A3((0.7, 0.7, 0.7)))


def regions():
    """The mall cut into flat-roofed pieces, each with its height."""
    P = lambda r: Polygon(r).buffer(0)
    out, p30, p36, p41, p45, p34 = map(P, (OUT, P30, P36, P41, P45, P34))
    low = unary_union([p30, p41, p34])
    R = [(out.difference(low).union(p45), HM, 'main'), (p30.difference(p36), 30.0, 'gal'), (p36, 36.0, 'gal')]
    R += [(p41.difference(p45), 41.0, 'main'), (p34, 34.0, 'main')]
    return [(g, h, k) for g, h, k in R if g.area > 1]


def polys(g):
    return list(g.geoms) if hasattr(g, 'geoms') else [g]


def white(w, h, rg):
    """North and south fronts: white panels, bands of teal glass, square windows at the top, shopfronts below."""
    L = w.L
    w.rect(0, L, -6, h, 0, PANEL)
    glass(w, 0.5, L - 0.5, 0.3, 5.0, 0.06, WIN)
    w.block(0, L, 5.0, 5.8, 0.4, A3(PANEL, 0.85))
    for a in np.arange(3.0, L - 1.0, 3.0):
        w.block(a - 0.04, a + 0.04, 5.8, h - 1.0, 0.04, A3(PANEL, 0.88))
    for h0 in np.arange(11.0, h - 9.0, 7.5):
        glass(w, 0, L, h0, h0 + 1.6, 0.07, A3((0.20, 0.38, 0.34)))
    if L > 8:
        n = int(L / 6.0)
        for k in range(n):
            c = (k + 0.5) * L / n
            glass(w, c - 1.4, c + 1.4, h - 6.5, h - 3.5, 0.05, WIN)
    w.block(-0.1, L + 0.1, h - 1.0, h, 0.3, A3(PANEL, 0.95))


def silver(w, h, rg):
    """East fronts: grey metal panels in a grid with long strips of windows."""
    L = w.L
    w.rect(0, L, -6, h, 0, SILVER)
    glass(w, 0.5, L - 0.5, 0.3, 4.8, 0.06, WIN)
    for a in np.arange(1.5, L - 0.5, 1.5):
        w.block(a - 0.03, a + 0.03, 5.0, h - 1.0, 0.03, JOINT)
    for h0 in np.arange(6.5, h - 2.0, 3.0):
        w.block(0, L, h0 - 0.03, h0 + 0.03, 0.03, JOINT)
    for h0 in np.arange(9.0, h - 6.0, 7.5):
        a0 = rg.uniform(0.5, 3)
        glass(w, a0, L - rg.uniform(0.5, 3), h0, h0 + 1.6, 0.06, STRIP)
    w.block(-0.1, L + 0.1, h - 0.8, h, 0.3, A3(SILVER, 1.1))


def mall(m, z):
    f = Frame(m, z, (0.0, -100.0), (0, 1))
    R = regions()
    others = [Polygon(r) for r in OTHERS]
    rg = np.random.default_rng(5)

    def around(p):
        pt = Point(*p)
        if any(o.contains(pt) for o in others):
            return 999.0
        return max([h for g, h, _ in R if g.contains(pt)], default=0.0)

    for g, h, kind in R:
        for pg in polys(g):
            for r, outer in ((pg.exterior.coords[:-1], True), *[(i.coords[:-1], False) for i in pg.interiors]):
                r = ccw(r, outer)
                for p, q in zip(r, np.roll(r, -1, 0)):
                    w = Wall(f, p, q, world=True)
                    if w.L < 0.3:
                        continue
                    nb = around(w.p + w.d * w.L / 2 + w.n * 0.6)
                    if nb >= h:
                        continue
                    if nb == 0:
                        (silver if w.n[0] > 0.6 else white)(w, h, rg)
                    elif kind == 'gal' or nb < h - 0.5:
                        w.rect(0, w.L, nb, h, 0, A3(PANEL, 0.9))
                        if kind != 'gal' and h - nb > 4:
                            glass(w, 0, w.L, nb + 0.6, min(nb + 3.0, h - 0.6), 0.05, STRIP)
            rings = [ccw(pg.exterior.coords[:-1])] + [ccw(i.coords[:-1], False) for i in pg.interiors]
            if kind == 'gal':
                lid(m, rings, z + h - 0.1, ROOF)
                gallery(m, z, pg, h)
            else:
                lid(m, rings, z + h, ROOF)
    # Machines on the roof
    for x, y, s, t in (
        (-60, -110, 10, 4),
        (-20, -125, 14, 4.5),
        (40, -170, 12, 4),
        (55, -20, 9, 3.5),
        (-40, -40, 8, 3.5),
        (0, -175, 10, 4),
    ):
        m.box((x, y), (s, 0), (0, s * 0.7), z + HM - 0.1, z + HM + t, A3((0.62, 0.62, 0.61)))
    # Signs on the front to Nueva Tobalaba, under the tower: the red Ripley sign, the green Jumbo and the orange Easy discs
    w = Wall(f, (89.8, -20.2), (46.7, 2.9), world=True)
    w.block(5.0, 14.0, HM - 15.0, HM - 11.5, 0.4, A3((0.30, 0.03, 0.04)))
    w.block(5.8, 13.2, HM - 13.6, HM - 12.9, 0.45, A3((0.85, 0.85, 0.83)))
    for a, col in ((0.45 * w.L, (0.10, 0.42, 0.14)), (0.64 * w.L, (0.82, 0.32, 0.06))):
        w.disc(a, HM - 13.0, 3.4, 0.5, A3((0.88, 0.88, 0.86)))
        w.disc(a, HM - 13.0, 2.9, 0.55, A3(col))
    # A tall strip of blue glass near its west end
    glass(w, 0.82 * w.L, 0.95 * w.L, 5.8, HM - 1.0, 0.1, A3((0.04, 0.08, 0.14)))


def gallery(m, z, pg, h):
    """A glass roof over the galleria: glass a little over the roof, on ribs."""
    c = pg.buffer(-1.5)
    for q in polys(c):
        if q.area < 20:
            continue
        rings = [ccw(q.exterior.coords[:-1])] + [ccw(i.coords[:-1], False) for i in q.interiors]
        A = np.concatenate(rings)
        tri = ec.triangulate_float64(A, np.cumsum([len(r) for r in rings]).astype('u4')).reshape(-1, 3)
        for a, b, cc in A[tri]:
            hquad(m, [a, b, cc, cc], z + h + 1.2, A3((0.10, 0.14, 0.16)), True, 0.75)
        r = rings[0]
        for p, s in zip(r, np.roll(r, -1, 0)):
            m.box(
                p,
                (s - p),
                (s - p)[::-1] * (-1, 1) * 0.25 / max(np.hypot(*(s - p)), 0.1),
                z + h - 0.1,
                z + h + 1.2,
                PANEL,
            )


def torre1(m, z):
    """Torre 1: glass on every side with a light line at each floor, a row of beige louvres between white piers near the top, and
    a band of clear glass over it."""
    f = Frame(m, z, (-60.0, -97.0), (0, 1))
    P = ccw(T1OUT)
    G1 = A3((0.05, 0.09, 0.12))
    for p, q in zip(P, np.roll(P, -1, 0)):
        w = Wall(f, p, q, world=True)
        L = w.L
        glass(w, 0, L, -3, H1, 0.0, G1)
        for h in np.arange(5.0, H1 - 9.0, 4.4):
            w.block(0, L, h - 0.12, h + 0.12, 0.12, A3((0.70, 0.71, 0.70)))
        for a in np.arange(0, L + 0.1, L / max(1, round(L / 1.6))):
            w.block(max(a - 0.04, 0), min(a + 0.04, L), 0, H1, 0.08, A3((0.45, 0.47, 0.48)))
        if L > 10:
            n = max(1, int(L / 6.5))
            for k in range(n):
                c = (k + 0.5) * L / n
                w.block(c - 2.3, c + 2.3, H1 - 12.5, H1 - 8.0, 0.25, A3((0.55, 0.48, 0.38)))
                for h in np.arange(H1 - 12.2, H1 - 8.2, 0.5):
                    w.block(c - 2.2, c + 2.2, h, h + 0.12, 0.35, A3((0.42, 0.36, 0.28)))
            for k in range(n + 1):
                a = k * L / n
                w.block(max(a - 0.6, 0), min(a + 0.6, L), H1 - 13.0, H1 - 7.6, 0.3, A3((0.82, 0.82, 0.80)))
        w.block(0, L, H1 - 7.6, H1 - 7.2, 0.2, A3((0.82, 0.82, 0.80)))
        glass(w, 0, L, H1 - 7.2, H1, 0.05, A3((0.10, 0.16, 0.20)))
    lid(m, [P], z + H1 - 2.0, ROOF)


def bridge(m, zat):
    """The footbridge: a deck on three piers, glass rails, planters along both sides, white arches every three metres and a glass
    roof over them, and a glass box with the stairs and the lift at the far end."""
    d = BB - BA
    L = np.hypot(*d)
    d = d / L
    n = np.array((-d[1], d[0]))
    zd = zat(*(BA + d * L * 0.35)) + 6.5
    P = lambda s, t: BA + d * s + n * t
    WD2 = 2.0
    m.z = zd
    m.box(P(0, -WD2 - 0.15), d * L, n * (2 * WD2 + 0.3), zd - 0.9, zd, A3((0.56, 0.56, 0.54)))
    m.box(P(0, -WD2 - 0.2), d * L, n * 0.25, zd - 1.0, zd + 0.15, A3((0.85, 0.85, 0.83)))
    m.box(P(0, WD2 - 0.05), d * L, n * 0.25, zd - 1.0, zd + 0.15, A3((0.85, 0.85, 0.83)))
    for t0 in (-WD2 + 0.05, WD2 - 0.75):
        m.box(P(0, t0), d * L, n * 0.7, zd, zd + 0.6, A3((0.40, 0.40, 0.39)), 0.0, A3((0.12, 0.24, 0.07)))
    rg = np.random.default_rng(3)
    for s in np.arange(1.0, L - 1.0, 1.3):  # shrubs in the planters
        for t0 in (-WD2 + 0.4, WD2 - 0.4):
            r = rg.uniform(0.3, 0.5)
            m.box(
                P(s - r, t0 - r),
                d * 2 * r,
                n * 2 * r,
                zd + 0.6,
                zd + 0.6 + rg.uniform(0.4, 0.9),
                A3((0.10, 0.22, 0.06)) * rg.uniform(0.8, 1.2),
            )
    for t0 in (-WD2, WD2):
        a, b = P(0, t0), P(L, t0)
        m.quad(
            [(*a, zd), (*b, zd), (*b, zd + 1.2), (*a, zd + 1.2)],
            A3((0.25, 0.32, 0.34)),
            0.75,
            [(0, 0), (L, 0), (L, 1.2), (0, 1.2)],
        )
        m.quad(
            [(*b, zd), (*a, zd), (*a, zd + 1.2), (*b, zd + 1.2)],
            A3((0.25, 0.32, 0.34)),
            0.75,
            [(0, 0), (L, 0), (L, 1.2), (0, 1.2)],
        )
    # Arches: posts at both sides and a low curve between them
    T = np.linspace(-WD2, WD2, 9)
    arc = lambda t: zd + 2.6 + 0.9 * np.cos(t / WD2 * np.pi / 2)
    S = np.arange(0.5, L, 3.0)
    WH = A3((0.88, 0.88, 0.86))
    for s in S:
        for t0 in (-WD2, WD2):
            m.bar((*P(s, t0), zd), (*P(s, t0), arc(t0)), 0.16, WH)
        for t0, t1 in zip(T, T[1:]):
            m.bar((*P(s, t0), arc(t0)), (*P(s, t1), arc(t1)), 0.14, WH)
    for t0 in (-WD2, WD2):
        m.bar((*P(0, t0), arc(t0)), (*P(L, t0), arc(t0)), 0.12, WH)
    for t0, t1 in zip(T, T[1:]):
        a0, a1, b0, b1 = P(0, t0), P(0, t1), P(L, t0), P(L, t1)
        m.quad([(*a0, arc(t0)), (*b0, arc(t0)), (*b1, arc(t1)), (*a1, arc(t1))], A3((0.30, 0.38, 0.40)), 0.75)
    # Piers, and the glass box with the stairs at the east end
    for s in (8.0, 44.0, L - 6.0):
        c = P(s, 0)
        zg = zat(*c)
        m.box(c - (0.5, 0.5), (1.0, 0), (0, 1.0), zg - 1, zd - 0.9, A3((0.70, 0.70, 0.68)))
    c = P(L + 2.5, 0)
    zg = zat(*c)
    m.z = zg
    m.box(
        c - d * 2.5 - n * 2.5, d * 5.0, n * 5.0, zg - 1, zd + 3.6, A3((0.12, 0.18, 0.20)), 0.75, A3((0.80, 0.80, 0.78))
    )


def build(m, zat):
    wtc(m, zat(*wp(WL / 2, D / 2)) + 0.2)
    mall(m, zat(0, -110) + 0.2)
    torre1(m, zat(-60, -97) + 0.2)
    bridge(m, zat)
