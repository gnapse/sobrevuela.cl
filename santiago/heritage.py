"""Three more buildings modelled by hand from photos: the Biblioteca Nacional on the Alameda, Estación Central and the Museo Nacional de Historia Natural in Quinta Normal.
Plans follow the mapped outlines. Heights are measured from photos against the mapped width of the fronts, and can be off by a metre or two.
Estación Central: the hall is 21 m high (Memoria Chilena); the rest is estimated."""

import numpy as np, mapbox_earcut as ec
from churches import Frame, Wall, A3, DARK, DOOR

GLASS = (0.20, 0.235, 0.25)  # skylights seen from above: plain, so that they do not mirror the sky

BIB = '11bb2da6-5709-4851-bc9e-90ee3ed95af7'
EST = (
    '7ec0f3ee-6a45-4e46-8049-7a2673c4630e',
    '0efcda31-2c00-4d51-9d76-8c379f5e5fc5',
    '9070a15a-c2c3-47ea-9580-c2b5d2849774',
)
MHN = 'afcc58c1-b4e6-4ee6-8ff7-c4d7a6923e5a'
IDS = {BIB, *EST, MHN}
# Mapped outlines, east and north of Costanera, simplified to 25 cm: the outer ring, then holes
BOUT = [
    [
        (-3558.9, -2795.4),
        (-3559.5, -2795.5),
        (-3559.7, -2794.2),
        (-3608.1, -2801.3),
        (-3607.9, -2802.6),
        (-3608.6, -2802.7),
        (-3608.4, -2803.8),
        (-3609.0, -2803.9),
        (-3606.5, -2820.6),
        (-3606.2, -2820.6),
        (-3606.1, -2821.2),
        (-3602.2, -2820.7),
        (-3601.8, -2823.8),
        (-3605.2, -2824.3),
        (-3600.0, -2859.3),
        (-3598.6, -2859.0),
        (-3596.3, -2867.4),
        (-3597.0, -2869.6),
        (-3596.3, -2874.0),
        (-3605.2, -2876.3),
        (-3600.3, -2894.9),
        (-3577.7, -2888.9),
        (-3577.6, -2889.5),
        (-3558.4, -2884.4),
        (-3556.8, -2883.9),
        (-3557.0, -2883.3),
        (-3534.3, -2877.3),
        (-3539.3, -2858.8),
        (-3548.2, -2861.2),
        (-3549.8, -2857.0),
        (-3551.6, -2855.5),
        (-3552.5, -2852.3),
        (-3550.9, -2852.1),
        (-3556.0, -2817.1),
        (-3559.3, -2817.6),
        (-3559.7, -2814.5),
        (-3556.0, -2814.0),
        (-3556.1, -2813.3),
        (-3555.7, -2813.2),
        (-3558.1, -2796.4),
        (-3558.7, -2796.5),
    ],
    [
        (-3586.5, -2867.3),
        (-3588.2, -2865.6),
        (-3588.4, -2864.9),
        (-3584.7, -2864.0),
        (-3583.0, -2870.6),
        (-3585.2, -2871.1),
    ],
    [(-3563.2, -2858.3), (-3559.5, -2857.3), (-3560.0, -2860.1), (-3559.4, -2864.2), (-3561.5, -2864.8)],
    [
        (-3589.4, -2854.3),
        (-3593.4, -2827.1),
        (-3588.7, -2826.4),
        (-3587.4, -2835.1),
        (-3589.6, -2835.4),
        (-3586.9, -2853.9),
    ],
]
EOUT_E = [
    [(-6626.0, -3920.9), (-6633.4, -4076.4), (-6618.6, -4077.1), (-6611.2, -3921.5)],
]
EOUT_W = [
    [(-6694.0, -4073.2), (-6684.4, -4073.6), (-6674.1, -3919.6), (-6690.4, -3919.2), (-6695.8, -4034.9)],
]
MOUT = [
    [
        (-6967.4, -2931.4),
        (-6955.3, -2930.2),
        (-6955.4, -2929.1),
        (-6931.4, -2926.7),
        (-6930.2, -2938.3),
        (-6908.8, -2936.2),
        (-6910.0, -2924.6),
        (-6886.4, -2922.2),
        (-6886.3, -2922.9),
        (-6874.0, -2921.7),
        (-6875.2, -2909.7),
        (-6876.1, -2909.8),
        (-6877.8, -2892.8),
        (-6877.0, -2892.7),
        (-6878.2, -2880.8),
        (-6879.1, -2880.9),
        (-6880.8, -2863.5),
        (-6879.9, -2863.4),
        (-6881.1, -2851.6),
        (-6893.3, -2852.8),
        (-6893.2, -2853.9),
        (-6917.2, -2856.3),
        (-6917.9, -2849.6),
        (-6939.3, -2851.8),
        (-6938.7, -2858.1),
        (-6961.6, -2860.4),
        (-6961.7, -2859.2),
        (-6974.5, -2860.5),
        (-6973.3, -2872.4),
        (-6971.8, -2872.3),
        (-6970.0, -2890.1),
        (-6971.4, -2890.2),
        (-6970.2, -2902.0),
        (-6969.0, -2901.9),
        (-6967.2, -2919.4),
        (-6968.6, -2919.6),
    ],
    [
        (-6957.5, -2874.8),
        (-6957.9, -2870.1),
        (-6937.8, -2868.2),
        (-6937.7, -2869.2),
        (-6936.3, -2869.1),
        (-6934.6, -2886.3),
        (-6935.6, -2886.4),
        (-6934.4, -2898.6),
        (-6933.3, -2898.5),
        (-6931.6, -2915.5),
        (-6932.8, -2915.7),
        (-6932.6, -2917.1),
        (-6952.8, -2919.0),
        (-6953.3, -2914.2),
        (-6958.3, -2914.7),
        (-6959.6, -2900.9),
        (-6958.6, -2900.8),
        (-6959.7, -2889.1),
        (-6960.7, -2889.2),
        (-6962.0, -2875.3),
    ],
    [
        (-6916.9, -2867.1),
        (-6916.2, -2867.0),
        (-6916.3, -2866.2),
        (-6891.9, -2863.7),
        (-6891.8, -2864.6),
        (-6891.0, -2864.5),
        (-6889.2, -2881.9),
        (-6890.2, -2882.0),
        (-6889.0, -2893.9),
        (-6887.9, -2893.8),
        (-6886.4, -2908.0),
        (-6890.7, -2908.4),
        (-6890.3, -2912.5),
        (-6911.3, -2914.6),
        (-6911.5, -2913.3),
        (-6912.2, -2913.4),
        (-6914.0, -2896.4),
        (-6912.7, -2896.2),
        (-6913.0, -2893.6),
        (-6913.9, -2884.5),
        (-6915.1, -2884.6),
    ],
]


