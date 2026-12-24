"""Four buildings of the old centre modelled by hand from photos: the Ex Congreso Nacional, the Palacio de Tribunales, the Mercado Central and Estación Mapocho.
Plans follow the mapped outlines. Heights are measured from photos against the mapped width of the fronts, and can be off by a metre or two."""

import numpy as np
from churches import Frame, Wall, A3, DOOR
from heritage import GLASS, frame, world, ccw, lid, window, column, walls

CON = 'a1382b94-3c8d-4859-9621-94a740b5bbd7'
TRI = '0543a40e-b480-4f24-8e03-95bc66c24a76'
MER = 'dbfb340d-3f88-4255-9c42-b06c82b210c4'
MAP = '5bbfc7f7-afd9-4ca9-80d4-b4911efd5789'
IDS = {CON, TRI, MER, MAP}

COUT = [
    [
        (-4265.7, -2394.2),
        (-4278.0, -2395.9),
        (-4277.8, -2397.0),
        (-4293.7, -2399.2),
        (-4294.6, -2392.8),
        (-4314.9, -2395.5),
        (-4314.0, -2401.9),
        (-4329.9, -2404.1),
        (-4330.1, -2403.0),
        (-4342.4, -2404.7),
        (-4340.6, -2417.5),
        (-4339.9, -2417.4),
        (-4337.5, -2434.9),
        (-4338.4, -2435.0),
        (-4337.6, -2440.9),
        (-4338.0, -2441.0),
        (-4337.7, -2443.2),
        (-4337.3, -2443.2),
        (-4336.9, -2445.5),
        (-4337.3, -2445.5),
        (-4337.0, -2447.9),
        (-4336.6, -2447.9),
        (-4335.8, -2453.7),
        (-4334.9, -2453.6),
        (-4332.6, -2470.7),
        (-4333.6, -2470.8),
        (-4331.9, -2483.3),
        (-4320.0, -2481.7),
        (-4320.1, -2481.0),
        (-4302.9, -2478.7),
        (-4302.8, -2479.9),
        (-4294.3, -2479.0),
        (-4294.3, -2478.7),
        (-4292.6, -2478.5),
        (-4292.6, -2478.8),
        (-4284.2, -2477.4),
        (-4284.3, -2476.2),
        (-4267.2, -2473.8),
        (-4267.1, -2474.5),
        (-4255.2, -2472.9),
        (-4256.8, -2461.0),
        (-4257.8, -2461.1),
        (-4260.1, -2444.4),
        (-4252.9, -2443.4),
        (-4255.8, -2422.3),
        (-4262.0, -2423.1),
    ],
    [(-4319.7, -2455.6), (-4309.7, -2454.2), (-4308.3, -2464.0), (-4318.4, -2465.4)],
    [(-4273.9, -2449.5), (-4272.5, -2459.3), (-4282.6, -2460.6), (-4283.9, -2450.8)],
    [(-4313.3, -2427.6), (-4323.3, -2429.0), (-4324.7, -2419.2), (-4314.6, -2417.8)],
    [(-4288.9, -2414.1), (-4278.8, -2412.7), (-4277.5, -2422.5), (-4287.6, -2423.9)],
]
TOUT = [
    [
        (-4211.1, -2506.3),
        (-4221.7, -2507.9),
        (-4221.6, -2508.9),
        (-4251.5, -2513.3),
        (-4251.6, -2512.4),
        (-4258.3, -2513.4),
        (-4258.6, -2511.5),
        (-4279.6, -2514.6),
        (-4279.4, -2515.9),
        (-4286.8, -2517.0),
        (-4286.7, -2517.5),
        (-4316.7, -2521.9),
        (-4317.0, -2520.6),
        (-4326.1, -2521.9),
        (-4323.9, -2537.4),
        (-4324.6, -2537.5),
        (-4323.5, -2545.1),
        (-4322.8, -2545.0),
        (-4320.5, -2561.3),
        (-4311.1, -2560.3),
        (-4311.9, -2554.8),
        (-4306.3, -2553.9),
        (-4306.8, -2550.4),
        (-4273.6, -2547.2),
        (-4273.1, -2550.0),
        (-4254.2, -2547.3),
        (-4254.9, -2543.1),
        (-4238.8, -2540.7),
        (-4238.3, -2544.0),
        (-4237.7, -2543.9),
        (-4235.8, -2557.5),
        (-4227.1, -2556.4),
        (-4225.9, -2563.9),
        (-4221.3, -2563.3),
        (-4221.7, -2560.3),
        (-4216.6, -2559.5),
        (-4216.3, -2561.3),
        (-4217.2, -2561.5),
        (-4216.6, -2565.4),
        (-4203.1, -2563.4),
        (-4211.0, -2510.8),
        (-4210.4, -2510.7),
    ],
]
KOUT = [
    [
        (-4134.3, -1973.7),
        (-4130.0, -1976.9),
        (-4109.7, -1975.8),
        (-4110.3, -1965.4),
        (-4104.2, -1965.1),
        (-4103.9, -1970.4),
        (-4102.5, -1970.3),
        (-4102.3, -1975.5),
        (-4084.0, -1974.5),
        (-4084.3, -1969.7),
        (-4081.6, -1969.5),
        (-4081.3, -1974.4),
        (-4060.5, -1973.3),
        (-4061.0, -1962.7),
        (-4054.9, -1962.4),
        (-4054.4, -1973.0),
        (-4034.3, -1971.9),
        (-4031.0, -1968.7),
        (-4033.3, -1905.6),
        (-4046.8, -1906.1),
        (-4046.9, -1904.9),
        (-4056.5, -1905.3),
        (-4056.8, -1895.2),
        (-4059.0, -1893.0),
        (-4112.1, -1895.9),
        (-4114.1, -1898.1),
        (-4114.0, -1899.8),
        (-4122.9, -1900.2),
        (-4123.3, -1890.0),
        (-4138.0, -1890.7),
    ],
]
POUT = [
    [
        (-4360.5, -1808.5),
        (-4348.7, -1811.6),
        (-4332.5, -1751.6),
        (-4344.4, -1748.5),
        (-4344.7, -1749.9),
        (-4412.5, -1731.7),
        (-4412.3, -1731.1),
        (-4416.2, -1730.1),
        (-4416.3, -1730.7),
        (-4419.5, -1729.9),
        (-4420.3, -1733.0),
        (-4420.9, -1732.8),
        (-4422.0, -1736.9),
        (-4421.4, -1737.0),
        (-4421.6, -1737.5),
        (-4479.0, -1722.2),
        (-4490.1, -1763.2),
        (-4498.6, -1761.0),
        (-4501.3, -1770.9),
        (-4496.7, -1772.1),
        (-4497.0, -1773.4),
        (-4442.9, -1787.9),
        (-4442.6, -1786.4),
        (-4437.8, -1787.7),
        (-4435.3, -1778.5),
        (-4432.8, -1779.2),
        (-4433.2, -1780.9),
        (-4433.6, -1780.8),
        (-4435.0, -1787.5),
        (-4360.2, -1807.5),
    ],
]


