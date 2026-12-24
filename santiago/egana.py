"""Mall Plaza Egaña, modelled by hand from a photo from the corner of Larraín and Ossa: a block of blue glass at the corner, under a thin
white roof, the glass office tower behind it with the sign of the mall, a box in a thick dark frame beside it, and the long front on Ossa in horizontal bands of
beige, grey and dark panels, green walls and glass, with shopfronts below and a glass floor on top. Two palms in front.
The plan follows the mapped outline. Heights are estimated from the photo, and the backs, away from the two streets, are plainer."""

import numpy as np
from churches import Frame, Wall, A3, DARK
from heritage import frame, world, ccw, lid
from agustinas import palm

MALL = 'bff85644-8c6a-4265-aa18-208be89fa46c'
TORRE = '862c2e9a-8d23-47a8-813d-eaf02b5ef208'
IDS = {MALL, TORRE}

OUT = [
    (3575.2, -3786.5),
    (3453.9, -3806.1),
    (3455.2, -3814.6),
    (3461.2, -3851.5),
    (3434.2, -3855.8),
    (3452.3, -3971.7),
    (3469.8, -3969.0),
    (3492.7, -3965.2),  # the glass block that stands out here is drawn apart
    (3507.4, -3962.9),
    (3507.7, -3964.5),
    (3554.2, -3957.0),
    (3557.4, -3956.6),
    (3543.6, -3872.2),
    (3611.8, -3861.2),
    (3614.1, -3875.1),
    (3629.2, -3872.7),
    (3614.2, -3780.2),
]
# The glass block at the corner: the part of the outline that stands out towards Larraín, closed along the main body
GOUT = [
    (3469.8, -3969.0),
    (3472.4, -3984.7),
    (3495.2, -3980.8),
    (3492.7, -3965.2),
    (3490.8, -3953.4),
    (3467.9, -3957.2),
]
SW = (3452.3, -3971.7)  # the corner of the dark frame
# The office tower behind it, on Larraín, simplified to four corners
TOUT = [(3492.7, -3965.2), (3495.2, -3980.8), (3557.0, -3970.9), (3554.6, -3956.9)]
PALMS = [((3441.0, -3950.0), 17.0), ((3443.0, -3938.0), 18.5)]

MO, ML = frame((3434.2, -3855.8), (3452.3, -3971.7))  # the front on Ossa, from the west
H, HG, HT = 21.0, 29.0, 62.0

# East, north, radius, height: for the camera and the labels
TOPS = [
    *[(*world(MO, ML, x, y), 40, H + 2) for x in (-45, 5, 50) for y in (30, 75)],
    (3482, -3970, 16, HG + 3),
    *[(x, -3968, 14, HT + 1) for x in (3505, 3526, 3547)],
    (3560, -3830, 40, H + 2),
]

G = A3((0.035, 0.07, 0.11))
FR = A3((0.15, 0.15, 0.165))
PANEL = [A3((0.62, 0.56, 0.46)), A3((0.50, 0.48, 0.45)), A3((0.70, 0.67, 0.60)), A3((0.27, 0.27, 0.28))]
GREEN = A3((0.13, 0.22, 0.08))


def glass(w, a0, a1, h0, h1, o=0.06, col=G, a=0.75):
    w.f.m.quad(
        [w.at(a0, o, h0), w.at(a1, o, h0), w.at(a1, o, h1), w.at(a0, o, h1)],
        col,
        a,
        [(a0, h0), (a1, h0), (a1, h1), (a0, h1)],
    )


def bands(w, a0, a1, h0, h1, rg, green=0.25, clear=0.15):
    """Rows of horizontal strips of panel, green wall or glass, of random lengths, each row standing a little out or in."""
    h = h0
    while h < h1 - 0.5:
        t = min(rg.choice([1.1, 1.5, 2.0, 2.4]), h1 - h)
        a = a0
        while a < a1 - 0.3:
            b = min(a + rg.uniform(4, 14), a1)
            if a1 - b < 2:
                b = a1
            o = rg.choice([0.15, 0.3, 0.45])
            k = rg.random()
            if k < green:
                w.rect(a, b, h, h + t, o, GREEN * rg.uniform(0.8, 1.2))
            elif k < green + clear:
                glass(w, a, b, h, h + t, o)
            else:
                w.block(a, b, h, h + t - 0.08, o, PANEL[rg.integers(len(PANEL))] * rg.uniform(0.93, 1.07))
            a = b
        h += t


