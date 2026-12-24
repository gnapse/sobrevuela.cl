"""Nine buildings modelled by hand from photos: Casa Central of the Universidad de Chile and of the Universidad Católica (with its Centro de Extensión), the Teatro Municipal, the Bolsa de Comercio, the Club de la Unión, the Basílica de la Merced, Titanium La Portada and, across the river, the Universidad San Sebastián.
Plans follow the mapped outlines. The heights of Titanium (200 m), the Católica and the big volumes of the Teatro Municipal are mapped. The others are measured from photos against the mapped width of the fronts, or estimated from their floors, and can be off by a few metres.
The backs, the roofs away from the street and the courtyards are estimated."""

import numpy as np, mapbox_earcut as ec
from shapely.geometry import Polygon
from churches import Frame, Wall, A3, DARK, DOOR
from heritage import GLASS, frame, world, ccw, lid, window, column, walls
from downtown import rings, sweep, mansard

UCH = '150f54cf-1075-40a3-82d1-3defe5182f0c'
UCA = '3ec11d04-cdf3-4e5e-984b-e2d2919e3c3f'
TEA = '67f21564-0e85-40d0-8653-22ea2c7c2e3f'
BOL = '0b090101-34f0-4002-b18e-596958e5ac39'
CLU = '1f6ec24f-efb8-4451-a3e5-f4e50842b7c1'
MER = '98e93358-081f-478d-8221-fecafe7c1b81'
TIT = '8c6a6449-9653-4d40-8110-74f05c88b6eb'  # only its tower: the low glass building beside it stays as mapped
EXT = '0218b8f2-d197-4b50-954e-b481ef7a9cc5'
USS = 'b6774d99-61c0-4114-ba24-bf780b1054dd'
IDS = {UCH, UCA, EXT, TEA, BOL, CLU, MER, USS}

UOUT = [
    [
        (-4093.8, -3111.9),
        (-4103.4, -3115.0),
        (-4101.2, -3129.0),
        (-4099.4, -3128.4),
        (-4094.2, -3144.1),
        (-4098.1, -3145.3),
        (-4097.0, -3152.5),
        (-4097.6, -3152.7),
        (-4095.5, -3166.3),
        (-4084.9, -3162.8),
        (-4085.1, -3162.3),
        (-4021.1, -3141.3),
        (-4021.0, -3141.5),
        (-4012.0, -3138.6),
        (-4024.0, -3103.2),
        (-4023.8, -3103.1),
        (-4028.0, -3090.3),
        (-4037.8, -3093.5),
        (-4037.7, -3093.8),
        (-4060.3, -3101.3),
        (-4060.4, -3101.0),
        (-4093.7, -3112.2),
    ]
]
KOUT = [
    [
        (-3092.4, -2658.1),
        (-3118.1, -2680.0),
        (-3119.0, -2679.1),
        (-3128.8, -2687.4),
        (-3127.9, -2688.4),
        (-3155.5, -2712.0),
        (-3129.7, -2741.9),
        (-3130.4, -2742.5),
        (-3124.3, -2749.6),
        (-3123.1, -2748.6),
        (-3119.1, -2753.1),
        (-3094.4, -2732.0),
        (-3094.6, -2731.7),
        (-3092.3, -2729.6),
        (-3092.0, -2729.9),
        (-3091.3, -2729.3),
        (-3091.5, -2729.0),
        (-3084.1, -2722.7),
        (-3083.8, -2722.9),
        (-3083.1, -2722.3),
        (-3083.3, -2722.0),
        (-3047.5, -2691.4),
        (-3054.9, -2682.8),
        (-3055.4, -2683.2),
        (-3075.6, -2659.7),
        (-3074.4, -2658.6),
        (-3083.0, -2648.6),
        (-3093.1, -2657.2),
    ],
    [
        (-3105.0, -2720.3),
        (-3127.1, -2739.1),
        (-3142.7, -2720.9),
        (-3133.6, -2713.2),
        (-3133.7, -2715.2),
        (-3132.9, -2717.1),
        (-3131.5, -2718.4),
        (-3129.6, -2719.2),
        (-3127.7, -2719.1),
        (-3125.8, -2718.1),
        (-3124.6, -2716.5),
        (-3124.1, -2714.6),
        (-3124.4, -2712.6),
        (-3125.6, -2710.9),
        (-3127.3, -2709.8),
        (-3129.3, -2709.6),
        (-3120.6, -2702.1),
    ],
    [(-3105.8, -2689.5), (-3085.1, -2671.8), (-3069.5, -2690.0), (-3090.2, -2707.6)],
]
XOUT = [
    [
        (-3129.7, -2741.9),
        (-3157.0, -2710.3),
        (-3167.4, -2719.4),
        (-3165.8, -2721.2),
        (-3190.4, -2741.7),
        (-3191.3, -2740.6),
        (-3200.9, -2748.8),
        (-3201.6, -2750.2),
        (-3201.5, -2753.2),
        (-3200.9, -2754.6),
        (-3197.3, -2758.7),
        (-3190.7, -2782.4),
        (-3180.8, -2794.5),
        (-3175.6, -2790.3),
        (-3175.0, -2790.9),
        (-3168.8, -2785.6),
        (-3165.0, -2785.9),
        (-3156.2, -2778.4),
        (-3151.7, -2783.6),
        (-3150.9, -2783.0),
        (-3146.8, -2787.7),
        (-3146.0, -2787.0),
        (-3141.8, -2791.8),
        (-3141.1, -2791.2),
        (-3137.0, -2796.0),
        (-3135.8, -2795.0),
        (-3131.6, -2800.0),
        (-3130.9, -2799.4),
        (-3130.3, -2800.1),
        (-3124.0, -2800.3),
        (-3122.1, -2804.3),
        (-3121.3, -2804.7),
        (-3111.4, -2799.7),
        (-3119.8, -2790.0),
        (-3117.6, -2788.1),
        (-3138.8, -2763.5),
        (-3132.2, -2757.8),
        (-3132.9, -2757.0),
        (-3124.3, -2749.6),
        (-3130.4, -2742.5),
    ]
]
TOUT = [
    [
        (-3770.2, -2688.3),
        (-3769.5, -2692.7),
        (-3781.4, -2694.4),
        (-3780.9, -2698.0),
        (-3783.7, -2701.5),
        (-3772.1, -2784.7),
        (-3751.1, -2781.9),
        (-3749.0, -2795.2),
        (-3730.6, -2792.9),
        (-3730.4, -2794.1),
        (-3718.5, -2792.4),
        (-3718.6, -2791.6),
        (-3711.4, -2790.6),
        (-3716.4, -2758.1),
        (-3718.6, -2758.4),
        (-3721.4, -2735.2),
        (-3720.5, -2735.1),
        (-3721.9, -2725.1),
        (-3722.8, -2725.2),
        (-3725.1, -2708.4),
        (-3724.1, -2708.3),
        (-3725.3, -2699.5),
        (-3726.3, -2699.7),
        (-3728.0, -2687.4),
        (-3739.3, -2689.0),
        (-3739.9, -2684.1),
        (-3745.9, -2684.9),
        (-3746.2, -2683.0),
        (-3764.5, -2685.5),
        (-3764.2, -2687.5),
    ]
]
BOUT = [
    [
        (-4139.3, -2879.9),
        (-4141.3, -2880.6),
        (-4143.1, -2882.1),
        (-4144.1, -2884.1),
        (-4144.3, -2886.4),
        (-4143.5, -2888.6),
        (-4142.2, -2890.1),
        (-4133.0, -2955.3),
        (-4133.4, -2957.8),
        (-4132.6, -2959.4),
        (-4131.1, -2960.5),
        (-4129.4, -2961.0),
        (-4127.6, -2960.6),
        (-4126.2, -2959.5),
        (-4090.8, -2955.0),
        (-4088.2, -2955.2),
        (-4086.6, -2954.3),
        (-4085.6, -2952.8),
        (-4085.3, -2951.1),
        (-4086.0, -2949.0),
        (-4088.0, -2933.8),
        (-4088.6, -2932.0),
        (-4131.8, -2884.3),
        (-4132.7, -2884.5),
        (-4133.7, -2882.4),
        (-4135.2, -2880.9),
        (-4137.1, -2880.0),
    ],
    [
        (-4126.5, -2943.6),
        (-4117.6, -2942.5),
        (-4117.3, -2945.1),
        (-4118.2, -2945.2),
        (-4117.5, -2950.3),
        (-4123.7, -2951.1),
        (-4125.7, -2949.7),
    ],
    [(-4096.4, -2947.3), (-4102.6, -2948.1), (-4103.6, -2940.3), (-4095.7, -2939.3), (-4094.9, -2945.4)],
]
LOUT = [
    [
        (-4118.9, -3031.5),
        (-4078.7, -3020.9),
        (-4077.6, -3020.0),
        (-4076.9, -3018.7),
        (-4076.7, -3017.8),
        (-4078.0, -3008.8),
        (-4077.1, -3008.7),
        (-4078.2, -3001.1),
        (-4079.4, -3001.3),
        (-4084.7, -2964.6),
        (-4095.1, -2966.1),
        (-4095.2, -2965.6),
        (-4127.1, -2970.2),
        (-4127.0, -2970.7),
        (-4130.5, -2971.2),
        (-4130.2, -2973.7),
        (-4130.9, -2973.8),
        (-4129.7, -2981.8),
        (-4130.1, -2981.8),
        (-4129.1, -2988.5),
        (-4128.5, -2988.4),
        (-4125.7, -3007.8),
        (-4126.3, -3007.9),
        (-4123.5, -3027.9),
        (-4122.6, -3029.8),
        (-4121.0, -3031.0),
    ]
]
ROUT = [
    [
        (-3692.9, -2432.5),
        (-3691.8, -2439.2),
        (-3631.8, -2431.2),
        (-3633.1, -2421.4),
        (-3619.3, -2419.5),
        (-3622.1, -2399.2),
        (-3635.4, -2401.0),
        (-3635.5, -2400.1),
        (-3637.7, -2400.4),
        (-3637.8, -2399.4),
        (-3639.1, -2399.6),
        (-3639.0, -2400.6),
        (-3646.5, -2401.6),
        (-3646.6, -2400.6),
        (-3647.9, -2400.7),
        (-3647.7, -2401.8),
        (-3654.5, -2402.7),
        (-3654.7, -2401.7),
        (-3655.9, -2401.9),
        (-3655.8, -2402.9),
        (-3663.3, -2403.9),
        (-3663.4, -2402.8),
        (-3664.8, -2403.0),
        (-3664.7, -2404.1),
        (-3671.1, -2404.9),
        (-3671.2, -2404.0),
        (-3672.7, -2404.2),
        (-3672.6, -2405.2),
        (-3679.3, -2406.0),
        (-3679.4, -2405.2),
        (-3681.1, -2405.4),
        (-3681.0, -2406.3),
        (-3688.5, -2407.3),
        (-3688.6, -2406.5),
        (-3696.3, -2407.5),
        (-3695.3, -2415.4),
        (-3694.5, -2415.3),
        (-3694.1, -2418.1),
        (-3695.4, -2418.3),
        (-3694.0, -2428.8),
        (-3692.7, -2428.6),
        (-3692.2, -2432.3),
    ]
]

