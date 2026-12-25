"""The sharpest peaks, modelled by hand: the NASA photos see them from above, so the matching loses the vertical walls. Each one is a stack of outlines
(height, points in local metres) read in those photos; the ground between two outlines goes from one height to the other. Heights measured in photos from the ground."""

import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd

SOLIDS = {
    'torre central': [
        (2590, [(1290, 3558), (1345, 3560), (1345, 3536), (1290, 3536)]),
        (2530, [(1240, 3580), (1362, 3592), (1385, 3545), (1365, 3485), (1240, 3500)]),
        (2400, [(1170, 3600), (1380, 3628), (1415, 3560), (1395, 3440), (1230, 3430), (1150, 3500)]),
        (2150, [(1110, 3615), (1380, 3672), (1440, 3580), (1425, 3410), (1300, 3362), (1150, 3400), (1090, 3540)]),
        (
            1750,
            [
                (1045, 3625),
                (1150, 3700),
                (1400, 3700),
                (1480, 3590),
                (1450, 3390),
                (1330, 3300),
                (1125, 3320),
                (1010, 3430),
            ],
        ),
    ],
    'torre norte, cumbre norte': [
        (2392, [(1415, 4036), (1465, 4052), (1476, 4022), (1430, 4000)]),
        (2335, [(1380, 3985), (1415, 4058), (1478, 4070), (1490, 4015), (1465, 3965)]),
        (
            2280,
            [
                (1290, 3850),
                (1330, 3960),
                (1400, 4068),
                (1478, 4085),
                (1500, 4010),
                (1482, 3850),
                (1425, 3770),
                (1310, 3780),
            ],
        ),
    ],
    'torre norte': [
        (2412, [(1345, 3858), (1407, 3870), (1430, 3842), (1378, 3826)]),
        (2335, [(1310, 3830), (1350, 3900), (1425, 3925), (1458, 3848), (1405, 3795)]),
        (
            2280,
            [
                (1290, 3850),
                (1330, 3960),
                (1400, 4068),
                (1478, 4085),
                (1500, 4010),
                (1482, 3850),
                (1425, 3770),
                (1310, 3780),
            ],
        ),
        (2100, [(1235, 3820), (1265, 3990), (1450, 4120), (1525, 4010), (1512, 3845), (1440, 3722), (1290, 3735)]),
        (1750, [(1180, 3806), (1205, 4015), (1465, 4148), (1558, 3992), (1535, 3805), (1455, 3690), (1265, 3715)]),
    ],
    'torre sur': [
        (2570, [(985, 3142), (1034, 3140), (1022, 3105), (980, 3105)]),
        (2520, [(935, 3152), (1040, 3153), (1025, 3080), (945, 3060)]),
        (2440, [(880, 3170), (1046, 3162), (1022, 3055), (905, 3005), (850, 3060)]),
        (2230, [(713, 3236), (1056, 3182), (1020, 3010), (872, 2908), (670, 2929), (630, 3085)]),
        (1950, [(519, 3303), (1071, 3209), (1028, 3000), (873, 2855), (592, 2814), (303, 2811), (354, 3149)]),
    ],
    'cuerno principal': [
        (2235, [(-425, -1775), (-390, -1772), (-385, -1808), (-420, -1812)]),
        (2195, [(-432, -1765), (-318, -1760), (-312, -1815), (-425, -1825)]),
        (2104, [(-480, -1750), (-300, -1735), (-288, -1815), (-340, -1860), (-470, -1850)]),
        (
            2021,
            [(-570, -1745), (-440, -1725), (-280, -1722), (-262, -1805), (-300, -1900), (-420, -1940), (-560, -1870)],
        ),
        (
            1950,
            [
                (-655, -1755),
                (-470, -1710),
                (-260, -1712),
                (-232, -1800),
                (-240, -1950),
                (-370, -2120),
                (-560, -2160),
                (-660, -2040),
            ],
        ),
        (
            1845,
            [
                (-740, -1755),
                (-470, -1700),
                (-245, -1703),
                (-190, -1800),
                (-180, -2000),
                (-270, -2210),
                (-450, -2400),
                (-640, -2460),
                (-800, -2370),
                (-850, -2200),
                (-820, -1950),
            ],
        ),
        (
            1600,
            [
                (-800, -1725),
                (-600, -1675),
                (-215, -1680),
                (-140, -1780),
                (-125, -2000),
                (-215, -2240),
                (-420, -2450),
                (-640, -2520),
                (-840, -2420),
                (-905, -2225),
                (-885, -1950),
            ],
        ),
        (
            1380,
            [
                (-900, -1690),
                (-600, -1645),
                (-190, -1655),
                (-95, -1760),
                (-75, -2030),
                (-150, -2300),
                (-370, -2550),
                (-560, -2700),
                (-680, -2700),
                (-900, -2520),
                (-990, -2270),
                (-970, -1920),
            ],
        ),
    ],
    'cuerno norte': [
        (2062, [(-1050, -1485), (-960, -1480), (-925, -1520), (-1045, -1530)]),
        (2035, [(-1110, -1460), (-930, -1455), (-825, -1510), (-840, -1570), (-1000, -1590), (-1110, -1550)]),
        (1950, [(-1180, -1430), (-1000, -1415), (-770, -1500), (-790, -1630), (-1090, -1645), (-1200, -1570)]),
        (
            1860,
            [
                (-1265, -1400),
                (-1010, -1380),
                (-745, -1490),
                (-750, -1650),
                (-930, -1710),
                (-1110, -1695),
                (-1275, -1590),
            ],
        ),
        (
            1600,
            [
                (-1320, -1380),
                (-1000, -1355),
                (-725, -1470),
                (-720, -1700),
                (-920, -1775),
                (-1120, -1755),
                (-1330, -1620),
            ],
        ),
        (
            1380,
            [
                (-1400, -1350),
                (-990, -1320),
                (-690, -1450),
                (-680, -1760),
                (-920, -1860),
                (-1140, -1830),
                (-1420, -1660),
            ],
        ),
    ],
    'entre los dos': [
        (1900, [(-860, -1560), (-650, -1720), (-640, -1840), (-780, -1840), (-880, -1680)]),
        (1840, [(-920, -1500), (-650, -1680), (-640, -1920), (-820, -1890), (-930, -1700)]),
        (1500, [(-960, -1420), (-600, -1620), (-600, -1960), (-900, -1970), (-1040, -1750)]),
    ],
    'cuerno este': [
        (2030, [(305, -1838), (348, -1836), (350, -1866), (310, -1868)]),
        (1975, [(188, -1828), (270, -1820), (375, -1810), (388, -1868), (320, -1895), (190, -1880)]),
        (1870, [(65, -1795), (230, -1775), (410, -1775), (440, -1870), (370, -1960), (200, -1975), (65, -1930)]),
        (
            1780,
            [
                (22, -1780),
                (230, -1760),
                (470, -1750),
                (500, -1880),
                (420, -2000),
                (330, -2180),
                (190, -2180),
                (50, -2050),
                (8, -1960),
            ],
        ),
        (
            1380,
            [
                (-15, -1740),
                (480, -1700),
                (570, -1880),
                (490, -2080),
                (370, -2420),
                (220, -2450),
                (60, -2230),
                (-20, -2060),
                (-45, -1870),
            ],
        ),
    ],
}
# The gaps between them: the ground is no higher than this
GAPS = [
    (1420, 3.0, [(-105, -1640), (-10, -1640), (-15, -2300), (-90, -2300)]),
    (1980, 3.0, [(1000, 3680), (1520, 3700), (1530, 3685), (1000, 3665)]),
    (1950, 3.0, [(860, 3230), (1300, 3310), (1300, 3240), (1080, 3200), (1060, 2900), (1300, 2900), (1300, 3310)]),
]
# Around these outlines the matching smears the walls outwards: the ground falls away from the foot of the wall
FEET = [
    (1380, 0.75, 420, 'cuerno principal'),
    (1380, 0.8, 420, 'cuerno este'),
    (1380, 0.8, 300, 'cuerno norte'),
]
S = 3  # working step, metres