CO, CL = frame((-4255.2, -2472.9), (-4265.7, -2394.2))  # Ex Congreso: the portico faces east, onto the garden
TO, TL = frame((-4211.1, -2506.3), (-4326.1, -2521.9))  # Tribunales: the front faces north, onto Compañía
KO, KL = frame((-4134.3, -1973.7), (-4034.3, -1971.9))  # Mercado Central: from San Pablo
PO, PL = frame((-4348.7, -1811.6), (-4332.5, -1751.6))  # Estación Mapocho: the front faces east

# East, north, radius, height: for the camera and the labels
TOPS = [
    *[(*world(CO, CL, x, y), 20, 18) for x in (-20, 20) for y in (18, 58)],
    (*world(CO, CL, 0, -3), 11, 23),
    *[(*world(TO, TL, x, y), 20, 24) for x in (-38, 0, 38) for y in (12, 32)],
    (*world(TO, TL, 0.3, 4), 11, 28),
    *[(*world(KO, KL, x, y), 22, 15) for x in (-25, 25) for y in (20, 60)],
    (*world(KO, KL, 0, 43), 7, 33),
    *[(*world(PO, PL, x, y), 22, 27) for x in (0,) for y in (25, 50, 75)],
    *[(*world(PO, PL, x, 6), 8, 23) for x in (-25, 0, 25)],
    *[(*world(PO, PL, 0, y), 22, 12) for y in (110, 140)],
]