def shops(w, a0, a1, h1=4.6, bay=6.0):
    n = max(1, int(round((a1 - a0) / bay)))
    for k in range(n):
        c = a0 + (k + 0.5) * (a1 - a0) / n
        glass(w, c - (a1 - a0) / n / 2 + 0.4, c + (a1 - a0) / n / 2 - 0.4, 0.3, h1, 0.2, A3((0.04, 0.05, 0.06)))
    for k in range(n + 1):
        a = a0 + k * (a1 - a0) / n
        w.block(max(a - 0.35, a0), min(a + 0.35, a1), -3, h1 + 0.4, 0.4, FR)
    w.block(a0, a1, h1, h1 + 0.6, 0.5, FR)


def mall(m, z):
    """The main body: the long front on Ossa and the front on Larraín in bands, the box in a dark frame at the corner, plain backs."""
    B = A3((0.48, 0.47, 0.45))
    f = Frame(m, z, MO, ML)
    P = ccw(OUT)
    rg = np.random.default_rng(11)
    for p, q in zip(P, np.roll(P, -1, 0)):
        w = Wall(f, p, q, world=True)
        L = w.L
        w.rect(0, L, -3, H, 0, B)
        front = w.n[0] < -0.8 or w.n[1] < -0.8  # facing Ossa or Larraín
        if L < 3:
            continue
        if front:
            shops(w, 0, L)
            bands(w, 0, L, 5.6, 16.6, rg)
            glass(w, 0, L, 16.6, 20.2, 0.1)
            for a in np.arange(0, L + 0.1, L / max(1, round(L / 3))):
                w.block(max(a - 0.08, 0), min(a + 0.08, L), 16.6, 20.2, 0.18, FR)
            w.block(-0.2, L + 0.2, 20.2, H, 0.5, FR)
        else:
            w.block(0, L, -3, 4.5, 0.15, A3(B, 0.8))
            bands(w, 0, L, 5.0, 18.0, rg, green=0.08, clear=0.05)
            w.block(-0.1, L + 0.1, H - 0.6, H, 0.3, FR)
    lid(m, [P], z + H, A3((0.38, 0.37, 0.35)))

    # The box in a thick dark frame, on both sides of the corner: two floors of glass inside, a little higher than the rest
    for p, q in ((world(MO, ML, 38.6, 0), SW), (SW, (3469.8, -3969.0))):
        w = Wall(f, p, q, world=True)
        L = w.L
        w.block(0, L, 9.0, H + 2.0, 1.2, A3((0.40, 0.39, 0.37)), 0.0)
        glass(w, 1.0, L - 1.0, 13.5, H + 1.0, 1.25)
        for h in (17.2,):
            w.block(1.0, L - 1.0, h - 0.15, h + 0.15, 1.3, FR)
        for a in np.linspace(1.0, L - 1.0, max(2, int(L / 3.2)) + 1):
            w.block(a - 0.07, a + 0.07, 13.5, H + 1.0, 1.32, FR)
        w.block(-0.5, L + 0.5, H + 1.0, H + 2.4, 2.0, FR, -0.2)
        w.block(-0.5, 1.0, 8.4, H + 2.4, 2.0, FR, -0.2)
        w.block(L - 1.0, L + 0.5, 8.4, H + 2.4, 2.0, FR, -0.2)
        w.block(-0.5, L + 0.5, 8.4, 9.4, 2.0, FR, -0.2)
        bands(w, 1.0, L - 1.0, 9.4, 13.5, rg, green=0.35, clear=0.0)