def frame(a, b):
    """Middle of a front from its two mapped corners, seen from outside (left to right), and the direction into the building."""
    a, b = np.array(a), np.array(b)
    d = (b - a) / np.hypot(*(b - a))
    return tuple((a + b) / 2), (-d[1], d[0])


BO, BL = frame((-3600.3, -2894.9), (-3534.3, -2877.3))
EO, EL = frame((-6611.2, -3921.5), (-6690.4, -3919.2))
MO, ML = frame((-6967.4, -2931.4), (-6874.0, -2921.7))


def world(O, L, x, y):
    l = np.array(L)
    r = np.array([l[1], -l[0]])
    return tuple(np.array(O) + r * x + l * y)


# East, north, radius, height: for the camera and the labels
TOPS = [
    (*world(BO, BL, 0, 10.5), 10, 30),
    (*world(BO, BL, -28.8, 5), 7, 27),
    (*world(BO, BL, 28.8, 5), 7, 27),
    (*world(BO, BL, 0, 50), 25, 18),
    *[(*world(EO, EL, 2, y), 26, 22) for y in (10, 50, 90, 130)],
    *[(*world(EO, EL, x, y), 9, 14) for x in (-32, 33) for y in (5, 60, 120)],
    *[(*world(MO, ML, x, y), 13, 15) for x in (-36, 0, 36) for y in (8, 35, 62)],
    (*world(MO, ML, 0, -4), 10, 19),
]


def ccw(r, outer=True):
    r = np.asarray(r, float)
    v = np.roll(r, -1, 0)
    a = (r[:, 0] * v[:, 1] - r[:, 1] * v[:, 0]).sum()
    return r[::-1] if (a < 0) == outer else r


def lid(m, rings, h, col):
    """Flat roof over mapped outlines (east, north): the outer ring first, then holes."""
    A = np.concatenate(rings)
    t = ec.triangulate_float64(A, np.cumsum([len(r) for r in rings]).astype('u4')).reshape(-1, 3)
    for a, b, c in A[t]:
        if (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) < 0:
            b, c = c, b
        m.quad([(*a, h), (*b, h), (*c, h), (*c, h)], col)


def window(w, a, wd, h0, h1, trim, arched=False, t=0.3):
    if arched:
        w.arch(a, wd, h0, h1 - wd / 2, DARK, trim, t)
    else:
        w.rect(a - wd / 2, a + wd / 2, h0, h1, 0.06, DARK)
        w.block(a - wd / 2 - t, a + wd / 2 + t, h1, h1 + t * 1.2, 0.25, trim)
        for s in (-1, 1):
            b = a + s * (wd / 2 + t / 2)
            w.block(b - t / 2, b + t / 2, h0, h1, 0.2, trim)
    w.block(a - wd / 2 - t, a + wd / 2 + t, h0 - 0.25, h0, 0.3, trim)


