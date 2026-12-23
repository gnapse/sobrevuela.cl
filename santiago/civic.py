"""Palacio de Bellas Artes, modelled by hand from photos: the Museo Nacional de Bellas Artes in the east wing and the Museo de Arte Contemporáneo in the west wing.
The plan follows the mapped outline. Heights are measured from photos against the mapped width of the front, and can be off by a metre or two.
Terraza Neptuno, the entrance to Cerro Santa Lucia from the Alameda, has its own part at the end: the pavilion and the terrace wall are mapped, the stairs and the fountain are placed by eye."""

import numpy as np
from churches import Frame, Wall, A3, DARK, DOOR, IRON

IDS = {
    '2f71cee1-b3f8-4a37-aa73-b4c285f82071',
    '48b74af8-9ce8-4d9f-86d8-7a94d520a01c',
    'c8f0ab42-f513-4678-8e8f-1aacd8282cb6',
}
O = (-3368.0, -2098.45)
IN = (-0.967, 0.253)  # middle of the front, which faces east, and the direction into the building
_l = np.array(IN) / np.hypot(*IN)
_r = np.array([_l[1], -_l[0]])
TOPS = [
    (*(np.array(O) + _r * x + _l * y), r, h)
    for x, y, r, h in (
        (0, 20, 18, 20),
        (-20, 20, 20, 18),
        (20, 20, 20, 18),
        (0, 5, 9, 28),
        (0, 50, 12, 15),
        (-9, 72, 14, 18),
        (9, 72, 14, 18),
        (-9, 96, 14, 18),
        (9, 96, 14, 18),
    )
]


def rings(f, R, cols):
    """Bands between outlines with the same number of points: each is (points, height)."""
    for (a, h0), (b, h1), c in zip(R, R[1:], cols):
        for i in range(len(a)):
            j = (i + 1) % len(a)
            f.quad([(*a[i], h0), (*a[j], h0), (*b[j], h1), (*b[i], h1)], c)


def cut(x, y0, y1, c):
    return [
        (-x + c, y0),
        (x - c, y0),
        (x, y0 + c),
        (x, y1 - c),
        (x - c, y1),
        (-x + c, y1),
        (-x, y1 - c),
        (-x, y0 + c),
    ]  # rectangle with its corners cut


def lid(f, p, h, col):
    for i in range(1, len(p) - 1):
        f.quad([(*p[0], h), (*p[i], h), (*p[i + 1], h), (*p[i + 1], h)], col)


