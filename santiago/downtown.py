"""Six buildings modelled by hand from photos: the Facultad de Derecho of the Universidad de Chile, the north side of the Plaza de Armas (Correo Central, Palacio de la Real Audiencia and Municipalidad), the GAM and the Torre Villavicencio.
Plans follow the mapped outlines. The towers of the Real Audiencia (30 m) and Villavicencio (70 m) have mapped heights. The other heights are measured from photos against the mapped width of the fronts, and can be off by a metre or two.
The backs of the buildings, the roof of the GAM and its unfinished east end are estimated."""

import numpy as np
from churches import Frame, Wall, A3, DARK, DOOR
from heritage import GLASS, frame, world, ccw, lid, window, column, walls

DER = '7741dc14-1340-47e1-95e7-ea997063998b'
DES = '878d6f36-3d71-4d75-9e7d-89ef4e927e3f'  # the steps of Derecho, mapped as a building
COR = '1f0d339b-ffbb-4e8d-a456-42139b63e699'
AUD = '429f263d-1bf7-46ff-929c-55108cebc6a1'
MUN = '8f9b8852-0a1c-490d-a29f-60832e3b4144'
GAM = '8be42068-3fbf-4ad9-8efa-eb0573cbfe9f'
VIL = '19bc1d5a-d958-42ad-a2d0-2c035d0eec89'
IDS = {DER, DES, COR, AUD, MUN, GAM, VIL}

DOUT = [
    [
        (-2548.6, -2098.3),
        (-2550.7, -2094.7),
        (-2553.1, -2093.0),
        (-2552.9, -2091.2),
        (-2568.9, -2089.7),
        (-2569.4, -2094.2),
        (-2589.3, -2092.0),
        (-2589.1, -2088.3),
        (-2591.1, -2087.8),
        (-2597.0, -2047.2),
        (-2586.5, -2045.3),
        (-2586.2, -2050.2),
        (-2564.5, -2046.7),
        (-2572.7, -2019.1),
        (-2608.3, -2027.3),
        (-2606.9, -2033.7),
        (-2619.7, -2036.7),
        (-2621.1, -2033.8),
        (-2622.9, -2032.4),
        (-2626.0, -2031.7),
        (-2627.9, -2031.9),
        (-2629.9, -2033.0),
        (-2631.6, -2034.8),
        (-2632.5, -2036.9),
        (-2632.6, -2039.0),
        (-2631.9, -2041.2),
        (-2630.1, -2043.4),
        (-2627.3, -2044.5),
        (-2626.1, -2050.8),
        (-2630.3, -2051.6),
        (-2629.0, -2058.1),
        (-2616.8, -2056.4),
        (-2612.6, -2065.3),
        (-2611.1, -2070.3),
        (-2608.6, -2081.9),
        (-2608.1, -2087.3),
        (-2607.6, -2097.5),
        (-2607.8, -2102.0),
        (-2608.7, -2108.3),
        (-2556.0, -2115.6),
        (-2555.2, -2111.9),
        (-2552.6, -2110.7),
        (-2550.1, -2108.2),
        (-2548.7, -2105.8),
        (-2548.0, -2102.7),
    ]
]
COUT = [
    [
        (-4081.1, -2264.8),
        (-4091.9, -2266.3),
        (-4092.4, -2262.8),
        (-4103.1, -2264.3),
        (-4095.9, -2321.6),
        (-4064.0, -2316.8),
        (-4065.7, -2303.6),
        (-4066.2, -2303.7),
        (-4069.1, -2282.0),
        (-4070.5, -2282.2),
        (-4071.0, -2278.4),
        (-4069.6, -2278.2),
        (-4070.0, -2271.9),
        (-4069.3, -2271.8),
        (-4070.5, -2263.3),
        (-4071.1, -2263.4),
        (-4071.5, -2260.7),
        (-4081.5, -2262.0),
    ]
]
AOUT = [
    [
        (-4069.2, -2277.0),
        (-4068.6, -2281.9),
        (-4069.1, -2282.0),
        (-4066.2, -2303.7),
        (-4065.7, -2303.6),
        (-4064.0, -2316.7),
        (-4063.3, -2316.6),
        (-4063.0, -2316.1),
        (-4059.6, -2315.7),
        (-4059.3, -2316.0),
        (-4058.4, -2315.9),
        (-4058.2, -2315.5),
        (-4054.9, -2315.0),
        (-4054.5, -2315.3),
        (-4053.6, -2315.2),
        (-4053.3, -2314.7),
        (-4047.6, -2313.9),
        (-4047.5, -2314.3),
        (-4046.7, -2314.5),
        (-4046.6, -2315.1),
        (-4044.3, -2314.7),
        (-4044.3, -2314.2),
        (-4043.6, -2313.8),
        (-4043.7, -2313.3),
        (-4041.3, -2313.0),
        (-4041.2, -2313.4),
        (-4040.4, -2313.6),
        (-4040.3, -2314.1),
        (-4037.9, -2313.8),
        (-4038.0, -2313.3),
        (-4037.3, -2312.8),
        (-4037.3, -2312.4),
        (-4031.4, -2311.5),
        (-4031.0, -2311.9),
        (-4030.2, -2311.8),
        (-4029.9, -2311.3),
        (-4026.7, -2310.9),
        (-4027.7, -2303.9),
        (-4026.6, -2303.7),
        (-4027.8, -2295.0),
        (-4027.4, -2295.0),
        (-4027.6, -2293.4),
        (-4026.7, -2293.3),
        (-4028.6, -2279.5),
        (-4031.7, -2279.9),
        (-4033.3, -2269.6),
        (-4040.8, -2270.7),
        (-4040.5, -2272.8),
    ],
    [(-4050.4, -2302.6), (-4052.8, -2286.2), (-4039.3, -2284.2), (-4036.9, -2300.6)],
]
MOUT = [
    [
        (-4027.7, -2303.9),
        (-4026.6, -2311.8),
        (-4014.6, -2310.0),
        (-4014.5, -2310.6),
        (-3992.9, -2307.4),
        (-3993.0, -2306.8),
        (-3982.2, -2305.2),
        (-3989.0, -2248.1),
        (-3999.6, -2249.4),
        (-3997.5, -2267.1),
        (-4032.9, -2272.3),
        (-4031.7, -2279.9),
        (-4024.9, -2278.9),
        (-4024.3, -2283.6),
        (-4028.0, -2284.2),
        (-4026.7, -2293.3),
        (-4027.6, -2293.4),
        (-4027.4, -2295.0),
        (-4027.8, -2295.0),
        (-4026.6, -2303.7),
    ]
]
GOUT = [
    [
        (-3016.9, -2474.2),
        (-3100.3, -2547.7),
        (-3067.4, -2586.6),
        (-2983.0, -2512.6),
        (-2983.9, -2511.7),
        (-2981.5, -2509.6),
        (-2980.7, -2510.5),
        (-2977.8, -2508.0),
        (-2978.9, -2506.8),
        (-2976.2, -2504.5),
        (-2975.2, -2505.7),
        (-2970.0, -2501.2),
        (-2971.4, -2499.7),
        (-2970.0, -2498.5),
        (-2968.7, -2500.0),
        (-2966.3, -2498.0),
        (-2967.6, -2496.4),
        (-2964.9, -2494.0),
        (-2963.5, -2495.5),
        (-2960.6, -2492.9),
        (-2962.4, -2490.9),
        (-2961.1, -2489.8),
        (-2959.3, -2491.8),
        (-2955.4, -2488.4),
        (-2984.0, -2449.8),
        (-2986.4, -2452.0),
        (-2988.8, -2449.4),
        (-2993.1, -2453.2),
        (-2991.1, -2455.5),
        (-2992.5, -2456.8),
        (-2994.5, -2454.5),
        (-2997.6, -2457.2),
        (-2995.8, -2459.2),
        (-2998.3, -2461.4),
        (-3000.1, -2459.4),
        (-3002.4, -2461.4),
        (-3000.9, -2463.0),
        (-3002.4, -2464.3),
        (-3003.8, -2462.7),
        (-3008.9, -2467.1),
        (-3007.7, -2468.4),
        (-3010.7, -2471.0),
        (-3011.8, -2469.7),
        (-3014.7, -2472.3),
        (-3014.1, -2473.1),
        (-3016.2, -2475.0),
    ]
]