def column(f, x, y, h0, h1, r, col, cap):
    """Free-standing column with a plinth, a base, a tapering shaft and a flared capital."""
    f.box(x - r * 1.35, x + r * 1.35, y - r * 1.35, y + r * 1.35, h0, h0 + 0.5, col)
    f.turn(
        x,
        y,
        [
            (r * 1.2, h0 + 0.5, cap),
            (r * 1.05, h0 + 0.8, col),
            (r, h0 + 0.9, col),
            (r * 0.87, h1 - 0.9, cap),
            (r * 1.3, h1 - 0.15, cap),
            (r * 1.3, h1, cap),
            (0, h1, cap),
        ],
        10,
    )
    f.box(x - r * 1.4, x + r * 1.4, y - r * 1.4, y + r * 1.4, h1 - 0.05, h1 + 0.25, cap)


def walls(f, rings, H, S, T, base, rows, bay=3.8, skip=None, plinth=None, drop=None):
    """Walls along mapped outlines (east, north), outer ring first: a plinth, a cornice, pilasters between bays and rows of windows.
    rows: (bottom, top, width, arched) for each floor. skip(x, y) with local coordinates of the middle of a wall leaves out its details, drop(x, y) the whole wall."""
    for r in rings:
        for p, q in zip(r, np.roll(r, -1, 0)):
            w = Wall(f, p, q, world=True)
            mid = (p + q) / 2 - f.O
            if drop and drop(mid @ f.r, mid @ f.l):
                continue
            w.rect(0, w.L, -3, H, 0, S)
            if skip and skip(mid @ f.r, mid @ f.l):
                continue
            w.block(-0.1, w.L + 0.1, -3, base, 0.25, plinth if plinth is not None else A3(S, 0.82))
            w.block(-0.3, w.L + 0.3, H - 1.0, H - 0.5, 0.35, T)
            w.block(-0.5, w.L + 0.5, H - 0.5, H, 0.7, T)
            if w.L < 3:
                continue
            n = max(1, int(round(w.L / bay)))
            for k in range(n):
                a = (k + 0.5) * w.L / n
                for h0, h1, wd, arched in rows:
                    if wd < w.L / n - 0.5:
                        window(w, a, wd, h0, h1, T, arched)
            if w.L / n > 2.8:
                for k in range(n + 1):
                    a = min(max(k * w.L / n, 0.45), w.L - 0.45)
                    w.block(a - 0.4, a + 0.4, base, H - 1.0, 0.2, T)


