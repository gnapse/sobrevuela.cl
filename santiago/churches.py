"""Five churches modelled by hand from photos: the Cathedral, Sacramentinos, San Francisco, Santo Domingo and Lourdes. Also the Virgin on San Cristobal.
Plans follow the mapped outlines. Heights: the Cathedral's towers and roofs are mapped, the rest is measured from photos and can be off by a few metres."""

import numpy as np, mapbox_earcut as ec

IDS = {
    '87da1093-1241-48e0-8e1c-7944b0e620da',
    '14d47e89-43a5-4b17-91af-001a4fe0b9f7',
    '555aaf46-9caa-4599-b719-986fa697ef4c',
    'f8225c93-68f7-474e-b694-c934513a5a31',
    'f2bbe83c-faa7-49a6-8839-792b79214255',
}
# East, north, radius, height: for the camera and the labels
TOPS = [
    (-4120, -2357, 16, 15),
    (-4140, -2359, 16, 18),
    (-4165, -2363, 18, 21),
    (-4195, -2368, 16, 21),
    (-4180, -2398, 14, 14),
    (-4112, -2347, 7, 45),
    (-4109, -2368, 7, 45),
    (-4192, -2369, 6, 35),
    (-3868, -3873, 12, 30),
    (-3885, -3876, 15, 24),
    (-3903, -3881, 16, 32),
    (-3918, -3882, 8, 18),
    (-3864, -3863, 6, 49),
    (-3862, -3883, 6, 49),
    (-3903, -3881, 8, 62),
    (-3760, -3002, 17, 14),
    (-3735, -2998, 17, 14),
    (-3716, -2996, 14, 14),
    (-3772, -2993, 6, 45),
    (-3727, -2997, 4, 24),
    (-4012, -2165, 17, 15),
    (-4016, -2140, 17, 15),
    (-4019, -2115, 15, 15),
    (-4024, -2172, 6, 34),
    (-4000, -2169, 6, 34),
    (-7335, -2498, 14, 16),
    (-7306, -2512, 9, 25),
    (-7305, -2475, 9, 17),
    (-7303, -2494, 10, 46),
    (-7286, -2509, 4, 47),
    (-7290, -2492, 9, 14),
]
DARK = (0.025, 0.027, 0.03)
DOOR = (0.09, 0.045, 0.022)
IRON = (0.05, 0.05, 0.05)
A3 = lambda c, k=1.0: np.asarray(c, float) * k


class Frame:
    """Local metres seen from the front of the church: x to the right, y into the building, h above the ground. O is the middle of the front."""

    def __init__(s, m, z, O, look):
        s.m = m
        m.z = z
        s.z = z
        s.O = np.array(O, float)
        l = np.array(look, float)
        s.l = l / np.hypot(*l)
        s.r = np.array([s.l[1], -s.l[0]])
        s.rot = np.arctan2(s.r[1], s.r[0])

    def P(s, x, y):
        return s.O + s.r * x + s.l * y

    def quad(s, p, col):
        s.m.quad([(*s.P(x, y), s.z + h) for x, y, h in p], col)

    def box(s, x0, x1, y0, y1, h0, h1, col, top=None):
        s.m.box(s.P(x0, y0), s.r * (x1 - x0), s.l * (y1 - y0), s.z + h0, s.z + h1, col, 0.0, top)

    def turn(s, x, y, prof, seg=24, rot=0.0, a0=0.0, a1=2 * np.pi):
        """Turned shape. prof: (radius, height, colour) from the bottom up; the colour applies to the band above."""
        t = np.linspace(a0, a1, seg + 1) + rot
        c = np.stack([np.cos(t), np.sin(t)], 1)
        for (r0, h0, col), (r1, h1, *_) in zip(prof, prof[1:]):
            for k in range(seg):
                p = [
                    (x + c[k, 0] * r0, y + c[k, 1] * r0, h0),
                    (x + c[k + 1, 0] * r0, y + c[k + 1, 1] * r0, h0),
                    (x + c[k + 1, 0] * r1, y + c[k + 1, 1] * r1, h1),
                    (x + c[k, 0] * r1, y + c[k, 1] * r1, h1),
                ]
                if r0 < 0.01:
                    p = [p[0], p[2], p[3], p[3]]
                s.quad(p, col)

    def square(s, x, y, prof):
        s.turn(x, y, [(r * 2**0.5, h, c) for r, h, c in prof], 4, np.pi / 4)

    def roof(s, x0, x1, y0, y1, h, rise, col, wall, over=0.5, across=False):
        """Gabled roof. The ridge runs into the building, or from side to side with across."""
        f = (lambda a, b, h: (b, a, h)) if across else (lambda a, b, h: (a, b, h))
        if across:
            x0, x1, y0, y1 = y0, y1, x0, x1
        c = (x0 + x1) / 2
        w = (x1 - x0) / 2
        d = rise * over / w
        fl = -1 if across else 1
        for q in (
            [f(x0 - over, y1, h - d), f(x0 - over, y0, h - d), f(c, y0, h + rise), f(c, y1, h + rise)],
            [f(x1 + over, y0, h - d), f(x1 + over, y1, h - d), f(c, y1, h + rise), f(c, y0, h + rise)],
        ):
            s.quad(q[::fl], col)
        for q in (
            [f(x0, y0, h), f(x1, y0, h), f(c, y0, h + rise), f(c, y0, h + rise)],
            [f(x1, y1, h), f(x0, y1, h), f(c, y1, h + rise), f(c, y1, h + rise)],
        ):
            s.quad(q[::fl] if fl > 0 else [q[1], q[0], q[2], q[2]], wall)

    def cross(s, x, y, h, k=1.0, col=IRON):
        a = (*s.P(x, y), s.z + h)
        b = (a[0], a[1], a[2] + 2.6 * k)
        s.m.bar(a, b, 0.28 * k, col)
        e = s.r * 0.8 * k
        s.m.bar((*(s.P(x, y) - e), s.z + h + 1.75 * k), (*(s.P(x, y) + e), s.z + h + 1.75 * k), 0.28 * k, col)

    def statue(s, x, y, h, k=1.0, col=(0.5, 0.47, 0.40)):
        s.turn(
            x,
            y,
            [
                (0.55 * k, h, col),
                (0.45 * k, h + 1.2 * k, col),
                (0.5 * k, h + 1.9 * k, col),
                (0.18 * k, h + 2.2 * k, col),
                (0.25 * k, h + 2.5 * k, col),
                (0, h + 2.8 * k, col),
            ],
            8,
        )

    def balusters(s, x0, x1, y, h, col, H=1.5):
        s.box(x0, x1, y, y + 0.5, h, h + 0.3, col)
        s.box(x0, x1, y, y + 0.5, h + H - 0.3, h + H, col)
        for i in range(n := max(1, int((x1 - x0) / 0.7))):
            a = x0 + (i + 0.5) * (x1 - x0) / n
            s.box(a - 0.13, a + 0.13, y + 0.1, y + 0.4, h + 0.3, h + H - 0.3, col)

    def body(s, ring, h, col, trim, roof, hole=None, every=6.5, win=(1.7, 5.0, 4.5), base=1.4, front=True):
        """Walls along a mapped outline (east, north), with a cornice, pilasters and arched windows, and a flat roof."""
        R = np.array(ring, float)
        v = np.roll(R, -1, 0)
        R = R[::-1] if (R[:, 0] * v[:, 1] - R[:, 1] * v[:, 0]).sum() < 0 else R
        rs = [R]
        if hole is not None:
            H = np.array(hole, float)
            v = np.roll(H, -1, 0)
            rs.append(H[::-1] if (H[:, 0] * v[:, 1] - H[:, 1] * v[:, 0]).sum() > 0 else H)
        for r in rs:
            for i, (p, q) in enumerate(zip(r, np.roll(r, -1, 0))):
                w = Wall(s, p, q, world=True)
                w.rect(0, w.L, -3, h, 0, col)
                mid = (p + q) / 2 - s.O
                if r is R and np.dot(mid, s.l) < 1.5 and not front:
                    continue
                w.block(0, w.L, -3, base, 0.12, A3(col, 0.85))
                w.block(-0.3, w.L + 0.3, h - 0.9, h - 0.45, 0.35, trim)
                w.block(-0.5, w.L + 0.5, h - 0.45, h, 0.65, trim)
                if w.L < 4:
                    continue
                n = max(1, int(round(w.L / every)))
                for k in range(n):
                    w.arch((k + 0.5) * w.L / n, win[0], win[1], win[1] + win[2] - win[0] / 2, DARK, trim, 0.35)
                for k in range(n + 1):
                    a = min(max(k * w.L / n, 0.5), w.L - 0.5)
                    w.block(a - 0.45, a + 0.45, base, h - 0.9, 0.22, trim)
        A = np.concatenate(rs)
        t = ec.triangulate_float64(A, np.cumsum([len(r) for r in rs]).astype('u4')).reshape(-1, 3)
        for a, b, c in A[t]:
            if (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) < 0:
                b, c = c, b
            s.m.quad([(*a, s.z + h), (*b, s.z + h), (*c, s.z + h), (*c, s.z + h)], roof)