DO, DL = frame(
    (-2608.7, -2108.3), (-2556.0, -2115.6)
)  # Derecho: the south front, onto the river; the curved front faces west
CO, CL = frame((-4095.9, -2321.6), (-4064.0, -2316.8))  # the three on the Plaza de Armas face south
AO, AL = frame((-4063.3, -2316.6), (-4026.7, -2310.9))
MO, ML = frame((-4026.6, -2311.8), (-3982.2, -2305.2))
GO, GL = frame((-3067.4, -2586.6), (-2955.4, -2488.4))  # GAM: the front faces south-east, onto the Alameda
VO, VL = frame((-3050.7, -2497.0), (-3028.5, -2477.8))

# East, north, radius, height: for the camera and the labels
TOPS = [
    *[(*world(DO, DL, x, y), 17, 17) for x, y in ((-10, 10), (12, 8), (-18, 32), (-22, 52), (-18, 75))],
    (*world(DO, DL, -23, 3), 6, 26),
    *[(*world(CO, CL, x, y), 13, 17) for x in (-7, 7) for y in (8, 28, 46)],
    (*world(CO, CL, 0, 6), 8, 21),
    *[(*world(AO, AL, x, y), 12, 11) for x in (-9, 9) for y in (8, 30)],
    (*world(AO, AL, 2.6, 5), 5, 31),
    *[(*world(MO, ML, x, y), 13, 18) for x in (-12, 0, 12) for y in (8, 28)],
    (*world(MO, ML, 0.6, 1), 9, 21),
    *[(*world(GO, GL, x, y), 19, 20) for x in (-62, -38, -14, 10, 28) for y in (12, 38)],
    (*world(GO, GL, 55, 26), 18, 28),
    (*world(VO, VL, 0, 12.5), 19, 71),
]


def rings(out):
    return [ccw(out[0]), *[ccw(h, False) for h in out[1:]]]


def sweep(f, a, b, ha, hb, col):
    """A band between two lines of local points of the same length, a below and b above, seen from the right of their direction."""
    for i in range(len(a) - 1):
        f.quad([(*a[i], ha), (*a[i + 1], ha), (*b[i + 1], hb), (*b[i], hb)], col)


def mansard(f, x0, x1, y0, y1, levels, col, top):
    """A roof in rectangular rings. levels: (inset, height) from the bottom up."""
    c = lambda i: [(x0 + i, y0 + i), (x1 - i, y0 + i), (x1 - i, y1 - i), (x0 + i, y1 - i), (x0 + i, y0 + i)]
    for (i, h), (j, k) in zip(levels, levels[1:]):
        sweep(f, c(i), c(j), h, k, col)
    f.quad([(*p, levels[-1][1]) for p in c(levels[-1][0])[:4]], top)