def biblioteca(m, z, out, holes):
    """Biblioteca Nacional. The front on the Alameda: a rusticated base, a giant Corinthian order with arched windows above square ones,
    pavilions with pediments and slate roofs at both ends, and a slate dome behind the middle. The rest of the block follows the mapped outline."""
    S = A3((0.40, 0.385, 0.35))
    T = A3((0.47, 0.455, 0.415))
    B = A3((0.33, 0.315, 0.29))
    L = A3((0.20, 0.225, 0.225))
    G = A3((0.25, 0.29, 0.28))
    R = A3((0.25, 0.26, 0.25))
    H = 16.8
    f = Frame(m, z, BO, BL)
    # The back of the block, along the mapped outline
    walls(
        f,
        [ccw(out), *[ccw(h, False) for h in holes]],
        H,
        S,
        T,
        2.2,
        [(3.4, 7.4, 1.8, False), (9.2, 13.4, 1.9, True)],
        skip=lambda x, y: y < 18.5 and abs(x) > 20,
        plinth=B,
    )
    lid(m, [ccw(out), *[ccw(h, False) for h in holes]], z + H, R)
    # Front wing: walls, plinth, entablature
    FW = Wall(f, (-34.1, 0), (34.1, 0))
    W0 = lambda x: x + 34.1
    f.box(-10.8, 10.8, -0.6, 1, -3, H, S)
    for s in (-1, 1):
        a, b = sorted((s * 23.6, s * 34.1))
        f.box(a, b, -0.4, 1, -3, H, S)
    FW.block(-0.2, 68.4, -3, 2.2, 1.0, B)
    for h in (0.6, 1.2, 1.8):
        FW.rect(-0.2, 68.4, h - 0.04, h + 0.04, 1.02, A3(B, 0.75))
    FW.block(-0.3, 68.5, 14.9, 16.0, 1.0, T)
    FW.block(-0.6, 68.8, 16.0, H, 1.5, T)
    for i in range(7):  # steps up to the doors
        f.box(-7.5 + i * 0.2, 7.5 - i * 0.2, -6.0 + i * 0.75, -0.9, -1, 0.3 + i * 0.32, A3((0.36, 0.35, 0.33)))
    # Wings between the pavilions: four columns and three bays of windows on each side
    for s in (-1, 1):
        for x in (22.4, 18.7, 15.0, 11.3):
            column(f, s * x, -0.75, 2.2, 14.9, 0.5, S, T)
        for x in (20.55, 16.85, 13.15):
            a = W0(s * x)
            window(FW, a, 1.9, 3.4, 7.6, T)
            FW.block(a - 1.2, a + 1.2, 7.9, 8.9, 0.15, T)
            window(FW, a, 2.0, 9.2, 13.6, T, True, 0.35)
        f.balusters(*sorted((s * 23.6, s * 10.8)), -1.4, H, T, 1.2)
    # Middle: three doors between pairs of columns, broad piers at the ends and carved panels above the cornice
    for x in (-8.0, -6.9, -3.1, -2.0, 2.0, 3.1, 6.9, 8.0):
        column(f, x, -1.35, 2.2, 14.9, 0.55, S, T)
    C = Wall(f, (-10.8, -0.6), (10.8, -0.6))
    for x in (-5.0, 0.0, 5.0):
        C.arch(10.8 + x, 2.6 if x else 2.2, 2.2, 6.4, DOOR if x else A3(DOOR, 1.3), T, 0.35)
        window(C, 10.8 + x, 1.9, 9.2, 13.4, T)
    for a in (0.95, 20.65):
        C.block(a - 0.95, a + 0.95, 2.2, 14.9, 0.3, T)
        C.arch(a, 1.1, 5.5, 9.0, A3(S, 0.7), T, 0.2, 0.3)
    f.box(-10.8, 10.8, -0.9, 2, H, 19.6, S, T)
    C2 = Wall(f, (-10.8, -0.9), (10.8, -0.9))
    for a in (4.0, 10.8, 17.6):
        C2.rect(a - 2.2, a + 2.2, 17.4, 19.0, 0.12, A3(S, 0.8))
        C2.block(a - 2.4, a + 2.4, 17.25, 19.15, 0.06, T)
    C2.block(-0.3, 21.9, 19.6, 20.0, 0.4, T)
    for x in (-10.0, 10.0):
        f.turn(x, 0.0, [(0.55, 20.0, T), (0.75, 20.6, T), (0.4, 21.4, T), (0, 21.8, T)], 8)
    # Pavilions at both ends: two columns, piers, a pediment on the front and on the side, a slate roof with round windows
    for s in (-1, 1):
        c = s * 28.85
        a = W0(c)
        for x in (c - 2.0, c + 2.0):
            column(f, x, -0.95, 2.2, 14.9, 0.55, S, T)
        for d in (-4.6, 4.6):
            FW.block(a + d - 0.6, a + d + 0.6, 2.2, 14.9, 0.7, T)
        window(FW, a, 2.0, 3.4, 7.6, T)
        FW.block(a - 1.3, a + 1.3, 7.9, 8.9, 0.15, T)
        window(FW, a, 2.4, 9.2, 13.8, T, True, 0.4)
        Pf = Wall(f, (c - 5.25, -0.4), (c + 5.25, -0.4))
        Pf.pediment(5.25, 5.7, H, 3.0, 1.1, S, T, 0.45)
        side = Wall(f, (s * 34.1, 0), (s * 34.1, 19.2)) if s > 0 else Wall(f, (s * 34.1, 19.2), (s * 34.1, 0))
        o = (lambda y: y) if s > 0 else (lambda y: 19.2 - y)
        side.block(-0.2, 19.4, -3, 2.2, 0.9, B)
        side.block(-0.3, 19.5, 14.9, 16.0, 0.9, T)
        side.block(-0.6, 19.8, 16.0, H, 1.4, T)
        side.pediment(o(5.25), 5.6, H, 3.0, 1.0, S, T, 0.45)
        for y in (2.4, 8.1):
            side.block(o(y) - 0.45, o(y) + 0.45, 2.2, 14.9, 0.45, T)
        window(side, o(5.25), 2.0, 3.4, 7.6, T)
        window(side, o(5.25), 2.2, 9.2, 13.6, T, True, 0.35)
        for y in (11.6, 15.6):
            side.block(o(y) - 0.4, o(y) + 0.4, 2.2, 14.9, 0.3, T)
        window(side, o(13.6), 1.8, 3.4, 7.4, T)
        window(side, o(13.6), 1.9, 9.2, 13.4, T, True)
        f.square(
            c,
            5.25,
            [
                (4.9, H, S),
                (4.9, 19.6, T),
                (5.15, 19.8, T),
                (5.15, 20.2, L),
                (4.8, 21.6, L),
                (4.2, 23.0, L),
                (3.2, 24.3, L),
                (2.3, 24.7, T),
                (2.45, 24.8, T),
                (2.45, 25.1, L),
                (0, 25.4, L),
            ],
        )
        for k in range(4):  # round windows in the slate
            u = k * np.pi / 2
            e = np.array([np.cos(u), np.sin(u)])
            t = np.array([-e[1], e[0]])
            p = np.array([c, 5.25]) + e * 4.55 - t * 1.25
            w = Wall(f, p, p + t * 2.5)
            w.block(0, 2.5, 20.1, 22.9, 0.35, T, -1.5)
            w.ring(1.25, 21.7, 0.6, 0.95, 0.45, T, 0, 2 * np.pi, 12)
            w.disc(1.25, 21.7, 0.6, 0.38, DARK, 12)
        f.turn(c, 5.25, [(0.7, 25.3, T), (0.35, 26.1, T), (0.55, 26.6, T), (0.15, 27.4, T), (0, 27.6, T)], 8)
        for dx in (-4.9, 4.9):
            for y in (0.4, 10.1):
                f.turn(c + dx, y, [(0.45, 19.6, T), (0.55, 20.3, T), (0.2, 21.1, T), (0, 21.4, T)], 6)
    # Attic behind the balustrade and low roofs
    f.box(-23.6, 23.6, 1.2, 18.4, H, 19.6, S, T)
    A = Wall(f, (-23.6, 1.2), (23.6, 1.2))
    for x in (-20.55, -16.85, -13.15, 13.15, 16.85, 20.55):
        A.rect(x + 23.6 - 0.75, x + 23.6 + 0.75, 17.3, 19.0, 0.06, DARK)
    A.block(-0.3, 47.5, 19.3, 19.6, 0.3, T)
    for a, b in ((-23.6, -10.8), (10.8, 23.6)):
        f.roof(a, b, 1.2, 18.4, 19.6, 1.8, R, S, 0.3, across=True)
    # Dome: a drum, a slate dome with ribs and round windows, a lantern with a flat top
    cy = 10.5
    t = np.linspace(0, 1.18, 8)
    prof = [(8.7, H, S), (8.7, 21.4, T), (9.05, 21.6, T), (9.05, 22.0, G)]
    prof += [(8.7 * np.cos(v), 22.0 + 6.0 * np.sin(v), G) for v in t]
    prof += [
        (3.4, 27.6, T),
        (3.6, 27.7, A3((0.05, 0.06, 0.07))),
        (3.6, 28.6, T),
        (3.8, 28.7, T),
        (3.8, 29.0, L),
        (0, 29.5, L),
    ]
    f.turn(0, cy, prof, 24)
    P = lambda x, y, h: (*f.P(x, y), z + h)
    for k in range(12):
        u = k * np.pi / 6 + np.pi / 12
        e = np.array([np.cos(u), np.sin(u)])
        for v0, v1 in zip(t[:-1], t[1:]):
            r0, r1 = 8.75 * np.cos(v0), 8.75 * np.cos(v1)
            m.bar(
                P(*(e * r0 + (0, cy)), 22.0 + 6.0 * np.sin(v0)), P(*(e * r1 + (0, cy)), 22.0 + 6.0 * np.sin(v1)), 0.3, T
            )
    for k in range(6):
        u = -np.pi / 2 + k * np.pi / 3
        e = np.array([np.cos(u), np.sin(u)])
        tt = np.array([-e[1], e[0]])
        p = np.array([0, cy]) + e * 7.5 - tt * 1.2
        w = Wall(f, p, p + tt * 2.4)
        w.block(0, 2.4, 22.3, 25.4, 0.5, T, -1.8)
        w.ring(1.2, 23.9, 0.6, 0.95, 0.6, T, 0, 2 * np.pi, 12)
        w.disc(1.2, 23.9, 0.6, 0.52, DARK, 12)