# The tower of Titanium: its two curved glass sides, from south to north and back, with a flat end between them
EAST = [
    (278.2, 388.6),
    (283.5, 393.2),
    (287.2, 397.9),
    (291.5, 404.5),
    (294.2, 411.3),
    (296.1, 417.2),
    (296.7, 423.8),
    (297.0, 430.0),
    (297.1, 433.9),
    (296.3, 438.5),
    (295.2, 443.9),
    (292.7, 448.7),
]
WEST = [
    (272.2, 454.3),
    (267.7, 451.2),
    (264.3, 446.9),
    (261.6, 443.1),
    (259.2, 438.3),
    (257.2, 433.9),
    (254.7, 427.8),
    (253.7, 421.7),
    (252.9, 414.4),
    (253.8, 406.5),
    (254.9, 400.7),
    (257.6, 394.2),
]

UO, UL = frame((-4028.0, -3090.3), (-4103.4, -3115.0))  # both universities face the Alameda, to the north-west
KO, KL = frame((-3127.9, -2688.4), (-3155.5, -2712.0))  # the middle of the long front, under the statue
TO, TL = frame((-3739.9, -2684.1), (-3770.2, -2688.3))  # Teatro Municipal: from Agustinas, to the north
LO, LL = frame((-4118.9, -3031.5), (-4078.7, -3020.9))  # Club de la Unión: from the Alameda, to the south
RO, RL = frame((-3696.3, -2407.5), (-3692.0, -2439.2))  # La Merced faces west
NORTH, SW, SE = (-4138.0, -2886.0), (-4129.0, -2955.6), (-4089.6, -2950.6)  # the round corners of the Bolsa

# East, north, radius, height: for the camera and the labels
# Universidad San Sebastián: from the corner of Pío Nono by the river, counter-clockwise, and how far the roof goes past each side
SOUT = [
    (-2721.7, -2006.9),
    (-2661.0, -1999.1),
    (-2680.5, -1875.5),
    (-2699.2, -1875.4),
    (-2699.6, -1952.9),
    (-2721.1, -1952.2),
]
OVER = [10.0, 4.0, 4.0, 2.0, 2.0, 4.0]
SO, SL = frame(SOUT[0], SOUT[1])

TOPS = [
    *[(*world(UO, UL, x, y), 16, 17) for x in (-28, 0, 28) for y in (12, 38)],
    *[(*world(UO, UL, x, 4), 7, 23) for x in (-34, 0, 34)],
    *[(*world(KO, KL, x, 8), 11, 24) for x in (-72, -48, -24, 0, 24, 48, 72)],
    (*world(KO, KL, 0, 3), 4, 30),
    *[(*world(TO, TL, 0, y), 17, h) for y, h in ((8, 20), (30, 27), (52, 27), (82, 16))],
    *[(x, y, 16, 24) for x, y in ((-4126, -2912), (-4116, -2928), (-4105, -2942), (-4123, -2945))],
    (*NORTH, 7, 37),
    (*SW, 6, 30),
    (*SE, 6, 30),
    *[(*world(LO, LL, x, y), 17, 25) for x in (-10, 10) for y in (12, 34, 52)],
    *[(*world(RO, RL, 0, y), 14, 20) for y in (10, 28, 46)],
    *[(*world(RO, RL, x, 4.2), 5, 40) for x in (-11.7, 11.7)],
    (275, 421, 32, 203),
    *[(x, y, 18, 32) for x, y in ((-2706, -1998), (-2676, -1994), (-2706, -1968), (-2680, -1965))],
    *[(-2688, y, 13, 32) for y in (-1940, -1915, -1888)],
]


def local(f, p):
    d = np.array(p, float) - f.O
    return np.array((d @ f.r, d @ f.l))


def tangent(f, c, r, a, w):
    """A narrow wall touching a drum of radius r at the angle a (from local x), w wide and seen from outside."""
    n = np.array((np.cos(a), np.sin(a)))
    d = np.array((-n[1], n[0]))
    p = np.array(c) + n * (r**2 - (w / 2) ** 2) ** 0.5
    return Wall(f, p - d * w / 2, p + d * w / 2)


def attic(f, rs, inset, h0, h1, S, T, W, bay, wd, roof):
    """A top floor set back from mapped outlines (east, north), with small windows and a flat roof."""
    g = Polygon(rs[0], rs[1:]).buffer(-inset, join_style=2).simplify(0.3)
    g = max(getattr(g, 'geoms', [g]), key=lambda q: q.area)
    q = rings([np.array(r.coords)[:-1] for r in (g.exterior, *g.interiors)])
    for r in q:
        for a, b in zip(r, np.roll(r, -1, 0)):
            w = Wall(f, a, b, world=True)
            w.rect(0, w.L, h0 - 0.1, h1, 0, S)
            w.block(-0.2, w.L + 0.2, h1 - 0.5, h1, 0.35, T)
            if w.L > 3:
                n = max(1, int(round(w.L / bay)))
                for k in range(n):
                    c = (k + 0.5) * w.L / n
                    w.rect(c - wd / 2, c + wd / 2, h0 + 0.8, h1 - 1.0, 0.06, W)
    lid(f.m, q, f.z + h1, roof)


