"""Landmarks modelled by hand from photos: Torre Entel, Torre Telefonica, La Moneda, Estadio Nacional, the Bahai Temple and masts. The churches and the San Cristobal statue are in churches.py, the Palacio de Bellas Artes and Terraza Neptuno in civic.py, the Biblioteca Nacional, Estación Central and the Museo de Historia Natural in heritage.py, the Ex Congreso, Tribunales, Mercado Central and Estación Mapocho in centro.py, Derecho, the north side of the Plaza de Armas and the GAM in downtown.py, and both Casas Centrales, the Teatro Municipal, the Bolsa, the Club de la Unión, La Merced, Titanium and the Universidad San Sebastián in alameda.py, Plaza Baquedano with the Edificios Turri in baquedano.py, and the north side of Agustinas across from the Teatro Municipal (the Palacio Subercaseaux, the corner at Mac Iver and two towers) in agustinas.py, Mall Plaza Egaña in egana.py, and the World Trade Center, the low parts of Costanera Center, Torre 1 and the footbridge over Vitacura in costanera.py, and the Edificio Campvs 80 with its mural in campvs.py.
Coordinates are metres east and north of Costanera Center."""

import numpy as np, churches, civic, heritage, centro, downtown, alameda, baquedano, agustinas, egana, costanera, campvs

# East, north, radius, height: for the camera and the labels
HIGH = (
    churches.TOPS
    + civic.TOPS
    + heritage.TOPS
    + centro.TOPS
    + downtown.TOPS
    + alameda.TOPS
    + baquedano.TOPS
    + agustinas.TOPS
    + egana.TOPS
    + costanera.TOPS
    + campvs.TOPS
)
TEL = 'f3046704-1f49-480a-942c-695670cbcdc2'
MON = '574b185f-4272-46be-b263-9c7f60d1cfff'
NAC = '604f7f03-bc39-4439-8b20-e394bb7a02e6'
BAH = 'ebb667e0-b822-4b0f-9d5c-ac5badd86d30'
ENTEL = (-4534, -3146)  # Overture infrastructure layer, 127.35 m; not in the buildings layer
WHITE = (0.62, 0.65, 0.70)
STONE = (0.70, 0.68, 0.62)
CONC = (0.46, 0.42, 0.36)
STEEL = (0.55, 0.57, 0.60)
TOPS = [
    (*ENTEL, 128),
    (-2385, -2280, 144),
    (-2366, -2270, 126),
    (-2437, -966, 30),
    (8937, -6459, 32),
    *[(-276 + a, -5277 + b, 18) for a in (-80, 0, 80) for b in (-120, -60, 0, 60, 120)],
    *[
        (-4390 + 0.989 * x - 0.148 * y, -2892 + 0.148 * x + 0.989 * y, 22)
        for x in (15, 52, 90)
        for y in (-15, -55, -95)
    ],
]  # x, y, height, to keep the camera out


def replaces(r, part, g, x, y):
    """True if the mapped shape must be left out because build() draws it."""
    if part and r[0] == TEL and (r[2] or 0) >= 100:
        return True
    if part and r[0] == alameda.TIT and (r[2] or 0) >= 100:
        return True
    if (
        r[0] in (MON, NAC, BAH)
        or r[0]
        in churches.IDS
        | civic.IDS
        | heritage.IDS
        | centro.IDS
        | downtown.IDS
        | alameda.IDS
        | baquedano.IDS
        | agustinas.IDS
        | egana.IDS
        | costanera.IDS
        | campvs.IDS
    ):
        return True
    return np.hypot(x - ENTEL[0], y - ENTEL[1]) < 14 and g.area < 900


def style(r, part):
    if r[0] == TEL:
        return WHITE, 0


class Mesh:
    def __init__(s):
        s.v = []
        s.i = []
        s.n = 0

    def quad(s, p, col, a=0.0, uv=None):
        p = np.asarray(p, float)
        n = np.cross(p[1] - p[0], p[2] - p[0])
        n /= np.linalg.norm(n) + 1e-9
        e = np.zeros((4, 12), 'f4')
        e[:, 0] = p[:, 0]
        e[:, 1] = p[:, 2]
        e[:, 2] = -p[:, 1]
        e[:, 3:6] = (n[0], n[2], -n[1])
        e[:, 8:11] = col
        e[:, 11] = a
        if uv is not None:
            e[:, 6:8] = uv
        s.v.append(e)
        s.i.append(np.array([0, 1, 2, 0, 2, 3]) + s.n)
        s.n += 4

    def lathe(s, x, y, z, prof, seg=32):
        """prof: (radius, height, colour, style) rings from the bottom up; colour and style apply to the band above."""
        t = np.linspace(0, 2 * np.pi, seg + 1)
        c = np.stack([np.cos(t), np.sin(t)], 1)
        for (r0, h0, col, a), (r1, h1, *_) in zip(prof, prof[1:]):
            for k in range(seg):
                p = [
                    (*(c[k] * r0 + (x, y)), z + h0),
                    (*(c[k + 1] * r0 + (x, y)), z + h0),
                    (*(c[k + 1] * r1 + (x, y)), z + h1),
                    (*(c[k] * r1 + (x, y)), z + h1),
                ]
                if r0 < 0.01:
                    p = [p[0], p[2], p[3], p[3]]
                u = t[k] * max(r0, r1), t[k + 1] * max(r0, r1)
                s.quad(p, col, a, [(u[0], h0), (u[1], h0), (u[1], h1), (u[0], h1)])

    def box(s, o, u, v, z0, z1, col, a=0.0, top=None):
        """Box from corner o along u and v (counter-clockwise), between two heights."""
        o, u, v = (np.asarray(q, float) for q in (o, u, v))
        c = [o, o + u, o + u + v, o + v]
        d = 0
        for k in range(4):
            p, q = c[k], c[(k + 1) % 4]
            l = np.hypot(*(q - p))
            s.quad(
                [(*p, z0), (*q, z0), (*q, z1), (*p, z1)],
                col,
                a,
                [(d, z0 - s.z), (d + l, z0 - s.z), (d + l, z1 - s.z), (d, z1 - s.z)],
            )
            d += l
        s.quad([(*q, z1) for q in c], col if top is None else top)

    def bar(s, p, q, w, col):
        """Thin square bar between two 3D points."""
        p, q = np.asarray(p, float), np.asarray(q, float)
        d = (q - p) / np.linalg.norm(q - p)
        a = np.cross(d, (0, 0, 1) if abs(d[2]) < 0.9 else (1, 0, 0))
        a /= np.linalg.norm(a)
        b = np.cross(d, a)
        w /= 2
        c = [a * w + b * w, -a * w + b * w, -a * w - b * w, a * w - b * w]
        for k in range(4):
            s.quad([p + c[k], q + c[k], q + c[(k + 1) % 4], p + c[(k + 1) % 4]], col)

    def mast(s, x, y, z0, z1, w0, w1, cols, step=6.0, t=0.35):
        n = max(2, int((z1 - z0) / step))
        L = lambda f, k: np.array(
            [
                x + (1, 1, -1, -1)[k % 4] * (w0 + (w1 - w0) * f) / 2,
                y + (1, -1, -1, 1)[k % 4] * (w0 + (w1 - w0) * f) / 2,
                z0 + (z1 - z0) * f,
            ]
        )
        for j in range(n):
            c = cols[j % len(cols)]
            for k in range(4):
                s.bar(L(j / n, k), L((j + 1) / n, k), t, c)
                s.bar(L(j / n, k), L((j + 1) / n, k + 1), t * 0.6, c)

    def done(s):
        return np.concatenate(s.v), np.concatenate(s.i)