class Wall:
    """A wall seen from outside, from left to right: a along it, o out from it, h up."""

    def __init__(s, f, p, q, world=False):
        s.f = f
        s.p = np.array(p, float) if world else f.P(*p)
        q = np.array(q, float) if world else f.P(*q)
        d = q - s.p
        s.L = np.hypot(*d)
        s.d = d / s.L
        s.n = np.array([s.d[1], -s.d[0]])

    def at(s, a, o, h):
        return (*(s.p + s.d * a + s.n * o), s.f.z + h)

    def poly(s, pts, o, col):
        """Convex shape on the wall: (a, h) counter-clockwise."""
        for i in range(1, len(pts) - 1):
            s.f.m.quad(
                [
                    s.at(pts[0][0], o, pts[0][1]),
                    s.at(pts[i][0], o, pts[i][1]),
                    s.at(pts[i + 1][0], o, pts[i + 1][1]),
                    s.at(pts[i + 1][0], o, pts[i + 1][1]),
                ],
                col,
            )

    def rect(s, a0, a1, h0, h1, o, col):
        s.f.m.quad([s.at(a0, o, h0), s.at(a1, o, h0), s.at(a1, o, h1), s.at(a0, o, h1)], col)

    def block(s, a0, a1, h0, h1, o, col, o0=-0.05):
        s.f.m.box(s.at(a0, o, 0)[:2], s.d * (a1 - a0), -s.n * (o - o0), s.f.z + h0, s.f.z + h1, col)

    def ring(s, a, h, r0, r1, o, col, t0=0.0, t1=np.pi, n=14):
        t = np.linspace(t0, t1, n + 1)
        c, k = np.cos(t), np.sin(t)
        for i in range(n):
            p = lambda j, r, o: s.at(a + c[j] * r, o, h + k[j] * r)
            s.f.m.quad([p(i, r0, o), p(i, r1, o), p(i + 1, r1, o), p(i + 1, r0, o)], col)
            s.f.m.quad([p(i, r1, o), p(i, r1, 0), p(i + 1, r1, 0), p(i + 1, r1, o)], col)

    def disc(s, a, h, r, o, col, n=20):
        t = np.linspace(0, 2 * np.pi, n, endpoint=False)
        s.poly([(a + np.cos(v) * r, h + np.sin(v) * r) for v in t], o, col)

    def arch(s, a, w, h0, spring, fill, trim, t=0.5, o=0.0):
        """Round-headed opening with a raised surround."""
        r = w / 2
        v = np.linspace(0, np.pi, 11)
        s.poly([(a - r, h0), (a + r, h0), *[(a + np.cos(u) * r, spring + np.sin(u) * r) for u in v]], o + 0.06, fill)
        if t:
            s.ring(a, spring, r, r + t, o + 0.25, trim, n=10)
            for k in (-1, 1):
                b = a + k * (r + t / 2)
                s.block(b - t / 2, b + t / 2, h0, spring, o + 0.25, trim, o - 0.05)

    def rose(s, a, h, r, o, trim, glass=(0.05, 0.07, 0.10), n=8):
        s.disc(a, h, r, o + 0.06, glass)
        s.ring(a, h, r, r * 1.22, o + 0.35, trim, 0, 2 * np.pi, 24)
        s.ring(a, h, r * 0.22, r * 0.32, o + 0.2, trim, 0, 2 * np.pi, 12)
        for i in range(n):
            t = i * 2 * np.pi / n
            s.ring(
                a + np.cos(t) * r * 0.66, h + np.sin(t) * r * 0.66, r * 0.2, r * 0.27, o + 0.2, trim, 0, 2 * np.pi, 8
            )
            for g in (0.98,):
                u = t + np.pi / n
                p = s.at(a + np.cos(u) * r * 0.3, o + 0.15, h + np.sin(u) * r * 0.3)
                q = s.at(a + np.cos(u) * r * g, o + 0.15, h + np.sin(u) * r * g)
                s.f.m.bar(p, q, 0.13 * r / 2, trim)

    def pediment(s, a, w, h, rise, o, col, trim, e=0.5):
        s.poly([(a - w, h), (a + w, h), (a, h + rise)], o, col)
        for q0, q1 in (((a + w, h), (a, h + rise)), ((a, h + rise), (a - w, h))):
            p = lambda q, o, u: s.at(q[0], o, q[1] + u)
            s.f.m.quad([p(q0, o + e, 0), p(q0, o + e, e), p(q1, o + e, e), p(q1, o + e, 0)], trim)
            s.f.m.quad([p(q0, o + e, e), p(q0, -0.6, e), p(q1, -0.6, e), p(q1, o + e, e)], trim)
            s.f.m.quad([p(q1, o + e, 0), p(q1, o, 0), p(q0, o, 0), p(q0, o + e, 0)], trim)


def tower_windows(f, x, y, r, h0, spring, w, col, trim, n=4, t=0.35, rot=0.0):
    """The same opening on every side of a square or eight-sided tower. r: distance from the middle to the side."""
    for k in range(n):
        u = k * 2 * np.pi / n + rot - np.pi / 2
        c = np.array([np.cos(u), np.sin(u)])
        e = np.array([-c[1], c[0]])
        p = np.array([x, y]) + c * r - e * 3
        W = Wall(f, p, p + e * 6)
        W.arch(3, w, h0, spring, col, trim, t)


