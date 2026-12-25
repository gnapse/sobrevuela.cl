"""The restored platforms (ahu) and their moai. Positions and directions come from the outlines in OpenStreetMap, the order, relative heights and
topknots from photos. Every row is listed from left to right for someone standing in front of the faces.
face: compass direction the statues look to. m: (metres from the first statue, height, width/height, kind). Kinds: '' complete, 'p' topknot, 'k' topknot with a knob,
'c' tapered topknot, 'b' broken head, 't' torso without head, 's' stump. e: eyes in place."""

from math import sin, cos, radians

PX = 1 / 50.8
NN = 1 / 65
AK = 1 / 58
VU = 1 / 20
AHU = [
    dict(
        id='tongariki',
        name='Ahu Tongariki',
        c=(6775.5, -536.5),
        face=301.9,
        core=(98, 7, 2.0),
        wing=(218, 9, 1.0),
        ramp=11,
        m=[
            (x * PX, h * PX, w / h, k)
            for x, h, w, k in [
                (127, 300, 145, ''),
                (370, 342, 140, ''),
                (613, 375, 172, ''),
                (866, 335, 145, ''),
                (1090, 334, 172, ''),
                (1333, 327, 168, ''),
                (1546, 316, 170, ''),
                (1775, 341, 165, ''),
                (2010, 323, 165, ''),
                (2276, 305, 155, ''),
                (2537, 442, 185, ''),
                (2824, 304, 165, ''),
                (3078, 331, 160, ''),
                (3392, 343, 190, 'p'),
                (3675, 336, 185, ''),
            ]
        ],
    ),
    dict(
        id='naunau',
        name='Ahu Nau Nau',
        c=(2353, 5216),
        face=160.4,
        core=(38, 6, 2.2),
        wing=(68, 8, 1.0),
        ramp=8,
        red=True,
        m=[
            (x * NN, h * NN, w / h, k)
            for x, h, w, k in [
                (145, 307, 150, 'c'),
                (405, 320, 155, 'k'),
                (685, 313, 160, 'p'),
                (960, 315, 165, 'k'),
                (1230, 307, 165, ''),
                (1492, 177, 140, 't'),
                (1752, 108, 120, 's'),
            ]
        ],
    ),
    dict(
        id='huki',
        name='Ahu Ature Huki',
        c=(2381.7, 5295.5),
        face=165,
        core=(14, 5, 1.4),
        wing=(22, 6, 0.7),
        ramp=5,
        m=[(0, 4.2, 0.5, '')],
    ),
    dict(
        id='akivi',
        name='Ahu Akivi',
        c=(-4917.6, 807.9),
        face=266.3,
        core=(38, 5, 1.1),
        wing=(80, 7, 0.6),
        ramp=8,
        m=[
            (x * AK, h * AK, w / h, k)
            for x, h, w, k in [
                (312, 250, 120, ''),
                (545, 243, 115, ''),
                (778, 258, 122, ''),
                (1010, 262, 115, ''),
                (1230, 242, 118, ''),
                (1470, 235, 110, ''),
                (1685, 235, 95, ''),
            ]
        ],
    ),
    dict(
        id='vaiuri',
        name='Ahu Vai Uri',
        c=(-8148.9, -1909.2),
        face=97.3,
        core=(38, 6, 2.2),
        wing=(55, 7, 1.0),
        ramp=8,
        m=[
            (0, 3.5, 0.46, ''),
            (4.2, 3.5, 0.45, ''),
            (9.2, 4.2, 0.46, 'b'),
            (14.3, 3.8, 0.52, ''),
            (18.6, 2.1, 0.6, 's'),
        ],
    ),
    dict(
        id='tahai',
        name='Ahu Tahai',
        c=(-8109, -1861.9),
        face=109.9,
        core=(22, 5, 1.6),
        wing=(22, 5, 0.8),
        ramp=5,
        m=[(0, 4.5, 0.42, '')],
    ),
    dict(
        id='riku',
        name='Ahu Ko Te Riku',
        c=(-8126.6, -1812.1),
        face=131.1,
        core=(22, 5, 1.4),
        wing=(22, 5, 0.8),
        ramp=5,
        m=[(0, 4.1, 0.46, 'pe')],
    ),
    dict(
        id='kioe',
        name='Ahu Hanga Kio’e',
        c=(-8110.2, -1242),
        face=91.5,
        core=(24, 6, 1.4),
        wing=(36, 7, 0.8),
        ramp=5,
        m=[(0, 4.0, 0.45, ''), (9, 1.7, 0.7, 's')],
    ),
    dict(
        id='huri',
        name='Ahu Huri a Urenga',
        c=None,
        node=(-109.40127, -27.15472),
        face=63,
        core=(12, 5, 1.0),
        wing=(26, 6, 0.6),
        ramp=4,
        m=[(0, 3.4, 0.45, '')],
    ),
    # In the harbour of Hanga Roa
    dict(
        id='tautira',
        name='Ahu Tautira',
        c=(-8488.5, -2740),
        face=114,
        core=(30, 5, 1.5),
        wing=(54, 6, 0.9),
        ramp=4,
        m=[(0, 4.4, 0.45, ''), (6.5, 2.4, 0.6, 't')],
    ),
    dict(
        id='hotake',
        name='Ahu Hotake',
        c=(-8474.6, -2706.5),
        face=110,
        core=(3, 3, 1.9),
        wing=(3, 3, 1.0),
        ramp=1,
        m=[(0, 4.3, 0.46, '')],
    ),
]


def side(a):  # towards the right of someone looking at the faces
    t = radians(a['face'] - 90)
    return sin(t), cos(t)


def statues(a):
    s = side(a)
    x = [m[0] for m in a['m']]
    mid = (x[0] + x[-1]) / 2
    return [(a['c'][0] + (m[0] - mid) * s[0], a['c'][1] + (m[0] - mid) * s[1], *m[1:]) for m in a['m']]


# Finer ground: west, south, width, height (m from the origin), step of the terrain, texture pixels per metre
PATCH = dict(
    raraku=(5210, -920, 1080, 1050, 1.5, 3),
    tongariki=(6520, -760, 480, 480, 1, 4),
    anakena=(2060, 4980, 560, 520, 1, 4),
    tahai=(-8310, -2060, 360, 360, 1, 4),
    akivi=(-5080, 650, 300, 320, 1, 4),
)