def rings(out):
    return [ccw(out[0]), *[ccw(h, False) for h in out[1:]]]


def congreso(m, z):
    """Ex Congreso Nacional: white, two storeys with arched windows below and square ones above, pavilions with pediments at the corners,
    a portico of six Corinthian columns with a pediment on the garden, and a colonnade on the north side."""
    S = A3((0.68, 0.67, 0.63))
    T = A3((0.76, 0.75, 0.71))
    B = A3((0.46, 0.42, 0.40))
    R = A3((0.31, 0.31, 0.31))
    H = 16.4
    f = Frame(m, z, CO, CL)
    rs = rings(COUT)
    walls(
        f,
        rs,
        H,
        S,
        T,
        1.6,
        [(2.2, 7.2, 1.9, True), (9.4, 13.6, 1.7, False)],
        bay=4.0,
        plinth=B,
        drop=lambda x, y: (y < -1 and abs(x) < 11) or (x > 40 and 25 < y < 52),
    )
    lid(m, rs, z + H, R)
    # Pediments over the corner pavilions, on both faces
    for p, q in (
        ((27.7, 0), (39.7, 0)),
        ((39.7, 0), (39.7, 12.4)),
        ((-39.7, 0), (-27.7, 0)),
        ((-39.7, 12.4), (-39.7, 0)),
        ((39.5, 77.4), (26.5, 77.4)),
        ((39.5, 65.0), (39.5, 77.4)),
        ((-27.2, 77.4), (-39.9, 77.4)),
        ((-39.9, 77.4), (-39.9, 65.4)),
    ):
        w = Wall(f, p, q)
        w.pediment(w.L / 2, w.L / 2 + 0.2, H, 3.0, 0.8, S, T, 0.4)
    for s in (-1, 1):
        f.balusters(*sorted((s * 10.8, s * 27.7)), 0.6, H, T, 1.1)
        f.balusters(*sorted((s * 10.0, s * 26.6)), 76.0, H, T, 1.1)
    # Portico: a podium with steps, six columns in front and one behind at each end, a deep entablature, an attic and a pediment
    f.box(-10.7, 10.7, -6.1, 1.0, -3, 1.6, B)
    for i in range(6):
        f.box(-9.6 + i * 0.25, 9.6 - i * 0.25, -9.4 + i * 0.55, -6.0, -1, 0.3 + i * 0.27, A3((0.50, 0.46, 0.43)))
    for x in (-9.5, -5.7, -1.9, 1.9, 5.7, 9.5):
        column(f, x, -5.0, 1.6, 14.4, 0.62, S, T)
    for x in (-9.5, 9.5):
        column(f, x, -1.6, 1.6, 14.4, 0.62, S, T)
    f.box(-10.7, 10.7, -6.1, 1.0, 14.4, H, T)
    f.box(-10.7, 10.7, -6.1, 1.0, H, H + 0.8, S, T)
    P = Wall(f, (-10.9, -6.1), (10.9, -6.1))
    P.block(-0.1, 21.9, 14.4, 15.4, 0.15, S)
    P.pediment(10.9, 11.1, H + 0.8, 4.8, 0.6, S, T, 0.45)
    f.roof(-10.7, 10.7, -6.1, 1.8, H + 0.8, 4.8, R, S, 0.2)
    D = Wall(f, (-10.7, 0.6), (10.7, 0.6))
    D.rect(0, 21.4, -3, H, 0, S)
    for a in (6.9, 10.7, 14.5):
        D.arch(a, 2.2, 1.6, 5.4, DOOR, T, 0.3)
        window(D, a, 1.8, 9.4, 13.4, T, True)
    # The colonnade on the north side
    f.box(38.5, 45.0, 28.5, 48.9, -3, 1.6, B)
    for y in np.linspace(29.6, 47.8, 6):
        column(f, 44.3, y, 1.6, 14.4, 0.55, S, T)
    f.box(38.5, 45.3, 28.3, 49.1, 14.4, H, T)
    G = Wall(f, (38.5, 28.5), (38.5, 48.9))
    G.rect(0, G.L, -3, H, 0, A3(S, 0.85))
    for k in range(5):
        a = (k + 0.5) * G.L / 5
        window(G, a, 1.8, 2.2, 7.2, T, True)
        window(G, a, 1.6, 9.4, 13.4, T)