def uchile(m, z):
    """Casa Central of the Universidad de Chile: two storeys in yellow stucco with cream trim, a balustrade, and three pavilions with pediments."""
    S = A3((0.60, 0.42, 0.135))
    T = A3((0.70, 0.655, 0.54))
    B = A3((0.17, 0.165, 0.15))
    R = A3((0.30, 0.135, 0.085))
    H = 13.5
    f = Frame(m, z, UO, UL)
    rs = rings(UOUT)
    walls(
        f,
        rs,
        H,
        S,
        T,
        1.0,
        [(1.8, 5.9, 1.7, True), (8.2, 11.3, 1.5, False)],
        bay=4.7,
        plinth=B,
        skip=lambda x, y: y < 2,
    )
    lid(m, rs, z + H, A3((0.33, 0.31, 0.29)))
    for p, q in zip(rs[0], np.roll(rs[0], -1, 0)):
        w = Wall(f, p, q, world=True)
        w.block(0, w.L, 6.9, 7.5, 0.3, T)
    for s in (-1, 1):
        x0, x1 = sorted((s * 5.8, s * 29.4))
        w = Wall(f, (x0, 0), (x1, 0))
        w.rect(0, w.L, -3, H, 0.15, S)
        w.block(0, w.L, -3, 1.0, 0.35, B)
        w.block(0, w.L, 6.9, 7.5, 0.45, T)
        w.block(0, w.L, 12.2, 12.8, 0.4, T)
        w.block(0, w.L, 12.8, H, 0.8, T)
        f.balusters(x0, x1, -0.5, H, T, 1.5)
        n = 5
        for k in range(n):
            a = (k + 0.5) * w.L / n
            w.arch(a, 1.7, 1.8, 5.0, DARK, T, 0.35, 0.12)
            window(w, a, 1.5, 8.2, 11.2, T)
            w.block(a - 1.2, a + 1.2, 11.4, 11.75, 0.45, T)
        for k in range(n + 1):
            for d in (-0.45, 0.45):
                a = min(max(k * w.L / n + d, 0.3), w.L - 0.3)
                w.block(a - 0.27, a + 0.27, 7.5, 12.2, 0.4, T)
            a = min(max(k * w.L / n, 0.5), w.L - 0.5)
            w.block(a - 0.4, a + 0.4, 1.0, 6.9, 0.3, T)
    for c, hw in ((-34.4, 5.2), (0, 5.8), (34.4, 5.2)):
        f.box(c - hw, c + hw, -0.7, 9, -3, 18.6, S, R)
        w = Wall(f, (c - hw, -0.7), (c + hw, -0.7))
        L = w.L
        w.block(-0.1, L + 0.1, -3, 1.0, 0.25, B)
        for h0, h1 in ((6.9, 7.5), (12.8, 13.5)):
            w.block(-0.1, L + 0.1, h0, h1, 0.4, T)
        for a in (0.6, 1.9, L - 1.9, L - 0.6):
            w.block(a - 0.42, a + 0.42, 7.5, 12.8, 0.3, T)
            w.block(a - 0.42, a + 0.42, 13.5, 17.8, 0.3, T)
        if c:
            w.arch(L / 2, 2.0, 1.0, 5.0, DOOR, T, 0.35)
            w.rect(L / 2 - 1.7, L / 2 + 1.7, 7.9, 12.4, 0.08, DARK)
        else:
            w.arch(L / 2, 3.0, 0, 4.4, DOOR, T, 0.6)
            w.rect(L / 2 - 1.5, L / 2 + 1.5, 7.9, 12.4, 0.08, DARK)
            w.poly(
                [(L / 2 - 2.9, 14.6), (L / 2 + 2.9, 14.6), (L / 2 + 0.8, 18.4), (L / 2 - 0.8, 18.4)],
                0.12,
                A3((0.10, 0.11, 0.09)),
            )
        for d in (-0.9, 0, 0.9):
            w.rect(L / 2 + d - 0.05, L / 2 + d + 0.05, 7.9, 12.4, 0.12, T)
        w.arch(L / 2, 3.0, 13.5, 13.7, A3((0.10, 0.10, 0.10)), T, 0.6)
        w.block(-0.3, L + 0.3, 17.8, 18.6, 0.6, T)
        w.pediment(L / 2, L / 2 + 0.3, 18.6, 2.4, 0.3, S, T, 0.45)
        f.roof(c - hw, c + hw, -0.7, 9, 18.6, 2.4, R, S, 0.2)
    for s in (-1, 1):
        f.roof(*sorted((s * 6, s * 29.2)), 1.2, 10.5, H, 2.2, R, S, 0.2, across=True)
        f.box(s * 18 - 9, s * 18 + 9, 19, 40, H, H + 0.6, T)
        f.roof(s * 18 - 9, s * 18 + 9, 19, 40, H + 0.6, 2.4, GLASS, S, 0.2)
    f.roof(-6.5, 6.5, 10, 45, H, 3.6, R, S, 0.2)
    # Andrés Bello, in white marble, before the door
    W = A3((0.66, 0.66, 0.63))
    f.square(0, -9, [(1.6, -1, W), (1.6, 0.6, W), (1.0, 0.7, W), (0.9, 3.2, W), (0, 3.25, W)])
    f.statue(0, -9, 3.2, 0.9, W)


def catolica(m, z):
    """Casa Central of the Universidad Católica: a symmetrical front of 156 m in brown stone, four storeys, with pavilions
    and a middle part with columns under the statue of Christ with open arms. Two storeys around the courtyards behind."""
    S = A3((0.33, 0.275, 0.20))
    T = A3((0.415, 0.35, 0.265))
    B = A3((0.27, 0.24, 0.20))
    C = A3((0.60, 0.57, 0.46))
    R = A3((0.27, 0.29, 0.30))
    f = Frame(m, z, KO, KL)
    for out, c in ((KOUT, C), (XOUT, S)):
        # The mapped front stands up to 1 m before the one drawn here: it goes behind it
        rs = [
            np.array([f.O + x * f.r + max(y, 1.0) * f.l for x, y in ((r - f.O) @ np.stack([f.r, f.l], 1))])
            for r in rings(out)
        ]
        walls(
            f,
            rs,
            14.6,
            c,
            A3(c, 1.2),
            1.0,
            [(1.4, 5.0, 2.0, False), (8.2, 11.4, 1.5, False)],
            bay=4.6,
            skip=lambda x, y: y < 3,
        )
        lid(m, rs, z + 14.6, R)

    def block(x0, x1, y0, y1, H, bays, pav=False):
        """A piece of the front: a rusticated ground floor with arches, tall windows with pediments, a third floor, a cornice and the attic floor."""
        f.box(x0, x1, y0, y1, -3, H, S, R)
        for p, q, n in (((x0, y0), (x1, y0), bays), ((x1, y1), (x0, y1), max(1, int((x1 - x0) / 4.2)))):
            w = Wall(f, p, q)
            L = w.L
            w.block(-0.05, L + 0.05, -3, 1.5, 0.25, B)
            w.block(-0.05, L + 0.05, 6.4, 7.0, 0.3, T)
            w.block(-0.1, L + 0.1, 15.4, 16.0, 0.5, T)
            w.block(-0.15, L + 0.15, 16.0, 16.6, 1.0, T)
            w.block(-0.1, L + 0.1, H - 0.5, H, 0.35, T)
            for h in np.arange(2.1, 6.3, 0.7):
                w.rect(0, L, h - 0.03, h + 0.03, 0.03, A3(S, 0.72))
            for k in range(n):
                a = (k + 0.5) * L / n
                w.arch(a, 1.7, 1.8, 4.4, DARK, T, 0.3)
                window(w, a, 1.5, 8.0, 11.0, T)
                w.pediment(a, 1.3, 11.5, 0.7, 0.35, S, T, 0.18)
                w.rect(a - 1.0, a + 1.0, 13.0, 14.8, 0.06, DARK)
                w.rect(a - 0.12, a + 0.12, 13.0, 14.8, 0.1, S)
                w.rect(a - 1.1, a + 1.1, 17.6, 19.5, 0.06, DARK)
                w.block(a - 1.2, a + 1.2, 17.4, 17.6, 0.2, T)
            for k in range(n + 1):
                a = min(max(k * L / n, 0.5), L - 0.5)
                w.block(a - 0.4, a + 0.4, 16.6, H - 0.5, 0.2, T)
        if pav:
            w = Wall(f, (x0, y0), (x1, y0))
            for a in (1.0, 2.3, w.L - 2.3, w.L - 1.0):
                w.block(a - 0.42, a + 0.42, 7.0, 15.4, 0.4, T)
            w.pediment(w.L / 2, w.L / 2 - 1.0, 20.4, 2.0, 0.35, S, T, 0.3)

    for s in (-1, 1):
        a = lambda u, v: sorted((s * u, s * v))
        block(*a(18.2, 31.2), -1.3, 12, 23.0, 3, True)
        block(*a(31.2, 65.0), 0, 12, 20.6, 8)
        f.balusters(*a(31.2, 65.0), 0.1, 20.6, T, 1.2)
        block(*a(65.0, 78.3), -1.3, 12, 23.0, 3, True)
        f.roof(*a(32, 64.5), 2.5, 11.5, 20.6, 1.6, R, S, 0.0, across=True)
    # The wing down the east side, as mapped
    for a, b, d, H, n in (
        ((-3055.4, -2683.2), (-3075.6, -2659.7), 11, 21.5, 7),
        ((-3047.5, -2691.4), (-3054.9, -2682.8), 13, 23.0, 3),
    ):
        g = Frame(m, z, *frame(a, b))
        h = np.hypot(b[0] - a[0], b[1] - a[1]) / 2
        g.box(-h, h, 0, d, -3, H, S, R)
        w = Wall(g, (-h, 0), (h, 0))
        for h0, h1, o in ((-3, 1.5, 0.2), (6.4, 7.0, 0.3), (15.4, 16.6, 0.8), (H - 0.5, H, 0.35)):
            w.block(0, w.L, h0, h1, o, T)
        for k in range(n):
            c = (k + 0.5) * w.L / n
            w.arch(c, 1.6, 1.8, 4.4, DARK, T, 0.3)
            window(w, c, 1.5, 8.0, 11.0, T)
            w.rect(c - 0.9, c + 0.9, 13.0, 14.8, 0.06, DARK)
            w.rect(c - 1.0, c + 1.0, 17.6, 19.5, 0.06, DARK)
    # The middle: paired columns, tall arched windows, the plaque and the stepped base of the statue
    f.box(-18.2, 18.2, 0, 12, -3, 22.0, S, R)
    w = Wall(f, (-18.2, 0), (18.2, 0))
    at = lambda x: x + 18.2
    for h0, h1, o in ((-3, 1.5, 0.3), (6.4, 7.0, 1.2), (14.6, 15.8, 1.2), (15.8, 16.6, 1.7), (21.4, 22.0, 0.35)):
        w.block(0, w.L, h0, h1, o, T)
    for x in (-13.6, -6.8, 0, 6.8, 13.6):
        big = abs(x) < 10
        w.arch(at(x), 2.6 if big else 1.8, 0.4 if big else 1.8, 4.2, DOOR if big else DARK, T, 0.4)
        if big:
            w.arch(at(x), 2.8, 7.4, 12.0, DARK, T, 0.4)
        else:
            window(w, at(x), 1.6, 7.6, 10.4, T)
            w.disc(at(x), 12.6, 0.6, 0.1, DARK, 12)
        if x:
            w.rect(at(x) - 1.9, at(x) + 1.9, 17.6, 19.6, 0.06, DARK)
            for d in (-1.0, 0, 1.0):
                w.rect(at(x) + d - 0.06, at(x) + d + 0.06, 17.6, 19.6, 0.1, S)
    w.rect(at(-1.7), at(1.7), 17.7, 19.7, 0.12, A3((0.20, 0.23, 0.23)))
    for x in (-17.2, -10.2, -3.4, 3.4, 10.2, 17.2):
        for d in (-0.75, 0.75):
            if abs(x + d) < 18:
                column(f, x + d, -0.7, 7.0, 14.6, 0.5, S, T)
    for i, (x, h) in enumerate(((8.0, 0.7), (5.6, 1.4), (3.4, 2.1))):
        f.box(-x, x, 0.3, 3.0, 22.0 + i * 0.7, 22.0 + h, S)
    for s in (-1, 1):
        f.box(s * 2.7 - 0.5, s * 2.7 + 0.5, 0.3, 2.6, 24.1, 25.6, S)
    P = A3((0.58, 0.53, 0.42))
    f.turn(
        0,
        1.4,
        [
            (1.0, 24.1, P),
            (0.8, 26.4, P),
            (0.95, 27.8, P),
            (0.35, 28.2, P),
            (0.42, 28.7, P),
            (0.3, 29.2, P),
            (0, 29.4, P),
        ],
        10,
    )
    for s in (-1, 1):
        p = [(*f.P(s * u, 1.3), z + h) for u, h in ((0.5, 27.8), (1.6, 28.1), (3.0, 28.6))]
        m.bar(p[0], p[1], 0.85, P)
        m.bar(p[1], p[2], 0.55, P)


