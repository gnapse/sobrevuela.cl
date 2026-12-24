"""The north side of Agustinas between San Antonio and Mac Iver, across from the Teatro Municipal, modelled by hand from photos:
the two houses of the Palacio Subercaseaux, the white pavilion of the Varsovienne with its drum, three palms, the cream corner
building at Mac Iver, and two towers behind them: one in a lattice of glass diamonds with a pointed top, and one with glass
sides and a blind brown face to the south.
Plans follow the mapped outlines. Heights are estimated from photos against the palace, and can be off by a few metres.
The backs, the courtyards and the roofs away from the street are estimated."""

import numpy as np
from shapely.geometry import Polygon
from churches import Frame, Wall, A3, DARK, DOOR, IRON
from heritage import frame, world, ccw, lid, walls
from downtown import rings, mansard
from alameda import attic, local

PAL = '819de555-00ad-4e58-a39a-7734068e58e2'
VAR = '3f5233ab-d30d-423e-8c79-d3aa669222d8'
ESQ = '19853891-c227-406b-8961-ef3395a50a9e'
ROM = '2d699604-1125-4b34-9116-6c047b9326ce'
CAF = '229e2d61-d033-435d-90dd-edbe7cb7fb7c'
# Glass roofs over the courtyards of the palace: mapped apart, drawn here
ROOFS = {
    '2b99d90c-5ab7-49bb-9de4-91a4150e3085',
    '5a9d29ac-0cc7-4464-91a2-7007f7b733fc',
    '61c37040-2af7-4718-9761-f76de8ac51ad',
}
IDS = {PAL, VAR, ESQ, ROM, CAF} | ROOFS

POUT = [
    [
        (-3748.6, -2624.2),
        (-3748.1, -2627.8),
        (-3751.4, -2628.3),
        (-3749.8, -2640.5),
        (-3755.5, -2641.2),
        (-3754.5, -2648.3),
        (-3747.5, -2647.4),
        (-3701.9, -2640.6),
        (-3703.8, -2628.3),
        (-3706.1, -2613.6),
        (-3707.6, -2604.4),
        (-3708.1, -2601.3),
        (-3708.8, -2601.4),
        (-3736.8, -2605.2),
        (-3738.3, -2605.4),
        (-3736.0, -2622.5),
        (-3747.6, -2624.1),
    ],
    [(-3737.3, -2636.9), (-3745.7, -2638.0), (-3746.5, -2632.2), (-3738.1, -2631.1)],
    [(-3721.8, -2628.3), (-3720.8, -2634.2), (-3730.1, -2635.8), (-3731.2, -2629.9)],
    [(-3707.2, -2632.0), (-3716.4, -2633.5), (-3717.4, -2627.5), (-3708.2, -2626.0)],
    [(-3713.9, -2618.6), (-3714.2, -2616.2), (-3708.9, -2615.3), (-3708.5, -2617.8)],
]
VOUT = [
    [
        (-3726.1, -2662.6),
        (-3716.3, -2661.3),
        (-3717.0, -2656.5),
        (-3724.9, -2657.6),
        (-3726.7, -2656.2),
        (-3727.8, -2648.0),
        (-3732.6, -2648.7),
        (-3731.2, -2658.7),
    ]
]
DRUM = (-3728.4, -2660.2)
EOUT = [
    [
        (-3675.4, -2655.4),
        (-3684.4, -2598.7),
        (-3695.6, -2600.5),
        (-3695.2, -2603.1),
        (-3705.7, -2604.7),
        (-3707.6, -2604.4),
        (-3706.1, -2613.6),
        (-3702.3, -2613.0),
        (-3700.0, -2627.7),
        (-3703.8, -2628.3),
        (-3699.1, -2658.2),
        (-3694.7, -2657.5),
        (-3694.6, -2658.4),
        (-3677.1, -2656.5),
    ]
]
# The diamond tower, simplified to its four corners; the south-west one carries the point of its top
ROUT = [(-3744.8, -2545.4), (-3737.7, -2598.1), (-3709.8, -2594.4), (-3716.6, -2541.4)]
COUT = [  # its mapped light wells on the west side left out: the glass reads as one face from the street
    (-3698.7, -2580.0),
    (-3697.7, -2586.3),
    (-3685.0, -2584.4),
    (-3691.9, -2540.4),
    (-3696.4, -2537.1),
    (-3716.2, -2539.7),
    (-3714.6, -2553.6),
    (-3711.2, -2581.9),
]
PALMS = [((-3746.5, -2653.0), 19.0), ((-3719.0, -2651.0), 16.5), ((-3709.5, -2653.5), 12.5)]