def entel(m, z):
    x, y = ENTEL
    m.z = z
    D = (0.05, 0.055, 0.065)
    G = (0.04, 0.10, 0.18)
    m.lathe(
        x,
        y,
        z,
        [
            (4.9, -3, CONC, 0),
            (4.7, 63, CONC, 0),
            (8.3, 67, STONE, 0),
            (8.3, 70, G, 0.75),
            (8.0, 72, STONE, 0),
            (7.8, 72.5, D, 0),
            (7.8, 82.5, STONE, 0),
            (8.7, 83.2, STONE, 0),
            (8.7, 84.2, CONC, 0),
            (6.4, 84.4, CONC, 0),
            (6.4, 87.5, STONE, 0),
            (8.7, 88, G, 0.75),
            (8.7, 94, STONE, 0),
            (8.7, 95, CONC, 0),
            (5.6, 95.2, CONC, 0),
            (5.6, 98, STONE, 0),
            (8.6, 98.3, STONE, 0),
            (8.6, 99.6, CONC, 0),
            (5.2, 99.8, CONC, 0),
            (5.2, 102.5, STONE, 0),
            (8.3, 102.8, STONE, 0),
            (8.3, 104, CONC, 0),
            (4.8, 104.2, CONC, 0),
            (4.8, 107, STONE, 0),
            (6.2, 107.3, STONE, 0),
            (6.2, 108.5, CONC, 0),
            (0, 108.6, CONC, 0),
        ],
        40,
    )
    for h in (86, 97, 101.3, 105.6):  # microwave dishes
        for a in np.arange(0, 6.28, 0.7) + h:
            p = np.array([x + np.cos(a) * 7.4, y + np.sin(a) * 7.4, z + h])
            t = np.array([-np.sin(a), np.cos(a), 0]) * 1.0
            up = np.array([0, 0, 1.0])
            m.quad([p - t - up, p + t - up, p + t + up, p - t + up], (0.75, 0.74, 0.70))
    m.mast(x, y, z + 108, z + 120.5, 2.6, 1.6, [(0.60, 0.14, 0.08), (0.7, 0.68, 0.65)], 2.5, 0.3)
    m.bar((x, y, z + 120), (x, y, z + 127.4), 0.35, (0.7, 0.68, 0.65))


def telefonica(m, z):
    m.z = z
    o = np.array([-2385.0, -2293])
    u = np.array([-2338.0, -2273]) - o
    v = np.array([-2397.0, -2266]) - o + np.array([0.0, 0])
    L = np.hypot(*u)
    e = u / L
    n = np.array([-e[1], e[0]])
    W = 29.0
    v = n * W  # e: along the slab to the east, n: to the north
    P = lambda a, b: o + e * a + n * b
    m.box(
        P(0.5, 2), e * (L - 1), n * (W - 4), z - 3, z + 118.6, (0.03, 0.07, 0.10), 1.0, WHITE
    )  # glass body, kept behind the white end walls
    for a, w, h in ((0, 5, 122), (9, 4, 122), (L - 6, 6, 116)):
        m.box(P(a, 0), e * w, n * W, z - 3, z + h, WHITE)  # white frame columns
    m.box(P(4.8, 1.2), e * 4.4, n * (W - 2.4), z - 3, z + 121, (0.03, 0.10, 0.09), 0.75, WHITE)  # dark green slot
    m.box(
        P(L - 0.5, 13.2), e * 0.65, n * 2, z + 24, z + 112, (0.03, 0.06, 0.09), 0.75, WHITE
    )  # narrow window strip on the east end
    for h in np.arange(5, 118, 3.8):  # west end: a small window and a panel joint on every floor
        m.box(P(-0.12, 10.5), e * 0.3, n * 3.2, z + h, z + h + 1.3, (0.03, 0.05, 0.07))
        m.box(P(-0.06, -0.06), e * 0.2, n * (W + 0.12), z + h + 2.5, z + h + 2.68, (0.42, 0.44, 0.48))
    for h in (20, 45, 58, 84, 97):
        m.box(P(4.5, 0.2), e * 5, n * (W - 0.4), z + h, z + h + 4, WHITE)
    a0, a1 = 13.0, L - 6
    for b, s in ((W - 2, 1), (2, -1)):  # diagonal bracing on both long faces
        q = lambda a, h: (*P(a, b + s * 0.5), z + h)
        for h0, h1, k in ((6, 84, 6), (92, 117, 2)):
            N = k
            w = (h1 - h0) / N
            half = (a1 - a0) / 2
            for j in range(N):
                for i in range(2):
                    l = a0 + i * half
                    m.bar(q(l, h0 + j * w), q(l + half, h0 + (j + 1) * w), 0.95, WHITE)
                    m.bar(q(l, h0 + (j + 1) * w), q(l + half, h0 + j * w), 0.95, WHITE)
        m.bar(q(a0, 85), q(a1, 85), 1.4, WHITE)
        m.bar(q(a0, 91), q(a1, 91), 1.4, WHITE)
        for i in range(8):
            l = a0 + (a1 - a0) * i / 8
            t = (a1 - a0) / 8
            m.bar(q(l, 85 if i % 2 else 91), q(l + t, 91 if i % 2 else 85), 0.8, WHITE)
    for i in range(6):  # curved roof canopy
        f = lambda i: (12 + (L - 14) * i / 6, 124.5 - 9 * (i / 6) ** 2)
        (p, h), (q_, k) = f(i), f(i + 1)
        A, B = P(p, 0.8), P(q_, 0.8)
        C_, D_ = P(q_, W - 0.8), P(p, W - 0.8)
        m.quad([(*A, z + h), (*B, z + k), (*C_, z + k), (*D_, z + h)], (0.25, 0.26, 0.28))
        m.quad([(*D_, z + h - 1.5), (*C_, z + k - 1.5), (*B, z + k - 1.5), (*A, z + h - 1.5)], (0.2, 0.2, 0.22))
        for X, Y in ((A, B), (C_, D_)):
            hx, hy = (h, k) if X is A else (k, h)
            m.quad([(*X, z + hx - 1.5), (*Y, z + hy - 1.5), (*Y, z + hy), (*X, z + hx)], (0.3, 0.31, 0.33))
    m.box(P(4, 9), e * 5.5, n * 9, z + 119, z + 130, (0.05, 0.22, 0.18), 0)
    m.box(P(5, 11), e * 3.6, n * 5, z + 130, z + 138, (0.05, 0.22, 0.18), 0)  # the phone's aerial
    for h in range(131, 143, 2):
        m.box(P(4.8, 10.8), e * 4, n * 5.4, z + h, z + h + 1, (0.08, 0.30, 0.25), 0)