def mask(P, box):
    x0, y0, x1, y1 = box
    im = Image.new('1', (int((x1 - x0) / S), int((y1 - y0) / S)))
    ImageDraw.Draw(im).polygon([((x - x0) / S, (y1 - y) / S) for x, y in P], fill=1)
    return np.array(im)


def wave(box, r, seed):
    """Smooth noise from -1 to 1 with features of r metres."""
    n = (int((box[3] - box[1]) / S), int((box[2] - box[0]) / S))
    v = nd.gaussian_filter(np.random.default_rng(seed).standard_normal(n), r / S / 2.5, mode='wrap')
    return v / v.std() / 2


def loft(L, box, seed):
    ins = []
    w = wave(box, 90, seed) * 13 + wave(box, 34, seed + 1) * 8
    for z, P in L:
        m = mask(P, box)
        d = (nd.distance_transform_edt(m) - nd.distance_transform_edt(~m)) * S  # inside is positive
        k = min(1, 0.25 + 0.25 * len(ins))
        ins.append((z, d + w * k))
    out = ins[-1][0] + np.minimum(ins[-1][1], 0) * 2.7  # the foot of the wall
    for (zt, dt), (zb, db) in reversed(list(zip(ins[:-1], ins[1:]))):
        t = np.clip(db, 0, None) / (np.clip(db, 0, None) + np.clip(-dt, 0, None) + 1e-3)
        out = np.where(db > 0, zb + (zt - zb) * np.where(dt > 0, 1, t), out)
    top = ins[0][1]
    return np.where(top > 0, ins[0][0] + np.minimum(top, 12) * 0.5, out)