def derecho(m, z):
    """Facultad de Derecho: grey-cream concrete. A concave front on Pío Nono with a portico of slim red piers under a deep plain fascia,
    a square clock tower at the river corner, and wings with plain steel windows, the top floor projecting over the river."""
    S = A3((0.50, 0.475, 0.415))
    T = A3((0.62, 0.60, 0.55))
    P = A3((0.36, 0.165, 0.145))
    R = A3((0.33, 0.32, 0.30))
    W = A3((0.055, 0.075, 0.10))
    H = 16.2
    f = Frame(m, z, DO, DL)
    loc = lambda p: np.array(((np.array(p) - f.O) @ f.r, (np.array(p) - f.O) @ f.l))
    # The curve: a circle through three points of the mapped front
    A, M, B = (np.array(p) for p in ((-2616.8, -2056.4), (-2609.0, -2080.0), (-2608.0, -2101.5)))
    k = np.array([M - A, B - A])
    c = A + np.linalg.solve(2 * k, (k**2).sum(1))
    r = np.hypot(*(A - c))
    a0, a1 = (np.unwrap([np.arctan2(*(p - c)[::-1]) for p in (A, B)])).tolist()
    N = 11
    t = np.linspace(a0, a1, N * 2 + 1)
    arc = lambda d: [loc(c + (r + d) * np.array((np.cos(v), np.sin(v)))) for v in t]  # d metres into the building
    out = [tuple(p) for p in DOUT[0]]
    i, j = out.index((-2616.8, -2056.4)), out.index((-2608.7, -2108.3))
    curve = [tuple(c + r * np.array((np.cos(v), np.sin(v)))) for v in t]
    ring = [*out[:i], *curve, *out[j:]] if i < j else out
    R0 = ccw(ring)
    lid(m, [R0], z + H, R)
    on = {tuple(np.round(p, 3)) for p in curve}
    rows = ((1.0, 2.8), (4.0, 5.7), (7.2, 8.6), (9.4, 11.4), (13.2, 15.0))
    for p, q in zip(R0, np.roll(R0, -1, 0)):
        if tuple(np.round(p, 3)) in on and tuple(np.round(q, 3)) in on:
            continue
        w = Wall(f, p, q, world=True)
        w.rect(0, w.L, -3, H, 0, S)
        w.block(-0.1, w.L + 0.1, H - 0.5, H, 0.25, T)
        if w.L < 3 or w.L > 50:
            continue
        n = max(1, int(round(w.L / 4.2)))
        for e in range(n):
            a = (e + 0.5) * w.L / n
            for h0, h1 in rows:
                w.rect(a - 1.05, a + 1.05, h0, h1, 0.05, W)
                w.rect(a - 1.05, a + 1.05, (h0 + h1) / 2 - 0.05, (h0 + h1) / 2 + 0.05, 0.08, S)
                w.block(a - 1.2, a + 1.2, h0 - 0.18, h0, 0.18, T)
    # The river front: four storeys of windows and the projecting top floor
    w = Wall(f, (-26.6, 0), (26.6, 0))
    for e in range(9):
        a = 11.2 + e * 4.75
        for h0, h1 in rows[:4]:
            w.rect(a - 1.2, a + 1.2, h0, h1, 0.05, W)
            w.rect(a - 1.2, a + 1.2, (h0 + h1) / 2 - 0.05, (h0 + h1) / 2 + 0.05, 0.08, S)
            w.block(a - 1.35, a + 1.35, h0 - 0.18, h0, 0.18, T)
    w.block(10.0, 52.4, 12.3, H, 1.0, S)
    w.rect(10.0, 52.4, 12.2, 12.5, 1.02, A3(S, 0.6))
    for e in range(9):
        a = 12.6 + e * 4.65
        w.rect(a - 1.8, a + 1.8, 13.2, 15.1, 1.05, W)
        for g in (-0.6, 0.6):
            w.rect(a + g - 0.06, a + g + 0.06, 13.2, 15.1, 1.08, S)
        w.block(a - 1.95, a + 1.95, 15.1, 15.3, 1.25, T, 0.95)
    # The portico: fascia, cornice, ceiling, piers, and the wall behind with tall arched doors, windows and portholes
    F, K, C0, C1 = arc(0), arc(4.0), arc(-0.9), arc(1.0)
    sweep(f, F, F, 12.4, 15.5, S)
    sweep(f, C0, C0, 15.5, H, T)
    sweep(f, C0, C1, H, H, T)
    sweep(f, F, C0, 15.5, 15.5, A3(T, 0.6))
    sweep(f, K, F, 12.4, 12.4, A3(S, 0.75))
    sweep(f, K, K, 6.9, 12.4, S)
    sweep(f, K, K, -3, 6.9, P)
    sweep(f, F, K, 0.75, 0.75, A3((0.40, 0.38, 0.35)))
    for s in range(5):
        p, q = arc(-2.6 + s * 0.5), arc(-2.1 + s * 0.5)
        sweep(f, p, p, -1 if s == 0 else s * 0.15, 0.15 + s * 0.15, A3((0.46, 0.44, 0.40)))
        sweep(f, p, q, 0.15 + s * 0.15, 0.15 + s * 0.15, A3((0.50, 0.48, 0.44)))
    for e, s in ((0, 1), (-1, -1)):
        p, q = (F[e], K[e])[::-s]
        w = Wall(f, p, q)
        w.rect(0, w.L, -3, 12.4, 0, S)
    for e in range(N + 1):
        g = min(e * 2, 2 * N - 1)
        d = (F[g + 1] - F[g]) / np.hypot(*(F[g + 1] - F[g]))
        n = np.array((d[1], -d[0]))
        p = F[e * 2] + n * 0.35 + d * (0.45 if e == 0 else -0.45 if e == N else 0)
        o = f.P(*(p - d * 0.45))
        u, v = (f.r * d[0] + f.l * d[1]) * 0.9, -(f.r * n[0] + f.l * n[1]) * 1.1
        m.box(o, u, v, z - 1, z + 12.7, P)
    for e in range(N):
        w = Wall(f, K[e * 2], K[e * 2 + 2])
        a = w.L / 2
        if 2 <= e <= 8:
            w.arch(a, 2.5, 0.75, 4.9, W, P, 0.0)
            for g in (-0.4, 0.4):
                w.rect(a + g - 0.05, a + g + 0.05, 0.75, 5.9, 0.12, A3((0.12, 0.17, 0.22)))
            w.rect(a - 0.6, a + 0.6, 7.9, 9.7, 0.08, W)
        else:
            for h in (2.4, 5.0, 8.4):
                w.rect(a - 0.6, a + 0.6, h, h + 1.0, 0.08, W)
        w.disc(a, 11.0, 0.5, 0.08, W, 12)
    # The clock tower
    x0, x1, y0, y1, TH = -26.7, -19.7, -0.6, 6.6, 23.2
    f.box(x0, x1, y0, y1, -3, TH, S)
    f.box(x0 - 1.0, x1 + 1.0, y0 - 1.0, y1 + 1.0, TH, TH + 0.35, A3((0.17, 0.16, 0.155)))
    f.quad(
        [(x0 - 1, y1 + 1, TH), (x1 + 1, y1 + 1, TH), (x1 + 1, y0 - 1, TH), (x0 - 1, y0 - 1, TH)], A3((0.12, 0.12, 0.12))
    )
    w = Wall(f, (x0, y0), (x1, y0))
    w.ring(3.5, 20.9, 1.25, 1.45, 0.12, A3((0.10, 0.10, 0.10)), 0, 2 * np.pi, 20)
    for v in np.arange(12) * np.pi / 6:
        m.bar(
            w.at(3.5 + np.cos(v) * 0.9, 0.1, 20.9 + np.sin(v) * 0.9),
            w.at(3.5 + np.cos(v) * 1.2, 0.1, 20.9 + np.sin(v) * 1.2),
            0.16,
            A3(DARK),
        )
    w.disc(3.5, 20.9, 0.4, 0.1, A3(DARK), 10)
    w.block(2.4, 4.6, 2.0, 18.7, 0.7, W)
    for h in np.arange(2.0, 18.8, 2.38):
        w.block(2.3, 4.7, h - 0.15, h + 0.15, 0.8, A3((0.13, 0.17, 0.21)))
    p = (*f.P(x0 - 0.3, 1.0), z + 20)
    m.bar(p, (p[0], p[1], z + 31), 0.2, A3((0.55, 0.55, 0.55)))
    # The attic behind the curve, with its red eaves
    f.box(-22.5, -15.5, 11, 36, H, H + 2.3, S)
    f.box(-23.1, -14.9, 10.4, 36.6, H + 2.3, H + 2.6, A3((0.38, 0.12, 0.09)))