# La Moneda. Positions from the mapped outline and heights from photos, in metres: x east and y north along the palace walls.
MO = np.array([-4390.0, -2892])
ME = np.array([0.989, 0.148])
MN = np.array([-0.148, 0.989])
loc = lambda x, y: MO + ME * x + MN * y
LIME = np.array((0.54, 0.515, 0.455))
TRIM = np.array((0.70, 0.675, 0.61))
DARK = (0.030, 0.033, 0.038)
IRON = (0.05, 0.05, 0.05)
WOOD = (0.20, 0.085, 0.040)
LEAD = (0.150, 0.155, 0.165)


class Face:
    """One wall, seen from outside. a runs left to right, o is the distance out from the wall, h the height above the ground."""

    def __init__(s, m, p, q):
        s.m = m
        s.p = loc(*p)
        d = loc(*q) - s.p
        s.L = np.hypot(*d)
        s.d = d / s.L
        s.n = np.array([s.d[1], -s.d[0]])

    def at(s, a, o, h):
        return (*(s.p + s.d * a + s.n * o), s.m.z + h)

    def rect(s, a0, a1, h0, h1, o, col, top=None):
        s.m.quad(
            [s.at(a0, o, h0), s.at(a1, o, h0), s.at(a1, o, h1), s.at(a0, o, h1)],
            col if top is None else np.array([col, col, top, top]),
        )

    def block(s, a0, a1, h0, h1, o, col=LIME, o0=0.0):
        s.m.box(s.at(a0, o, 0)[:2], s.d * (a1 - a0), -s.n * (o - o0), s.m.z + h0, s.m.z + h1, col)

    def cornice(s, a0, a1, h, o=0.0, e=0.9, cap=True):
        """Stepped moulding ending at height h, with a soft shade on the wall below it."""
        s.rect(a0, a1, h - 2.1, h - 0.7, o + 0.03, LIME, LIME * 0.62)
        for k, (u, v, f) in enumerate(((0.95, 0.6, 0.35), (0.6, 0.3, 0.65), (0.3, 0, 1.0))):
            s.block(a0 - e * f, a1 + e * f, h - u, h - v, o + e * f, TRIM * (0.80, 0.92, 1.0)[k], o - 0.2)

    def pilaster(s, a, w, h0, h1, o=0.0, t=0.3, foot=1.5):
        if foot:
            s.block(a - w / 2 - 0.2, a + w / 2 + 0.2, h0, h0 + foot, o + t + 0.2, TRIM, o - 0.1)
        s.block(a - w / 2, a + w / 2, h0 + foot, h1, o + t, TRIM, o - 0.1)
        s.block(a - w / 2 - 0.18, a + w / 2 + 0.18, h1 - 0.55, h1, o + t + 0.2, TRIM, o - 0.1)

    def column(s, a, h0, h1, o, r=0.52):
        x, y, _ = s.at(a, o, 0)
        s.block(a - 0.75, a + 0.75, h0, h0 + 1.6, o + 0.75, TRIM)
        s.m.lathe(
            x,
            y,
            s.m.z,
            [
                (r * 1.25, h0 + 1.6, TRIM, 0),
                (r * 1.25, h0 + 1.9, TRIM, 0),
                (r, h0 + 2, TRIM, 0),
                (r * 1.02, h0 + 4.5, TRIM, 0),
                (r * 0.86, h1 - 0.5, TRIM, 0),
                (r * 1.2, h1 - 0.3, TRIM, 0),
                (r * 1.2, h1, TRIM, 0),
            ],
            14,
        )

    def barred(s, a, h, o=0.0):
        """Ground-floor window with an iron grille."""
        s.block(a - 1.15, a + 1.15, h - 0.15, h + 3.3, o + 0.08, LIME * 0.9, o - 0.05)
        s.rect(a - 0.95, a + 0.95, h, h + 3.1, o + 0.14, DARK)
        for i in range(7):
            s.block(a - 0.95 + i * 0.3, a - 0.88 + i * 0.3, h, h + 3.1, o + 0.3, IRON, o + 0.2)
        for i in range(5):
            s.block(a - 0.98, a + 0.98, h + i * 0.75, h + 0.07 + i * 0.75, o + 0.3, IRON, o + 0.2)

    def balcony(s, a, h, o=0.0, ped=False):
        """Wooden door-window with an iron balcony."""
        s.block(a - 1.0, a + 1.0, h - 0.1, h + 3.15, o + 0.1, TRIM, o - 0.05)
        s.rect(a - 0.68, a + 0.68, h, h + 2.9, o + 0.16, WOOD)
        for i in (-1, 1):
            s.rect(a + i * 0.32 - 0.23, a + i * 0.32 + 0.23, h + 0.9, h + 2.7, o + 0.2, (0.05, 0.06, 0.075))
        s.block(a - 1.35, a + 1.35, h - 0.3, h - 0.05, o + 0.75, TRIM * 0.95)
        s.block(a - 1.1, a + 1.1, h + 1.02, h + 1.1, o + 0.7, IRON, o + 0.63)
        for i in range(11):
            s.block(a - 1.1 + i * 0.215, a - 1.05 + i * 0.215, h, h + 1.05, o + 0.7, IRON, o + 0.65)
        if ped:
            s.block(a - 1.5, a + 1.5, h + 3.3, h + 3.6, o + 0.4, TRIM)
            s.pediment(a, 1.7, h + 3.6, 0.95, o + 0.45)

    def pediment(s, a, w, h, rise, o, back=0.0):
        A, B, C = s.at(a - w, o, h), s.at(a + w, o, h), s.at(a, o, h + rise)
        s.m.quad([A, B, C, C], LIME)
        for q0, q1 in ((s.at(a + w, o, h), C), (C, s.at(a - w, o, h))):  # sloping rims
            t = 0.16 * rise**0.8 + 0.05
            n = (*s.n, 0.0)
            f = lambda q, e, u: np.asarray(q) + np.array(n) * e + (0, 0, u)
            e = 0.12 + t * 0.6
            b = back - o
            s.m.quad(
                [f(q0, e, 0), f(q0, e, t), f(q1, e, t), f(q1, e, 0)][::-1]
                if 0
                else [f(q1, e, 0), f(q0, e, 0), f(q0, e, t), f(q1, e, t)],
                TRIM,
            )
            s.m.quad([f(q0, e, t), f(q0, b, t), f(q1, b, t), f(q1, e, t)], TRIM)

    def rail(s, a0, a1, h0, h1, piers, o=0.0, w=1.7, fin=(0.0,), pitch=0.62, course=1.2, ends=True):
        """Balustrade: solid course, balusters, coping, and piers with finials."""
        s.block(a0, a1, h0, h0 + course, o, LIME, o - 0.7)
        s.block(a0 - 0.05, a1 + 0.05, h1 - 0.55, h1 - 0.1, o + 0.08, TRIM, o - 0.62)
        for p in piers:
            lo, hi = max(p - w / 2, a0), min(p + w / 2, a1)
            s.block(lo, hi, h0, h1, o + 0.16, TRIM, o - 0.72)
            s.block(lo - 0.08, hi + 0.08, h1 - 0.2, h1 + 0.05, o + 0.26, TRIM, o - 0.8)
            for f in fin:
                x, y, _ = s.at((lo + hi) / 2 + f, o - 0.28, 0)
                s.m.lathe(
                    x,
                    y,
                    s.m.z + h1,
                    [
                        (0.36, 0, TRIM, 0),
                        (0.34, 0.5, TRIM, 0),
                        (0.14, 0.65, TRIM, 0),
                        (0.36, 1.05, TRIM, 0),
                        (0.12, 1.5, TRIM, 0),
                        (0.25, 1.8, TRIM, 0),
                        (0.05, 2.4, TRIM, 0),
                        (0, 2.45, TRIM, 0),
                    ],
                    8,
                )
        b = [a0, *[e for p in sorted(piers) for e in (p - w / 2, p + w / 2)], a1]
        for l, r in zip(b[::2], b[1::2]):
            n = int((r - l) / pitch)
            for i in range(n):
                x, y, _ = s.at(l + (i + 0.5) * (r - l) / n, o - 0.27, 0)
                g = h1 - 0.55 - h0 - course
                s.m.lathe(
                    x,
                    y,
                    s.m.z + h0 + course,
                    [
                        (0.17, 0, TRIM, 0),
                        (0.10, g * 0.15, TRIM, 0),
                        (0.21, g * 0.42, TRIM, 0),
                        (0.09, g * 0.85, TRIM, 0),
                        (0.17, g, TRIM, 0),
                    ],
                    6,
                )

    def arch(s, a, w, spring, o, col):
        """Round-headed opening with a raised surround."""
        t = np.linspace(0, np.pi, 17)
        r = w / 2
        c = np.stack([a + np.cos(t) * r, spring + np.sin(t) * r], 1)
        R = np.stack([a + np.cos(t) * (r + 0.65), spring + np.sin(t) * (r + 0.65)], 1)
        s.rect(a - r, a + r, 0, spring, o + 0.05, col)
        for k in range(16):
            s.m.quad(
                [
                    s.at(a, o + 0.05, spring),
                    s.at(*[c[k][0], o + 0.05, c[k][1]]),
                    s.at(c[k + 1][0], o + 0.05, c[k + 1][1]),
                    s.at(c[k + 1][0], o + 0.05, c[k + 1][1]),
                ],
                col,
            )
            s.m.quad(
                [
                    s.at(c[k][0], o + 0.22, c[k][1]),
                    s.at(R[k][0], o + 0.22, R[k][1]),
                    s.at(R[k + 1][0], o + 0.22, R[k + 1][1]),
                    s.at(c[k + 1][0], o + 0.22, c[k + 1][1]),
                ],
                TRIM,
            )
        for i in (-1, 1):
            b = a + i * (r + 0.32)
            s.block(b - 0.32, b + 0.32, 0, spring, o + 0.22, TRIM)
            s.block(b - 0.45, b + 0.45, spring - 0.3, spring, o + 0.34, TRIM)