def add(z, A, R, ok, low):
    """Puts the peaks on the grid z (step R over the box A)."""
    X = np.arange(A[0] + R / 2, A[2], R)
    Y = np.arange(A[3] - R / 2, A[1], -R)
    z0 = z.copy()
    top = np.full(z.shape, -1.0, 'f4')
    box = [-2100, -3300, 1200, -700]
    near, foot = 9999, -9999
    for c, g, w, k in FEET:
        d = nd.distance_transform_edt(~mask(SOLIDS[k][-1][1], box)) * S
        near, foot = np.minimum(near, d - w * 0.6), np.maximum(foot, c - d * g)
    put(top, X, Y, box, foot + np.clip(near, 0, None) * 4 + wave(box, 120, 3) * 25, np.maximum)
    z[:] = np.where(top > 0, np.minimum(z, np.maximum(top, low)), z)
    # the open models are good outside the walls: keep them there
    e = np.clip(nd.gaussian_filter(nd.binary_erosion(ok, iterations=3).astype('f4'), 4), 0, 1)
    z[:] = z * (1 - e) + z0 * e
    for c, g, P in GAPS:
        box = [f(p[i] for p in P) + s for f, i, s in ((min, 0, -300), (min, 1, -300), (max, 0, 300), (max, 1, 300))]
        m = mask(P, box)
        d = nd.distance_transform_edt(~m) * S
        put(z, X, Y, box, c + d * g, np.minimum)
    # inside the modelled walls only the model counts
    for L in SOLIDS.values():
        m = nd.binary_erosion(footprint(A, R, [L]), iterations=3)
        z[m] = np.minimum(z[m], L[-1][0])
    for i, (k, L) in enumerate(SOLIDS.items()):
        P = L[-1][1]
        box = [f(p[i] for p in P) + s for f, i, s in ((min, 0, -240), (min, 1, -240), (max, 0, 240), (max, 1, 240))]
        put(z, X, Y, box, loft(L, box, i * 7), np.maximum)
    return z


def footprint(A, R, which=None):
    """1 inside the modelled walls."""
    im = Image.new('1', (int((A[2] - A[0]) / R), int((A[3] - A[1]) / R)))
    d = ImageDraw.Draw(im)
    for L in which or SOLIDS.values():
        d.polygon([((x - A[0]) / R, (A[3] - y) / R) for x, y in L[-1][1]], fill=1)
    return np.array(im)


def put(z, X, Y, box, h, f):
    j = np.where((X > box[0] + 6) & (X < box[2] - 6))[0]
    i = np.where((Y > box[1] + 6) & (Y < box[3] - 6))[0]
    v = nd.map_coordinates(
        nd.uniform_filter(h.astype('f4'), 2),
        np.meshgrid((box[3] - Y[i]) / S - 0.5, (X[j] - box[0]) / S - 0.5, indexing='ij'),
        order=1,
        mode='nearest',
    )
    s = np.s_[i[0] : i[-1] + 1, j[0] : j[-1] + 1]
    z[s] = f(z[s], v)