def cathedral(m, z):
    S = A3((0.47, 0.355, 0.205))
    T = A3((0.57, 0.445, 0.275))
    L = (0.20, 0.20, 0.20)
    f = Frame(m, z, (-4105.1, -2355.6), (-0.990, -0.139))
    out = [
        [-4145.1, -2404.2],
        [-4147.1, -2390.1],
        [-4151.5, -2390.7],
        [-4153.0, -2379.9],
        [-4102.7, -2372.9],
        [-4107.5, -2338.3],
        [-4211.1, -2352.8],
        [-4206.1, -2388.2],
        [-4194.6, -2386.6],
        [-4191.1, -2410.9],
        [-4171.5, -2409.2],
        [-4171.7, -2408.0],
    ]
    f.body(out, 13.75, S, T, (0.24, 0.21, 0.18), HOLE, 8.0, (2.0, 6.0, 4.6), front=False)
    w = Wall(f, (-17.5, 0), (17.5, 0))
    c = 17.5
    w.block(0, 35, -3, 2.4, 0.5, S * 0.7)
    for a in (1.3, 3.3, 10.6, 12.4, 22.6, 24.4, 31.7, 33.7):
        w.block(a - 0.75, a + 0.75, 2.4, 11.2, 0.45, T)
        w.block(a - 0.95, a + 0.95, 10.4, 11.2, 0.6, T)
    for a, k in ((c, 1.15), (6.9, 1.0), (28.1, 1.0)):  # three great arches, each with a doorway inside
        w.arch(a, 5.2 * k, 0, 6.2 * k, S * 0.62, T, 0.75)
        w.arch(a, 2.6 * k, 0, 3.6 * k, DOOR, T, 0.35, 0.1)
        w.pediment(a, 2.1 * k, 5.6 * k, 1.1 * k, 0.35, S, T, 0.25)
    w.block(-0.4, 35.4, 11.2, 12.0, 0.7, T)
    w.block(-0.2, 35.2, 12.0, 13.0, 0.4, S)
    w.block(-0.8, 35.8, 13.0, 13.75, 1.2, T)
    w.pediment(c, 8.2, 13.75, 3.3, 0.9, S * 0.9, T, 0.45)
    f.box(-17.5, 17.5, 0.3, 1.2, 13.75, 15.1, S)
    f.box(-6.9, 6.9, 1.2, 11, 13.75, 17, S)
    for x in (-16.8, 16.8):
        f.box(x - 0.9, x + 0.9, 0.1, 1.9, 13.75, 16.0, T)
        f.statue(x, 1.0, 16.0, 1.25)
    # Curved gable between the towers
    g = Wall(f, (-6.0, 2.0), (6.0, 2.0))
    t = np.linspace(0, np.pi, 17)
    C = [(6 + np.cos(v) * 6, 16.6 + np.sin(v) * 4.6) for v in t]
    g.poly([(0, 14.5), (12, 14.5), *C], 0.0, S)
    for p, q in zip(C, C[1:]):
        P = lambda a, o: g.at(a[0], o, a[1])
        m.quad([P(p, 0.4), P(p, -7), P(q, -7), P(q, 0.4)], T)
        d = lambda a: (6 + (a[0] - 6) * 0.88, 16.6 + (a[1] - 16.6) * 0.88)
        m.quad([P(d(p), 0.4), P(p, 0.4), P(q, 0.4), P(d(q), 0.4)], T)
    g.block(5, 7, 21.1, 22.2, 0.4, T)
    g.disc(6, 18.4, 1.3, 0.2, T)
    f.box(-6, 6, 8.6, 9, 14, 18, S)
    for x in (-10.3, 10.3):
        y = 6.0
        f.square(
            x,
            y,
            [
                (5.3, 13.7, S),
                (5.3, 16.2, T),
                (5.6, 16.4, T),
                (5.6, 17.0, S),
                (4.9, 17.2, S),
                (4.9, 19.0, T),
                (0, 19.1, T),
            ],
        )
        k = np.pi / 8
        o = 1 / np.cos(k)
        f.turn(
            x,
            y,
            [
                (4.1 * o, 19.0, S),
                (4.1 * o, 28.4, T),
                (4.9 * o, 29.1, T),
                (4.9 * o, 29.9, S),
                (4.1 * o, 30.0, S),
                (4.1 * o, 31.0, T),
                (0, 31.1, T),
            ],
            8,
            k,
        )
        tower_windows(f, x, y, 4.1, 20.6, 25.2, 1.7, DARK, T, 8, 0.3)
        for i in range(8):
            u = i * np.pi / 4 + k
            f.turn(x + np.cos(u) * 4.45, y + np.sin(u) * 4.45, [(0.42, 19.0, T), (0.36, 28.4, T)], 6)
        f.turn(
            x,
            y,
            [
                (2.7, 31, S),
                (2.7, 36, T),
                (3.4, 36.5, T),
                (3.4, 37.1, S),
                (2.9, 37.2, L),
                (2.75, 38.4, L),
                (1.9, 39.7, L),
                (1.1, 40.3, T),
                (0.95, 42.3, T),
                (1.35, 42.5, L),
                (0.7, 43.4, L),
                (0, 44.2, L),
            ],
            16,
        )
        tower_windows(f, x, y, 2.62, 31.8, 34.4, 0.9, DARK, T, 8, 0.18)
        f.cross(x, y, 44, 0.95)
    # Nave roof and the dome over the altar
    f.box(-8.6, 6.0, 12, 100, 13.7, 17.0, S)
    f.roof(-8.6, 6.0, 12, 100, 17.0, 3.75, L, S)
    for a in range(16, 98, 8):
        for s in (-1, 1):
            W = Wall(f, (6.0, a - 2), (6.0, a + 2)) if s > 0 else Wall(f, (-8.6, a + 2), (-8.6, a - 2))
            W.arch(2, 2.4, 14.5, 15.2, DARK, T, 0.25)
    x, y = -1.6, 87.7
    f.turn(
        x,
        y,
        [
            (7.9, 17, S),
            (7.9, 20.6, T),
            (8.3, 20.8, T),
            (8.3, 21.4, S),
            (6.9, 21.5, S),
            (6.9, 25.4, T),
            (7.3, 25.6, T),
            (7.3, 26.1, L),
            *[(6.6 * np.cos(v), 26.1 + 6.0 * np.sin(v), L) for v in np.linspace(0, 1.25, 8)],
            (1.9, 31.9, T),
            (1.7, 34.4, T),
            (2.1, 34.6, L),
            (0, 36.4, L),
        ],
        28,
    )
    tower_windows(f, x, y, 6.85, 22.2, 23.9, 1.3, DARK, T, 12, 0.2)
    f.cross(x, y, 36.2, 0.8)


HOLE = [[-4166.4, -2392.4], [-4182.1, -2394.6], [-4183.5, -2384.4], [-4167.9, -2382.2]]  # the cloister