def correo(m, z):
    """Correo Central: pale stucco, two storeys with giant pilasters, a portal with two columns, a slate mansard with dormers
    and a square dome over the middle, crowned by a parapet with scrolls."""
    S = A3((0.60, 0.585, 0.52))
    T = A3((0.69, 0.675, 0.61))
    B = A3((0.27, 0.27, 0.26))
    SL = A3((0.125, 0.14, 0.185))
    Z = A3((0.45, 0.46, 0.46))
    H = 12.1
    f = Frame(m, z, CO, CL)
    rs = rings(COUT)
    walls(
        f,
        rs,
        H,
        S,
        T,
        1.7,
        [(2.0, 5.0, 1.4, True), (7.5, 9.7, 1.2, False)],
        bay=3.4,
        plinth=B,
        drop=lambda x, y: y < 0.5,
    )
    lid(m, rs, z + H, A3((0.33, 0.33, 0.32)))
    L = 16.13
    w = Wall(f, (-L, 0), (L, 0))
    at = lambda x: x + L
    for a, b in ((-L, -3.1), (3.1, L)):
        w.rect(at(a), at(b), -3, H, 0, S)
        w.block(at(a) - 0.1, at(b), -3, 1.7, 0.25, B)
        w.block(at(a), at(b), 6.2, 6.6, 0.2, T)
        for h in np.arange(2.5, 6.0, 0.7):
            w.rect(at(a), at(b), h - 0.03, h + 0.03, 0.03, A3(S, 0.75))
    w.block(at(-3.1), at(3.1), 9.9, 11.1, 0.3, T, -0.6)
    w.rect(at(-2.7), at(2.7), 10.2, 10.8, 0.33, A3(T, 0.88))
    w.block(-0.3, 2 * L + 0.3, 11.1, 11.6, 0.4, T)
    w.block(-0.6, 2 * L + 0.6, 11.6, H, 0.9, T)
    for x in (-13.1, -10.0, 10.0, 13.1):
        window(w, at(x), 1.4, 2.0, 5.0, T, True)
        window(w, at(x), 1.2, 7.5, 9.6, T, False)
        w.block(at(x) - 0.9, at(x) + 0.9, 6.6, 7.4, 0.35, T)
    for x in (-5.4, 5.4):
        w.rect(at(x) - 0.75, at(x) + 0.75, 0.2, 3.6, 0.3, DOOR)
        w.disc(at(x), 5.0, 0.55, 0.12, DARK, 12)
        w.ring(at(x), 5.0, 0.55, 0.85, 0.2, T, 0, 2 * np.pi, 14)
        window(w, at(x), 1.1, 7.5, 9.6, T, False)
        w.block(at(x) - 0.9, at(x) + 0.9, 6.6, 7.4, 0.35, T)
    for x in (-15.6, -7.2, -3.65, 3.65, 7.2, 15.6):
        w.block(at(x) - 0.5, at(x) + 0.5, 1.7, 9.3, 0.4, T)
        w.block(at(x) - 0.65, at(x) + 0.65, 9.3, 10.0, 0.55, T)
    # The portal: a deep niche with the door and an arched window over a balcony
    D = 3.2
    for p, q in (((-3.1, 0), (-3.1, D)), ((3.1, D), (3.1, 0))):
        Wall(f, p, q).rect(0, D, -1, 9.9, 0, A3(S, 0.85))
    f.quad([(-3.1, 0, 0.5), (3.1, 0, 0.5), (3.1, D, 0.5), (-3.1, D, 0.5)], B)
    f.quad([(-3.1, D, 9.9), (3.1, D, 9.9), (3.1, 0, 9.9), (-3.1, 0, 9.9)], A3(S, 0.5))
    g = Wall(f, (-3.1, D), (3.1, D))
    g.rect(0, 6.2, 0, 9.9, 0, A3(S, 0.9))
    g.rect(2.0, 4.2, 0.5, 4.2, 0.1, DOOR)
    g.arch(3.1, 3.4, 7.0, 7.4, DARK, T, 0.35)
    g.block(1.2, 5.0, 5.9, 7.0, 0.5, T)
    for x in (-2.5, 2.5):
        column(f, x, 0.5, 0.6, 9.8, 0.55, T, T)
    # Parapet, mansard and dormers
    f.box(-L + 0.2, L - 0.2, 0.1, 0.6, H, H + 1.1, T)
    mansard(f, -L + 0.5, L - 0.5, 0.7, 24, [(0, H), (0, H + 0.9), (1.7, H + 4.4)], SL, Z)
    f.box(-L + 1.9, L - 1.9, 2.1, 2.7, H + 4.2, H + 4.7, T)
    for x in (-L + 0.3, L - 0.7):
        f.box(x, x + 0.4, 0.6, 24, H, H + 4.7, T)
    for x in (-13.1, -10.0, 10.0, 13.1):
        f.box(x - 1.0, x + 1.0, 0.5, 2.6, H, H + 3.1, T, Z)
        d = Wall(f, (x - 1.0, 0.5), (x + 1.0, 0.5))
        d.rect(0.5, 1.5, H + 0.9, H + 2.6, 0.05, DARK)
        d.pediment(1.0, 1.15, H + 3.1, 0.8, 0.1, S, T, 0.2)
    t = np.linspace(0, np.pi / 2, 7)
    prof = [(3.1 * (1 - np.cos(v)), H + 1.0 + 5.4 * np.sin(v)) for v in t]
    mansard(f, -7.1, 7.1, 0.5, 13, [(0, H), *prof], SL, Z)
    for s in (-1, 1):  # the pale ribs at the corners of the dome
        for (i, h), (j, k) in zip(prof, prof[1:]):
            m.bar((*f.P(s * (7.1 - i), 0.5 + i), z + h), (*f.P(s * (7.1 - j), 0.5 + j), z + k), 0.55, T)
        f.box(*sorted((s * 3.3, s * 7.3)), 0.0, 0.6, H, H + 1.7, T)
        f.box(s * 5.5 - 0.9, s * 5.5 + 0.9, -0.1, 0.8, H + 1.7, H + 3.0, T)
        f.turn(s * 5.5, 0.35, [(0.6, H + 3.0, T), (0.1, H + 3.7, T), (0, H + 4.4, T)], 8)
    c = H + 6.4
    f.box(-4.1, 4.1, 3.4, 10.1, c, c + 1.5, T, Z)
    d = Wall(f, (-4.1, 3.4), (4.1, 3.4))
    for a in np.linspace(0.8, 7.4, 8):
        d.disc(a, c + 0.75, 0.25, 0.05, DARK, 8)
    d.block(-0.2, 8.4, c + 1.3, c + 1.6, 0.25, T)
    for x in (-4.1, 4.1):
        for y in (3.4, 10.1):
            f.turn(x, y, [(0.5, c - 0.3, T), (0.4, c + 1.4, T), (0.6, c + 1.9, T), (0, c + 2.4, T)], 8)
    for x in (-1.0, 1.0):
        m.bar((*f.P(x, 6), z + c + 1.5), (*f.P(x, 6), z + c + 5), 0.12, A3((0.2, 0.2, 0.2)))
    f.box(-3.2, 3.2, -0.1, 4.5, H, H + 4.0, T, Z)
    d = Wall(f, (-3.2, -0.1), (3.2, -0.1))
    for a in (1.65, 3.2, 4.75):
        d.arch(a, 0.95, H + 0.9, H + 2.5, DARK, S, 0.16)
    d.block(-0.2, 6.6, H + 3.6, H + 4.0, 0.3, T)
    v = np.linspace(0, np.pi, 11)
    d.poly([(3.2 + 3.2 * np.cos(u), H + 4.0 + 1.7 * np.sin(u)) for u in v], 0.05, S)
    for u0, u1 in zip(v, v[1:]):
        P = lambda u: (3.2 + 3.2 * np.cos(u), H + 4.0 + 1.7 * np.sin(u))
        m.bar(d.at(P(u0)[0], 0.1, P(u0)[1]), d.at(P(u1)[0], 0.1, P(u1)[1]), 0.4, T)
    d.block(2.5, 3.9, H + 4.2, H + 6.3, 0.35, T)
    f.box(-6, 6, 30, 46, H, H + 1.0, T)
    f.roof(-6, 6, 30, 46, H + 1.0, 2.4, GLASS, S, 0.2)