def estacion(m, z, out_e, out_w):
    """Estación Central: a gabled iron hall, open at both ends, with lattice girders, skylights and a clock over the front.
    Two-storey station buildings line both sides, with a pavilion on the Alameda at each end."""
    IR = A3((0.09, 0.15, 0.12))
    RF = A3((0.29, 0.30, 0.31))
    GL = A3((0.14, 0.17, 0.19))
    S = A3((0.64, 0.61, 0.52))
    T = A3((0.74, 0.72, 0.66))
    f = Frame(m, z, EO, EL)
    P = lambda x, y, h: (*f.P(x, y), z + h)
    up = lambda x, y, h: P(x, y, h + 0.06)
    # Edges of the hall, along the mapped outline: east is on the left, seen from the Alameda
    xe = lambda y: np.interp(y, (0, 7.2, 45.6, 155.5), (-24.8, -24.7, -24.0, -21.9))
    xw = lambda y: np.interp(y, (0, 7.4, 45.3, 154.2), (23.3, 23.3, 24.8, 29.2))
    E, RIDGE = 12.6, 21.8
    Y = [0, 7.3, 45.4, 100, 154.8]
    # Roof: on each side, from the eaves up, metal and two bands of glass, then a vent along the ridge
    bands = [(0, 0.18, RF), (0.18, 0.42, GL), (0.42, 0.56, RF), (0.56, 0.82, GL), (0.82, 1.0, RF)]
    for y0, y1 in zip(Y, Y[1:]):
        for side in (xe, xw):
            g = lambda y, t: (side(y) + ((xe(y) + xw(y)) / 2 - side(y)) * t, y, E + (RIDGE - E) * t)
            for t0, t1, col in bands:
                p = [g(y0, t0), g(y1, t0), g(y1, t1), g(y0, t1)]
                m.quad([P(*q) for q in (p[::-1] if side is xw else p)], col)
                m.quad(
                    [P(x, y, h - 0.35) for x, y, h in (p if side is xw else p[::-1])], A3(col, 0.3)
                )  # the dark underside
                if col is GL:
                    for y in np.arange(y0 + 1.5, y1, 3.0):
                        m.bar(up(*g(y, t0)), up(*g(y, t1)), 0.12, IR)
        c0, c1 = (xe(y0) + xw(y0)) / 2, (xe(y1) + xw(y1)) / 2
        m.box(f.P(c0 - 1.2, y0), f.r * 2.4, f.P(c1 - 1.2, y1) - f.P(c0 - 1.2, y0), z + RIDGE - 0.2, z + RIDGE + 0.9, RF)
    for y in np.arange(5, 155, 9.0):  # ribs over the roof
        c = (xe(y) + xw(y)) / 2
        for x in (xe(y), xw(y)):
            m.bar(P(x, y, E + 0.15), P(c, y, RIDGE + 0.15), 0.3, IR)
    # Floor, platforms and tracks under the hall
    q = [(xe(0), 0), (xw(0), 0), (xw(154.8), 154.8), (xe(154.8), 154.8)]
    m.quad([P(x, y, 0.05) for x, y in q], A3((0.17, 0.16, 0.15)))
    for t in np.linspace(0.1, 0.9, 5):
        x0, x1 = xe(24) + (xw(24) - xe(24)) * t, xe(150) + (xw(150) - xe(150)) * t
        m.box(
            f.P(x0 - 2.2, 24),
            f.r * 4.4,
            f.P(x1 - 2.2, 150) - f.P(x0 - 2.2, 24),
            z - 0.5,
            z + 0.9,
            A3((0.27, 0.26, 0.25)),
        )
    # Inside: a truss every 18 m and columns along both sides
    for y in np.arange(9, 150, 18.0):
        c = (xe(y) + xw(y)) / 2
        for x in (xe(y), xw(y)):
            m.bar(P(x, y, E - 1.6), P(c, y, RIDGE - 1.6), 0.4, IR)
            m.bar(P(x, y, E - 1.6), P(x + (c - x) * 0.55, y, E - 1.6 + (RIDGE - E) * 0.55), 0.25, IR)
            m.bar(P(x, y, 0), P(x, y, E - 0.2), 0.45, IR)
            m.bar(P(x, y, E - 4.5), P(x + (c - x) * 0.12, y, E - 0.6), 0.25, IR)
    # Lattice girders along both gables, with a crest on top
    for y in (0.0, 154.8):
        c = (xe(y) + xw(y)) / 2
        for x in (xe(y), xw(y)):
            g = lambda t, d: P(x + (c - x) * t, y, E + (RIDGE - E) * t - d)
            m.bar(g(0, 0.1), g(1, 0.1), 0.45, IR)
            m.bar(g(0, 1.9), g(1, 1.9), 0.4, IR)
            n = 14
            for i in range(n):
                m.bar(g(i / n, 1.9), g((i + 0.5) / n, 0.1), 0.18, IR)
                m.bar(g((i + 0.5) / n, 0.1), g((i + 1) / n, 1.9), 0.18, IR)
            for i in range(n * 2):
                m.bar(g((i + 0.5) / (2 * n), -0.1), g((i + 0.5) / (2 * n), -0.55), 0.12, IR)
        m.bar(P(xe(y), y, E - 1.9), P(xw(y), y, E - 1.9), 0.4, IR)
    # The clock over the front: a small iron gable with a dial and a spire
    c = (xe(0) + xw(0)) / 2
    f.box(c - 2.3, c + 2.3, -0.4, 0.6, RIDGE - 1.2, RIDGE + 1.6, IR)
    K = Wall(f, (c - 2.3, -0.4), (c + 2.3, -0.4))
    K.pediment(2.3, 2.5, RIDGE + 1.6, 1.4, 0.15, IR, IR, 0.25)
    K.disc(2.3, RIDGE + 0.55, 0.95, 0.12, A3((0.75, 0.74, 0.70)), 16)
    K.ring(2.3, RIDGE + 0.55, 0.95, 1.15, 0.18, IR, 0, 2 * np.pi, 16)
    f.turn(c, 0.1, [(0.35, RIDGE + 2.9, IR), (0.12, RIDGE + 3.6, IR), (0.06, RIDGE + 8.0, IR), (0, RIDGE + 8.1, IR)], 6)
    for s in (-1, 1):
        f.turn(
            c + s * 2.9,
            0.1,
            [(0.45, E + (RIDGE - E) * (1 - 2.9 / 24), IR), (0.35, RIDGE + 0.4, IR), (0, RIDGE + 1.2, IR)],
            6,
        )
    # Station buildings on both sides
    for out, s in ((out_e, -1), (out_w, 1)):
        H = 12.4
        walls(
            f,
            [ccw(out)],
            H,
            S,
            T,
            1.0,
            [(1.4, 5.0, 1.9, True), (7.0, 10.6, 1.7, True)],
            bay=4.4,
            skip=lambda x, y: y < 8,
        )
        lid(m, [ccw(out)], z + H, A3((0.36, 0.35, 0.33)))
        a, b = sorted((s * 24.0, s * 40.6))
        f.balusters(a, b, 0.0, H, T, 1.1)
        # Pavilion on the Alameda: a big arched window, pilasters and a raised attic with the name
        w = Wall(f, (a, 0), (b, 0))
        n = b - a
        w.block(-0.1, n + 0.1, -3, 1.0, 0.3, A3(S, 0.85))
        w.block(-0.3, n + 0.3, 5.6, 6.2, 0.4, T)
        w.block(-0.4, n + 0.4, H - 1.0, H - 0.5, 0.45, T)
        w.block(-0.6, n + 0.6, H - 0.5, H, 0.8, T)
        c = n / 2
        w.arch(c, 4.2, 6.4, 9.6, DARK, T, 0.55)
        w.arch(c, 3.2, 0.3, 3.7, DARK, T, 0.45)
        for d in (-6.6, -4.6, -3.2, 3.2, 4.6, 6.6):
            w.block(c + d - 0.4, c + d + 0.4, 1.0, H - 1.0, 0.45, T)
        for d in (-5.6, 5.6):
            w.arch(c + d, 1.1, 1.4, 4.6, DARK, T, 0.2)
            w.arch(c + d, 1.0, 7.0, 10.4, DARK, T, 0.2)
        f.box(a + 3.5, b - 3.5, -0.3, 2.5, H, H + 2.4, S, T)
        w2 = Wall(f, (a + 3.5, -0.3), (b - 3.5, -0.3))
        w2.rect(1.0, n - 8.0, H + 0.5, H + 1.7, 0.08, T)
        w2.block(-0.2, n - 6.8, H + 2.1, H + 2.4, 0.3, T)
        for x in (a + 0.6, b - 0.6):
            f.turn(x, 0.4, [(0.5, H + 1.1, T), (0.6, H + 1.7, T), (0.2, H + 2.4, T), (0, H + 2.7, T)], 6)