def sacramentinos(m, z):
    S = A3((0.41, 0.325, 0.165))
    T = A3((0.52, 0.425, 0.235))
    D = A3((0.54, 0.46, 0.30))
    G = (0.10, 0.15, 0.12)
    R = (0.24, 0.20, 0.16)
    f = Frame(m, z, (-3860.8, -3872.2), (-0.983, -0.184))
    # Side aisles, nave, transept
    for s in (-1, 1):
        f.box(*sorted((s * 7.4, s * 14.0)), 9.0, 36.0, -3, 13.0, S, R)
        W = Wall(f, (14.0, 9.0), (14.0, 36.0)) if s > 0 else Wall(f, (-14.0, 36.0), (-14.0, 9.0))
        W.block(-0.2, 27.2, 12.4, 13.0, 0.4, T)
        for k in range(5):
            a = 2.7 + k * 5.4
            W.arch(a, 1.9, 3.5, 8.6, DARK, T, 0.4)
            W.block(a + 2.3, a + 3.1, 0, 12.4, 0.5, T)
            f.turn(
                s * 14.2, 9 + a * 1.0, [(1.9, -3, S), (1.9, 8.0, T), (2.1, 8.2, D), (1.2, 9.6, D), (0, 10.2, D)], 12
            ) if k in (0, 2, 4) else 0
        W = Wall(f, (7.4, 9.0), (7.4, 34.0)) if s > 0 else Wall(f, (-7.4, 34.0), (-7.4, 9.0))
        W.rect(0, 25, 13, 22, 0, S)
        W.block(0, 25, 21.3, 22, 0.5, T)
        [W.arch(3 + k * 6.3, 2.4, 14.6, 18.2, DARK, T, 0.4) for k in range(4)]
    f.roof(-7.4, 7.4, 1.2, 34.0, 22.0, 6.2, R, S)
    f.box(-17.6, 17.6, 34.5, 50.5, -3, 22.0, S, R)
    f.roof(-17.6, 17.6, 34.5, 50.5, 22.0, 6.0, R, S, across=True)
    for s in (-1, 1):
        W = Wall(f, (17.6, 34.5), (17.6, 50.5)) if s > 0 else Wall(f, (-17.6, 50.5), (-17.6, 34.5))
        W.block(-0.2, 16.2, 21.3, 22, 0.5, T)
        W.rose(8, 15.5, 3.0, 0, T)
        W.ring(8, 15.5, 4.4, 5.2, 0.4, T)
        [W.arch(a, 1.7, 3.0, 7.4, DARK, T, 0.35) for a in (4.4, 8, 11.6)]
        W.pediment(8, 8.0, 22, 6.0, 0.05, S, T, 0.4)
        for y in (34.5, 50.5):
            f.square(
                s * 16.8, y + (0.8 if y < 40 else -0.8), [(1.5, 18, S), (1.5, 27.0, T), (1.8, 27.2, T), (1.8, 27.8, D)]
            )
            f.turn(
                s * 16.8,
                y + (0.8 if y < 40 else -0.8),
                [(1.2, 27.8, D), (1.25, 28.8, D), (0.5, 30.6, D), (0, 31.8, D)],
                10,
            )
    # Apse, with its low green half dome
    f.box(-7.4, 7.4, 50.5, 54.0, -3, 22.0, S, R)
    f.roof(-7.4, 7.4, 50.0, 54.0, 22.0, 5.0, R, S)
    a = dict(a0=0, a1=np.pi)
    f.turn(
        0,
        53.0,
        [
            (12.5, -3, S),
            (12.5, 8.4, T),
            (12.9, 8.6, T),
            (12.9, 9.1, R),
            (8.2, 11.0, S),
            (8.2, 14.0, T),
            (8.5, 14.2, T),
            (8.5, 14.7, G),
            *[(8.0 * np.cos(v), 14.7 + 6.0 * np.sin(v), G) for v in np.linspace(0, 1.57, 8)],
        ],
        22,
        **a,
    )
    for k in range(9):
        u = (k + 0.5) * np.pi / 9
        c = np.array([np.cos(u), np.sin(u)])
        e = np.array([-c[1], c[0]])
        p = np.array([0, 53.0]) + c * 12.42 - e * 2
        Wall(f, p, p + e * 4).arch(2, 1.5, 2.6, 5.8, DARK, T, 0.3)
    # Dome: round drum, two rows of arches, a tall ringed egg and a green lantern
    x, y = -0.6, 43.0
    f.box(x - 9.4, x + 9.4, y - 7.9, y + 7.9, 22, 28.5, S, T)
    E = [(8.3, 40.4), (8.45, 42), (8.3, 44), (7.85, 46), (7.1, 48), (6.05, 50), (4.7, 52), (3.2, 53.6), (1.9, 54.6)]
    f.turn(
        x,
        y,
        [
            (9.3, 28.5, S),
            (9.3, 30, T),
            (8.4, 30.2, S),
            (8.4, 36.2, T),
            (9.5, 36.7, T),
            (9.5, 37.4, D),
            (8.7, 37.5, S),
            (8.7, 39.6, T),
            (9.0, 39.8, T),
            (9.0, 40.4, D),
            *[(r, h, D) for r, h in E],
            (1.7, 54.8, T),
            (1.55, 58.2, T),
            (1.95, 58.4, G),
            (1.9, 59.4, G),
            (1.35, 61.0, G),
            (0.5, 62.2, G),
            (0, 62.5, G),
        ],
        36,
    )
    for i in range(1, 8):
        r, h = E[i]
        f.turn(x, y, [(r + 0.02, h - 0.12, T), (r + 0.16, h, T), (r - 0.02, h + 0.14, T)], 36)
    tower_windows(f, x, y, 8.38, 31.2, 33.9, 1.5, DARK, T, 16, 0.3)
    tower_windows(f, x, y, 8.72, 37.9, 38.7, 0.6, DARK, T, 32, 0)
    tower_windows(f, x, y, 1.55, 55.3, 57.2, 0.4, DARK, T, 8, 0)
    f.cross(x, y, 62.3, 1.1, (0.12, 0.16, 0.14))
    # Front: gabled middle with the rose window under a great arch
    f.box(-7.2, 7.2, 0, 9.0, -3, 24.0, S)
    w = Wall(f, (-7.2, 0), (7.2, 0))
    c = 7.2
    w.pediment(c, 7.2, 24.0, 6.0, 0.05, S, T, 0.6)
    f.roof(-7.2, 7.2, 0.3, 9.0, 24.0, 6.0, R, S, 0.1)
    w.block(0, 14.4, 19.7, 20.4, 0.4, T)
    w.block(0, 14.4, 23.4, 24, 0.4, T)
    for i, h in enumerate((21, 22.2, 23.4, 22.2, 21)):
        w.arch(c + (i - 2) * 2.1, 1.3, 20.6, h + 1.6, S * 0.6, T, 0.25)
    w.arch(c, 9.6, 0, 13.2, S * 0.8, T, 0.9)
    w.arch(c, 8.2, 10.0, 13.2, S * 0.7, T, 0.5, 0.1)
    w.rose(c, 14.2, 2.5, 0.2, T)
    for a in (-2.4, 0, 2.4):
        w.arch(c + a, 1.5, 8.2, 10.2, DARK, T, 0.3, 0.15)
    w.block(c - 5, c + 5, 7.2, 7.7, 0.9, T)
    w.block(c - 4.6, c + 4.6, 0, 7.2, 0.55, S)
    [w.arch(c + a, 2.6, 0, 4.2, (0.05, 0.09, 0.06), T, 0.45, 0.55) for a in (-1.9, 1.9)]
    f.box(-7.0, 7.0, -4.2, 0, -3, 0.5, T)
    f.box(-6.4, 6.4, -2.8, 0, -3, 1.0, T)
    f.statue(0, 1.2, 30.0, 1.4, T)
    f.cross(0, 1.2, 33.4, 0.7, T)
    for s in (-1, 1):
        x, y = s * 9.6, 4.7
        f.square(
            x,
            y,
            [
                (4.5, -3, S),
                (4.5, 4.5, T),
                (4.15, 5.4, S),
                (4.15, 26.2, T),
                (4.6, 26.5, T),
                (4.6, 27.3, S),
                (3.95, 27.4, S),
                (3.95, 34.4, T),
                (4.7, 34.9, T),
                (4.7, 35.8, S),
                (3.7, 35.9, S),
                (3.7, 38.0, T),
                (4.0, 38.1, T),
                (4.0, 38.6, D),
                (0, 38.7, D),
            ],
        )
        for i in range(4):
            a = i * np.pi / 2 - np.pi / 2
            q = np.array([np.cos(a), np.sin(a)])
            e = np.array([-q[1], q[0]])
            p = np.array([x, y]) + q * 4.15 - e * 4.15
            W = Wall(f, p, p + e * 8.3)
            for b in (2.95, 5.35):
                W.arch(b, 1.25, 9.4, 20.2, DARK, T, 0.3)
            W.disc(4.15, 23.9, 1.05, 0.08, DARK)
            W.ring(4.15, 23.9, 1.05, 1.4, 0.25, T, 0, 2 * np.pi, 16)
            [W.block(b - 0.5, b + 0.5, 5.4, 26.2, 0.35, T) for b in (0.5, 7.8)]
            W = Wall(f, (p := np.array([x, y]) + q * 3.95 - e * 3.95), p + e * 7.9)
            W.arch(3.95, 3.0, 28.0, 30.6, DARK, T, 0.55)
            [W.block(b - 0.45, b + 0.45, 27.4, 34.4, 0.25, T) for b in (0.45, 7.45)]
            W = Wall(f, (p := np.array([x, y]) + q * 3.7 - e * 3.7), p + e * 7.4)
            [W.rect(b - 0.35, b + 0.35, 36.4, 37.5, 0.05, DARK) for b in (2.1, 3.7, 5.3)]
            f.turn(x + (q + e)[0] * 3.5, y + (q + e)[1] * 3.5, [(0.55, 38.6, T), (0.55, 40.0, D), (0, 41.4, D)], 8)
        w = Wall(f, (x - 4.5, 0.2), (x + 4.5, 0.2))
        w.arch(4.5, 2.8, 0, 3.6, (0.05, 0.09, 0.06), T, 0.5)
        w.pediment(4.5, 2.7, 5.6, 2.6, 0.4, S, T, 0.35)
        f.turn(
            x,
            y,
            [
                (3.35, 38.6, D),
                (3.5, 40.2, D),
                (3.25, 42, D),
                (2.6, 43.8, D),
                (1.7, 45.2, D),
                (1.0, 45.9, T),
                (0.85, 47.6, T),
                (1.1, 47.8, D),
                (0.9, 48.9, D),
                (0.35, 50.0, D),
                (0, 50.4, D),
            ],
            20,
        )
        for r, h in ((3.5, 40.2), (3.36, 41.4), (2.95, 42.9), (2.25, 44.4)):
            f.turn(x, y, [(r, h - 0.12, T), (r + 0.14, h, T), (r - 0.05, h + 0.12, T)], 20)