PO, PL = frame((-3754.5, -2648.3), (-3701.9, -2640.6))  # the front of the palace on Agustinas, to the north
EO, EL = frame((-3699.1, -2658.2), (-3677.1, -2656.5))  # the corner building, from Agustinas

# East, north, radius, height: for the camera and the labels
TOPS = [
    *[(*world(PO, PL, x, y), 16, 19) for x in (-14, 12) for y in (8, 28)],
    (*DRUM, 4, 7),
    (-3690, -2615, 14, 34),
    (-3690, -2645, 12, 34),
    (-3728, -2556, 16, 64),
    (-3725, -2582, 16, 64),
    (-3700, -2550, 12, 61),
    (-3693, -2574, 12, 61),
]


def oval(w, a, h, rx, ry, o, col, trim, t=0.22, n=16):
    """An oval window with a raised ring around it."""
    v = np.linspace(0, 2 * np.pi, n + 1)
    w.poly([(a + np.cos(u) * rx, h + np.sin(u) * ry) for u in v[:-1]], o + 0.06, col)
    for i in range(n):
        p = lambda j, k, o: w.at(a + np.cos(v[j]) * (rx + k), o, h + np.sin(v[j]) * (ry + k))
        w.f.m.quad([p(i, 0, o + 0.2), p(i, t, o + 0.2), p(i + 1, t, o + 0.2), p(i + 1, 0, o + 0.2)], trim)


def dormer(f, x, wd, h0, h1, col, roof, y=0.3, depth=2.0, round_top=True):
    """A dormer standing out of a mansard: a little box with an arched window and a curved or straight hood."""
    f.box(x - wd / 2, x + wd / 2, y, y + depth, h0, h1, col, roof)
    w = Wall(f, (x - wd / 2, y), (x + wd / 2, y))
    c = wd / 2
    w.arch(c, wd * 0.5, h0 + 0.45, h1 - 0.35 - wd * 0.25, DARK, col, 0.12)
    if round_top:
        w.ring(c, h1, c - 0.05, c + 0.12, 0.25, col, n=10)
        w.poly([(c + np.cos(u) * c, h1 + np.sin(u) * c) for u in np.linspace(0, np.pi, 11)], 0.0, col)
    else:
        w.pediment(c, c + 0.15, h1, 0.55, 0.0, col, col, 0.2)


def balcony(w, a0, a1, h, o, slab, rail=IRON):
    w.block(a0, a1, h - 0.22, h, o, slab, -0.05)
    w.block(a0 + 0.05, a1 - 0.05, h, h + 0.95, o - 0.05, rail, o - 0.12)