def corner(m, z):
    """The glass block at the corner: blue glass on every side, a large dark frame drawn on it, and a thin white roof that flies out."""
    W = A3((0.80, 0.80, 0.78))
    f = Frame(m, z, GOUT[2], (0, 1))
    P = ccw(GOUT)
    for p, q in zip(P, np.roll(P, -1, 0)):
        w = Wall(f, p, q, world=True)
        L = w.L
        glass(w, 0, L, -3, HG, 0.0, A3((0.03, 0.075, 0.13)))
        for a in np.arange(0, L + 0.1, L / max(1, round(L / 1.6))):
            w.block(max(a - 0.05, 0), min(a + 0.05, L), 0, HG, 0.1, A3((0.30, 0.32, 0.35)))
        for h in np.arange(4.2, HG, 3.9):
            w.block(0, L, h - 0.1, h + 0.1, 0.12, A3((0.30, 0.32, 0.35)))
        if L > 12 and w.n[1] < 0.5:  # the dark frame, on the faces seen from the street
            for a0, a1, h0, h1 in (
                (2.0, L - 2.0, 4.0, 5.0),
                (2.0, L - 2.0, HG - 6.0, HG - 5.0),
                (2.0, 3.0, 4.0, HG - 5.0),
                (L - 3.0, L - 2.0, 4.0, HG - 5.0),
            ):
                w.block(a0, a1, h0, h1, 0.5, FR)
        w.block(-0.1, L + 0.1, -3, 0.4, 0.3, FR)
    lid(m, [P], z + HG, A3((0.36, 0.36, 0.36)))
    # The roof: a thin plate that flies out two metres, rising a little to the south-west
    c = np.mean(P, 0)
    R = [c + (p - c) * 1.18 for p in P]
    for k in range(len(R)):
        a, b = R[k], R[(k + 1) % len(R)]
        ha = HG + 1.6 + 1.2 * (a[1] < c[1])
        hb = HG + 1.6 + 1.2 * (b[1] < c[1])
        m.quad([(*a, z + ha - 0.5), (*b, z + hb - 0.5), (*b, z + hb), (*a, z + ha)], W)
    A = np.array(R)
    hs = [HG + 1.6 + 1.2 * (p[1] < c[1]) for p in R]
    for k in range(1, len(R) - 1):
        m.quad([(*A[0], z + hs[0]), (*A[k], z + hs[k]), (*A[k + 1], z + hs[k + 1]), (*A[k + 1], z + hs[k + 1])], W)
        m.quad(
            [
                (*A[0], z + hs[0] - 0.5),
                (*A[k + 1], z + hs[k + 1] - 0.5),
                (*A[k], z + hs[k] - 0.5),
                (*A[k], z + hs[k] - 0.5),
            ],
            W,
        )


def torre(m, z):
    """The office tower behind the corner, on Larraín: a slab of glass in a white frame over two floors of shops, a strip of white
    louvres at its west end, a white pier down the middle of its long face, and the dark green sign of the mall at the top of its
    west end, over the glass block."""
    W = A3((0.78, 0.77, 0.74))
    GT = A3((0.04, 0.075, 0.10))
    P = ccw(TOUT)
    f = Frame(m, z, tuple(P[0]), (0, 1))
    for p, q in zip(P, np.roll(P, -1, 0)):
        w = Wall(f, p, q, world=True)
        L = w.L
        west = w.n[0] < -0.8
        w.rect(0, L, -3, HT, 0, W)
        if west:
            # The sign: a green wall with the red mark and the name in white, from over the glass block to the top
            w.block(1.5, L - 1.5, HG + 2.5, HT - 1.0, 0.35, A3((0.025, 0.04, 0.025)))
            c, h = L / 2, HT - 6.5
            w.ring(c, h, 2.0, 3.0, 0.45, (0.80, 0.08, 0.10), 0, 2 * np.pi, 24)
            w.block(c - 3.8, c + 3.8, h - 5.4, h - 4.4, 0.45, W)
            continue
        a0 = 7.5 if w.n[1] < -0.8 else 1.2  # the long face on Larraín starts with the louvres
        shops(w, a0, L - 1.2, 4.2)
        w.block(0, L, 4.6, 8.6, 0.25, W)
        for k in range(max(1, int((L - a0) / 6))):
            glass(
                w,
                a0 + 1.0 + k * (L - a0 - 2) / max(1, int((L - a0) / 6)),
                a0 + 0.2 + (k + 1) * (L - a0 - 2) / max(1, int((L - a0) / 6)),
                5.3,
                8.0,
                0.3,
                GT,
            )
        glass(w, a0, L - 1.0, 8.6, HT - 1.2, 0.15, GT)
        for a in (0.0, L - 1.0):
            w.block(a, a + 1.0, -3, HT, 0.5, W)
        w.block(-0.2, L + 0.2, HT - 1.2, HT, 0.55, W)
        if w.n[1] < -0.8:
            w.block(a0 - 1.0, a0, -3, HT, 0.5, W)
            for h in np.arange(9.0, HT - 1.5, 0.9):
                w.block(1.0, a0 - 1.0, h, h + 0.25, 0.45, W, 0.1)
            w.rect(1.0, a0 - 1.0, 8.6, HT - 1.2, 0.05, A3((0.10, 0.11, 0.12)))
            w.block(0.6 * L - 0.6, 0.6 * L + 0.6, 8.6, HT, 0.5, W)
    lid(m, [P], z + HT, A3((0.40, 0.40, 0.39)))


def build(m, zat):
    z = zat(*MO) + 0.2
    mall(m, z)
    corner(m, z)
    torre(m, zat(3526, -3970) + 0.2)
    for (x, y), h in PALMS:
        palm(m, x, y, zat(x, y), h, (0.4, 0.2))