def san_francisco(m, z):
    RED = A3((0.235, 0.045, 0.035))
    W_ = A3((0.60, 0.565, 0.47))
    T = A3((0.68, 0.64, 0.54))
    TILE = (0.33, 0.155, 0.085)
    L = (0.13, 0.135, 0.14)
    ST = A3((0.42, 0.37, 0.29))
    f = Frame(m, z, (-3776.0, -3004.5), (0.989, 0.149))
    # Walls 1.5 m thick, few and small windows; low tiled roof
    f.box(-15.0, 15.0, 0.0, 62.0, -3, 9.6, RED)
    f.roof(-15.0, 15.0, 0, 62.0, 9.6, 6.2, TILE, RED, 0.8)
    for s in (-1, 1):
        w = Wall(f, (15.0, 0), (15.0, 62.0)) if s > 0 else Wall(f, (-15.0, 62.0), (-15.0, 0))
        w.block(-0.1, 62.1, -3, 1.2, 0.35, RED * 0.8)
        w.block(-0.2, 62.2, 9.0, 9.6, 0.35, W_)
        for k in range(8):
            a = 5 + k * 7.4
            w.block(a - 1.0, a - 0.1, -3, 7.2, 0.9, RED)
            w.rect(a + 2.6, a + 3.7, 5.6, 7.4, 0.06, DARK)
            w.rect(a + 2.4, a + 3.9, 5.4, 5.6, 0.12, W_)
    w = Wall(f, (-15.0, 0), (15.0, 0))
    w.rect(8.7, 30, -3, 9.6, 0.05, ST)
    w.pediment(15, 15, 9.6, 6.2, 0.06, ST, W_, 0.4)
    w.arch(18.5, 3.2, 0, 3.8, DOOR, W_, 0.6, 0.06)
    w.arch(18.5, 1.6, 7.4, 8.8, DARK, W_, 0.35, 0.06)
    w.block(14.2, 22.8, 5.9, 6.4, 0.4, W_)
    [w.block(a - 0.4, a + 0.4, 0, 9.2, 0.35, W_) for a in (14.8, 16.0, 21.0, 22.2, 29.4)]
    x, y = -10.9, 4.0
    f.square(
        x,
        y,
        [
            (4.6, -3, RED),
            (4.6, 14.6, W_),
            (5.0, 14.8, T),
            (5.0, 15.6, W_),
            (4.2, 15.7, W_),
            (4.2, 23.6, T),
            (4.9, 24.0, T),
            (4.9, 24.8, W_),
            (4.0, 24.9, W_),
            (4.0, 25.8, W_),
            (0, 25.9, W_),
        ],
    )
    tower_windows(f, x, y, 4.2, 16.8, 20.6, 1.9, DARK, T, 4, 0.4)
    for i in range(4):
        u = i * np.pi / 2 + np.pi / 4
        for d in (-0.12, 0.12):
            f.turn(x + np.cos(u + d) * 5.6, y + np.sin(u + d) * 5.6, [(0.38, 15.7, T), (0.32, 23.6, T)], 8)
    k = np.pi / 8
    o = 1 / np.cos(k)
    f.turn(
        x,
        y,
        [
            (3.5 * o, 25.8, W_),
            (3.5 * o, 30.6, T),
            (4.1 * o, 31.0, L),
            (3.2 * o, 32.4, L),
            (2.2 * o, 33.4, L),
            (2.0, 33.5, L),
            (0, 33.6, L),
        ],
        8,
        k,
    )
    for i in range(4):  # clock faces
        a = i * np.pi / 2 - np.pi / 2
        q = np.array([np.cos(a), np.sin(a)])
        e = np.array([-q[1], q[0]])
        p = np.array([x, y]) + q * 3.55 - e * 2
        W = Wall(f, p, p + e * 4)
        W.disc(2, 28.2, 1.5, 0.12, (0.03, 0.03, 0.035), 24)
        W.ring(2, 28.2, 1.5, 1.75, 0.25, T, 0, 2 * np.pi, 24)
        for j in range(12):
            t = j * np.pi / 6
            m.bar(
                W.at(2 + np.cos(t) * 1.1, 0.18, 28.2 + np.sin(t) * 1.1),
                W.at(2 + np.cos(t) * 1.38, 0.18, 28.2 + np.sin(t) * 1.38),
                0.13,
                T,
            )
        m.bar(W.at(2, 0.2, 28.2), W.at(2.5, 0.2, 28.95), 0.13, T)
        m.bar(W.at(2, 0.2, 28.2), W.at(1.1, 0.2, 28.6), 0.1, T)
    for i in range(8):
        u = i * np.pi / 4 + k
        f.turn(x + np.cos(u) * 1.55, y + np.sin(u) * 1.55, [(0.22, 33.5, W_), (0.2, 36.8, W_)], 6)
    f.turn(
        x,
        y,
        [
            (0.8, 33.5, DARK),
            (0.8, 36.8, W_),
            (2.1, 36.8, L),
            (2.1, 37.2, L),
            (1.2, 37.9, L),
            (0.95, 38, L),
            (0.85, 39.4, L),
            (1.05, 39.6, L),
            (0.6, 40.4, L),
            (0.1, 45.2, L),
            (0, 45.3, L),
        ],
        12,
    )
    f.cross(x, y, 45, 0.5)
    x, y = 0, 49.0
    f.box(-3.2, 3.2, y - 3.2, y + 3.2, 11, 17.2, L)
    [
        f.turn(
            x + np.cos(i * np.pi / 4) * 2.1, y + np.sin(i * np.pi / 4) * 2.1, [(0.25, 17.2, W_), (0.25, 20.8, W_)], 6
        )
        for i in range(8)
    ]
    f.turn(
        x,
        y,
        [
            (1.2, 17.2, DARK),
            (1.2, 20.8, W_),
            (2.7, 20.8, W_),
            (2.7, 21.4, W_),
            *[(2.4 * np.cos(v), 21.4 + 2.3 * np.sin(v), L) for v in np.linspace(0, 1.57, 7)],
        ],
        16,
    )
    f.cross(x, y, 23.6, 0.6)