def palacio(m, z):
    """The two houses of the Palacio Subercaseaux. The west one in cream stone, with arched windows on two floors, iron balconies,
    a balustrade and a steep grey mansard with arched dormers, a corner pavilion and the door at its east end. The east one in white
    stucco with a black mansard, a row of small dormers and a taller pavilion at its west end. Courtyards under glass behind."""
    S = A3((0.64, 0.60, 0.51))
    T = A3((0.73, 0.70, 0.62))
    B = A3((0.45, 0.43, 0.39))
    W = A3((0.72, 0.72, 0.70))
    WT = A3((0.80, 0.80, 0.78))
    SL = A3((0.25, 0.26, 0.28))
    BK = A3((0.085, 0.09, 0.10))
    ROOF = A3((0.33, 0.31, 0.29))
    H = 11.0
    f = Frame(m, z, PO, PL)
    rs = rings(POUT)
    walls(
        f,
        rs,
        H,
        S,
        T,
        0.9,
        [(1.4, 4.6, 1.3, False), (6.6, 9.6, 1.2, False)],
        bay=3.6,
        drop=lambda x, y: y < 2.5,
    )
    lid(m, rs, z + H, ROOF)
    for r in rs[1:4]:
        lid(m, [ccw(r)], z + H - 0.8, A3((0.20, 0.235, 0.25)))

    # The west house
    x0, x1 = -26.6, -4.6
    f.box(x0, x1, -0.4, 9.0, -3, 12.2, S, ROOF)
    w = Wall(f, (x0, -0.4), (x1, -0.4))
    L = w.L
    w.block(-0.1, L + 0.1, -3, 1.0, 0.3, B)
    for h in np.arange(1.6, 6.0, 0.62):
        w.block(0, L, h, h + 0.07, 0.06, A3(S, 0.84))
    w.block(-0.2, L + 0.2, 6.0, 6.5, 0.35, T)
    w.block(-0.3, L + 0.3, 11.0, 11.5, 0.45, T)
    w.block(-0.5, L + 0.5, 11.5, 12.2, 0.8, T)
    f.balusters(x0 + 0.2, x1 - 0.2, -1.0, 12.2, T, 1.0)
    # Corner pavilion: it stands out a little, with a great arched window, a balcony and a tall dormer under a round hood
    w.block(0, 4.4, -3, 12.2, 0.55, S)
    w.arch(2.2, 2.1, 1.1, 4.8, DARK, T, 0.4, 0.55)
    w.arch(2.2, 1.8, 6.9, 9.6, DARK, T, 0.35, 0.55)
    balcony(w, 0.9, 3.5, 6.9, 1.4, T)
    w.ring(2.2, 10.2, 1.25, 1.6, 0.9, T, n=10)
    # Four bays, then the door
    for c in (6.2, 9.8, 13.4, 17.0):
        w.arch(c, 1.6, 1.3, 4.7, DARK, T, 0.3)
        w.arch(c, 1.4, 7.0, 9.7, DARK, T, 0.3)
        balcony(w, c - 1.1, c + 1.1, 7.0, 0.85, T)
    for a in (4.4, 8.0, 11.6, 15.2, 18.8):
        w.block(a - 0.3, a + 0.3, 6.5, 11.0, 0.22, T)
    w.arch(20.4, 1.9, 0, 3.5, DOOR, T, 0.4)
    w.block(19.1, 21.7, 4.4, 4.8, 0.45, T)
    w.arch(20.4, 1.4, 7.0, 9.7, DARK, T, 0.3)
    balcony(w, 19.3, 21.5, 7.0, 0.85, T)
    mansard(f, x0, x1, -0.4, 9.0, [(0, 12.2), (1.3, 17.0), (2.4, 17.6)], SL, A3((0.20, 0.20, 0.21)))
    f.box(x0 - 0.15, x0 + 4.6, -0.95, 3.6, 12.2, 15.0, SL, SL)
    mansard(f, x0 - 0.15, x0 + 4.6, -0.95, 3.6, [(0, 15.0), (1.2, 18.6), (1.9, 19.2)], SL, A3((0.20, 0.20, 0.21)))
    dormer(f, x0 + 2.2, 2.3, 12.2, 16.4, T, SL, y=-0.85)
    for c in (6.2, 9.8, 13.4, 17.0, 20.4):
        dormer(f, x0 + c, 1.7, 12.2, 15.4, T, SL, y=0.15)
    # The flag, from a pole over the door
    p, q = w.at(20.4, 0.6, 10.4), w.at(20.4, 3.4, 12.9)
    m.bar(p, q, 0.09, (0.62, 0.62, 0.60))
    for h0, h1, col in ((10.6, 11.6, (0.55, 0.06, 0.06)), (11.6, 12.6, (0.80, 0.80, 0.78))):
        m.quad([w.at(20.1, 3.3, h0), w.at(21.4, 3.3, h0), w.at(21.4, 3.3, h1), w.at(20.1, 3.3, h1)], col)
    m.quad(
        [w.at(20.1, 3.32, 11.6), w.at(20.6, 3.32, 11.6), w.at(20.6, 3.32, 12.6), w.at(20.1, 3.32, 12.6)],
        (0.05, 0.12, 0.40),
    )

    # The east house
    x0, x1 = -4.6, 26.6
    f.box(x0, x1, -0.3, 8.5, -3, 11.0, W, ROOF)
    w = Wall(f, (x0, -0.3), (x1, -0.3))
    L = w.L
    w.block(-0.1, L + 0.1, -3, 0.9, 0.3, A3((0.55, 0.55, 0.53)))
    w.block(-0.2, L + 0.2, 5.5, 5.9, 0.35, WT)
    w.block(-0.3, L + 0.3, 9.9, 10.4, 0.45, WT)
    w.block(-0.5, L + 0.5, 10.4, 11.0, 0.75, WT)
    f.balusters(x0 + 4.8, x1 - 0.2, -0.9, 11.0, WT, 0.9)
    # West pavilion
    w.block(0, 4.6, -3, 12.0, 0.6, W)
    w.block(-0.3, 4.9, 11.2, 12.0, 0.95, WT)
    w.arch(2.3, 2.2, 1.0, 4.4, DARK, WT, 0.4, 0.6)
    w.arch(2.3, 1.8, 6.4, 9.2, DARK, WT, 0.35, 0.6)
    balcony(w, 1.0, 3.6, 6.4, 1.45, WT)
    for a in (0.35, 4.25):
        w.block(a - 0.35, a + 0.35, 0.9, 11.2, 0.85, WT)
    mansard(f, x0 - 0.1, x0 + 4.7, -0.9, 4.0, [(0, 12.0), (0.7, 16.6), (1.5, 17.4)], BK, BK)
    dormer(f, x0 + 2.3, 2.2, 12.0, 15.6, WT, BK, y=-0.75)
    # Nine bays
    n = 9
    for k in range(n):
        c = 4.6 + (k + 0.5) * (L - 4.6) / n
        w.arch(c, 1.3, 1.2, 4.3, DARK, WT, 0.28)
        w.rect(c - 0.6, c + 0.6, 6.3, 9.3, 0.06, DARK)
        w.block(c - 0.85, c + 0.85, 9.3, 9.65, 0.3, WT)
        for s in (-1, 1):
            w.block(c + s * 0.72 - 0.13, c + s * 0.72 + 0.13, 6.3, 9.3, 0.22, WT)
        if k % 2 == 0:
            balcony(w, c - 0.95, c + 0.95, 6.3, 0.85, WT)
        dormer(f, x0 + c, 1.25, 11.0, 13.8, WT, BK, y=0.85, depth=1.6, round_top=False)
    mansard(f, x0 + 4.7, x1, -0.3, 8.5, [(0.45, 11.0), (1.5, 14.7), (2.4, 15.2)], BK, A3(BK, 1.3))