def audiencia(m, z):
    """Palacio de la Real Audiencia (Museo Histórico Nacional): ochre stucco, two low storeys under a white balustrade,
    a frontispiece with paired columns, and a clock tower in three stages with a small dome."""
    S = A3((0.54, 0.41, 0.17))
    T = A3((0.62, 0.50, 0.26))
    WH = A3((0.68, 0.63, 0.50))
    RT = A3((0.33, 0.16, 0.10))
    G = A3((0.17, 0.19, 0.15))
    H = 9.4
    f = Frame(m, z, AO, AL)
    rs = rings(AOUT)
    walls(
        f,
        rs,
        H,
        S,
        T,
        0.9,
        [(1.5, 3.7, 1.2, False), (5.2, 7.8, 1.2, False)],
        bay=3.9,
        plinth=A3((0.33, 0.20, 0.15)),
        skip=lambda x, y: y < 2,
    )
    lid(m, rs, z + H, RT)
    cx = 2.6
    x0, x1 = -18.3, 18.3
    for a, b in ((x0, cx - 5.2), (cx + 5.2, x1)):
        w = Wall(f, (a, 0), (b, 0))
        w.rect(0, w.L, -3, H, 0.12, S)
        w.block(0, w.L, -3, 0.9, 0.3, A3((0.33, 0.20, 0.15)))
        w.block(-0.1, w.L + 0.1, H - 0.9, H - 0.4, 0.4, T)
        w.block(-0.2, w.L + 0.2, H - 0.4, H, 0.75, T)
        f.balusters(a, b, -0.2, H, WH, 1.4)
        n = int(round(w.L / 3.4))
        for k in range(n):
            c = (k + 0.5) * w.L / n
            window(w, c, 1.2, 1.5, 3.7, T)
            window(w, c, 1.2, 5.2, 7.8, T)
            w.block(c - 1.0, c + 1.0, 5.0, 5.45, 0.45, A3((0.07, 0.07, 0.07)))
        for k in range(n + 1):
            c = min(max(k * w.L / n, 0.4), w.L - 0.4)
            w.block(c - 0.35, c + 0.35, 0.9, H - 0.9, 0.3, T)
    f.box(cx - 5.2, cx + 5.2, -0.7, 5, -3, H, S)
    f.box(cx - 3.9, cx + 3.9, -0.7, 5, H, 14.4, S, RT)
    w = Wall(f, (cx - 5.2, -0.7), (cx + 5.2, -0.7))
    w.arch(5.2, 2.6, 0, 3.0, DOOR, T, 0.4)
    window(w, 5.2, 2.2, 5.2, 7.9, T, True)
    w.block(3.6, 6.8, 5.0, 5.5, 0.7, A3((0.07, 0.07, 0.07)))
    w.block(-0.1, 10.5, H - 0.9, H, 0.7, T)
    for s in (-1, 1):  # the curved shoulders
        v = np.linspace(0, np.pi / 2, 6)
        w.poly(
            [(5.2 + s * 3.9, H), *[(5.2 + s * (5.2 - 1.3 * np.sin(u)), H + 3 * (1 - np.cos(u))) for u in v]][::s], 0, S
        )
        for d in (2.3, 3.4):
            for h0, h1 in ((0.9, H - 0.9), (H, 13.4)):
                w.block(5.2 + s * d - 0.32, 5.2 + s * d + 0.32, h0, h1, 0.45, T)
    w.block(1.2, 9.2, 13.4, 14.4, 0.6, T)
    w.disc(5.2, 11.4, 0.9, 0.1, A3(S, 0.7), 12)
    w.pediment(5.2, 4.1, 14.4, 1.9, 0.3, S, T, 0.35)
    q = lambda r, a, b, col, top=None: f.box(cx - r, cx + r, 5.2 - r, 5.2 + r, a, b, col, top)
    q(3.3, H, 17.4, S)
    q(3.6, 17.4, 17.9, T)
    q(2.5, 17.9, 23.0, WH)
    q(3.0, 23.0, 23.7, T)
    q(2.2, 23.7, 27.0, S)
    q(2.6, 27.0, 27.4, T)
    c = [(-1, -1), (1, -1), (1, 1), (-1, 1)]
    for i in range(4):
        (a, b), (d, e) = c[i], c[(i + 1) % 4]
        y = 5.2
        g = Wall(f, (cx + a * 2.5, y + b * 2.5), (cx + d * 2.5, y + e * 2.5))
        g.arch(2.5, 1.4, 18.2, 21.0, DARK, T, 0.3)
        for u in (0.4, 4.6):
            g.block(u - 0.35, u + 0.35, 17.9, 23.0, 0.25, T)
        g = Wall(f, (cx + a * 2.2, y + b * 2.2), (cx + d * 2.2, y + e * 2.2))
        g.disc(2.2, 25.4, 1.05, 0.08, A3((0.20, 0.25, 0.30)), 16)
        g.ring(2.2, 25.4, 1.05, 1.3, 0.2, WH, 0, 2 * np.pi, 16)
        m.bar(
            (*f.P(cx + a * 3.4, y + b * 3.4), z + 18.9),
            (*f.P(cx + d * 3.4, y + e * 3.4), z + 18.9),
            0.12,
            A3((0.08, 0.08, 0.08)),
        )
        f.turn(cx + a * 3.3, y + b * 3.3, [(0.35, 17.9, T), (0.35, 18.9, T), (0.5, 19.3, G), (0, 19.7, G)], 6)
    v = np.linspace(0, np.pi / 2, 6)
    f.turn(
        cx,
        5.2,
        [(2.2 * np.cos(u), 27.4 + 1.9 * np.sin(u), G) for u in v[:-1]]
        + [(0.25, 29.3, G), (0.1, 30.2, G), (0, 30.3, G)],
        12,
    )