def tribunales(m, z):
    """Palacio de Tribunales: grey-green stone, a rusticated ground floor under a Greek-key frieze, a giant order of half columns over two floors,
    an attic, and a central pavilion with four columns in antis, a pediment and the flag. A glass roof covers the long hall inside."""
    S = A3((0.42, 0.41, 0.35))
    T = A3((0.50, 0.49, 0.43))
    B = A3((0.35, 0.345, 0.30))
    R = A3((0.32, 0.32, 0.31))
    H = 21.0
    f = Frame(m, z, TO, TL)
    rs = rings(TOUT)
    walls(
        f,
        rs,
        H,
        S,
        T,
        1.2,
        [(1.6, 5.4, 1.7, False), (8.6, 12.6, 1.8, False), (14.6, 18.2, 1.7, False)],
        bay=3.8,
        plinth=B,
        skip=lambda x, y: y < 2.5,
    )
    lid(m, rs, z + H, R)
    # The front on Compañía, part by part
    for x0, x1, y, end in (
        (-58.1, -47.3, 0.0, True),
        (-47.3, -17.1, 1.3, False),
        (-17.1, -10.3, 0.65, False),
        (10.9, 18.4, 0.35, False),
        (18.4, 48.8, 1.15, False),
        (48.8, 58.0, 0.0, True),
    ):
        w = Wall(f, (x0, y), (x1, y))
        w.block(-0.05, w.L + 0.05, -3, 1.2, 0.35, B)
        w.block(-0.05, w.L + 0.05, 1.2, 6.8, 0.15, B)
        for h in np.arange(2.0, 6.8, 0.8):
            w.rect(0, w.L, h - 0.04, h + 0.04, 0.16, A3(B, 0.8))
        w.block(-0.1, w.L + 0.1, 6.8, 7.6, 0.4, T)
        for k in range(int(w.L / 1.2)):  # the Greek key
            a = (k + 0.5) * w.L / int(w.L / 1.2)
            w.rect(a - 0.3, a + 0.3, 7.0, 7.4, 0.42, A3(S, 0.7))
        w.block(-0.3, w.L + 0.3, 19.0, 20.3, 0.45, T)
        w.block(-0.6, w.L + 0.6, 20.3, H, 0.8, T)
        n = max(1, int(round(w.L / 3.8)))
        for k in range(n):
            a = (k + 0.5) * w.L / n
            window(w, a, 1.7, 1.8, 5.4, T)
            window(w, a, 1.8, 8.6, 12.6, T)
            w.block(a - 1.3, a + 1.3, 8.0, 8.6, 0.55, T)
            window(w, a, 1.7, 14.6, 18.2, T)
        for k in range(n + 1):
            a = min(max(k * w.L / n, 0.6), w.L - 0.6)
            if end:
                w.block(a - 0.6, a + 0.6, 7.6, 19.0, 0.4, T)
            else:
                p = w.p + w.d * a + w.n * 0.25 - f.O
                column(f, p @ f.r, p @ f.l, 7.6, 19.0, 0.5, S, T)
        f.box(x0, x1, y + 0.8, y + 4.0, H, H + (3.2 if end else 2.0), S, T)
        if end:
            Wall(f, (x0, y + 0.8), (x1, y + 0.8)).pediment((x1 - x0) / 2, (x1 - x0) / 2, H + 3.2, 2.2, 0.4, S, T, 0.35)
    for x in np.arange(-44, 46, 6.0):  # urns on the attic
        if abs(x) > 12:
            f.turn(x, 1.8, [(0.35, H + 2.0, T), (0.5, H + 2.6, T), (0.2, H + 3.3, T), (0, H + 3.5, T)], 6)
    # Central pavilion: three doors below, four columns between piers above, a pediment, an attic behind it and the flag
    cx = 0.3
    f.box(-10.3, 10.9, -1.35, 9.0, -3, H + 2.5, S, R)
    C = Wall(f, (-10.3, -1.35), (10.9, -1.35))
    C.block(-0.1, 21.3, -3, 1.2, 0.35, B)
    C.block(-0.1, 21.3, 1.2, 7.6, 0.2, B)
    for a in (6.4, 10.6, 14.8):
        C.arch(a, 2.6, 1.2, 5.6, DOOR, T, 0.35)
    C.block(-0.2, 21.4, 6.9, 7.6, 0.45, T)
    C.rect(3.4, 17.8, 7.6, 20.4, 0.02, A3(S, 0.6))
    for a in (5.5, 9.0, 12.2, 15.7):
        window(C, a, 1.4, 8.8, 12.4, T)
        window(C, a, 1.4, 14.2, 18.4, T)
    for a in (1.7, 19.5):
        C.block(a - 1.7, a + 1.7, 7.6, 20.4, 0.5, T)
    for x in (-5.1, -1.7, 1.7, 5.1):
        column(f, cx + x, -2.2, 7.6, 20.4, 0.7, S, T)
    C.block(-0.4, 21.6, 20.4, 22.0, 1.4, T)
    C.block(-0.7, 21.9, 22.0, H + 2.5, 1.7, T)
    Wall(f, (-10.5, -2.6), (11.1, -2.6)).pediment(10.8, 10.9, H + 2.5, 4.0, 0.2, S, T, 0.5)
    f.roof(-10.3, 10.9, -2.6, 9.0, H + 2.5, 4.0, R, S, 0.2)
    f.box(cx - 5.5, cx + 5.5, 6.0, 12.0, H, H + 6.4, S, T)
    pole = (*f.P(cx, 9.0), z + H + 6.4)
    m.bar(pole, (pole[0], pole[1], pole[2] + 7.0), 0.15, A3((0.6, 0.6, 0.6)))
    e = f.r * 3.6
    for h0, h1, x0, x1, col in (
        (0.0, 0.9, 0, 1, (0.62, 0.12, 0.14)),
        (0.9, 1.8, 0.33, 1, (0.85, 0.85, 0.83)),
        (0.9, 1.8, 0, 0.33, (0.10, 0.18, 0.45)),
    ):
        a = np.array(pole[:2])
        q = lambda u, h: (*(a + e * u), pole[2] + 5.2 + h)
        m.quad([q(x0, h0), q(x1, h0), q(x1, h1), q(x0, h1)], A3(col))
    # The glass roof over the long hall
    f.box(-45, 45, 14, 24, H, H + 0.8, S, T)
    f.roof(-45, 45, 14, 24, H + 0.8, 2.6, GLASS, S, 0.2, across=True)
    for x in np.arange(-44, 45, 3.0):
        for y0, y1 in ((14, 19), (24, 19)):
            m.bar((*f.P(x, y0), z + H + 0.86), (*f.P(x, y1), z + H + 3.46), 0.12, A3((0.12, 0.13, 0.13)))