def pabellon(m, z):
    """The low white pavilion in front of the east house (the Varsovienne): oval windows, a cornice with a parapet, and a round drum
    under a dark dome at its corner on the street."""
    W = A3((0.75, 0.74, 0.70))
    T = A3((0.83, 0.82, 0.79))
    D = A3((0.16, 0.17, 0.18))
    H = 3.9
    f = Frame(m, z, PO, PL)
    rs = rings(VOUT)
    for p, q in zip(rs[0], np.roll(rs[0], -1, 0)):
        w = Wall(f, p, q, world=True)
        w.rect(0, w.L, -3, H + 0.7, 0, W)
        w.block(-0.1, w.L + 0.1, -3, 0.5, 0.2, A3(W, 0.85))
        w.block(-0.1, w.L + 0.1, H - 0.5, H - 0.15, 0.3, T)
        w.block(-0.05, w.L + 0.05, H + 0.55, H + 0.75, 0.2, T)
        if w.L > 2.5:
            n = max(1, int(round(w.L / 3.2)))
            for k in range(n):
                oval(w, (k + 0.5) * w.L / n, 2.1, 0.55, 0.85, 0, DARK, T)
    lid(m, rs, z + H + 0.6, A3((0.40, 0.39, 0.37)))
    c = local(f, DRUM)
    r = 2.9
    f.turn(
        *c,
        [
            (r, -3, W),
            (r, 4.3, T),
            (r + 0.3, 4.6, T),
            (r + 0.3, 4.9, D),
            (r - 0.1, 5.3, D),
            (r - 1.0, 5.9, D),
            (1.0, 6.25, D),
            (0.45, 6.4, D),
            (0.45, 6.9, T),
            (0, 7.0, T),
        ],
        28,
    )
    for k in range(6):
        a = -np.pi / 2 + (k - 2.5) * 0.62
        n = np.array((np.cos(a), np.sin(a)))
        d = np.array((-n[1], n[0]))
        p = np.array(c) + n * (r - 0.02)
        w = Wall(f, p - d * 0.9, p + d * 0.9)
        oval(w, 0.9, 2.4, 0.55, 0.85, 0, DARK, T)