def santo_domingo(m, z):
    S = A3((0.45, 0.345, 0.20))
    T = A3((0.53, 0.42, 0.255))
    B = A3((0.40, 0.32, 0.22))
    L = (0.27, 0.19, 0.13)
    f = Frame(m, z, (-4011.9, -2176.75), (-0.129, 0.992))
    out = [
        [-3995.2, -2174.6],
        [-4003.6, -2112.0],
        [-4014.1, -2112.3],
        [-4016.2, -2095.9],
        [-4025.2, -2097.1],
        [-4032.5, -2096.0],
        [-4030.1, -2114.4],
        [-4036.9, -2115.2],
        [-4028.6, -2178.9],
    ]
    f.body(out, 12.5, S, T, L, None, 8.0, (1.6, 6.0, 3.6), front=False)
    f.box(-6.5, 6.5, 9, 64, 12.4, 15.4, S)
    f.roof(-6.5, 6.5, 9, 64, 15.4, 3.2, L, S)
    w = Wall(f, (-16.8, 0), (16.8, 0))
    c = 16.8
    w.rect(0, 33.6, -3, 15.5, 0.02, S)
    w.block(0, 33.6, -3, 1.6, 0.45, S * 0.8)
    f.box(-16.8, 16.8, 0, 9.0, 12, 15.5, S)
    for a in (0.9, 2.6, 9.4, 11.2, 22.4, 24.2, 31.0, 32.7):
        w.block(a - 0.55, a + 0.55, 1.6, 7.4, 0.5, T)
        w.block(a - 0.5, a + 0.5, 8.6, 14.2, 0.4, T)
    w.block(-0.2, 33.8, 7.4, 8.4, 0.75, T)
    w.block(-0.3, 33.9, 14.2, 15.5, 0.9, T)
    w.pediment(c, 5.2, 15.5, 3.4, 0.5, S, T, 0.5)
    w.arch(c, 3.2, 0, 4.4, DOOR, T, 0.6)
    for a in (6.0, 27.6):
        w.arch(a, 2.3, 0, 3.4, DOOR, T, 0.5)
        w.disc(a, 11.4, 1.1, 0.08, DARK)
        w.ring(a, 11.4, 1.1, 1.5, 0.25, T, 0, 2 * np.pi, 16)
    w.rect(c - 1.1, c + 1.1, 9.4, 12.6, 0.08, DARK)
    w.block(c - 1.5, c + 1.5, 12.7, 13.1, 0.4, T)
    for x in (-11.8, 11.8):
        y = 5.0
        f.square(x, y, [(4.9, 15.5, S), (4.9, 16.6, T), (4.2, 16.7, B)])
        k = np.pi / 8
        o = 1 / np.cos(k)
        f.turn(
            x,
            y,
            [
                (4.2 * o, 16.6, B),
                (4.2 * o, 24.2, T),
                (4.8 * o, 24.7, T),
                (4.8 * o, 25.3, L),
                (3.1 * o, 28.2, L),
                (2.0, 29.0, T),
                (1.9, 30.6, T),
                (2.4, 30.8, L),
                (1.2, 32.2, L),
                (0.6, 33.0, L),
                (0, 33.4, L),
            ],
            8,
            k,
        )
        tower_windows(f, x, y, 4.2, 18.2, 21.4, 1.5, DARK, T, 8, 0.3)
        f.cross(x, y, 33.2, 0.9)