def teatro(m, z):
    """Teatro Municipal: white stucco. An arcade under an iron canopy, a loggia with Corinthian columns between two corner pavilions,
    low terraces at the sides, and the roofs of the hall and the stage behind."""
    S = A3((0.645, 0.635, 0.59))
    T = A3((0.73, 0.72, 0.68))
    B = A3((0.50, 0.46, 0.36))
    R = A3((0.33, 0.33, 0.32))
    Z = A3((0.27, 0.29, 0.30))
    IR = A3((0.10, 0.11, 0.11))
    f = Frame(m, z, TO, TL)
    out = [
        p for p in TOUT[0] if p not in {(-3745.9, -2684.9), (-3746.2, -2683.0), (-3764.5, -2685.5), (-3764.2, -2687.5)}
    ]
    swap = {
        (-3769.5, -2692.7): (-3769.0, -2696.4),
        (-3781.4, -2694.4): None,
        (-3728.0, -2687.4): (-3727.5, -2691.4),
        (-3739.3, -2689.0): (-3738.8, -2692.9),
    }
    out = [swap.get(p, p) for p in out if swap.get(p, p)]
    rs = rings([out])
    rows = [(1.8, 5.6, 2.2, True), (7.9, 9.9, 1.3, False), (11.0, 12.6, 1.2, False)]
    walls(f, rs, 14.5, S, T, 1.0, rows, bay=4.0, plinth=B, drop=lambda x, y: y < 5 and abs(x) < 16)
    for p, q in zip(rs[0], np.roll(rs[0], -1, 0)):
        w = Wall(f, p, q, world=True)
        if w.L > 3 and local(f, (p + q) / 2)[1] > 5:
            w.block(0, w.L, 6.5, 7.1, 0.35, T)
    lid(m, rs, z + 14.5, R)
    for s in (-1, 1):  # the terraces, with blind arches and medallions
        x0, x1 = sorted((s * 15.2, s * 27.2))
        f.box(x0, x1, 4.4, 9.0, -3, 6.6, S)
        w = Wall(f, (x0, 4.4), (x1, 4.4))
        w.block(0, w.L, -3, 1.0, 0.2, B)
        w.block(-0.1, w.L + 0.1, 6.0, 6.6, 0.4, T)
        f.balusters(x0, x1, 4.3, 6.6, T, 1.1)
        for a in (2.2, 6.0, 9.8):
            w.arch(a, 2.4, 1.0, 4.0, A3(S, 0.88), T, 0.3)
            w.disc(a, 4.2, 0.5, 0.15, A3((0.30, 0.20, 0.10)), 10)
    # The front block
    x1, y1, H = 15.3, 16.2, 16.2
    f.box(-x1, x1, 4.0, y1, -3, H, S, R)
    for s in (-1, 1):
        w = Wall(f, *(((x1, 0), (x1, 4.4)) if s > 0 else ((-x1, 4.4), (-x1, 0))))
        w.rect(0, w.L, -3, H, 0, S)
        w.arch(w.L / 2, 2.0, 0.3, 4.2, A3(S, 0.35), T, 0.3)
        w.arch(w.L / 2, 1.6, 8.0, 11.6, DARK, T, 0.3)
        w.block(0, w.L, 14.2, H, 0.6, T)
    w = Wall(f, (-x1, 0), (x1, 0))
    at = lambda x: x + x1
    w.rect(0, w.L, -3, 7.0, 0, S)
    for s in (-1, 1):
        a0, a1 = sorted((at(s * 9.8), at(s * x1)))
        w.rect(a0, a1, 7.0, H, 0, S)
        c = at(s * 12.55)
        w.arch(c, 2.7, 0.2, 4.0, A3(S, 0.35), T, 0.35)
        w.arch(c, 1.9, 8.0, 11.4, DARK, T, 0.35)
        w.disc(c, 13.4, 0.65, 0.3, T, 12)
        for a in (a0 + 0.5, a1 - 0.5):
            w.block(a - 0.45, a + 0.45, 7.0, 14.2, 0.25, T)
        q = Wall(f, *(((9.8, 3.2), (9.8, 0)) if s > 0 else ((-9.8, 0), (-9.8, 3.2))))
        q.rect(0, q.L, 7.0, 14.2, 0, A3(S, 0.85))
        # The crowns of the corners
        f.box(*sorted((s * 9.9, s * 15.2)), 0.2, 5.0, H, H + 1.6, S, R)
        k = Wall(f, *[(x, 0.2) for x in sorted((s * 9.9, s * 15.2))])
        v = np.linspace(0, np.pi, 11)
        k.poly([(k.L / 2 + 2.1 * np.cos(u), H + 1.4 + 1.9 * np.sin(u)) for u in v], 0.1, S)
        k.ring(k.L / 2, H + 1.4, 1.8, 2.3, 0.35, T)
        k.disc(k.L / 2, H + 1.7, 0.95, 0.3, T, 14)
        p = (*f.P(s * 12.5, 2), z + H + 1.6)
        m.bar(p, (p[0], p[1], p[2] + 6), 0.12, IR)
    g = Wall(f, (-9.8, 3.2), (9.8, 3.2))
    g.rect(0, 19.6, 7.0, 14.2, 0, A3(S, 0.9))
    f.quad([(-9.8, 0, 7.0), (9.8, 0, 7.0), (9.8, 3.2, 7.0), (-9.8, 3.2, 7.0)], A3(S, 0.8))
    f.quad([(-9.8, 3.2, 14.2), (9.8, 3.2, 14.2), (9.8, 0, 14.2), (-9.8, 0, 14.2)], A3(S, 0.6))
    w.rect(at(-9.8), at(9.8), 14.2, H, 0, S)
    for x in (-7.8, -3.9, 0, 3.9, 7.8):
        w.arch(at(x), 2.6, 0.2, 3.9, A3((0.12, 0.06, 0.05)), T, 0.35)
        g.arch(x + 9.8, 1.7, 8.0, 11.0, DARK, T, 0.3)
    for x in (-9.3, -5.85, -1.95, 1.95, 5.85, 9.3):
        column(f, x, 0.55, 7.0, 14.1, 0.5, T, T)
    f.balusters(-9.5, 9.5, 0.15, 7.0, T, 1.0)
    w.block(-0.1, w.L + 0.1, -3, 1.0, 0.15, B)
    w.block(-0.2, w.L + 0.2, 6.3, 7.0, 0.4, T)
    w.block(-0.2, w.L + 0.2, 14.2, 15.3, 0.35, T)
    w.block(-0.5, w.L + 0.5, 15.3, H, 0.9, T)
    f.balusters(-9.9, 9.9, 0.2, H, T, 1.4)
    f.box(-10.3, 10.3, -2.6, 0, 5.6, 5.8, IR)
    for x in np.arange(-9.75, 9.8, 3.9):
        m.bar((*f.P(x, -0.1), z + 4.4), (*f.P(x, -2.4), z + 5.6), 0.12, IR)
    # The hall and the stage
    f.box(-15.3, 15.3, 16.2, 49, 14.5, 20.5, S)
    f.roof(-15.3, 15.3, 16.2, 49, 20.5, 5.0, Z, S, 0.4)
    mansard(f, -15.5, 15.5, 49, 69.5, [(0, 14.5), (0, 19.5), (2.2, 23.2)], Z, R)