def municipalidad(m, z):
    """Municipalidad de Santiago: white stucco over a dark stone base, three storeys, and a central pavilion with three arches,
    a balcony, half columns, a pediment and four statues."""
    S = A3((0.67, 0.655, 0.61))
    T = A3((0.75, 0.735, 0.69))
    B = A3((0.17, 0.17, 0.165))
    R = A3((0.32, 0.31, 0.30))
    H = 17.4
    f = Frame(m, z, MO, ML)
    rs = rings(MOUT)
    rows = [(3.2, 6.0, 1.4, True), (8.9, 11.8, 1.4, False), (14.7, 16.0, 1.3, False)]
    walls(f, rs, H, S, T, 2.2, rows, bay=3.5, plinth=B, skip=lambda x, y: y < 2 and abs(x - 0.6) < 11.5)
    lid(m, rs, z + H, R)
    for r in rs:
        for p, q in zip(r, np.roll(r, -1, 0)):
            w = Wall(f, p, q, world=True)
            if w.L > 3:
                w.block(0, w.L, 7.2, 7.8, 0.3, T)
                w.block(0, w.L, 13.6, 14.3, 0.5, T)
    cx = 0.6
    f.box(cx - 10.9, cx + 10.9, -0.75, 6, -3, H, S, R)
    w = Wall(f, (cx - 10.9, -0.75), (cx + 10.9, -0.75))
    a = lambda x: x + 10.9
    w.block(-0.1, 21.9, -3, 2.2, 0.25, B)
    for h in np.arange(2.8, 7.2, 0.7):
        w.rect(0, 21.8, h - 0.03, h + 0.03, 0.03, A3(S, 0.75))
    for x in (-4.4, 0, 4.4):
        w.arch(a(x), 2.7, 0, 4.0, A3((0.03, 0.03, 0.03)), T, 0.35, 0.22)
        window(w, a(x), 2.0, 8.9, 12.6, T, False)
        w.pediment(a(x), 1.6, 13.3, 0.8, 0.12, S, T, 0.2)
    w.block(-0.1, 21.9, 7.0, 7.6, 0.35, T)
    w.block(a(-7.4), a(7.4), 7.4, 7.8, 1.3, T)
    f.balusters(cx - 7.3, cx + 7.3, -2.0, 7.8, T, 1.1)
    for x in (-6.8, -2.2, 2.2, 6.8):
        p = w.p + w.d * a(x) + w.n * 0.2 - f.O
        column(f, p @ f.r, p @ f.l, 7.8, 15.2, 0.5, T, T)
    for x in (-10.1, 10.1):
        w.block(a(x) - 0.6, a(x) + 0.6, 7.8, 15.4, 0.3, T)
    for x in (-8.5, 8.5):
        w.arch(a(x), 1.1, 9.8, 12.0, A3(S, 0.7), T, 0.15)
    w.block(-0.2, 22.0, 15.4, 16.6, 0.75, T)
    w.block(-0.5, 22.3, 16.6, H, 1.2, T)
    w.pediment(a(0), 7.0, H, 2.8, 0.7, S, T, 0.5)
    f.roof(cx - 7.0, cx + 7.0, -1.4, 6, H, 2.8, R, S, 0.2)
    w.disc(a(0), H + 1.1, 0.75, 0.8, A3((0.20, 0.10, 0.08)), 12)
    for x in (-9.9, -7.6, 7.6, 9.9):
        f.box(cx + x - 0.5, cx + x + 0.5, -1.2, -0.2, H, H + 0.9, T)
        f.statue(cx + x, -0.7, H + 0.9, 0.75, A3((0.09, 0.09, 0.085)))
    p = (*f.P(cx, 0), z + H + 2.4)
    m.bar(p, (p[0], p[1], p[2] + 5.5), 0.14, A3((0.25, 0.25, 0.25)))