def lourdes(m, z):
    S = A3((0.49, 0.385, 0.22))
    T = A3((0.57, 0.46, 0.285))
    D = A3((0.38, 0.315, 0.215))
    R = (0.33, 0.28, 0.22)
    f = Frame(m, z, (-7305.9, -2520.3), (-0.049, 0.9988))
    out = [
        [-7352.2, -2486.7],
        [-7350.7, -2509.8],
        [-7314.5, -2507.6],
        [-7314.0, -2520.7],
        [-7297.7, -2519.9],
        [-7298.0, -2514.2],
        [-7282.0, -2513.2],
        [-7282.5, -2504.5],
        [-7287.1, -2504.8],
        [-7283.2, -2499.8],
        [-7281.8, -2491.3],
        [-7283.7, -2486.3],
        [-7289.9, -2481.8],
        [-7283.8, -2481.2],
        [-7284.5, -2472.1],
        [-7302.2, -2473.4],
        [-7302.5, -2469.5],
        [-7305.6, -2466.9],
        [-7311.2, -2465.9],
        [-7314.5, -2470.3],
        [-7316.6, -2470.3],
        [-7315.9, -2484.2],
    ]
    f.body(out, 12.0, S, T, R, None, 6.0, (1.6, 4.5, 4.0), front=False)
    f.box(-46, -6, 16.5, 29.5, 11.9, 16.5, S)
    f.roof(-46, -6, 16.5, 29.5, 16.5, 2.6, R, S, across=True)
    f.box(-8.1, 8.1, 0, 16.0, -3, 23.5, S, T)
    w = Wall(f, (-8.1, 0), (8.1, 0))
    c = 8.1
    w.arch(c, 9.4, 0, 14.6, S * 0.72, T, 0.9)
    w.arch(c, 7.0, 6.8, 14.4, (0.07, 0.06, 0.05), T, 0.4, 0.15)
    w.rect(c - 4, c + 4, 0, 4.6, 0.2, (0.16, 0.27, 0.33))
    w.block(c - 4.6, c + 4.6, 4.8, 5.6, 0.6, T)
    for a in (1.2, 15.0):
        w.block(a - 1.1, a + 1.1, -3, 23.5, 0.7, S)
        w.block(a - 0.6, a + 0.6, 9, 21, 0.95, T)
    w.block(-0.3, 16.5, 22.4, 23.5, 0.9, T)
    f.cross(0, -0.9, 19.6, 0.7, T)
    [f.turn(k * 7.1, 0.9, [(1.2, 23.5, T), (1.2, 25.6, T), (0, 27, T)], 10) for k in (-1, 1)]
    x, y = 4.3, 26.6
    f.box(x - 10, x + 10, y - 10, y + 10, 11.9, 22.0, S, T)
    f.turn(
        x,
        y,
        [
            (9.7, 22, S),
            (9.7, 25.0, T),
            (10.0, 25.2, T),
            (10.0, 25.8, S),
            (9.3, 25.9, S),
            (9.3, 29.6, T),
            (9.6, 29.8, T),
            (9.6, 30.3, D),
            *[(9.2 * np.cos(v), 30.3 + 11.2 * np.sin(v), D) for v in np.linspace(0, 1.4, 12)],
            (1.5, 41.4, T),
            (1.4, 43.6, T),
            (1.8, 43.8, D),
            (0.6, 45, D),
            (0, 45.4, D),
        ],
        36,
    )
    tower_windows(f, x, y, 9.25, 26.4, 28.4, 1.7, DARK, T, 16, 0.25)
    f.cross(x, y, 45.2, 1.0)
    for i in range(16):
        u = (i + 0.5) * np.pi / 8
        f.statue(x + np.cos(u) * 9.75, y + np.sin(u) * 9.75, 25.8, 1.35, T)  # the prophets round the dome
    x, y = 19.3, 12.3
    f.square(x, y, [(3.1, -3, S), (3.1, 18.0, T), (2.7, 18.6, S)])
    f.turn(
        x,
        y,
        [
            (2.75, 18, S),
            (2.6, 33.0, T),
            (3.1, 33.4, T),
            (3.1, 34.0, S),
            (2.4, 34.1, S),
            (2.4, 38.4, T),
            (2.75, 38.7, T),
            (2.75, 39.1, D),
            (2.1, 41.6, D),
            (1.2, 44.6, D),
            (0.8, 45.2, T),
            (0.8, 46.2, D),
            (0, 47.2, D),
        ],
        14,
    )
    tower_windows(f, x, y, 2.6, 27.0, 31.0, 0.75, DARK, T, 8, 0)
    tower_windows(f, x, y, 2.38, 34.7, 37.0, 0.8, DARK, T, 8, 0)