def hip(m, x0, x1, y0, y1, h, pitch=0.24, col=LEAD):
    """Low metal roof over a rectangle."""
    w = min(x1 - x0, y1 - y0) / 2
    t = m.z + h + w * pitch
    P = lambda x, y, z: (*loc(x, y), z)
    e = m.z + h
    c = [P(x0, y0, e), P(x1, y0, e), P(x1, y1, e), P(x0, y1, e)]
    if x1 - x0 > y1 - y0:
        a, b = P(x0 + w, y0 + w, t), P(x1 - w, y0 + w, t)
        q = [[c[0], c[1], b, a], [c[1], c[2], b, b], [c[2], c[3], a, b], [c[3], c[0], a, a]]
    else:
        a, b = P(x0 + w, y0 + w, t), P(x0 + w, y1 - w, t)
        q = [[c[0], c[1], a, a], [c[1], c[2], b, a], [c[2], c[3], b, b], [c[3], c[0], a, b]]
    for p in q:
        m.quad(p, col)


def flag(m, x, y, z, h, w=4.0, turn=0.0, pole=(0.8, 0.8, 0.8), t=0.4):
    m.bar((x, y, z), (x, y, z + h), t, pole)
    c, s_ = np.cos(turn), np.sin(turn)
    k = w / 8
    z += h - 5.4 * k
    q = lambda a, b: (
        x + c * a * k + s_ * np.sin(a * 0.9) * 0.5 * k,
        y + s_ * a * k - c * np.sin(a * 0.9) * 0.5 * k,
        z + b * k - a * 0.12 * k,
    )
    for col, a0, a1, b0, b1 in (
        ((0.65, 0.03, 0.03), 0, 8, 0, 2.6),
        ((0.85, 0.85, 0.85), 2.7, 8, 2.6, 5.2),
        ((0.02, 0.07, 0.32), 0, 2.7, 2.6, 5.2),
    ):
        e = np.linspace(a0, a1, 2 + int(a1 - a0))
        for u, v in zip(e, e[1:]):
            m.quad([q(u, b0), q(v, b0), q(v, b1), q(u, b1)], col)