def museo(m, z, out, holes):
    """Museo Nacional de Historia Natural: two storeys of arched windows, a portico with two Corinthian columns between piers and a tall attic,
    pavilions with pediments at the corners and halfway along the sides, and metal roofs, the highest over the central hall."""
    S = A3((0.45, 0.415, 0.35))
    T = A3((0.52, 0.49, 0.42))
    RF = A3((0.47, 0.48, 0.49))
    H = 12.6
    f = Frame(m, z, MO, ML)
    rings = [ccw(out), *[ccw(h, False) for h in holes]]
    walls(
        f,
        rings,
        H,
        S,
        T,
        1.2,
        [(1.6, 5.4, 1.7, True), (7.4, 11.2, 1.6, True)],
        bay=3.6,
        drop=lambda x, y: y < -0.5 and abs(x) < 11.5,
    )
    lid(m, rings, z + H, A3((0.38, 0.38, 0.37)))
    for x0, x1, y0, y1 in ((-46.2, 46.2, 0.6, 10.9), (-46.2, 46.2, 59.6, 70.4)):
        f.roof(x0, x1, y0, y1, H, 2.0, RF, S, 0.2, across=True)
    for x0, x1 in ((-45.4, -35.6), (35.6, 45.4)):
        f.roof(x0, x1, 10.9, 59.6, H, 2.0, RF, S, 0.2)
    # Central hall: higher walls with windows and a long roof with glass along the ridge
    f.box(-9.8, 9.8, 10.9, 59.6, H, 15.2, S, T)
    for x in (-9.8, 9.8):
        w = Wall(f, (x, 59.6), (x, 10.9)) if x < 0 else Wall(f, (x, 10.9), (x, 59.6))
        for k in range(12):
            w.rect(k * 4.06 + 1.0, k * 4.06 + 3.0, H + 0.6, 14.6, 0.06, DARK)
        w.block(-0.2, 48.9, 14.8, 15.2, 0.4, T)
    f.roof(-9.8, 9.8, 10.9, 59.6, 15.2, 3.6, RF, S, 0.4)
    for s in (-1, 1):
        x0, x1 = s * 1.2, s * 5.0
        h0, h1 = 15.2 + 3.6 * (1 - 1.2 / 9.8) + 0.05, 15.2 + 3.6 * (1 - 5.0 / 9.8) + 0.05
        p = [(x1, 12.0, h1), (x1, 58.5, h1), (x0, 58.5, h0), (x0, 12.0, h0)]
        if s < 0:
            p = p[::-1]
        m.quad([(*f.P(x, y), z + h) for x, y, h in p], GLASS)
        for y in np.arange(12.0, 58.6, 2.6):
            m.bar((*f.P(x0, y), z + h0 + 0.08), (*f.P(x1, y), z + h1 + 0.08), 0.12, A3(T, 0.8))

    def pavilion(x0, x1, y0, y1, h, faces, rise=2.6):
        """A block a little higher than the wings, with a cornice and a pediment on each outer face."""
        f.box(x0, x1, y0, y1, H - 1.0, h, S, A3((0.38, 0.38, 0.37)))
        for p, q in (((x0, y0), (x1, y0)), ((x1, y0), (x1, y1)), ((x1, y1), (x0, y1)), ((x0, y1), (x0, y0))):
            w = Wall(f, p, q)
            w.block(-0.4, w.L + 0.4, h - 0.9, h - 0.45, 0.4, T)
            w.block(-0.6, w.L + 0.6, h - 0.45, h, 0.75, T)
            mid = ((p[0] + q[0]) / 2, (p[1] + q[1]) / 2)
            if mid in faces:
                w.pediment(w.L / 2, w.L / 2 + 0.3, h, rise, 0.75, S, T, 0.4)
                for a in (0.6, 1.5, w.L - 1.5, w.L - 0.6):
                    w.block(a - 0.4, a + 0.4, 1.2, h - 0.9, 0.35, T)
        f.roof(x0 + 0.3, x1 - 0.3, y0 + 0.3, y1 - 0.3, h, rise * 0.9, RF, S, 0.1, across=(x1 - x0) > (y1 - y0))

    for s in (-1, 1):
        a, b = sorted((s * 34.7, s * 47.0))
        o = a if s < 0 else b
        pavilion(a, b, 0.0, 12.0, 15.0, [((a + b) / 2, 0.0), (o, 6.0)])
        pavilion(a, b, 59.2, 71.2, 15.0, [((a + b) / 2, 71.2), (o, 65.2)])
        a2, b2 = sorted((s * 34.7, s * 46.4))
        pavilion(a2, b2, 29.3, 41.2, 14.4, [(b2 if s > 0 else a2, 35.25)])
    pavilion(-10.8, 10.8, 70.0, 76.3, 15.0, [(0.0, 76.3)], 2.2)
    # Portico: piers at the corners, two columns in front of a loggia, an entablature with the name and a stepped attic
    PH = 15.8
    for s in (-1, 1):
        a, b = sorted((s * 7.6, s * 10.8))
        f.box(a, b, -10.8, 1.0, -3, PH - 1.6, S)
        for x in (a, b):
            f.box(
                x - 0.45 + (0.45 if x == a and s > 0 or x == b and s < 0 else 0),
                x + 0.45,
                -11.1,
                -10.6,
                1.2,
                PH - 1.6,
                T,
            )
        w = Wall(f, (s * 10.8, -10.8), (s * 10.8, 1.0)) if s > 0 else Wall(f, (s * 10.8, 1.0), (s * 10.8, -10.8))
        for y in (-7.0, -2.6):
            a2 = y + 10.8 if s > 0 else 1.0 - y
            window(w, a2, 1.6, 1.6, 5.4, T, True)
            window(w, a2, 1.5, 7.4, 11.0, T)
        wf = Wall(f, (a, -10.8), (b, -10.8))
        wf.arch(1.6, 1.4, 7.0, 10.6, A3(S, 0.75), T, 0.2)
        wf.block(0.2, 3.0, 6.2, 6.6, 0.3, T)
    f.box(-7.6, 7.6, -6.0, 1.0, -3, PH - 1.6, A3(S, 0.72))
    lw = Wall(f, (-7.6, -6.0), (7.6, -6.0))
    for a in (3.0, 7.6, 12.2):
        lw.rect(a - 0.9, a + 0.9, 0.0, 4.6, 0.06, DOOR)
        lw.block(a - 1.2, a + 1.2, 4.6, 5.1, 0.25, T)
        window(lw, a, 1.4, 7.6, 11.4, T, True)
    lw.block(-0.1, 15.3, 6.4, 6.6, 1.3, T)
    f.balusters(-7.6, 7.6, -7.4, 6.6, T, 1.0)
    for x in (-2.6, 2.6):
        column(f, x, -10.2, 0.4, PH - 1.6, 0.6, S, T)
    for i in range(4):
        f.box(-9.0 + i * 0.3, 9.0 - i * 0.3, -13.0 + i * 0.6, -9.6, -1, 0.1 + i * 0.1 + 0.1, A3((0.48, 0.46, 0.42)))
    f.box(-10.8, 10.8, -10.8, 1.0, PH - 1.6, PH - 0.6, T)
    f.box(-11.2, 11.2, -11.3, 1.2, PH - 0.6, PH, T)
    fr = Wall(f, (-10.8, -10.85), (10.8, -10.85))
    fr.rect(5.5, 16.1, PH - 1.35, PH - 0.85, 0.02, A3(S, 0.6))
    f.box(-10.0, 10.0, -10.2, 0.6, PH, PH + 1.8, S, T)
    f.box(-8.6, 8.6, -9.6, 0.0, PH + 1.8, PH + 2.7, S, T)
    f.box(-10.2, 10.2, -10.4, 0.8, PH + 1.6, PH + 1.85, T)


def build(m, zat):
    biblioteca(m, zat(*BO) + 0.2, BOUT[0], BOUT[1:])
    estacion(m, zat(*EO) + 0.1, EOUT_E[0], EOUT_W[0])
    museo(m, zat(*MO) + 0.2, MOUT[0], MOUT[1:])