def palm(m, x, y, z, H, lean=(0.0, 0.0)):
    """A Canary palm: a thick grey trunk, a dark crown, and fronds that rise and then droop."""
    TR = (0.33, 0.29, 0.23)
    LF = (0.10, 0.17, 0.065)
    top = np.array((x + lean[0], y + lean[1], z + H))
    seg = 6
    for i in range(seg):
        t0, t1 = i / seg, (i + 1) / seg
        p = np.array((x, y, z)) + (top - (x, y, z)) * t0
        q = np.array((x, y, z)) + (top - (x, y, z)) * t1
        m.bar(p, q, 0.9 - 0.25 * t0, TR)
    m.bar(top - (0, 0, 0.3), top + (0, 0, 1.0), 1.4, LF)
    rg = np.random.default_rng(int(abs(x * 10)))
    for k in range(22):
        a = k * 2.4 + rg.uniform(-0.2, 0.2)
        up = 0.9 if k % 2 else 0.35
        L = 4.6 * rg.uniform(0.85, 1.1)
        d = np.array((np.cos(a), np.sin(a), 0.0))
        s = np.array((-d[1], d[0], 0.0))
        P = []
        for u in np.linspace(0, 1, 6):
            P.append(top + (0, 0, 0.7) + d * L * u + np.array((0, 0, (up * 2.4 - 3.6 * u) * u)))
        for i in range(5):
            u0, u1 = i / 5, (i + 1) / 5
            w0, w1 = 0.55 * np.sin(np.pi * max(u0, 0.12)), 0.55 * np.sin(np.pi * u1)
            m.quad([P[i] - s * w0, P[i + 1] - s * w1, P[i + 1] + s * w1, P[i] + s * w0], LF)


def esquina(m, z):
    """The cream corner building at Mac Iver: a dark brown ground floor with shopfronts, eight floors of windows over a balcony band,
    a cornice, a top floor set back, and a dark sign down the corner."""
    S = A3((0.66, 0.61, 0.50))
    T = A3((0.74, 0.70, 0.60))
    B = A3((0.27, 0.19, 0.14))
    H = 30.4
    f = Frame(m, z, EO, EL)
    rs = rings(EOUT)
    rows = [(5.6 + 3.1 * i + 0.7, 5.6 + 3.1 * i + 2.5, 1.2, False) for i in range(8)]
    walls(f, rs, H, S, T, 0.6, rows, bay=2.9, plinth=B)
    for p, q in zip(rs[0], np.roll(rs[0], -1, 0)):
        w = Wall(f, p, q, world=True)
        w.block(-0.05, w.L + 0.05, -3, 5.0, 0.32, B)
        w.block(-0.25, w.L + 0.25, 5.0, 5.55, 0.7, T)
        w.block(-0.2, w.L + 0.2, 24.2, 24.6, 0.55, T)
        if w.L > 3:
            n = max(1, int(round(w.L / 2.9)))
            for k in range(n):
                c = (k + 0.5) * w.L / n
                w.rect(c - w.L / n / 2 + 0.35, c + w.L / n / 2 - 0.35, 0.4, 4.2, 0.36, DARK)
    lid(m, rs, z + H, A3((0.36, 0.34, 0.31)))
    attic(f, rs, 1.8, H, H + 3.2, S, T, DARK, 2.9, 1.2, A3((0.34, 0.32, 0.30)))
    m.box((-3675.9, -2656.3), (0.5, 0.25), (-0.25, 0.5), z + 8.0, z + 23.0, (0.07, 0.055, 0.045))