def drum(f, c, r, S, T, W, D, a0, high):
    """A round corner of the Bolsa: an arched door, pairs of giant half columns with windows between them, an attic with a clock or a round window, and a slate dome."""
    x, y = c
    A = 23.4 if high else 22.2
    prof = [
        (r, -3, A3(S, 0.85)),
        (r + 0.1, 1.2, S),
        (r, 1.3, S),
        (r, 6.4, T),
        (r + 0.5, 6.5, T),
        (r + 0.5, 7.1, T),
        (r - 0.1, 7.2, S),
    ]
    prof += [
        (r - 0.1, 16.8, T),
        (r + 0.5, 17.0, T),
        (r + 0.5, 17.7, T),
        (r + 1.0, 17.9, T),
        (r + 1.0, 18.6, T),
        (r - 0.1, 18.7, S),
        (r - 0.1, A - 0.8, T),
        (r + 0.5, A - 0.6, T),
        (r + 0.5, A, T),
    ]
    f.turn(x, y, prof, 32)
    n = 8
    for k in range(n):
        a = a0 + (k + 0.5) * 2 * np.pi / n
        for d in (-0.13, 0.13):
            column(f, x + np.cos(a + d) * (r + 0.1), y + np.sin(a + d) * (r + 0.1), 7.1, 16.9, 0.42, S, T)
        b = a0 + k * 2 * np.pi / n
        w = tangent(f, c, r + 0.12, b, 1.9)
        w.arch(0.95, 1.7 if k else 1.9, 0.3, 4.2, DOOR if k == 0 else W, T, 0.0)
        w.rect(0.2, 1.7, 8.2, 11.4, 0.06, W)
        w.arch(0.95, 1.5, 12.9, 15.0, W, T, 0.0)
        w.block(0.0, 1.9, 12.0, 12.8, 0.5, A3((0.06, 0.06, 0.06)))
        if k:
            w.rect(0.4, 1.5, 19.5, 21.2, 0.1, W)
    w = tangent(f, c, r + 0.1, a0, 3.0)
    if high:
        w.poly(
            [
                (-0.2, 18.6),
                (3.2, 18.6),
                *[(1.5 + 1.7 * np.cos(u), 23.4 + 1.7 * np.sin(u)) for u in np.linspace(0, np.pi, 9)],
            ],
            0.7,
            S,
        )
        w.ring(1.5, 23.4, 1.5, 1.95, 0.9, T)
    w.disc(1.5, 21.0, 1.05, 0.8, T, 16)
    w.disc(1.5, 21.0, 0.8, 0.86, A3((0.34, 0.42, 0.42)) if high else W, 16)
    t = np.linspace(0, np.pi / 2, 8)
    h = 6.2 if high else 4.6
    dome = [((r + 0.1) * np.cos(v) ** 0.85, A + h * np.sin(v), D) for v in t[:-1] if np.cos(v) > 0.2]
    e = dome[-1][1]
    if high:
        f.turn(x, y, [*dome, (1.7, e + 0.3, D), (1.7, e + 0.7, D), (0, e + 0.75, D)], 24)
        for k in range(6):
            a = k * np.pi / 3
            p = (x + np.cos(a) * 1.15, y + np.sin(a) * 1.15)
            f.box(p[0] - 0.17, p[0] + 0.17, p[1] - 0.17, p[1] + 0.17, e + 0.7, e + 3.4, D)
        f.turn(
            x,
            y,
            [
                (1.6, e + 3.4, D),
                (1.6, e + 3.7, D),
                (0.8, e + 4.6, D),
                (0.3, e + 5.2, D),
                (0.1, e + 8.0, D),
                (0, e + 8.1, D),
            ],
            12,
        )
    else:
        f.turn(
            x,
            y,
            [*dome, (0.5, e + 0.3, D), (0.6, e + 1.0, D), (0.25, e + 1.4, D), (0.35, e + 2.0, D), (0, e + 2.6, D)],
            24,
        )
    for k in range(8):
        a = a0 + k * np.pi / 4
        f.turn(
            x + np.cos(a) * r * 0.86,
            y + np.sin(a) * r * 0.86,
            [(0.45, A + 1.6, D), (0.45, A + 2.8, D), (0, A + 3.4, D)],
            6,
        )


def bolsa(m, z):
    """Bolsa de Comercio: a triangular block in brown stone with a round corner at each end. Arches below, a giant order over two floors,
    a set-back top floor, slate domes, and a glass dome over the trading floor."""
    S = A3((0.43, 0.375, 0.285))
    T = A3((0.50, 0.445, 0.345))
    W = A3((0.045, 0.045, 0.045))
    D = A3((0.075, 0.085, 0.10))
    R = A3((0.28, 0.28, 0.28))
    H = 18.6
    f = Frame(m, z, (-4118.0, -2926.0), (0, 1))
    rs = rings(BOUT)
    walls(f, rs, H, S, T, 1.2, [(0.6, 5.6, 2.2, True), (8.2, 11.4, 1.3, False), (13.0, 15.8, 1.2, False)], bay=3.7)
    for p, q in zip(rs[0], np.roll(rs[0], -1, 0)):
        w = Wall(f, p, q, world=True)
        w.block(0, w.L, 6.4, 7.1, 0.45, T)
        if w.L > 40:
            for s in (0.27, 0.73) if w.L > 70 else (0.5,):  # a pediment over four half columns
                c = w.L * s
                w.block(c - 6.2, c + 6.2, 7.1, H, 0.5, S)
                for d in (-5.4, -2.0, 2.0, 5.4):
                    w.block(c + d - 0.5, c + d + 0.5, 7.1, 16.8, 1.0, T)
                for d in (-3.7, 0, 3.7):
                    w.rect(c + d - 0.7, c + d + 0.7, 8.2, 11.4, 0.55, W)
                    w.rect(c + d - 0.65, c + d + 0.65, 13.0, 15.8, 0.55, W)
                w.block(c - 6.5, c + 6.5, 16.8, H, 1.2, T)
                w.pediment(c, 6.5, H, 2.8, 0.8, S, T, 0.4)
                f.m.box(w.at(c - 6.2, 0.8, 0)[:2], w.d * 12.4, -w.n * 3, z + H, z + H + 0.3, R)
    lid(m, rs, z + H, R)
    attic(f, rs, 1.2, H, 21.8, S, T, W, 3.7, 1.4, R)
    loc = lambda p: tuple(local(f, p))
    drum(f, loc(NORTH), 6.2, S, T, W, D, np.radians(102), True)
    drum(f, loc(SW), 5.1, S, T, W, D, np.radians(225), False)
    drum(f, loc(SE), 5.0, S, T, W, D, np.radians(-50), False)
    t = np.linspace(0, np.pi / 2, 6)
    x, y = loc((-4119.8, -2924.9))
    f.turn(x, y, [(8.6, 21.8, T), (8.6, 22.8, T)] + [(8.2 * np.cos(v), 22.8 + 3.6 * np.sin(v), GLASS) for v in t], 24)
    for k in range(12):
        a = k * np.pi / 6
        for v0, v1 in zip(t[:-1], t[1:]):
            P = lambda v: (
                *f.P(x + 8.25 * np.cos(v) * np.cos(a), y + 8.25 * np.cos(v) * np.sin(a)),
                z + 22.85 + 3.6 * np.sin(v),
            )
            m.bar(P(v0), P(v1), 0.12, A3((0.13, 0.13, 0.13)))