def mercado(m, z):
    """Mercado Central: a ring of one-storey shops in cream stucco, with a pedimented arch on San Pablo,
    and the iron hall rising behind them: windows under hipped zinc roofs, a lantern at each corner and a square tower with a dome in the middle."""
    S = A3((0.62, 0.59, 0.50))
    T = A3((0.70, 0.68, 0.61))
    Z = A3((0.36, 0.39, 0.41))
    W = A3((0.12, 0.14, 0.15))
    IR = A3((0.20, 0.23, 0.24))
    H = 6.2
    f = Frame(m, z, KO, KL)
    rs = rings(KOUT)
    walls(f, rs, H, S, T, 0.4, [(0.6, 4.4, 3.0, False)], bay=4.6)
    lid(m, rs, z + H, A3((0.29, 0.29, 0.28)))

    def hip(x0, x1, y0, y1, h, rise, inset, col):
        """Hipped roof from a rectangle at h up to a smaller one, inset on all sides."""
        a = [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]
        b = [(x0 + inset, y0 + inset), (x1 - inset, y0 + inset), (x1 - inset, y1 - inset), (x0 + inset, y1 - inset)]
        for i in range(4):
            j = (i + 1) % 4
            f.quad([(*a[i], h), (*a[j], h), (*b[j], h + rise), (*b[i], h + rise)], col)
        f.quad([(*b[0], h + rise), (*b[1], h + rise), (*b[2], h + rise), (*b[3], h + rise)], col)

    def band(x0, x1, y0, y1, h0, h1, step=2.0):
        """Walls with a row of tall iron-framed windows all round."""
        f.box(x0, x1, y0, y1, h0, h1, IR)
        for p, q in (((x0, y0), (x1, y0)), ((x1, y0), (x1, y1)), ((x1, y1), (x0, y1)), ((x0, y1), (x0, y0))):
            w = Wall(f, p, q)
            n = max(1, int(w.L / step))
            for k in range(n):
                a = (k + 0.5) * w.L / n
                w.rect(a - w.L / n * 0.36, a + w.L / n * 0.36, h0 + 0.4, h1 - 0.4, 0.04, W)

    # The hall: a band of windows, a hipped roof, a second band and roof, and the tower
    band(-27, 27, 10, 76, H, 10.0)
    hip(-27.6, 27.6, 9.4, 76.6, 10.0, 4.2, 13.0, Z)
    band(-13, 13, 24, 62, 14.2, 16.6, 1.6)
    hip(-13.4, 13.4, 23.6, 62.4, 16.6, 2.6, 7.0, Z)
    band(-5, 5, 38, 48, 19.2, 24.0, 1.4)
    f.box(-5.4, 5.4, 37.6, 48.4, 24.0, 24.6, T)
    t = np.linspace(0, np.pi / 2, 7)
    prof = [(5.2, 24.6, Z)] + [(5.2 * np.cos(v) ** 0.8, 24.6 + 4.6 * np.sin(v), Z) for v in t[1:-1]]
    prof += [(0.8, 29.2, T), (0.5, 29.6, T), (0.12, 32.4, IR), (0, 32.6, IR)]
    f.turn(0, 43, prof, 16, np.pi / 16)
    for x, y in ((-21, 16), (21, 16), (-21, 70), (21, 70)):
        band(x - 4.5, x + 4.5, y - 4.5, y + 4.5, 10.0, 12.6, 1.5)
        hip(x - 5.0, x + 5.0, y - 5.0, y + 5.0, 12.6, 3.0, 4.6, Z)
        f.turn(x, y, [(0.3, 15.5, IR), (0.1, 17.2, IR), (0, 17.4, IR)], 6)
    # The entrance on San Pablo
    f.box(-5.0, 5.0, -2.6, 2.0, -3, 8.6, S, T)
    E = Wall(f, (-5.0, -2.6), (5.0, -2.6))
    E.arch(5.0, 5.0, 0.0, 5.4, A3(W, 1.4), T, 0.45)
    E.block(-0.2, 10.2, 7.6, 8.6, 0.35, T)
    E.rect(2.4, 7.6, 6.4, 7.3, 0.3, A3((0.55, 0.42, 0.20)))
    E.pediment(5.0, 5.4, 8.6, 2.0, 0.35, S, T, 0.35)