def gam(m, z):
    """GAM: the great steel roof of 1972 on concrete pillars, its edge a band of perforated weathering steel over trusses, and under it volumes
    clad in rusted panels with a covered passage from the Alameda. The burnt east end is an unfinished concrete shell."""
    RU = A3((0.24, 0.085, 0.04))
    RD = A3((0.15, 0.065, 0.04))
    BR = A3((0.17, 0.085, 0.065))
    BL = A3((0.26, 0.135, 0.10))
    SO = A3((0.06, 0.045, 0.04))
    CN = A3((0.34, 0.33, 0.31))
    W = A3((0.07, 0.085, 0.095))
    f = Frame(m, z, GO, GL)
    X0, X1, Y1, H0, H1, BH = -74.5, 37.8, 51.0, 15.0, 19.0, 12.0
    # The roof: a dark ceiling, the band and the triangular beams across
    f.box(X0, X1, 0, Y1, H0, H1, BR, A3((0.12, 0.09, 0.08)))
    f.quad([(X0, Y1, H0), (X1, Y1, H0), (X1, 0, H0), (X0, 0, H0)], SO)
    for p, q in (((X0, 0), (X1, 0)), ((X1, 0), (X1, Y1)), ((X1, Y1), (X0, Y1)), ((X0, Y1), (X0, 0))):
        w = Wall(f, p, q)
        n = int(round(w.L / 5.6))
        s = w.L / n
        w.rect(0, w.L, H1 - 1.1, H1 - 0.7, 0.04, A3((0.33, 0.26, 0.23)))
        w.rect(0, w.L, H0, H0 + 0.35, 0.06, RD)
        for k in range(n):
            m.bar(w.at(k * s, 0.1, H0 + 0.2), w.at((k + 0.5) * s, 0.1, H1 - 1.2), 0.35, BL)
            m.bar(w.at((k + 0.5) * s, 0.1, H1 - 1.2), w.at((k + 1) * s, 0.1, H0 + 0.2), 0.35, BL)
            w.block(k * s - 0.12, k * s + 0.12, H0, H1 + 0.3, 0.2, BL)
    n = 20
    s = (X1 - X0) / n
    for k in range(n):
        f.roof(X0 + k * s + 0.6, X0 + (k + 1) * s - 0.6, 1.5, Y1 - 1.5, H1, 1.0, A3((0.135, 0.10, 0.09)), BR, 0.0)
    for x in (-68.0, -45.5, -23.0, -0.5, 22.0):
        for y in (4.0, 47.0):
            f.box(x - 1.0, x + 1.0, y - 1.0, y + 1.0, -3, H0, CN)
    # The volumes under it, with panels in two tones and a strip of glass above
    rg = np.random.default_rng(7)
    for x0, x1 in ((-71.0, -19.4), (-2.0, 37.0)):
        f.box(x0, x1, 7.5, 43.5, -3, BH, RU, A3((0.16, 0.12, 0.11)))
        f.box(x0 + 2, x1 - 2, 11, 40, BH, H0, W)
        for p, q in (
            ((x0, 7.5), (x1, 7.5)),
            ((x1, 7.5), (x1, 43.5)),
            ((x1, 43.5), (x0, 43.5)),
            ((x0, 43.5), (x0, 7.5)),
        ):
            w = Wall(f, p, q)
            for a in np.arange(0.6, w.L - 2, 1.6):
                if rg.random() < 0.45:
                    h = rg.uniform(1, 8)
                    w.rect(
                        a,
                        a + rg.choice([0.8, 1.5]),
                        h,
                        min(BH - 0.4, h + rg.uniform(1.5, 5)),
                        0.05,
                        RD if rg.random() < 0.6 else A3(RU, 1.3),
                    )
            for a in np.arange(0, w.L, 3.2):
                w.rect(a - 0.04, a + 0.04, 0, BH, 0.04, A3(RU, 0.6))
    w = Wall(f, (-2.0, 7.5), (37.0, 7.5))
    w.rect(4.5, 39, 0.2, 3.6, 0.1, W)
    w.rect(13, 39, 3.6, 7.8, 0.1, A3(W, 1.5))
    for x0, x1, h0, h1, y, red in ((-32.5, -21.5, 3.6, 12.6, 4.6, True), (-62, -53, 5.5, 12.2, 6.0, False)):
        f.box(x0, x1, y, 8, h0, h1, A3((0.16, 0.19, 0.20)))
        f.quad([(x0, 8, h0), (x1, 8, h0), (x1, y, h0), (x0, y, h0)], SO)
        w = Wall(f, (x0, y), (x1, y))
        if red:
            w.poly(
                [
                    (4.0, h0 + 1.0),
                    (10.8, h0 + 1.0),
                    (10.8, h0 + 4.0),
                    (6.4, h1 - 0.1),
                    (0.2, h1 - 0.1),
                    (0.2, h0 + 6.0),
                ],
                0.06,
                A3((0.62, 0.09, 0.05)),
            )
            w.poly([(4.2, h0 + 2.4), (9.9, h0 + 2.4), (9.9, h0 + 4.0), (4.2, h0 + 4.0)], 0.1, A3((0.25, 0.28, 0.29)))
    # The unfinished hall: slabs on pillars, the notched walls and the block over the stage
    R0 = ccw(GOUT[0])
    x = (R0 - f.O) @ f.r
    i = np.flatnonzero(x > 38)
    i = (
        i
        if len(i) == i[-1] - i[0] + 1
        else np.concatenate([i[np.flatnonzero(np.diff(i) > 1)[0] + 1 :], i[: np.flatnonzero(np.diff(i) > 1)[0] + 1]])
    )
    E_ = [tuple(p) for p in R0[i]]
    ring = ccw([world(GO, GL, 38.2, 1.0), *E_, world(GO, GL, 38.2, 50.0)])
    lid(m, [ring], z + 10.5, A3(CN, 0.85))
    for p, q in zip(ring, np.roll(ring, -1, 0)):
        w = Wall(f, p, q, world=True)
        w.rect(0, w.L, -3, 10.5, 0, A3(CN, 0.9))
        if w.L > 2.6:
            n = max(1, int(round(w.L / 5)))
            for k in range(n):
                a = (k + 0.5) * w.L / n
                for h in (0.6, 4.2, 7.6):
                    w.rect(a - w.L / n / 2 + 0.5, a + w.L / n / 2 - 0.5, h, h + 2.4, 0.04, A3((0.10, 0.095, 0.09)))
    f.box(44, 66, 13, 40, 10.5, 26.0, CN, A3(CN, 0.8))
    for p, q in (((44, 13), (66, 13)), ((66, 13), (66, 40)), ((66, 40), (44, 40)), ((44, 40), (44, 13))):
        w = Wall(f, p, q)
        for h in (13.6, 16.7, 19.8, 22.9):  # the joints of the pours
            w.rect(0, w.L, h - 0.05, h + 0.05, 0.03, A3(CN, 0.7))