def bellas_artes(m, z):
    S = A3((0.43, 0.375, 0.28))
    T = A3((0.52, 0.46, 0.355))
    L = A3((0.20, 0.205, 0.235))
    G = (0.115, 0.13, 0.15)
    R = (0.40, 0.29, 0.17)
    Y = A3((0.42, 0.33, 0.19))
    B = (0.10, 0.15, 0.125)
    H = 14.6
    f = Frame(m, z, O, IN)
    # East wing: eight walls with a plinth, pilasters, windows on the main floor, a frieze with medallions, a cornice and a balustrade
    out = cut(33.3, -0.5, 40.6, 5.6)
    for i, p in enumerate(out):
        q = out[(i + 1) % 8]
        w = Wall(f, p, q)
        n = w.L
        w.rect(0, n, -3, H, 0, S)
        w.block(-0.1, n + 0.1, -3, 1.7, 0.4, S * 0.88)
        w.block(-0.1, n + 0.1, 1.7, 2.1, 0.55, T)
        w.block(-0.1, n + 0.1, 7.9, 8.2, 0.15, T)
        w.block(-0.2, n + 0.2, 12.9, 13.4, 0.35, T)
        w.block(-0.4, n + 0.4, 13.9, H, 1.0, T)
        w.block(-0.2, n + 0.2, 13.4, 13.9, 0.55, S)
        k = max(2, int(n / 4.6))
        for j in range(k + 1):
            a = 0.3 + (n - 0.6) * j / k
            w.block(a - 0.45, a + 0.45, H, H + 2.0, 0.1, S, -0.7)
        w.block(0, n, H, H + 0.35, 0, T, -0.5)
        w.block(0, n, H + 1.6, H + 1.95, 0.05, T, -0.55)
        for j in range(int(n / 0.75)):
            a = (j + 0.5) * n / int(n / 0.75)
            w.block(a - 0.13, a + 0.13, H + 0.35, H + 1.6, -0.1, T, -0.4)
        if i % 2:  # cut corners: a tall window with a balcony
            c = n / 2
            w.arch(c, 2.8, 2.4, 5.6, DARK, T, 0.45)
            w.block(c - 2.2, c + 2.2, 7.7, 8.1, 1.1, T)
            w.block(c - 2.1, c + 2.1, 8.1, 9.1, 1.0, IRON, 0.9)
            w.arch(c, 2.8, 8.2, 11.1, DARK, T, 0.45)
            for a in (1.0, 2.0, n - 2.0, n - 1.0):
                w.block(a - 0.35, a + 0.35, 2.1, 12.9, 0.35, T)
            continue
        a0 = n / 2
        half = (
            [(a0 + s * x) for s in (-1, 1) for x in (10.8, 15.1, 19.4)]
            if i == 0
            else [n * (j + 0.5) / r for r in [int((n - 3) / 4.4)] for j in range(r)]
        )
        if i == 4:
            half = [a for a in half if abs(a - a0) > 11]
        for a in half:
            w.arch(a, 2.0, 3.2, 6.3, DARK, T, 0.35)
            w.block(a - 1.3, a + 1.3, 2.5, 3.1, 0.3, T)
            w.block(a - 0.8, a + 0.8, 0.4, 1.2, 0.45, DARK, 0.3)
            w.ring(a, 10.6, 0.75, 1.05, 0.25, T, 0, 2 * np.pi, 12)
            w.disc(a, 10.6, 0.6, 0.12, Y * 0.9, 10)
        for u, v in (
            ((min(half), a0 - min(abs(a - a0) for a in half)), (a0 + min(abs(a - a0) for a in half), max(half)))
            if i in (0, 4)
            else ((min(half), max(half)),)
        ):
            for h in (9.0, 12.1):
                w.block(u - 1.7, v + 1.7, h - 0.12, h + 0.12, 0.2, T)
            for a in (u - 1.7, v + 1.7):
                w.block(a - 0.12, a + 0.12, 9.0, 12.1, 0.2, T)
            if i in (0, 4):
                for a in ((u + v) / 2 - 2.15, (u + v) / 2 + 2.15):
                    w.block(a - 0.75, a + 0.75, 10.25, 10.95, 0.2, T)
        for a in (0.7, 2.0, n - 2.0, n - 0.7):
            w.block(a - 0.4, a + 0.4, 2.1, 12.9, 0.35, T)
    lid(f, cut(33.2, -0.4, 40.5, 5.6), H, (0.30, 0.28, 0.25))
    for s in (-1, 1):  # copper roofs behind the balustrade
        a, b = sorted((s * 8, s * 23.5))
        f.quad([(a, 1.2, H + 0.5), (b, 1.2, H + 0.5), (b, 6.5, H + 2.2), (a, 6.5, H + 2.2)], R)
        f.quad([(b, 6.5, H), (a, 6.5, H), (a, 6.5, H + 2.2), (b, 6.5, H + 2.2)], S)
        q = [(s * 31.8, 10, H + 0.5), (s * 31.8, 31, H + 0.5), (s * 27.5, 31, H + 2.2), (s * 27.5, 10, H + 2.2)]
        f.quad(q if s > 0 else q[::-1], R)
    # Glass roof over the hall
    prof = [
        (23.5, 8.2, 35.6, 7.0, H),
        (23.5, 8.2, 35.6, 7.0, H + 1.6),
        (22.3, 9.4, 34.4, 6.8, H + 3.4),
        (20.0, 11.6, 32.2, 6.2, H + 4.9),
        (17.0, 14.4, 29.4, 5.0, H + 5.8),
        (14.5, 18.6, 25.2, 2.6, H + 6.3),
    ]
    C = [(cut(x, a, b, c), h) for x, a, b, c, h in prof]
    rings(f, C, [S, G, G, G, G])
    lid(f, C[-1][0], C[-1][1], (0.17, 0.18, 0.2))
    P = lambda p, h: (*f.P(*p), z + h + 0.05)
    for i in range(8):
        n = max(2, int(np.hypot(*np.subtract(C[1][0][i], C[1][0][(i + 1) % 8])) / 2.4))
        for j in range(n):
            g = [(np.array(c[i]) * (1 - j / n) + np.array(c[(i + 1) % 8]) * j / n, h) for c, h in C[1:]]
            for (a, h0), (b, h1) in zip(g, g[1:]):
                m.bar(P(a, h0), P(b, h1), 0.16, (0.30, 0.31, 0.32))
    # Corner pavilions
    for x in (-27.9, 27.9):
        for y in (5.4, 34.7):
            k = np.pi / 8
            o = 1 / np.cos(k)
            f.turn(
                x,
                y,
                [
                    (5.0 * o, H, S),
                    (5.0 * o, H + 2.2, T),
                    (5.3 * o, H + 2.3, T),
                    (5.3 * o, H + 2.7, L),
                    (4.8 * o, H + 3.6, L),
                    (4.2 * o, H + 4.9, L),
                    (3.3 * o, H + 6.0, L),
                    (2.3 * o, H + 6.7, T),
                    (2.5 * o, H + 6.8, T),
                    (2.5 * o, H + 7.3, Y),
                    (0.5, H + 8.0, Y),
                    (0.15, H + 9.6, Y),
                    (0, H + 9.7, Y),
                ],
                8,
                k,
            )
            for i in range(8):
                u = i * np.pi / 4 + k
                e = np.array([np.cos(u), np.sin(u)])
                q = [(5.35, 2.7), (4.9, 3.7), (4.3, 5.0), (3.4, 6.1), (2.4, 6.8)]
                for (r0, h0), (r1, h1) in zip(q, q[1:]):
                    m.bar(
                        P((x + e[0] * r0 * o, y + e[1] * r0 * o), H + h0),
                        P((x + e[0] * r1 * o, y + e[1] * r1 * o), H + h1),
                        0.32,
                        T,
                    )
                if i % 2 == 0:
                    v = u + k
                    e = np.array([np.cos(v), np.sin(v)])
                    f.turn(x + e[0] * 4.5, y + e[1] * 4.5, [(0.75, H + 3.4, T), (0.75, H + 4.6, T), (0, H + 4.9, T)], 8)
    # Entrance: steps, a great arch between pairs of columns, a bronze relief under a curved pediment
    for i in range(7):
        f.box(-9.5 + i * 0.35, 9.5 - i * 0.35, -8.2 + i * 0.55, -3.0, -1.0, 0.25 + i * 0.24, A3((0.42, 0.39, 0.34)))
    f.box(-7.7, 7.7, -3.4, 2, -3, H, S)
    w = Wall(f, (-7.7, -3.4), (7.7, -3.4))
    c = 7.7
    w.block(-0.1, 15.5, -3, 2.2, 0.5, S * 0.88)
    w.rect(c - 2.4, c + 2.4, 1.7, 2.3, 0.56, DOOR)
    w.arch(c, 4.5, 1.7, 8.7, (0.05, 0.06, 0.075), T, 1.35, 0.1)
    w.ring(c, 8.7, 2.45, 2.75, 0.55, Y, 0, np.pi, 14)
    w.block(c - 1.9, c + 1.9, 6.3, 6.9, 0.6, T)
    w.rect(c - 1.25, c + 1.25, 1.7, 5.7, 0.3, DOOR)
    w.pediment(c, 1.7, 6.9, 1.2, 0.35, T, T, 0.25)
    for a in (-1.7, 1.7):
        w.block(c + a - 0.3, c + a + 0.3, 1.7, 6.3, 0.5, T)
    for x in (-6.5, -4.7, 4.7, 6.5):
        f.box(x - 0.75, x + 0.75, -4.9, -3.4, 0, 2.8, S)
        f.turn(
            x,
            -4.15,
            [(0.68, 2.8, T), (0.56, 3.2, T), (0.5, 11.6, T), (0.72, 12.3, T), (0.72, 12.9, T), (0, 12.9, T)],
            12,
        )
    for s in (-1, 1):
        a, b = sorted((s * 3.7, s * 7.6))
        f.box(a, b, -5.1, -3.3, 12.9, H + 0.2, S, T)
    w.block(3.9, 11.5, 12.9, 13.9, 0.35, T)
    w.block(-0.3, 15.7, 13.9, H + 0.3, 1.1, T)
    w.block(-0.1, 4.2, H + 0.3, H + 0.6, 1.9, T)
    w.block(11.2, 15.5, H + 0.3, H + 0.6, 1.9, T)
    [
        (
            w.poly([(c + k * 8.0, H + 0.4), (c + k * 4.6, H + 0.4), (c + k * 4.6, H + 1.9)][::k], 1.5, S),
            m.bar(w.at(c + k * 8.2, 1.6, H + 0.5), w.at(c + k * 4.4, 1.6, H + 2.2), 0.55, T),
        )
        for k in (-1, 1)
    ]  # the two ends of a broken pediment
    f.box(-6.6, 6.6, -3.2, 2, H, H + 3.6, S)
    g = Wall(f, (-5.6, -4.7), (5.6, -4.7))
    c = 5.6
    t = np.linspace(0, np.pi, 17)
    g.poly([(0.6, H + 0.4), (10.6, H + 0.4), *[(c + np.cos(v) * 5.0, H + 2.4 + np.sin(v) * 4.4) for v in t]], 0, T)
    A = [(c + np.cos(v) * 5.4, H + 2.4 + np.sin(v) * 4.9) for v in t]
    for p, q in zip(A, A[1:]):
        Q = lambda a, o: g.at(a[0], o, a[1])
        d = lambda a: (c + (a[0] - c) * 0.86, H + 2.4 + (a[1] - H - 2.4) * 0.86)
        m.quad([Q(p, 0.6), Q(p, -6), Q(q, -6), Q(q, 0.6)], T)
        m.quad([Q(d(p), 0.6), Q(p, 0.6), Q(q, 0.6), Q(d(q), 0.6)], T)
    g.poly([(1.6, H + 1.0), (9.6, H + 1.0), *[(c + np.cos(v) * 4.0, H + 2.4 + np.sin(v) * 3.5) for v in t]], 0.1, B)
    for a, h, r in (
        (5.6, 3.8, 1.0),
        (4.3, 2.7, 0.9),
        (6.9, 2.7, 0.9),
        (2.9, 2.0, 0.7),
        (8.3, 2.0, 0.7),
        (5.6, 2.0, 0.9),
    ):
        g.disc(a, H + h, r, 0.28, A3(B) * 1.5, 9)
    for x in (-6.4, 6.4):
        f.box(x - 0.9, x + 0.9, -3.6, -1.8, H, H + 4.4, S, T)
        f.turn(x, -2.7, [(0.8, H + 4.4, T), (0.6, H + 5.6, T), (0, H + 6.2, T)], 8)
    # The great dome: square, curved, with ribs at the corners and a crest on the flat top
    y = 4.6
    q = [(7.5, H), (7.5, H + 3.2), (7.35, H + 4.6), (6.9, H + 6.6), (6.1, H + 8.5), (5.0, H + 10.1), (3.9, H + 11.1)]
    f.square(0, y, [(r, h, S if i == 0 else L) for i, (r, h) in enumerate(q)])
    f.square(0, y, [(7.7, H + 2.9, T), (7.7, H + 3.3, T), (7.4, H + 3.4, T)])
    for sx in (-1, 1):
        for sy in (-1, 1):
            for (r0, h0), (r1, h1) in zip(q[1:], q[2:]):
                m.bar(P((sx * r0, y + sy * r0), h0), P((sx * r1, y + sy * r1), h1), 0.95, Y)
    f.square(0, y, [(4.1, H + 11.0, T), (4.3, H + 11.5, T), (4.3, H + 12.0, Y), (3.4, H + 12.3, Y), (0, H + 12.6, Y)])
    for x in np.linspace(-3.6, 3.6, 7):
        for v in (y - 4.1, y + 4.1):
            f.turn(x, v, [(0.3, H + 12.0, T), (0.3, H + 12.5, T), (0, H + 12.8, T)], 6)
    f.turn(
        0, y, [(0.9, H + 12.3, T), (0.45, H + 13.2, T), (0.85, H + 14.0, T), (0.7, H + 14.9, T), (0, H + 15.5, T)], 10
    )
    m.bar(P((0, y), H + 15), P((0, y), H + 22), 0.14, (0.75, 0.75, 0.75))
    for x in (-1.9, 1.9):
        f.turn(x, y - 5.4, [(0.85, H + 8.6, T), (0.85, H + 9.9, T), (0, H + 10.3, T)], 10)
    # Gallery between the wings and the west wing, with a green metal roof, a skylight and its own dome on the far side
    K = A3((0.44, 0.30, 0.215))
    KT = A3((0.54, 0.41, 0.31))
    V = A3((0.15, 0.235, 0.155))
    loc = lambda r: [f.P(*p).tolist() for p in r]
    f.box(-9.3, 9.3, 40, 61, -3, 10.5, S, (0.33, 0.37, 0.24))
    f.roof(-5.5, 5.5, 40.6, 60.4, 11.2, 2.4, Y, S)
    f.box(-5.5, 5.5, 40.6, 60.4, 10.5, 11.2, S)
    f.body(
        loc([(-20.8, 60.5), (20.8, 60.5), (20.8, 108), (8.6, 108), (8.6, 112), (-8.6, 112), (-8.6, 108), (-20.8, 108)]),
        13.2,
        K,
        KT,
        (0.30, 0.30, 0.28),
        None,
        4.6,
        (1.9, 3.0, 4.2),
        2.0,
    )
    for x0, x1, s in ((-20.8, 20.8, 60.5), (-20.8, 20.8, 108)):  # upper windows, seen above the gallery
        w = Wall(f, (x0, s), (x1, s)) if s < 80 else Wall(f, (x1, s), (x0, s))
        for a in (5.0, 36.6):
            w.block(a - 2.8, a + 2.8, 8.3, 11.0, 0.12, DARK)
    sq = lambda x, a, b: [(-x, a), (x, a), (x, b), (-x, b)]
    rr = [
        (sq(20.6, 60.7, 107.8), 13.2),
        (sq(19.4, 61.9, 106.6), 15.6),
        (sq(11.5, 70.0, 98.5), 17.6),
        (sq(11.0, 70.5, 98.0), 16.2),
    ]
    rings(f, rr, [L, V, V * 0.8])
    lid(f, sq(11.0, 70.5, 98.0), 16.2, (0.24, 0.245, 0.26))
    f.box(-4, 4, 80, 89, 16.2, 17.6, (0.30, 0.30, 0.32))
    for x in (-14, 14):
        for s in (60.9, 106.2):
            f.box(x - 0.9, x + 0.9, s, s + 1.4, 13.2, 15.6, KT)
    f.box(-8.4, 8.4, 99, 111.8, 13.2, 15.4, K)
    f.square(
        0,
        105.4,
        [
            (6.2, 15.4, L),
            (5.9, 17.6, L),
            (5.1, 19.6, L),
            (3.9, 21.1, L),
            (2.9, 21.8, KT),
            (3.1, 22.3, KT),
            (0, 22.9, L),
        ],
    )