def moneda(m, z):
    m.z = z
    W, E, N, S = 0.5, 102.9, -1.3, -111.0
    CX = 51.7
    LOW, TOP = 10.9, 14.8
    # North front, on Plaza de la Constitucion
    f = Face(m, (E, N), (W, N))
    c = f.L / 2
    f.rect(0, f.L, -3, LOW, 0, LIME)
    f.block(0, f.L, -3, 1.2, 0.12)
    for s in (-1, 1):
        for k in range(6):
            a = c + s * (14.4 + k * 6.5)
            f.barred(a, 1.5)
            f.balcony(a, 5.9)
            f.block(a - 2.0, a + 2.0, 5.25, 5.5, 0.15, TRIM)
            f.pilaster(c + s * (17.75 + k * 6.45) if k < 5 else c + s * (f.L / 2 - 1.0), 1.9, -3 + 3, 9.0)
    o = 0.9
    f.block(c - 12.6, c + 12.6, 9.0, LOW, o - 0.4)
    for s in (-1, 1):
        f.barred(c + s * 7.5, 1.5)
        f.balcony(c + s * 7.5, 5.9)
        f.balcony(c + s * 7.5, 11.9, 0.5, True)
        f.block(c + s * 7.5 - 2.0, c + s * 7.5 + 2.0, 5.25, 5.5, 0.15, TRIM)
        for p in (3.9, 11.3):
            for q in (-0.78, 0.78):
                f.column(c + s * p + q, 0, 9.0, o)
            f.block(c + s * p - 1.6, c + s * p + 1.6, 9.0, LOW - 0.5, o + 0.6, TRIM)
            for q in (-0.75, 0.75):
                f.pilaster(c + s * p + q, 1.05, 11.0, 17.4, 0.5, 0.35, 0.9)
    f.arch(c, 3.9, 5.7, 0.05, DARK)
    f.balcony(c, 11.9, 0.5, True)
    f.cornice(0, c - 12.9, LOW)
    f.cornice(c + 12.9, f.L, LOW)
    f.cornice(c - 12.6, c + 12.6, LOW + 0.1, o, 0.7)
    piers = [1.0] + [17.75 + k * 6.45 for k in range(5)]
    f.rail(0, c - 12.6, LOW, TOP, [1.0] + [c - 17.75 - k * 6.45 for k in range(5)])
    f.rail(c + 12.6, f.L, LOW, TOP, [f.L - 1.0] + [c + 17.75 + k * 6.45 for k in range(5)])
    x0, x1, D = CX - 12.6, CX + 12.6, 10.5
    H = 18.1  # raised centre
    t = [
        Face(m, (x1, N + 0.5), (x0, N + 0.5)),
        Face(m, (x0, N + 0.5), (x0, N - D)),
        Face(m, (x0, N - D), (x1, N - D)),
        Face(m, (x1, N - D), (x1, N + 0.5)),
    ]
    for i, g in enumerate(t):
        g.rect(0, g.L, LOW - 0.5, H, 0, LIME)
        g.cornice(0, g.L, H, 0.3 if i == 0 else 0, 0.75)
        l = g.L
        g.rail(
            0,
            l,
            H,
            21.0,
            [1.4, l / 2 - 3.9, l / 2 + 3.9, l - 1.4] if i % 2 == 0 else [1.2, l - 1.2],
            0.1,
            2.4 if i % 2 == 0 else 1.6,
            (-0.7, 0.7) if i == 0 else (0.0,),
            course=0.8,
        )
        if i % 2:
            g.balcony(l / 2, 11.9)
            g.pilaster(1.1, 1.5, 11.0, 17.4)
            g.pilaster(l - 1.1, 1.5, 11.0, 17.4)
    t[0].pediment(t[0].L / 2, 5.5, H, 2.5, 1.1, -0.6)
    hip(m, x0 + 0.6, x1 - 0.6, N - D + 0.6, N - 0.2, H + 0.4, 0.1)
    # South front, on Plaza de la Ciudadania: three floors, with lower ends
    H = 16.4
    y = S - 0.5
    g0 = Face(m, (W, S), (E, S))
    g0.rect(0, g0.L, -3, LOW, 0, LIME)
    g0.block(0, g0.L, -3, 1.2, 0.12)
    g = Face(m, (12.8, y), (90.4, y))
    c = g.L / 2
    g.rect(0, g.L, -3, H, 0, LIME)
    g.block(0, g.L, -3, 1.2, 0.12)
    u0 = 12.8 - W
    for a in (3.4, 9.0):
        for q in (a, g0.L - a):
            g0.barred(q, 1.5)
            g0.balcony(q, 5.9)
            g0.block(q - 1.9, q + 1.9, 5.25, 5.5, 0.15, TRIM)
    for a in (1.1, 6.2):
        for q in (a, g0.L - a):
            g0.pilaster(q, 1.7, 0, 9.0)
    g0.cornice(0, u0, LOW)
    g0.cornice(g0.L - u0, g0.L, LOW)
    g0.rail(0, u0, LOW, TOP, [1.1, 6.2])
    g0.rail(g0.L - u0, g0.L, LOW, TOP, [g0.L - 1.1, g0.L - 6.2])
    bays = [7.3, 12.5, 17.6, 22.8, 27.9, 34.7]
    for s in (-1, 1):
        for k, b in enumerate(bays):
            a = c + s * b
            if k == 5:
                g.rect(a - 1.05, a + 1.05, 0, 3.9, 0.14, WOOD)
                g.block(a - 1.3, a + 1.3, 3.9, 4.15, 0.2, TRIM)
            else:
                g.barred(a, 1.5)
            g.balcony(a, 5.9)
            g.balcony(a, 11.8)
            g.block(a - 1.8, a + 1.8, 5.25, 5.5, 0.15, TRIM)
        for b in (10.0, 15.1, 20.2, 25.3, 30.7, 32.0, 37.1, 38.2):
            w = 1.0 if b > 30 else 1.5
            g.pilaster(c + s * b, w, 0, 9.0)
            g.pilaster(c + s * b, w, 11.0, 15.7, 0, 0.3, 0.8)
        for q in (-0.72, 0.72):
            g.column(c + s * 4.05 + q, 0, 9.0, 0.8)
            g.pilaster(c + s * 4.05 + q, 1.0, 11.0, 15.7, 0.5, 0.35, 0.8)
        g.block(c + s * 4.05 - 1.5, c + s * 4.05 + 1.5, 9.0, LOW - 0.4, 1.4, TRIM)
    g.block(c - 5.7, c + 5.7, LOW, H, 0.5)
    g.arch(c, 3.5, 5.5, 0.05, WOOD)
    g.balcony(c, 11.8, 0.5)
    g.cornice(0, g.L, LOW, 0, 0.75)
    g.cornice(c - 5.6, c + 5.6, LOW + 0.05, 0.8, 0.7)
    g.cornice(0, g.L, H, 0, 0.8)
    g.rail(
        0,
        g.L,
        H,
        19.1,
        [1.3, 7.5, *[c + s * b for s in (-1, 1) for b in (5, 10.0, 15.1, 20.2, 25.3)], g.L - 7.5, g.L - 1.3],
        0,
        1.6,
        course=0.8,
    )
    g.pediment(c, 5.9, H, 2.9, 1.2, -0.8)
    Y = -93.7
    k = Face(m, (90.4, Y), (12.8, Y))
    k.rect(0, k.L, -1, H, 0, LIME)
    k.cornice(0, k.L, H, 0, 0.5)  # its courtyard side
    for b in np.arange(-6, 7) * 5.6:
        k.balcony(c + b, 11.8)
        if not 17 < abs(b) < 27:
            k.balcony(c + b, 5.9)
            k.barred(c + b, 1.5) if b else k.arch(c, 3.2, 3.6, 0, DARK)
    k.pediment(c, 5.0, H, 2.2, 0.4, -1.0)
    for p, q in (((12.8, Y), (12.8, y)), ((90.4, y), (90.4, Y))):
        k = Face(m, p, q)
        k.rect(0, k.L, LOW - 0.5, H, 0, LIME)
        k.cornice(0, k.L, H, 0, 0.6)
        k.rail(0, k.L, H, 19.1, [k.L - 1.2] if p[1] == Y else [1.2], 0, 1.6, course=0.8) if 0 else None
        [k.balcony(a, 11.8) for a in (5.0, 11.0)]
    hip(m, 12.8, 90.4, y + 0.7, Y + 0.3, H, 0.26)
    for x in (25.6, 69.6):  # two blocks left from the wing removed in the courtyard
        for p, q in (((x + 8, Y), (x + 8, Y + 9.3)), ((x + 8, Y + 9.3), (x, Y + 9.3)), ((x, Y + 9.3), (x, Y))):
            k = Face(m, p, q)
            k.rect(0, k.L, -1, 11.6, 0, LIME)
            k.cornice(0, k.L, 9.6, 0, 0.5)
            k.cornice(0, k.L, 11.7, 0, 0.4)
            k.balcony(k.L / 2, 5.9)
        hip(m, x, x + 8, Y, Y + 9.3, 11.7, 0.12)
    # East and west sides
    for p, q in (((E, S), (E, N)), ((W, N), (W, S))):
        f = Face(m, p, q)
        n = [-8.55 - k * 6.32 for k in range(16)]
        P = [abs(v - p[1]) for v in n]
        mid = [abs(v - p[1]) for v in [-5.2] + [(a + b) / 2 for a, b in zip(n, n[1:])] + [-107.0]]
        f.rect(0, f.L, -3, LOW, 0, LIME)
        f.block(0, f.L, -3, 1.2, 0.12)
        for a in mid:
            f.barred(a, 1.5)
            f.balcony(a, 5.9)
        for a in P + [1.0, f.L - 1.0]:
            f.pilaster(a, 1.9, 0, 9.0)
        f.cornice(0, f.L, LOW)
        f.rail(0, f.L, LOW, TOP, sorted(P + [1.0, f.L - 1.0]))

    # Courtyards: outline seen from above, walked so that the wall faces the yard
    def yard(x0, x1, y0, y1, h, floor, windows=True, rail=False, skip=()):
        m.quad([(*loc(*p), z + 0.25) for p in ((x0, y0), (x1, y0), (x1, y1), (x0, y1))], floor)
        for i, (p, q) in enumerate(
            (((x1, y0), (x0, y0)), ((x0, y0), (x0, y1)), ((x0, y1), (x1, y1)), ((x1, y1), (x1, y0)))
        ):
            if i in skip:
                continue
            k = Face(m, p, q)
            k.rect(0, k.L, -1, h, 0, LIME)
            k.cornice(0, k.L, h if not rail else LOW, 0, 0.45)
            n = max(2, int(k.L / 5.2))
            if rail:
                k.rail(0, k.L, LOW, 14.0, [(j + 0.0) * k.L / 4 for j in range(5)], -0.05, 1.3, (), course=0.7)
                k.arch(k.L / 2, 3.6, 4.0, 0, DARK) if i % 2 == 0 else 0
            if windows:
                for j in range(n):
                    a = (j + 0.5) * k.L / n
                    if rail and i % 2 == 0 and abs(a - k.L / 2) < 4:
                        continue
                    k.balcony(a, 5.9)
                    k.barred(a, 1.5)

    PAVE = (0.30, 0.25, 0.21)
    yard(16.05, 87.0, Y, -54.2, 11.0, PAVE, skip=(0,))
    yard(38.1, 65.5, -45.1, -16.7, LOW, PAVE, rail=True)
    for x0 in (13.7, 80.0):
        yard(x0, x0 + 9.7, -34.3, -21.2, 14.0, PAVE, False)
        for a0, a1, b0, b1 in (
            (-1.2, 10.9, -1.2, 0),
            (-1.2, 10.9, 13.1, 14.3),
            (-1.2, 0, 0, 13.1),
            (9.7, 10.9, 0, 13.1),
        ):
            m.box(loc(x0 + a0, -34.3 + b0), ME * (a1 - a0), MN * (b1 - b0), z + 11, z + 14.2, (0.50, 0.47, 0.40))
    m.quad(
        [(*loc(*p), z + 11.5) for p in ((14.5, -33.5), (22.6, -33.5), (22.6, -22), (14.5, -22))], (0.80, 0.80, 0.80)
    )  # white awning
    for s in (0, 1):
        X = lambda a, b: (a, b) if s == 0 else (103.4 - b, 103.4 - a)
        hip(m, *X(W + 0.7, 15.9), S + 0.7, -46, LOW)
        hip(m, *X(W + 0.7, 13.7), -54, N - 0.7, LOW)
        hip(m, *X(23.4, 38.0), -54, N - 0.7, LOW)
        hip(m, *X(W + 0.7, 39.0), -21.2, N - 0.7, LOW, 0.2)
        hip(m, *X(W + 0.7, 38.0), -54.1, -34.4, LOW, 0.2)
    hip(m, 30, 73.4, -54.1, -45.2, LOW)
    hip(m, 37, 66.4, -16.6, N - 3, LOW, 0.2)
    for h, y_ in ((33.0, -7.0), (29.0, -103.0)):
        x, y = loc(CX, y_)
        flag(m, x, y, z + 18, h - 18, 6.0, 0.9)