def villavicencio(m, z):
    """Torre Villavicencio, the office tower of the UNCTAD complex: a dark steel grid between four concrete corner pillars,
    with the two top floors set back under an orange band."""
    D = A3((0.075, 0.055, 0.05))
    BR = A3((0.17, 0.115, 0.10))
    G = A3((0.045, 0.055, 0.065))
    CN = A3((0.36, 0.34, 0.31))
    OR = A3((0.60, 0.235, 0.09))
    f = Frame(m, z, VO, VL)
    hx, y0, y1 = 13.3, 1.3, 23.8
    f.box(-hx + 1.5, hx - 1.5, y0 + 1.5, y1 - 1.5, -3, 66, A3((0.24, 0.115, 0.075)))
    f.box(-hx, hx, y0, y1, 6.5, 62, G, CN)
    f.quad([(-hx, y1, 6.5), (hx, y1, 6.5), (hx, y0, 6.5), (-hx, y0, 6.5)], D)
    f.box(-hx - 0.4, hx + 0.4, y0 - 0.4, y1 + 0.4, 66, 70, OR, A3((0.34, 0.33, 0.31)))
    f.quad(
        [(-hx - 0.4, y1 + 0.4, 66), (hx + 0.4, y1 + 0.4, 66), (hx + 0.4, y0 - 0.4, 66), (-hx - 0.4, y0 - 0.4, 66)], D
    )
    c = [(-hx, y0), (hx, y0), (hx, y1), (-hx, y1)]
    fl = np.linspace(6.5, 62, 21)
    for i in range(4):
        w = Wall(f, c[i], c[(i + 1) % 4])
        for h in fl:
            w.rect(0, w.L, h - 0.45, h + 0.45, 0.12, BR)
        n = int(round(w.L / 1.9))
        for k in range(1, n):
            w.block(k * w.L / n - 0.1, k * w.L / n + 0.1, 6.0, 62.6, 0.5, BR)
        d = np.array(c[i]) + (0.35 if c[i][0] < 0 else -0.35, 0.35 if c[i][1] < 9 else -0.35)
        f.turn(d[0], d[1], [(1.7, -3, CN), (1.7, 69.0, CN), (0, 69.1, CN)], 4)


def build(m, zat):
    derecho(m, zat(-2598, -2085) + 0.2)
    correo(m, zat(*CO) + 0.2)
    audiencia(m, zat(*AO) + 0.2)
    municipalidad(m, zat(*MO) + 0.2)
    gam(m, zat(*GO) + 0.2)
    villavicencio(m, zat(*VO) + 0.2)