def mapocho(m, z):
    """Estación Mapocho: a terracotta Beaux-Arts front with three great glazed arches under a glass canopy, end pavilions with domes,
    a balustrade and a low pediment, and behind it the iron hall: a rounded copper vault with glazed ends, between lower side buildings."""
    S = A3((0.47, 0.31, 0.22))
    T = A3((0.55, 0.39, 0.29))
    RF = A3((0.52, 0.36, 0.27))
    D = A3((0.20, 0.22, 0.23))
    W = A3((0.11, 0.13, 0.14))
    IR = A3((0.13, 0.15, 0.14))
    H = 12.0
    f = Frame(m, z, PO, PL)
    rs = rings(POUT)
    walls(f, rs, H, S, T, 1.0, [(1.5, 6.0, 2.2, True), (7.6, 10.8, 2.0, True)], bay=5.0, skip=lambda x, y: y < 13)
    lid(m, rs, z + H, A3((0.30, 0.27, 0.25)))
    # The vault over the hall, with glazed ends
    y0, y1, hw, sp, rise = 12.2, 90.0, 20.0, 14.0, 13.0
    t = np.linspace(0, np.pi, 15)
    arc = [(-hw * np.cos(v), sp + rise * np.sin(v)) for v in t]
    for s in (-1, 1):
        f.box(*sorted((s * hw, s * (hw - 0.3))), y0, y1, H, sp, IR)
    for (xa, ha), (xb, hb) in zip(arc, arc[1:]):
        f.quad([(xa, y1, ha), (xa, y0, ha), (xb, y0, hb), (xb, y1, hb)], RF)
        f.quad([(xa, y0, ha - 0.4), (xa, y1, ha - 0.4), (xb, y1, hb - 0.4), (xb, y0, hb - 0.4)], A3(RF, 0.5))
    for y in np.arange(y0 + 6.5, y1 - 3, 13.0):
        for (xa, ha), (xb, hb) in zip(arc, arc[1:]):
            m.bar((*f.P(xa, y), z + ha + 0.12), (*f.P(xb, y), z + hb + 0.12), 0.35, A3(RF, 0.8))
    for p, q in (((-hw, y0), (hw, y0)), ((hw, y1), (-hw, y1))):
        w = Wall(f, p, q)
        w.poly([(0, H), (2 * hw, H), *[(hw + hw * np.cos(v), sp + rise * np.sin(v)) for v in t]], 0.0, W)
        for a in np.arange(2.5, 2 * hw, 2.5):
            v = np.arccos((a - hw) / hw)
            m.bar(w.at(a, 0.1, H), w.at(a, 0.1, sp + rise * np.sin(v)), 0.18, IR)
        for h in (sp, sp + rise * 0.6):
            v = np.arcsin((h - sp) / rise)
            a0, a1 = hw - hw * np.cos(v), hw + hw * np.cos(v)
            m.bar(w.at(a0, 0.1, h), w.at(a1, 0.1, h), 0.25, IR)
        for v0, v1 in zip(t[:-1], t[1:]):
            m.bar(
                w.at(hw + hw * np.cos(v0), 0.3, sp + rise * np.sin(v0)),
                w.at(hw + hw * np.cos(v1), 0.3, sp + rise * np.sin(v1)),
                0.5,
                T,
            )
    # The front
    FH = 16.5
    f.box(-31.15, 31.15, -0.15, 12.2, -3, FH, S, A3((0.36, 0.33, 0.30)))
    for i in range(3):
        f.box(-31 + i * 0.4, 31 - i * 0.4, -3.4 + i * 0.6, -0.1, -1, 0.15 + i * 0.15, A3((0.44, 0.40, 0.36)))
    F = Wall(f, (-31.15, -0.15), (31.15, -0.15))
    F.block(11.85, 50.45, -3, 0.9, 0.3, A3(S, 0.85))
    for c in (-12.6, 0.0, 12.6):  # the three arches: glass with iron bars, carved surrounds
        a = c + 31.15
        F.arch(a, 9.4, 0.6, 9.1, W, T, 0.9, 0.05)
        for d in np.arange(-3.6, 3.7, 1.2):
            top = 9.1 + (4.7**2 - d**2) ** 0.5
            m.bar(F.at(a + d, 0.2, 0.6), F.at(a + d, 0.2, top), 0.12, IR)
        m.bar(F.at(a - 4.7, 0.2, 9.1), F.at(a + 4.7, 0.2, 9.1), 0.18, IR)
    for c in (-19.0, -6.3, 6.3, 19.0):
        F.block(c + 31.15 - 1.2, c + 31.15 + 1.2, 0.9, 14.6, 0.4, T)
    F.block(11.85, 50.45, 14.6, 15.7, 0.5, T)
    F.block(11.85, 50.45, 15.7, FH, 0.8, T)
    f.balusters(-19.3, 19.3, -0.9, FH, T, 1.1)
    f.box(-7.0, 7.0, -0.3, 3.0, FH, FH + 1.1, S, T)
    Wall(f, (-7.0, -0.3), (7.0, -0.3)).pediment(7.0, 7.2, FH + 1.1, 2.0, 0.3, S, T, 0.35)
    # Glass canopy along the front, on brackets
    f.box(-30.5, 30.5, -4.6, -0.15, 5.5, 5.75, IR)
    for x in np.arange(-30, 30.1, 4.0):
        m.bar((*f.P(x, -0.2), z + 4.2), (*f.P(x, -4.4), z + 5.5), 0.15, IR)
    # End pavilions: three arched windows over a balcony, a door below, a pediment and a dome
    for s in (-1, 1):
        a0, a1 = sorted((s * 19.3, s * 31.15))
        f.box(a0, a1, -0.75, 12.2, -3, FH + 0.6, S, A3((0.36, 0.33, 0.30)))
        Pw = Wall(f, (a0, -0.75), (a1, -0.75))
        c = Pw.L / 2
        Pw.block(-0.1, Pw.L + 0.1, -3, 0.9, 0.3, A3(S, 0.85))
        Pw.arch(c, 3.6, 0.6, 5.2, A3(W, 1.5), T, 0.5)
        Pw.block(c - 4.6, c + 4.6, 7.6, 8.2, 0.7, T)
        for d in (-2.6, 0, 2.6):
            Pw.arch(c + d, 1.6, 8.6, 12.4, W, T, 0.3)
        for a in (0.6, Pw.L - 0.6):
            Pw.block(a - 0.6, a + 0.6, 0.9, 15.0, 0.35, T)
        Pw.block(-0.2, Pw.L + 0.2, 15.0, 16.1, 0.5, T)
        Pw.block(-0.5, Pw.L + 0.5, 16.1, FH + 0.6, 0.8, T)
        Pw.pediment(c, c + 0.3, FH + 0.6, 2.2, 0.4, S, T, 0.35)
        x = s * 25.2
        t2 = np.linspace(0, np.pi / 2, 7)
        prof = [(4.2, FH + 0.6, S), (4.2, FH + 2.0, T), (4.5, FH + 2.2, D)]
        prof += [(4.5 * np.cos(v), FH + 2.2 + 3.8 * np.sin(v), D) for v in t2[1:-1]]
        prof += [(0.9, FH + 6.0, T), (0.4, FH + 6.4, T), (0, FH + 7.0, T)]
        f.turn(x, 6.5, prof, 16)
        side = (
            Wall(f, (s * 31.15, -0.15), (s * 31.15, 12.2)) if s > 0 else Wall(f, (s * 31.15, 12.2), (s * 31.15, -0.15))
        )
        for a in (3.4, 9.0):
            side.arch(a, 1.8, 1.4, 5.6, W, T, 0.3)
            side.arch(a, 1.6, 8.6, 12.4, W, T, 0.3)
        side.block(-0.2, side.L + 0.2, 15.0, FH, 0.6, T)


def build(m, zat):
    congreso(m, zat(*CO) + 0.2)
    tribunales(m, zat(*TO) + 0.2)
    mercado(m, zat(*KO) + 0.1)
    mapocho(m, zat(*PO) + 0.1)