def plaza(m, zat):
    """Flagpoles and fountains in front of La Moneda, placed from an aerial photo."""
    z = zat(*loc(51.7, 20)) + 0.15
    half = lambda y: 51.0 if y < 34 else 51 - (y - 34) * 45 / 40  # paving, narrowing between the flags
    Q = lambda x0, x1, y0, y1, h, c: m.quad(
        [(*loc(51.7 + a * half(b) / 51, b), z + h) for a, b in ((x0, y0), (x1, y0), (x1, y1), (x0, y1))], c
    )
    Q(-51, 51, -1.5, 34, 0, (0.36, 0.315, 0.25))
    Q(-51, 51, 34, 74, 0, (0.36, 0.315, 0.25))
    Q(-51, 51, 5, 13, 0.05, (0.23, 0.215, 0.19))
    for y in (1, 15, 24, 33.4, 43, 53, 63):
        Q(-51, 51, y, y + 1.1, 0.08, (0.25, 0.20, 0.155))
    for x in np.arange(-51, 51, 10.1):
        for y0, y1 in ((14, 34), (34, 74)):
            Q(x, x + 1.1, y0, y1, 0.08, (0.25, 0.20, 0.155))
    for s in (-1, 1):
        for d, y in ((6, 72), (13, 65.5), (19.5, 59), (26, 52), (33, 43.5), (41, 36.8)):
            x, y = loc(51.7 + s * d, y)
            z = zat(x, y)
            m.lathe(
                x,
                y,
                z,
                [
                    (0.55, -0.5, IRON, 0),
                    (0.5, 1.2, IRON, 0),
                    (0.22, 1.6, IRON, 0),
                    (0.14, 12.5, IRON, 0),
                    (0, 12.6, IRON, 0),
                ],
                8,
            )
            flag(m, x, y, z, 12.3, 3.6, 0.9 + s * 0.12, IRON, 0.12)
        x, y = loc(51.7 + s * 26, 26)
        z = zat(x, y)
        G = (0.36, 0.33, 0.27)
        m.lathe(
            x,
            y,
            z,
            [
                (4.6, -1, G, 0),
                (4.6, 0.8, G, 0),
                (4.2, 0.85, G, 0),
                (4.1, 0.6, (0.10, 0.16, 0.16), 0),
                (2.2, 0.6, G, 0),
                (2.2, 1.5, G, 0),
                (1.9, 1.55, G, 0),
                (0.7, 1.6, G, 0),
                (0.5, 2.6, G, 0),
                (0.8, 3.2, G, 0),
                (0.3, 3.8, G, 0),
                (0.45, 4.3, G, 0),
                (0, 5.2, G, 0),
            ],
            24,
        )