def club(m, z):
    """Club de la Unión: grey stone over a rusticated base, with round corners on the Alameda: loggias with giant columns,
    and an open gallery on top. A glass roof covers the hall."""
    S = A3((0.45, 0.42, 0.37))
    T = A3((0.54, 0.51, 0.455))
    W = A3((0.045, 0.05, 0.055))
    R = A3((0.29, 0.29, 0.28))
    H = 18.4
    f = Frame(m, z, LO, LL)
    rs = rings(LOUT)
    rows = [(1.2, 3.0, 1.6, True), (5.0, 8.0, 1.5, True), (9.9, 12.4, 1.3, False), (14.0, 16.4, 1.2, False)]
    walls(f, rs, H, S, T, 0.9, rows, bay=3.9)
    for p, q in zip(rs[0], np.roll(rs[0], -1, 0)):
        w = Wall(f, p, q, world=True)
        w.block(0, w.L, 3.8, 4.4, 0.45, T)
        w.block(0, w.L, 8.7, 9.2, 0.4, T)
        if w.L > 12:
            n = int(w.L / 3.9)
            for k in range(n):
                a = (k + 0.5) * w.L / n
                w.block(a - 1.2, a + 1.2, 9.2, 9.9, 0.7, T)
    lid(m, rs, z + H, R)
    attic(f, rs, 0.7, H, 22.4, S, T, W, 3.9, 1.3, R)
    for c, r, a0 in (((-4118.2, -3026.0), 5.6, np.radians(-120)), ((-4082.3, -3016.2), 5.4, np.radians(-40))):
        x, y = local(f, c)
        a0 += np.arctan2(f.r[1], f.r[0]) * -1
        f.turn(
            x,
            y,
            [
                (r, -3, A3(S, 0.88)),
                (r, 3.8, T),
                (r + 0.4, 3.9, T),
                (r + 0.4, 4.4, T),
                (r, 4.5, S),
                (r, 8.6, T),
                (r + 0.6, 8.8, T),
                (r + 0.6, 9.3, T),
                (r - 1.9, 9.35, A3(S, 0.7)),
                (r - 1.9, 17.2, S),
            ],
            32,
        )
        f.turn(
            x,
            y,
            [
                (r - 1.9, 17.2, A3(S, 0.5)),
                (r - 0.1, 17.2, T),
                (r - 0.1, 17.8, T),
                (r + 0.8, 18.0, T),
                (r + 0.8, 18.6, T),
                (r - 1.7, 18.65, A3(S, 0.7)),
                (r - 1.7, 21.8, S),
            ],
            32,
        )
        f.turn(
            x,
            y,
            [
                (r - 1.7, 21.8, A3(S, 0.5)),
                (r, 21.8, T),
                (r + 0.5, 22.1, T),
                (r + 0.5, 22.7, T),
                (r, 22.75, T),
                (r, 23.7, T),
                (r - 0.4, 23.7, T),
                (r - 0.4, 22.8, R),
                (0, 22.8, R),
            ],
            32,
        )
        for k in range(8):
            a = a0 + (k + 0.5) * np.pi / 4
            column(f, x + np.cos(a) * (r - 0.6), y + np.sin(a) * (r - 0.6), 9.3, 17.2, 0.48, S, T)
            for d in (-0.2, 0.2):
                q = (x + np.cos(a + d) * (r - 0.4), y + np.sin(a + d) * (r - 0.4))
                f.turn(*q, [(0.24, 18.6, T), (0.22, 21.8, T)], 8)
            b = a0 + k * np.pi / 4
            w = tangent(f, (x, y), r + 0.1, b, 2.2)
            w.rect(0.4, 1.8, 1.0, 3.0, 0.05, W)
            w.arch(1.1, 1.8, 4.9, 7.0, A3(W, 0.8), T, 0.2)
            w = tangent(f, (x, y), r - 1.8, b, 1.6)
            w.arch(0.8, 1.2, 9.6, 11.8, W, T, 0.15)
            w.rect(0.2, 1.4, 14.0, 16.2, 0.06, W)
            w.rect(0.1, 1.5, 19.0, 21.2, 0.1, W)
    f.box(-8, 8, 20, 46, 22.4, 23.4, S)
    f.roof(-8, 8, 20, 46, 23.4, 2.6, GLASS, S, 0.2)
    for y in np.arange(21.5, 46, 3.0):
        for s in (-1, 1):
            m.bar((*f.P(s * 8, y), z + 23.45), (*f.P(0, y), z + 26.05), 0.14, A3((0.13, 0.13, 0.13)))