def virgin(m, x, y, z):
    """The Virgin of the Immaculate Conception: 14 m of cast iron on a round 8.3 m base, with the terraces in front. She faces about south, by the photos."""
    W = A3((0.88, 0.88, 0.86))
    N = A3((0.74, 0.73, 0.70))
    P = A3((0.33, 0.31, 0.275))
    G = (0.06, 0.11, 0.03)
    f = Frame(m, z, (x, y), (np.sin(np.radians(8)), np.cos(np.radians(8))))
    # Base
    f.turn(
        0,
        0,
        [
            (4.7, -12, N),
            (4.7, 0.4, N),
            (4.25, 0.6, W),
            (3.75, 5.3, W),
            (4.35, 5.7, W),
            (4.45, 6.3, W),
            (4.2, 6.4, W),
            (3.7, 6.5, W),
            (3.2, 6.7, W),
            (3.1, 7.3, W),
            (2.7, 8.1, W),
            (2.3, 8.5, W),
            (0, 8.55, W),
        ],
        40,
    )
    for h in (1.7, 2.9, 4.1):
        f.turn(0, 0, [(4.25 - (h - 0.6) * 0.106 + 0.03, h, N), (4.25 - (h - 0.5) * 0.106 + 0.03, h + 0.07, N)], 40)
    w = Wall(f, (-2, -4.12), (2, -4.12))
    w.arch(2, 1.7, 0, 2.7, (0.16, 0.09, 0.02), W, 0.4, 0.0)
    [w.block(2 + a - 0.05, 2 + a + 0.05, 0, 2.7, 0.2, DARK, 0.05) for a in (-0.4, 0, 0.4)]
    # Robe and cloak: rings with folds. (height above the base, half width, half depth, shift to the front, depth of the folds)
    Q = [
        (0, 1.75, 1.55, -0.05, 0.16),
        (0.5, 1.72, 1.5, -0.05, 0.17),
        (1.6, 1.6, 1.32, 0, 0.17),
        (3, 1.5, 1.18, 0.03, 0.16),
        (4.5, 1.45, 1.1, 0.05, 0.14),
        (6, 1.42, 1.02, 0.05, 0.11),
        (7.2, 1.4, 0.98, 0.03, 0.08),
        (8.1, 1.28, 0.92, 0, 0.05),
        (9, 1.42, 0.95, -0.02, 0.05),
        (9.9, 1.5, 0.92, 0, 0.05),
        (10.6, 1.42, 0.82, 0.03, 0.04),
        (11.2, 1.0, 0.62, 0.05, 0.02),
        (11.6, 0.52, 0.46, 0.04, 0),
        (11.9, 0.40, 0.42, 0, 0),
    ]
    H = np.linspace(0, 11.9, 40)
    V = np.array([[np.interp(h, [q[0] for q in Q], [q[j] for q in Q]) for j in range(1, 5)] for h in H])
    n = 56
    t = np.linspace(0, 2 * np.pi, n + 1)

    def ring(i):
        a, b, s, k = V[i]
        h = H[i]
        front = np.clip(-np.sin(t), 0, 1)
        d = 1 + k * (np.sin(t * 11 + 0.5 * np.sin(h * 0.7)) * 0.6 + np.sin(t * 19 + h * 0.25) * 0.35)
        sway = 0.16 * np.sin(h / 11.9 * np.pi)
        cl = np.where(h > 1.0, 0.10 * np.exp(-(((np.abs(np.cos(t)) - 0.82) / 0.12) ** 2)) * (np.sin(t) < 0.2), 0)
        d = d * (1 + cl) - front * 0.06 * (h > 8)
        return [(sway + np.cos(u) * a * e, s + np.sin(u) * b * e, 8.5 + h) for u, e in zip(t, d)]

    R = [ring(i) for i in range(len(H))]
    for p, q in zip(R, R[1:]):
        for i in range(n):
            f.quad([p[i], p[i + 1], q[i + 1], q[i]], W)
    f.turn(0.15, -0.0, [(1.34, 16.45, N), (1.40, 16.6, W), (1.34, 16.8, W)], 24)  # the cord at the waist

    # Head with a veil; the face looks a little to her right
    def ball(cx, cy, cz, a, b, c, col, k=14):
        e = np.linspace(-np.pi / 2, np.pi / 2, k // 2 + 1)
        u = np.linspace(0, 2 * np.pi, k + 1)
        g = lambda i, j: (
            cx + np.cos(e[i]) * np.cos(u[j]) * a,
            cy + np.cos(e[i]) * np.sin(u[j]) * b,
            cz + np.sin(e[i]) * c,
        )
        for i in range(k // 2):
            for j in range(k):
                f.quad([g(i, j), g(i, j + 1), g(i + 1, j + 1), g(i + 1, j)], col)

    ball(0.0, -0.10, 21.15, 0.56, 0.62, 0.86, W)
    ball(0.08, 0.16, 21.2, 0.70, 0.68, 0.98, W)
    ball(0.14, 0.42, 20.1, 0.86, 0.55, 1.1, W)
    ball(-0.10, -0.66, 21.0, 0.09, 0.14, 0.20, W, 8)
    E = A3((0.42, 0.41, 0.39))
    [ball(c, -0.60, 21.24, 0.12, 0.09, 0.06, E, 8) for c in (-0.30, 0.12)]
    ball(-0.10, -0.63, 20.68, 0.17, 0.09, 0.05, E, 8)
    [ball(c, -0.56, 21.42, 0.17, 0.14, 0.05, W, 8) for c in (-0.31, 0.13)]  # eyes, mouth and brows

    # Arms: open, a wide sleeve and an open hand each
    def limb(pts, rad, col=W, k=10):
        pts = np.array(pts, float)
        for p, q, r0, r1 in zip(pts, pts[1:], rad, rad[1:]):
            d = (q - p) / np.linalg.norm(q - p)
            a = np.cross(d, (0, 0, 1))
            a /= np.linalg.norm(a) + 1e-9
            b = np.cross(a, d)
            u = np.linspace(0, 2 * np.pi, k + 1)
            c = [a * np.cos(v) + b * np.sin(v) for v in u]
            for i in range(k):
                f.quad([p + c[i] * r0, q + c[i] * r1, q + c[i + 1] * r1, p + c[i + 1] * r0], col)

    limb([(-1.05, 0, 19.3), (-2.0, -0.55, 18.75), (-2.75, -1.05, 18.95), (-3.25, -1.4, 19.1)], [0.62, 0.55, 0.40, 0.24])
    limb([(-3.2, -1.35, 19.1), (-3.75, -1.7, 19.2), (-4.25, -1.95, 19.15)], [0.2, 0.22, 0.08])
    limb([(1.25, 0, 19.2), (1.75, -0.45, 17.7), (1.85, -1.15, 16.75), (1.85, -1.5, 16.45)], [0.62, 0.60, 0.46, 0.26])
    limb([(1.85, -1.45, 16.5), (1.95, -1.95, 16.1), (2.0, -2.3, 15.7)], [0.2, 0.22, 0.08])
    for s, X in (
        (-1, [(-1.1, 0.1, 19.5), (-2.3, -0.45, 18.8), (-2.75, -0.8, 18.7)]),
        (1, [(1.35, 0.1, 19.2), (1.95, -0.3, 17.6), (2.05, -0.9, 16.6)]),
    ):  # cloth hanging from the sleeves
        lo = [
            (X[0][0] - s * -0.2, 0.35, 12.8),
            (X[1][0] * 0.86, -0.05, 12.9 if s < 0 else 12.0),
            (X[2][0] * 0.88, -0.45, 15.4 if s < 0 else 13.4),
        ]
        for i in (0, 1):
            f.quad([X[i], X[i + 1], lo[i + 1], lo[i]], W)
            f.quad([lo[i], lo[i + 1], X[i + 1], X[i]], W)
    for a, c in ((-0.5, -1.5), (0.55, -1.42)):
        ball(a, c, 8.65, 0.28, 0.55, 0.22, W, 8)
    # Terraces: steps going down in a fan in front of the base, with planters, a white balustrade on both sides and a railing
    A0, A1 = np.radians(-162), np.radians(-42)
    st = 12
    for i in range(st):
        r0, r1 = 4.4 + i * 1.05, 4.4 + (i + 1) * 1.05
        h = 0.35 - i * 0.42
        t = np.linspace(A0, A1, 25)
        for u, v in zip(t, t[1:]):
            p = lambda r, a, h: (np.cos(a) * r, np.sin(a) * r, h)
            f.quad([p(r0, u, h), p(r1, u, h), p(r1, v, h), p(r0, v, h)], P * (1.0 if i % 2 else 1.12))
            f.quad(
                [
                    p(r1, u, -14 if i == st - 1 else h - 0.42),
                    p(r1, v, -14 if i == st - 1 else h - 0.42),
                    p(r1, v, h),
                    p(r1, u, h),
                ],
                P * 0.8,
            )
    E = 4.4 + st * 1.05
    hb = 0.35 - (st - 1) * 0.42
    t = np.linspace(np.radians(-215), np.radians(-20), 40)
    for u, v in zip(t, t[1:]):  # lower walk
        p = lambda r, a, h: (np.cos(a) * r, np.sin(a) * r, h)
        f.quad(
            [p(E - 0.1, u, hb - 0.05), p(E + 3.2, u, hb - 0.05), p(E + 3.2, v, hb - 0.05), p(E - 0.1, v, hb - 0.05)],
            P * 1.05,
        )
        f.quad([p(E + 3.2, u, -16), p(E + 3.2, v, -16), p(E + 3.2, v, hb + 0.1), p(E + 3.2, u, hb + 0.1)], P * 0.75)
        f.m.bar((*f.P(*p(E + 3.1, u, 0)[:2]), z + hb + 1.05), (*f.P(*p(E + 3.1, v, 0)[:2]), z + hb + 1.05), 0.07, IRON)
        f.m.bar((*f.P(*p(E + 3.1, u, 0)[:2]), z + hb), (*f.P(*p(E + 3.1, u, 0)[:2]), z + hb + 1.05), 0.06, IRON)
    for a in (A0, A1):
        c = np.array([np.cos(a), np.sin(a)])
        k = 9
        for i in range(k):
            r0, r1 = 4.4 + (E - 4.4) * i / k, 4.4 + (E - 4.4) * (i + 1) / k
            g = lambda r: 0.35 - (r - 4.4) / 1.05 * 0.42
            q = lambda r, h: (*f.P(*(c * r)), z + g(r) + h)
            f.m.bar(q(r0, 1.25), q(r1, 1.25), 0.32, W)
            f.m.bar(q(r0, 0.35), q(r1, 0.35), 0.25, W)
            for j in range(3):
                r = r0 + (j + 0.5) * (r1 - r0) / 3
                f.m.bar(q(r, 0.2), q(r, 1.2), 0.2, W)
            if i in (0, 4):
                f.m.bar(q(r0, -0.6), q(r0, 1.7), 0.75, W)
        f.m.bar(q(E, -0.6), q(E, 1.8), 0.95, W)
    for a0, a1, r in ((-150, -118, 8.6), (-86, -54, 8.6), (-140, -112, 14.0), (-92, -62, 14.0)):
        t = np.radians(np.linspace(a0, a1, 7))
        h = 0.35 - (r - 4.4) / 1.05 * 0.42
        for u in t:
            ball(np.cos(u) * r, np.sin(u) * r, h + 0.5, 0.75, 0.75, 0.55, G, 8)
    for a in (-172, -32):
        u = np.radians(a)
        X, Y = np.cos(u) * (E + 1.6), np.sin(u) * (E + 1.6)
        f.turn(X, Y, [(0.12, hb, W), (0.07, hb + 13, W), (0, hb + 13.1, W)], 8)


def build(m, zat):
    for g, x, y in (
        (cathedral, -4100, -2355),
        (sacramentinos, -3858, -3872),
        (san_francisco, -3780, -3004),
        (santo_domingo, -4012, -2180),
        (lourdes, -7306, -2524),
    ):
        g(m, zat(x, y) + 0.1)