def rombo(m, z):
    """A tower in a lattice of glass diamonds. The glass rises over the roof towards the south-west corner, which gives it a point."""
    G = A3((0.11, 0.14, 0.165))
    BAR = A3((0.36, 0.38, 0.40))
    H, RISE, RUN = 58.0, 12.0, 30.0
    WD, HD = 3.0, 5.4  # each diamond: width and height
    P = ccw(ROUT)
    SWc = np.array(ROUT[1])
    f = Frame(m, z, tuple(SWc), (0, 1))
    top = lambda p: H + RISE * max(0.0, 1 - np.hypot(*(np.asarray(p) - SWc)) / RUN)
    K = 1000  # keeps the lattice coordinates positive, so that the shading never reads them as the foot of a wall
    U = lambda u, h: (1.5 * (u / WD + h / HD + K), 4.1 * (-u / WD + h / HD + K))
    u0 = 0.0
    for p, q in zip(P, np.roll(P, -1, 0)):
        w = Wall(f, p, q, world=True)
        L = w.L
        tp, tq = top(p), top(q)
        m.quad(
            [w.at(0, 0, -3), w.at(L, 0, -3), w.at(L, 0, tq), w.at(0, 0, tp)],
            G,
            0.75,
            [U(u0, -3), U(u0 + L, -3), U(u0 + L, tq), U(u0, tp)],
        )
        w.block(-0.05, L + 0.05, -3, 4.2, 0.2, A3((0.05, 0.06, 0.07)))
        # The lattice: lines u/WD + h/HD = k and -u/WD + h/HD = k, cut to the wall
        tt = lambda a: tp + (tq - tp) * a / L
        for sgn in (1, -1):
            for k in np.arange(np.floor(-(u0 + L) / WD) - 2, np.ceil((u0 + L) / WD + (H + RISE) / HD) + 2):
                hh = lambda a: HD * (k - sgn * (u0 + a) / WD)
                a0, a1 = 0.0, L
                for g in (lambda a: hh(a) - 4.2, lambda a: tt(a) - hh(a)):  # above the ground floor, below the top
                    ga, gb = g(0.0), g(L)
                    if ga < 0 and gb < 0:
                        a0, a1 = 1.0, 0.0
                    elif (ga < 0) != (gb < 0):
                        c = ga / (ga - gb) * L
                        a0, a1 = (max(a0, c), a1) if ga < 0 else (a0, min(a1, c))
                if a1 - a0 > 0.2:
                    m.bar(w.at(a0, 0.12, hh(a0)), w.at(a1, 0.12, hh(a1)), 0.2, BAR)
        w.block(-0.1, L + 0.1, 3.9, 4.3, 0.3, BAR)
        u0 += L
    lid(m, [P], z + H, A3((0.17, 0.18, 0.19)))
    g = Polygon(P).buffer(-6, join_style=2)
    lid(m, [ccw(np.array(g.exterior.coords)[:-1])], z + H + 2.5, A3((0.22, 0.23, 0.24)))
    for r in [ccw(np.array(g.exterior.coords)[:-1])]:
        for p, q in zip(r, np.roll(r, -1, 0)):
            Wall(f, p, q, world=True).rect(0, np.hypot(*(q - p)), H, H + 2.5, 0, A3((0.26, 0.27, 0.28)))


def cafe(m, z):
    """A tower with glass to the east and the west, in bands of dark glass and pale spandrels, and blind brown faces to the south and north."""
    G = A3((0.045, 0.07, 0.085))
    SP = A3((0.44, 0.46, 0.45))
    BR = A3((0.43, 0.33, 0.23))
    H = 60.0
    P = ccw(COUT)
    f = Frame(m, z, tuple(P[0]), (0, 1))
    for p, q in zip(P, np.roll(P, -1, 0)):
        w = Wall(f, p, q, world=True)
        L = w.L
        if abs(w.n[0]) > abs(w.n[1]):
            m.quad(
                [w.at(0, 0, -3), w.at(L, 0, -3), w.at(L, 0, H), w.at(0, 0, H)],
                G,
                0.75,
                [(0, -3), (L, -3), (L, H), (0, H)],
            )
            for h in np.arange(4.6, H - 2, 3.7):
                w.rect(-0.02, L + 0.02, h, h + 1.05, 0.05, SP)
        else:
            w.rect(0, L, -3, H, 0, BR)
            if L > 6:
                for a in np.arange(3.0, L - 1, 3.0):
                    w.block(a - 0.06, a + 0.06, 4.5, H - 1, 0.04, A3(BR, 0.85))
        w.block(-0.05, L + 0.05, -3, 4.3, 0.25, A3((0.05, 0.055, 0.06)))
        w.block(-0.1, L + 0.1, H - 1.0, H + 0.3, 0.15, BR)
    lid(m, [P], z + H, A3((0.30, 0.29, 0.28)))
    Frame(m, z, (-3700.0, -2560.0), (0, 1)).box(-4, 4, -6, 6, H, H + 3.5, A3((0.36, 0.35, 0.33)))


def build(m, zat):
    palacio(m, zat(*PO) + 0.2)
    pabellon(m, zat(*DRUM) + 0.1)
    for (x, y), h in PALMS:
        palm(m, x, y, zat(x, y), h, (0.3, -0.2))
    esquina(m, zat(*EO) + 0.2)
    rombo(m, zat(-3727, -2570) + 0.2)
    cafe(m, zat(-3700, -2562) + 0.2)