def merced(m, z):
    """Basílica de la Merced: Pompeian red with cream trim. A front with a portal of paired columns, a rose window and a pediment,
    between two towers with belfries, clocks and grey-green zinc spires."""
    S = A3((0.40, 0.095, 0.065))
    T = A3((0.66, 0.52, 0.29))
    Z = A3((0.25, 0.32, 0.31))
    R = A3((0.29, 0.25, 0.23))
    f = Frame(m, z, RO, RL)
    rs = rings(ROUT)
    walls(
        f,
        rs,
        11.0,
        S,
        T,
        1.4,
        [(6.0, 8.8, 1.2, True)],
        bay=7.6,
        plinth=A3(S, 0.8),
        drop=lambda x, y: y < 5 and abs(x) < 16.5,
    )
    lid(m, rs, z + 11.0, R)
    f.box(-7.0, 7.0, 8, 54, 11.0, 15.2, S)
    f.roof(-7.0, 7.0, 8, 54, 15.2, 3.4, R, S, 0.4)
    for s in (-1, 1):
        w = Wall(f, *(((7.0, 9), (7.0, 54)) if s > 0 else ((-7.0, 54), (-7.0, 9))))
        for k in range(6):
            w.arch((k + 0.5) * w.L / 6, 1.4, 12.0, 13.4, DARK, T, 0.25)
        w.block(0, w.L, 14.7, 15.2, 0.3, T)
    # The front
    f.box(-15.9, 15.9, 0.0, 8.6, -3, 16.0, S, R)
    f.box(-4.9, 4.9, 0.1, 1.4, 16.0, 18.0, S, T)
    f.box(-1.9, 1.9, 0.0, 1.3, 18.0, 19.4, S, T)
    for s in (-1, 1):
        f.quad([(s * 1.9, 0.3, 19.0), (s * 1.9, 0.9, 19.0), (s * 4.7, 0.9, 18.0), (s * 4.7, 0.3, 18.0)][::s], T)
        f.turn(s * 4.6, 0.7, [(0.45, 18.0, S), (0.35, 18.9, T), (0, 20.0, S)], 6)
        f.turn(s * 3.2, 0.6, [(0.0, 17.9, T), (0.55, 18.1, T), (0.55, 18.7, T), (0, 18.9, T)], 8)
    f.cross(0, 0.7, 19.4, 1.25)
    w = Wall(f, (-15.9, 0), (15.9, 0))
    at = lambda x: x + 15.9
    w.block(-0.1, w.L + 0.1, -3, 1.4, 0.3, A3(S, 0.8))
    w.block(-0.3, w.L + 0.3, 13.1, 13.7, 0.4, T)
    w.block(-0.6, w.L + 0.6, 13.7, 14.4, 0.95, T)
    w.block(-0.2, w.L + 0.2, 15.6, 16.0, 0.3, T)
    w.block(at(-7.3), at(-5.6), 9.3, 9.9, 0.35, T)
    w.block(at(5.6), at(7.3), 9.3, 9.9, 0.35, T)
    for x in (-13, -10.6, -3.4, 3.4, 10.6, 13):
        w.rect(at(x) - 0.8, at(x) + 0.8, 14.7, 15.4, 0.05, T)
        w.rect(at(x) - 0.65, at(x) + 0.65, 14.85, 15.25, 0.08, S)
    for s in (-1, 1):
        # Quoins on the corners of the towers, windows and round windows
        side = Wall(f, *(((15.9, 0), (15.9, 8.6)) if s > 0 else ((-15.9, 8.6), (-15.9, 0))))
        side.block(-0.3, side.L + 0.3, 13.1, 13.7, 0.4, T)
        side.block(-0.6, side.L + 0.6, 13.7, 14.4, 0.95, T)
        side.block(-0.2, side.L + 0.2, 15.6, 16.0, 0.3, T)
        side.arch(4.3, 0.9, 9.0, 11.0, DARK, T, 0.35)
        for k in range(16):
            h = 1.5 + k * 0.72
            d = 1.25 if k % 2 else 0.8
            w.block(*sorted((at(s * 15.9), at(s * (15.9 - d)))), h, h + 0.6, 0.12, T)
            w.block(*sorted((at(s * 7.9), at(s * (7.9 + d)))), h, h + 0.6, 0.12, T)
            for e in (0, side.L):
                side.block(*sorted((e, e + (d if e == 0 else -d))), h, h + 0.6, 0.12, T)
        w.arch(at(s * 11.9), 1.0, 8.6, 10.6, DARK, T, 0.4)
        w.disc(at(s * 6.75), 11.6, 0.55, 0.12, DARK, 12)
        w.ring(at(s * 6.75), 11.6, 0.55, 0.85, 0.2, T, 0, 2 * np.pi, 14)
        # The portal: a pair of columns on a plinth, with a piece of entablature
        f.box(*sorted((s * 3.5, s * 6.0)), -2.0, 0, -1, 2.3, T)
        f.box(*sorted((s * 3.5, s * 6.0)), -1.0, 0, 2.3, 9.2, S)
        for x in (4.1, 5.4):
            column(f, s * x, -1.45, 2.3, 9.0, 0.42, T, T)
        f.box(*sorted((s * 3.3, s * 6.2)), -2.1, 0, 9.2, 10.4, T)
        f.box(*sorted((s * 3.7, s * 5.8)), -1.8, 0, 10.4, 12.0, S)
        f.box(*sorted((s * 3.4, s * 6.1)), -2.0, 0, 12.0, 12.4, T)
    v = np.linspace(0, np.pi, 13)
    w.arch(at(0), 3.4, 0, 4.4, DOOR, T, 0.5)
    w.rose(at(0), 8.8, 1.9, 0.1, T)
    for r0, r1 in ((3.3, 3.7),):
        for u0, u1 in zip(v, v[1:]):  # the vault of the portal
            p = lambda u, y: (r0 * np.cos(u), y, 8.8 + r0 * np.sin(u))
            f.quad([p(u0, -1.8), p(u0, 0), p(u1, 0), p(u1, -1.8)][::-1], A3(S, 0.8))
    F = Wall(f, (-6.0, -1.8), (6.0, -1.8))
    for u0, u1 in zip(v, v[1:]):
        a, b = (6 + 3.3 * np.cos(u0), 8.8 + 3.3 * np.sin(u0)), (6 + 3.3 * np.cos(u1), 8.8 + 3.3 * np.sin(u1))
        f.m.quad([F.at(b[0], 0, b[1]), F.at(a[0], 0, a[1]), F.at(a[0], 0, 12.5), F.at(b[0], 0, 12.5)], S)
    F.ring(6, 8.8, 3.3, 3.75, 0.2, T)
    F.pediment(6, 6.4, 12.4, 2.2, 0.0, S, T, 0.45)
    f.roof(-6.2, 6.2, -1.8, 0.2, 12.4, 2.2, R, S, 0.1)
    # The towers
    for s in (-1, 1):
        x, y, k = s * 11.9, 4.2, 3.35
        f.box(x - k, x + k, y - k, y + k, 16.0, 23.6, S)
        c = [(-1, -1), (1, -1), (1, 1), (-1, 1)]
        for i in range(4):
            (a, b), (d, e) = c[i], c[(i + 1) % 4]
            g = Wall(f, (x + a * k, y + b * k), (x + d * k, y + e * k))
            g.block(-0.1, g.L + 0.1, 16.0, 16.8, 0.3, T)
            for q in (-0.85, 0.85):
                g.arch(g.L / 2 + q, 1.15, 17.2, 20.0, DARK, T, 0.18)
            g.ring(g.L / 2, 20.0, 1.75, 2.05, 0.2, T)
            g.disc(g.L / 2, 21.0, 0.3, 0.1, DARK, 8)
            for q in (0.35, 1.05, g.L - 1.05, g.L - 0.35):
                g.block(q - 0.25, q + 0.25, 16.8, 22.4, 0.35, T)
            g.block(-0.3, g.L + 0.3, 22.4, 23.0, 0.45, T)
            g.block(-0.6, g.L + 0.6, 23.0, 23.6, 0.8, T)
            g.pediment(g.L / 2, g.L / 2 + 0.3, 23.6, 1.7, 0.25, S, T, 0.4)
        f.roof(x - k, x + k, y - k, y + k, 23.6, 1.7, R, S, 0.0)
        f.roof(x - k, x + k, y - k, y + k, 23.6, 1.7, R, S, 0.0, across=True)
        f.turn(
            x,
            y,
            [
                (3.1, 24.0, Z),
                (2.6, 25.4, Z),
                (2.45, 25.6, Z),
                (2.0, 29.0, Z),
                (2.2, 29.2, Z),
                (1.25, 30.2, A3(Z, 0.35)),
                (1.15, 32.2, Z),
                (1.5, 32.4, Z),
                (0.12, 38.6, Z),
                (0, 38.8, Z),
            ],
            8,
            np.pi / 8,
        )
        for i in range(4):
            g = tangent(f, (x, y), 2.35, i * np.pi / 2, 2.2)
            g.disc(1.1, 27.4, 1.15, 0.2, T, 16)
            g.disc(1.1, 27.4, 0.9, 0.26, A3((0.62, 0.61, 0.55)), 16)
            m.bar(g.at(1.1, 0.32, 27.4), g.at(1.1, 0.32, 28.1), 0.1, A3(DARK))
            m.bar(g.at(1.1, 0.32, 27.4), g.at(1.55, 0.32, 27.55), 0.1, A3(DARK))
        f.cross(x, y, 38.7, 0.6)