def nacional(m, z):
    """Estadio Nacional: a rounded oval, 281 by 190 m. Every ring is a pair of straights joined by half circles."""
    C = np.array([-276.0, -5277])
    A = np.array([0.112, 0.9937])
    B = np.array([A[1], -A[0]])
    m.z = z
    W = (0.74, 0.73, 0.70)
    RED = (0.30, 0.045, 0.05)
    BLUE = (0.05, 0.09, 0.27)
    GREY = (0.40, 0.39, 0.37)
    TRACK = (0.05, 0.15, 0.36)

    def ring(r, s=46.0, n=28):
        t = np.linspace(0, np.pi, n + 1)
        e = np.stack([np.cos(t) * r, s + np.sin(t) * r], 1)
        k = 8
        side = lambda p, q: np.linspace(p, q, k, endpoint=False)[1:]
        o = np.concatenate([e, side(e[-1], -e[0]), -e, side(-e[-1], e[0])])
        return C + o[:, :1] * B + o[:, 1:] * A

    def band(r0, h0, r1, h1, col, s=46.0):
        p, q = ring(r0, s), ring(r1, s)
        c = col if callable(col) else lambda i: col
        for i in range(len(p)):
            j = (i + 1) % len(p)
            m.quad([(*p[j], z + h0), (*p[i], z + h0), (*q[i], z + h1), (*q[j], z + h1)][:: -1 if r1 < r0 else 1], c(i))

    def disc(r, h, col, s=46.0):
        p = ring(r, s)
        for i in range(len(p)):
            m.quad([(*C, z + h), (*p[(i + 1) % len(p)], z + h), (*p[i], z + h), (*p[i], z + h)][::1], col)

    band(90, -4, 90, 11.5, W)
    band(90, 11.5, 96, 15, (0.56, 0.55, 0.53))
    band(96, 15, 96, 17, W)
    band(96, 17, 94.6, 17, W)
    band(94.6, 17, 94.6, 15.6, W)
    n = len(ring(1))
    p = ring(90.15)
    for i in range(n):  # openings in the outer wall, masts on the rim
        a, b = p[i], p[(i + 1) % n]
        l = np.hypot(*(b - a))
        k = max(1, round(l / 7))
        for j in range(k):
            u, v = a + (b - a) * (j + 0.18) / k, a + (b - a) * (j + 0.82) / k
            m.quad([(*v, z + 5), (*u, z + 5), (*u, z + 8.2), (*v, z + 8.2)], RED if (i + j) % 3 else (0.05, 0.05, 0.06))
            m.quad([(*v, z + 1), (*u, z + 1), (*u, z + 2.6), (*v, z + 2.6)], (0.07, 0.07, 0.08))
        if i % 4 == 0:
            m.bar((*ring(95.3)[i], z + 17), (*ring(95.3)[i], z + 22), 0.16, W)
    R = np.linspace(94.6, 56, 23)
    H = 15.6 - (94.6 - R) / 38.6 * 13.2  # rows of seats, with stairs between the blocks
    for k in range(22):
        c = GREY if k == 11 else BLUE if k < 11 else RED
        band(R[k], H[k + 1], R[k + 1], H[k + 1], lambda i: GREY if i % 3 == 0 and k % 2 else c)
        band(R[k], H[k + 1], R[k], H[k], W if k == 11 else tuple(np.array(GREY) * 0.8))
    band(56, 2.4, 56, -1, W)
    disc(56, 0.25, (0.30, 0.29, 0.26))
    disc(46.5, 0.35, TRACK, 42.0)
    disc(37, 0.45, (0.10, 0.21, 0.05), 42.0)
    for r in (39.4, 41.8, 44.2):
        band(r + 0.12, 0.4, r - 0.12, 0.4, (0.6, 0.6, 0.6), 42.0)
    Q = lambda a0, a1, b0, b1, h, c: m.quad(
        [(*(C + B * a + A * b), z + h) for a, b in ((a0, b0), (a1, b0), (a1, b1), (a0, b1))], c
    )
    for i in range(14):
        Q(-34, 34, -52.5 + i * 7.5, -45 + i * 7.5, 0.55, (0.085, 0.25, 0.045) if i % 2 else (0.12, 0.31, 0.06))
    L = (0.75, 0.75, 0.72)
    for b in (-52.5, 0, 52.5):
        Q(-34, 34, b - 0.2, b + 0.2, 0.65, L)
    for a in (-34, 34):
        Q(a - 0.2, a + 0.2, -52.5, 52.5, 0.65, L)
    for s in (-1, 1):
        Q(-20, 20, s * 36 - 0.2, s * 36 + 0.2, 0.65, L)
        for a in (-20, 20):
            Q(a - 0.2, a + 0.2, min(s * 36, s * 52.5), max(s * 36, s * 52.5), 0.65, L)
    t = np.linspace(0, 2 * np.pi, 33)
    c = [(np.cos(v), np.sin(v)) for v in t]
    for u, v in zip(c, c[1:]):
        m.quad(
            [(*(C + B * k[0] * r + A * k[1] * r), z + 0.65) for k, r in ((u, 8.95), (u, 9.35), (v, 9.35), (v, 8.95))], L
        )
    a = lambda x, y: C + B * x + A * y  # roof and press boxes over the west stand
    m.box(a(-93, -42), B * 2, A * 84, z + 15, z + 22, W)
    m.quad([(*a(-95, -45), z + 22.6), (*a(-66, -45), z + 20.6), (*a(-66, 45), z + 20.6), (*a(-95, 45), z + 22.6)], W)
    m.quad([(*a(-95, 45), z + 21.9), (*a(-66, 45), z + 20.0), (*a(-66, -45), z + 20.0), (*a(-95, -45), z + 21.9)], GREY)
    for y in range(-42, 43, 14):
        m.bar((*a(-82, y), z + 11), (*a(-82, y), z + 21.4), 0.5, W)
    for x, y in ((-92, 112), (92, 112), (92, -112), (-92, -112)):  # floodlights
        q = a(x, y)
        m.lathe(*q, z, [(1.3, -3, W, 0), (0.9, 38, W, 0), (0, 38.1, W, 0)], 10)
        d = C - q
        d /= np.hypot(*d)
        e = np.array([-d[1], d[0]])
        m.box(q - e * 5 + d * 0.5, e * 10, d * -1.2, z + 37, z + 45, (0.42, 0.20, 0.07))
        m.quad(
            [
                (*(q - e * 4.6 + d * 0.6), z + 37.5),
                (*(q + e * 4.6 + d * 0.6), z + 37.5),
                (*(q + e * 4.6 + d * 0.6), z + 44.5),
                (*(q - e * 4.6 + d * 0.6), z + 44.5),
            ],
            (0.75, 0.75, 0.70),
        )