NEP = (-3405.3, -2790.55)
NIN = (0.334, 0.943)  # middle of the front of the pavilion, which faces south, and the direction into the hill
TOPS += [(-3405, -2788, 9, 17), (-3425, -2784, 6, 7)]


def bare(e, n):
    """True on Terraza Neptuno and just in front of it: no trees there."""
    l = np.array(NIN) / np.hypot(*NIN)
    x = (e - NEP[0]) * l[1] - (n - NEP[1]) * l[0]
    y = (e - NEP[0]) * l[0] + (n - NEP[1]) * l[1]
    return (abs(x) < 16) & (y > -20) & (y < 9)


def neptuno(m, z):
    S = A3((0.44, 0.37, 0.265))
    T = A3((0.52, 0.455, 0.345))
    Y = A3((0.50, 0.34, 0.13))
    W = A3((0.30, 0.42, 0.45))
    BR = (0.05, 0.06, 0.055)
    F = 4.8
    f = Frame(m, z, NEP, NIN)
    P = lambda x, y, h: (*f.P(x, y), z + h)

    def rail(x0, y0, h0, x1, y1, h1):  # balustrade between two points, level or down a stair
        n = max(1, int(np.hypot(x1 - x0, y1 - y0) / 0.6))
        g = lambda t, h: P(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, h0 + (h1 - h0) * t + h)
        m.bar(g(0, 0.15), g(1, 0.15), 0.4, T)
        m.bar(g(0, 1.1), g(1, 1.1), 0.4, T)
        for i in range(n):
            m.bar(g((i + 0.5) / n, 0.2), g((i + 0.5) / n, 1.0), 0.2, T)
        for t in (0, 1):
            m.bar(g(t, -0.3), g(t, 1.5), 0.7, T)
            x, y = x0 + (x1 - x0) * t, y0 + (y1 - y0) * t
            f.turn(
                x,
                y,
                [
                    (0.45, h0 + (h1 - h0) * t + 1.5, T),
                    (0.25, h0 + (h1 - h0) * t + 1.8, T),
                    (0.4, h0 + (h1 - h0) * t + 2.2, T),
                    (0, h0 + (h1 - h0) * t + 2.4, T),
                ],
                8,
            )

    # Terrace wall behind, along the mapped outline
    out = [
        (-3387.0, -2790.5),
        (-3389.2, -2787.8),
        (-3399.5, -2783.9),
        (-3404.2, -2781.6),
        (-3426.7, -2783.0),
        (-3441.5, -2783.3),
        (-3439.3, -2787.9),
        (-3417.8, -2786.1),
        (-3412.5, -2788.0),
        (-3398.1, -2793.1),
        (-3392.4, -2795.3),
    ]
    f.body(out, F, Y, T, (0.36, 0.32, 0.27), None, 4.2, (1.7, 0.0, 2.9), 0.6)
    loc = [((np.array(p) - f.O) @ f.r, (np.array(p) - f.O) @ f.l) for p in out]
    for i in (0, 1, 2, 3, 4, 5, 6, 7, 10):
        (x0, y0), (x1, y1) = loc[i], loc[(i + 1) % len(loc)]
        i != 10 and rail(x0, y0, F, x1, y1, F)
    # Pavilion: a base, open arches on every side, pairs of columns in front and behind, an attic and a dome
    f.box(-8.2, 8.2, -1.6, 6.4, -6, F, Y, T)
    f.box(-8.4, 8.4, -1.8, 6.6, F - 0.45, F, T)
    y0, y1 = 0.0, 4.9
    D = (0.13, 0.08, 0.03)
    for p, q in (((-7.6, y0), (7.6, y0)), ((7.6, y0), (7.6, y1)), ((7.6, y1), (-7.6, y1)), ((-7.6, y1), (-7.6, y0))):
        w = Wall(f, p, q)
        n = w.L
        w.rect(0, n, F, F + 6.4, 0, S)
        w.block(-0.1, n + 0.1, F, F + 0.8, 0.25, T)
        w.block(-0.15, n + 0.15, F + 5.4, F + 5.7, 0.2, T)
        w.block(-0.5, n + 0.5, F + 6.1, F + 6.6, 0.7, T)
        w.rect(0.8, n - 0.8, F + 5.7, F + 6.1, 0.05, Y)
        for a in (2.4, n - 2.4) if n > 9 else (n / 2,):
            w.arch(a, 1.9, F + 0.1, F + 3.1, D, T, 0.4)
            w.block(a - 0.95, a + 0.95, F + 0.85, F + 1.05, 0.12, T, 0.05)
        for a in (0.45, n - 0.45):
            w.block(a - 0.4, a + 0.4, F + 0.8, F + 5.4, 0.2, T)
        w.block(0, n, F + 6.6, F + 7.6, 0.05, S, -0.35)
        w.block(-0.1, n + 0.1, F + 7.5, F + 7.75, 0.15, T, -0.45)
    for a, b in ((-1.35, 1.0), (5.0, 7.3)):
        f.box(-4.1, 4.1, a, b, F, F + 6.4, S)
    f.box(-7.4, 7.4, 0.2, 4.7, F + 6.4, F + 6.7, T)
    f.box(-4.3, 4.3, -1.2, 6.1, F + 6.4, F + 8.3, S, T)
    for w, sg in ((Wall(f, (-4.1, -1.35), (4.1, -1.35)), -1), (Wall(f, (4.1, 7.3), (-4.1, 7.3)), 1)):
        w.arch(4.1, 2.5, F + 0.1, F + 3.4, D, Y, 0.55)
        w.ring(4.1, F + 3.4, 1.85, 2.1, 0.3, T)
        w.block(-0.5, 8.7, F + 6.1, F + 6.6, 1.3, T)
        w.block(-0.2, 8.4, F + 8.1, F + 8.5, 0.4, T)
        ye = -1.95 if sg < 0 else 7.9
        for x in (-3.6, -2.3, 2.3, 3.6):
            f.box(x - 0.5, x + 0.5, ye - 0.5, ye + 0.5, F, F + 0.9, T)
            f.turn(
                x,
                ye,
                [
                    (0.42, F + 0.9, T),
                    (0.40, F + 2.1, T),
                    (0.33, F + 2.2, T),
                    (0.30, F + 5.2, T),
                    (0.48, F + 5.6, T),
                    (0, F + 5.6, T),
                ],
                10,
            )
        for x in (-2.95, 2.95):
            f.box(x - 1.35, x + 1.35, ye - 0.6, ye + 0.7, F + 5.6, F + 6.6, S, T)
            f.square(
                x,
                ye + 0.35,
                [
                    (1.1, F + 6.6, S),
                    (1.1, F + 8.9, T),
                    (1.4, F + 9.0, T),
                    (1.4, F + 9.3, T),
                    (0.8, F + 9.7, T),
                    (0, F + 9.8, T),
                ],
            )
        w.ring(4.1, F + 8.4, 0.7, 1.35, 0.5, T)
        w.disc(4.1, F + 8.7, 0.8, 0.45, T, 10)  # coat of arms
    f.turn(
        0,
        2.45,
        [
            (2.9, F + 8.3, T),
            (2.9, F + 9.0, T),
            *[(2.6 * np.cos(v), F + 9.0 + 2.9 * np.sin(v), A3((0.56, 0.44, 0.26))) for v in np.linspace(0, 1.3, 7)],
            (0.5, F + 12.0, T),
            (0.35, F + 12.6, T),
            (0, F + 12.8, T),
        ],
        24,
    )
    for h in (0.7, 1.4, 2.1):
        r = 2.6 * np.sqrt(1 - (h / 2.9) ** 2)
        f.turn(0, 2.45, [(r + 0.08, F + 9.0 + h, T), (r + 0.02, F + 9.12 + h, T)], 24)
    for x in (-7.2, 7.2):
        for y in (0.4, 4.5):
            f.turn(
                x,
                y,
                [
                    (0.5, F + 7.6, T),
                    (0.5, F + 8.1, T),
                    (0.2, F + 8.3, T),
                    (0.42, F + 8.8, T),
                    (0.1, F + 9.3, T),
                    (0, F + 9.4, T),
                ],
                8,
            )
    # Stairs on both sides, down to the plaza
    for k in (-1, 1):
        a, b = sorted((k * 8.2, k * 12.6))
        f.box(a, b, -1.6, 2.4, -6, F, Y, T)
        n = 16
        for i in range(n):
            f.box(
                a,
                b,
                -1.6 - (i + 1) * 0.6,
                -1.6 - i * 0.6,
                -6,
                F - (i + 1) * F / (n + 1),
                Y if i % 2 else Y * 1.02,
                (0.40, 0.36, 0.30),
            )
        for x in (k * 8.5, k * 12.3):
            rail(x, -1.6, F, x, -11.2, 0.2)
        rail(k * 12.3, 2.2, F, k * 12.3, -1.6, F)
    for x0, x1 in ((-7.8, -4.6), (4.6, 7.8)):
        rail(x0, -1.4, F, x1, -1.4, F)
    # Neptune's fountain
    c = -5.4
    f.turn(0, c, [(6.0, -4, S), (6.0, 0.7, T), (5.4, 0.7, T), (5.4, 0.45, W), (0, 0.45, W)], 28)
    f.turn(
        0,
        c,
        [
            (2.9, 0, T),
            (2.9, 3.3, Y),
            (3.1, 3.4, Y),
            (3.9, 3.8, T),
            (4.0, 4.3, T),
            (3.8, 4.3, W),
            (2.4, 4.5, T),
            (2.6, 5.0, T),
            (2.4, 5.0, W),
            (1.1, 5.2, T),
            (1.1, 6.4, T),
            (1.3, 6.5, T),
            (0, 6.6, T),
        ],
        28,
    )
    for i in range(10):
        u = i * np.pi / 5
        x, y = np.cos(u) * 2.95, c + np.sin(u) * 2.95
        for j in range(5):
            f.turn(x, y, [(0.42, j * 0.66, Y if j % 2 else T), (0.42, j * 0.66 + 0.66, T)], 8)
    f.turn(
        0,
        c,
        [
            (0.8, 6.5, BR),
            (0.6, 7.1, BR),
            (0.45, 7.6, BR),
            (0.5, 8.3, BR),
            (0.2, 8.6, BR),
            (0.24, 8.9, BR),
            (0, 9.1, BR),
        ],
        10,
    )
    m.bar(P(0.3, c - 0.1, 8.0), P(1.5, c - 0.3, 9.6), 0.14, BR)
    m.bar(P(-0.3, c, 8.1), P(-0.9, c - 0.5, 7.6), 0.2, BR)


def build(m, zat):
    bellas_artes(m, zat(*O) + 0.1)
    f = [
        zat(NEP[0] - 0.334 * k + 0.943 * x, NEP[1] - 0.943 * k - 0.334 * x) for k in (3, 8) for x in (-8, 0, 8)
    ]  # the ground in front slopes by 4 m
    neptuno(m, float(np.mean(f)) - 0.6)