def titanium(m, z):
    """Titanium La Portada: two curved sides of blue glass that run past flat, recessed ends with white edges,
    where triangular slabs stick out every third floor."""
    G = A3((0.026, 0.055, 0.085))
    WH = A3((0.62, 0.62, 0.60))
    D = A3((0.05, 0.06, 0.07))
    H = 200.0
    f = Frame(m, z, (275.0, 421.0), (0, 1))
    u = 0.0
    for side in (EAST, WEST):
        P = np.array(side)
        for p, q in zip(P, P[1:]):
            L = np.hypot(*(q - p))
            m.quad(
                [(*p, z - 3), (*q, z - 3), (*q, z + H), (*p, z + H)], G, 1.0, [(u, -3), (u + L, -3), (u + L, H), (u, H)]
            )
            m.quad([(*q, z + 197), (*p, z + 197), (*p, z + H), (*q, z + H)], A3((0.10, 0.12, 0.14)))
            u += L
    ends = []
    for p, q in ((EAST[-1], WEST[0]), (WEST[-1], EAST[0])):
        w = Wall(f, p, q, world=True)
        L = w.L
        ends.append((w.at(0, -2.4, 0)[:2], w.at(L, -2.4, 0)[:2]))
        m.quad(
            [w.at(0, -2.4, -3), w.at(L, -2.4, -3), w.at(L, -2.4, 197), w.at(0, -2.4, 197)],
            G,
            0.75,
            [(0, -3), (L, -3), (L, 197), (0, 197)],
        )
        for a in (0, L - 1.3):
            w.block(a, a + 1.3, -3, H, 0.25, WH, -2.5)
        for k in range(1, 54):
            h = k * 3.65
            w.block(1.3, L - 1.3, h - 0.35, h + 0.35, -1.6, WH, -2.4)
            if k % 3 == 0:
                e = 4.5 if (k // 3) % 2 else L - 4.5
                a, b, c = (1.3, -1.6), (L - 1.3, -1.6), (e, 1.9)
                for h0, up in ((h + 0.5, True), (h - 0.5, False)):
                    t = [w.at(*q, h0) for q in ((c, b, a) if not up else (c, b, a)[::1])]
                    t = [w.at(*q, h0) for q in ((a, c, b) if up else (a, b, c))]
                    m.quad([*t, t[2]], WH if up else A3(WH, 0.7))
                for s0, s1 in ((a, c), (c, b)):
                    m.quad([w.at(*s0, h - 0.5), w.at(*s1, h - 0.5), w.at(*s1, h + 0.5), w.at(*s0, h + 0.5)], WH)
    (n0, n1), (s0, s1) = ends
    top = ccw([s0, s1, *EAST, n0, n1, *WEST])
    top = ccw([s1, *EAST, n0, n1, *WEST, s0])
    lid(m, [top], z + 197.0, A3((0.28, 0.29, 0.30)))
    f.turn(
        0,
        0,
        [(6.0, 197, WH), (6.0, 200.6, WH), (11.0, 201.2, WH), (11.0, 201.7, A3((0.30, 0.31, 0.32))), (0, 201.75, WH)],
        32,
    )


def sebastian(m, z):
    """Universidad San Sebastián: grey concrete under a thin red roof that flies far over the front. Boxes of vertical concrete fins
    on three sides, a tall slot of glass beside the entrance and, at the north end, a box with long windows."""
    S = A3((0.40, 0.375, 0.33))
    T = A3((0.50, 0.475, 0.43))
    B = A3((0.17, 0.20, 0.225))
    G = A3((0.045, 0.06, 0.075))
    R = A3((0.38, 0.05, 0.05))
    H, LO, HI, GAP = 29.5, 10.8, 27.0, 27.5
    f = Frame(m, z, SO, SL)
    P = np.array(SOUT)

    def glass(w, a0, a1, h0, h1, o=0.06, a=0.75):
        m.quad(
            [w.at(a0, o, h0), w.at(a1, o, h0), w.at(a1, o, h1), w.at(a0, o, h1)],
            G,
            a,
            [(a0, h0), (a1, h0), (a1, h1), (a0, h1)],
        )

    def fins(w, a0, a1, step=1.25):
        """A concrete frame that stands out of the wall, with upright fins in front of the windows."""
        w.rect(a0, a1, LO, HI, 0.1, G)
        for h in np.arange(LO + 3.3, HI - 1, 3.24):
            w.rect(a0, a1, h - 0.35, h + 0.35, 0.16, S)
        for h0, h1 in ((LO, LO + 0.5), (HI - 0.5, HI)):
            w.block(a0, a1, h0, h1, 1.9, T)
        for a in (a0, a1 - 0.5):
            w.block(a, a + 0.5, LO + 0.5, HI - 0.5, 1.9, T)
        n = int((a1 - a0 - 1) / step)
        for k in range(1, n):
            a = a0 + 0.5 + k * (a1 - a0 - 1) / n
            w.block(a - 0.12, a + 0.12, LO + 0.5, HI - 0.5, 1.5, T, 0.5)

    def low(w, a0, a1, bay=7.5):
        """The two lower floors: wide windows between piers, over a plinth of slate."""
        n = max(1, int(round((a1 - a0) / bay)))
        for k in range(n):
            a = a0 + (k + 0.5) * (a1 - a0) / n
            d = (a1 - a0) / n / 2 - 0.8
            glass(w, a - d, a + d, 4.4, 8.4)
            w.block(a - d, a + d, 5.2, 5.7, 0.25, T)
            w.block(a - d - 0.3, a + d + 0.3, 8.4, 8.8, 0.35, T)
            w.rect(a - d, a + d, 9.7, 10.4, 0.06, DARK)

    W = [Wall(f, p, q, world=True) for p, q in zip(P, np.roll(P, -1, 0))]
    south, east, north, west1, step, west2 = W
    s0, s1 = 43.5, 50.8  # the slot of glass
    for i, w in enumerate(W):
        for a0, a1 in ((0, s0), (s1, w.L)) if i == 0 else ((0, w.L),):
            w.rect(a0, a1, -3, H, 0, S)
            w.block(a0 - (0.2 if a0 == 0 else 0), a1 + (0.2 if a1 == w.L else 0), -3, 3.6, 0.2, B)
            glass(w, a0 + 0.8, a1 - 0.8, GAP + 0.3, H, 0.05)
    # South, to the river
    fins(south, 1.2, 35.0)
    low(south, 1.5, 34.5)
    c = -4.0
    m.quad(
        [south.at(s0, c, -3), south.at(s1, c, -3), south.at(s1, c, H), south.at(s0, c, H)],
        G,
        0.75,
        [(0, -3), (s1 - s0, -3), (s1 - s0, H), (0, H)],
    )
    m.quad([south.at(s0, 0, -3), south.at(s0, c, -3), south.at(s0, c, H), south.at(s0, 0, H)], S)
    m.quad([south.at(s1, c, -3), south.at(s1, 0, -3), south.at(s1, 0, H), south.at(s1, c, H)], S)
    for h in np.arange(3.6, H, 3.24):
        south.block(s0, s1, h - 0.07, h + 0.07, c + 0.35, T, c + 0.05)
    for a in np.linspace(s0, s1, 5)[1:-1]:
        south.block(a - 0.06, a + 0.06, 0, H, c + 0.35, T, c + 0.05)
    for i in range(4):
        south.block(s0 - 2, s1 + 3, -3, 1.6 - i * 0.4, 1.0 + i * 0.9, B)
    a = (s1 + south.L) / 2
    south.ring(a, 21.0, 1.25, 1.5, 0.15, A3((0.62, 0.61, 0.58)), 0, 2 * np.pi, 20)
    south.disc(a, 21.0, 0.7, 0.12, A3((0.62, 0.61, 0.58)), 10)
    for h, d, k in ((18.7, 2.0, 0.22), (18.0, 3.3, 0.32)):
        south.rect(a - d, a + d, h - k, h + k, 0.1, A3((0.58, 0.57, 0.54)))
    # East, along Pío Nono
    fins(east, 9.0, 108.0)
    low(east, 10.0, 106.0, 8.0)
    # North: a box with five long windows that turns the corner, over a wall of rust-coloured panels
    for w, a0, a1 in ((east, 111.0, east.L + 1.2), (north, -1.2, north.L)):
        w.block(a0, a1, LO, GAP, 1.2, S)
        for k in range(5):
            h = LO + 0.9 + k * 3.24
            q0, q1 = (a0 + 3.0, a1 - 0.05) if w is east else (a0 + 0.05, a1 - 1.6)
            glass(w, q0, q1, h, h + 1.75, 1.26)
            for b in np.arange(q0 + 1.6, q1 - 0.5, 1.6):
                w.rect(b - 0.04, b + 0.04, h, h + 1.75, 1.3, T)
        w.block(a0, a1, GAP, GAP + 0.4, 1.9, T)
        w.block(a0, a1, LO - 0.4, LO, 1.9, T)
    north.rect(0.3, north.L - 4.5, 3.7, 8.3, 0.1, A3((0.27, 0.10, 0.05)))
    # West: only its corner by the river is known from photos
    for k in range(6):
        for a in (west2.L - 7.5, west2.L - 5.6):
            west2.rect(a - 0.5, a + 0.5, 6.0 + k * 3.24, 7.3 + k * 3.24, 0.06, DARK)
    fins(west2, 1.5, west2.L - 11)
    for w in (west1, step):
        for k in range(7):
            for b in np.arange(2.5, w.L - 2, 4.0):
                w.rect(b - 1.3, b + 1.3, 5.0 + k * 3.24, 6.7 + k * 3.24, 0.06, DARK)

    # The roof: flat below and above, with a rounded edge
    def out(e):
        """The outline moved out by OVER + e."""
        r = []
        for i in range(len(P)):
            u, v = W[i - 1], W[i]
            A = np.array([u.n, v.n])
            r.append(np.linalg.solve(A, [u.n @ u.p + OVER[i - 1] + e, v.n @ v.p + OVER[i] + e]))
        return np.array(r)

    ring = [(out(-0.5), H), (out(0), H + 0.45), (out(0), H + 0.95), (out(-0.5), H + 1.4)]
    for (a, h), (b, k) in zip(ring, ring[1:]):
        for i in range(len(P)):
            j = (i + 1) % len(P)
            m.quad([(*a[i], z + h), (*a[j], z + h), (*b[j], z + k), (*b[i], z + k)], R)
    lid(m, [ring[-1][0]], z + H + 1.4, A3((0.30, 0.08, 0.065)))
    e = ring[0][0]
    A = e
    for t in ec.triangulate_float64(A, np.array([len(A)], 'u4')).reshape(-1, 3):
        p, q, r = A[t]
        if (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]) > 0:
            q, r = r, q
        m.quad([(*p, z + H), (*q, z + H), (*r, z + H), (*r, z + H)], R)
    # The skylight over the hall, where the satellite image is darker
    x = (s0 + s1) / 2 - south.L / 2
    f.box(x - 4.2, x + 4.2, 8, 50, H + 1.3, H + 2.0, T)
    y0, y1, h = 8.4, 49.6, z + H + 2.05
    q = [(*f.P(x - 3.8, y0), h), (*f.P(x + 3.8, y0), h), (*f.P(x + 3.8, y1), h), (*f.P(x - 3.8, y1), h)]
    m.quad(q, G, 0.75, [(0, 0), (7.6, 0), (7.6, 41.2), (0, 41.2)])


def build(m, zat):
    uchile(m, zat(*UO) + 0.2)
    catolica(m, zat(*KO) + 0.2)
    teatro(m, zat(*TO) + 0.2)
    bolsa(m, zat(-4118, -2926) + 0.2)
    club(m, zat(*LO) + 0.2)
    merced(m, zat(*RO) + 0.2)
    titanium(m, zat(275, 421) + 0.2)
    sebastian(m, zat(*SO) + 0.2)