def bahai(m, z):
    """Baha'i temple: nine twisted, translucent wings, 30 m high, with dark glass between them."""
    x, y = 8937.0, -6459.0
    m.z = z
    S = np.array((0.66, 0.65, 0.60))
    P = (0.46, 0.44, 0.40)
    G = (0.05, 0.06, 0.07)
    h_ = np.array([0, 1.5, 4, 8, 12, 16, 20, 24, 27, 29, 30.0])
    r_ = np.array([10.5, 12, 14.8, 16.6, 17, 16.4, 14.6, 11.2, 7.4, 3.6, 1.2])
    H = np.linspace(0, 30, 31)
    R = np.interp(H, h_, r_)
    R = np.convolve(np.r_[R[0], R, R[-1]], [0.25, 0.5, 0.25], 'valid')
    m.lathe(x, y, z, [(31, -6, P, 0), (31, 0.3, P, 0), (18, 0.5, P, 0), (0, 0.5, P, 0)], 54)
    m.lathe(
        x,
        y,
        z,
        [(R[i] * 0.88, H[i] + 0.5, G, 0.75) for i in range(0, 30, 2)]
        + [(1.6, 31, G, 0), (1.6, 31.4, G, 0), (0, 31.5, G, 0)],
        36,
    )
    U = np.linspace(-0.5, 0.5, 11)
    tw = lambda h: 0.55 * (h / 30) ** 1.4
    for w in range(9):

        def at(i, u):
            f = H[i] / 30
            k = 0.80 + 0.12 * np.sin(np.pi * min(f * 1.25, 1) * 0.5)
            t = w * 2 * np.pi / 9 + tw(H[i]) + u * 2 * np.pi / 9 * k * 1.07
            r = R[i] * (0.93 + 0.13 * np.cos(np.pi * u) + 0.05 * u)
            return (x + np.cos(t) * r, y + np.sin(t) * r, z + 0.6 + H[i])

        for i in range(1, 30):
            for a, b in zip(U, U[1:]):
                if i < 4 and abs(a + b) < 0.55:
                    continue  # the wings stand on their two feet
                m.quad(
                    [at(i, a), at(i, b), at(i + 1, b), at(i + 1, a)], S * (1 - 0.05 * ((i * 7 + int(a * 10) * 3) % 3))
                )


def bare(e, n):
    return (
        (np.hypot(e + 276, np.maximum(abs(n + 5277) - 46, 0)) < 104)
        | (np.hypot(e - 8937, n + 6459) < 75)
        | square(e, n)
        | civic.bare(e, n)
        | baquedano.bare(e, n)
    )


def square(e, n):
    """True where La Moneda or its square stands: no trees there, except in the Patio de los Naranjos."""
    x = (e - MO[0]) * ME[0] + (n - MO[1]) * ME[1]
    y = (e - MO[0]) * MN[0] + (n - MO[1]) * MN[1]
    d = abs(x - 51.7)
    return (d < 58) & (y > -118) & (y < 36) & ~((d < 33) & (y > -91) & (y < -57)) | (y >= 36) & (y < 78) & (
        d < 56 - (y - 34) * 45 / 40
    )


def build(zat):
    from pyproj import Transformer

    T = Transformer.from_crs(4326, 32719, always_xy=True).transform
    P = lambda lo, la: np.array(T(lo, la)) - (350602, 6301337)
    m = Mesh()
    entel(m, zat(*ENTEL) + 1)
    telefonica(m, zat(-2366, -2270))
    moneda(m, zat(-4340, -2885))
    plaza(m, zat)
    x, y = P(-70.6331649, -33.4252982)
    churches.virgin(m, x, y, zat(x, y) + 5.5)
    nacional(m, zat(-276, -5277) + 0.2)
    bahai(m, zat(8937, -6459) + 0.2)
    churches.build(m, zat)
    civic.build(m, zat)
    heritage.build(m, zat)
    centro.build(m, zat)
    downtown.build(m, zat)
    alameda.build(m, zat)
    baquedano.build(m, zat)
    agustinas.build(m, zat)
    egana.build(m, zat)
    costanera.build(m, zat)
    campvs.build(m, zat)
    for lo, la, h in ((-70.63139, -33.42139, 56), (-70.62977, -33.42029, 56), (-70.63042, -33.42068, 50)):
        a, b = P(lo, la)
        m.mast(a, b, zat(a, b) - 2, zat(a, b) + h, 6, 1.6, [(0.62, 0.10, 0.06), (0.72, 0.70, 0.68)], 5, 0.4)
    return m.done()
