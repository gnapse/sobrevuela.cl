"""Makes the walls as steep as their shadows say. A point in the shade needs an edge above the line to the sun; a point in the sun must have none.
Where the relief says something else, the edge and the ground at its foot share the difference, over and over. The dates in CHECK are left out, to see whether the walls are true. Runs on the processor."""

import time, numpy as np, cv2
from concurrent.futures import ProcessPoolExecutor

CHECK = ('20250414_231',)
STEPS = np.concatenate([np.arange(1, 12), np.arange(12, 60, 2)]).astype('f4')  # cells of 4 m toward the sun
TILE, EDGE = 1000, 70


def horizon(z, el, az, y, x):
    """The line of sight to the sun at each point, and how far the edge that sets it is."""
    b = np.full_like(z, -1e9)
    at = np.zeros_like(z)
    for t in STEPS:
        q = cv2.remap(
            z,
            (x + t * np.sin(az)).astype('f4'),
            (y - t * np.cos(az)).astype('f4'),
            cv2.INTER_LINEAR,
            borderMode=cv2.BORDER_REPLICATE,
        )
        q = q - 4 * t * np.tan(el)
        m = q > b
        b = np.where(m, q, b)
        at = np.where(m, t, at)
    return b, at


def tile(j):
    z, D, n = j
    cv2.setNumThreads(1)
    h, w = z.shape
    y, x = np.mgrid[0:h, 0:w].astype('f4')
    for _ in range(n):
        up, k = np.zeros_like(z), np.zeros_like(z)
        for name, el, az, shade, lit in D:
            if name in CHECK:
                continue
            b, at = horizon(z, el, az, y, x)
            e = np.where(shade, np.clip(z - b + 0.3, 0, 8), 0) - np.where(lit, np.clip(b - z, 0, 8), 0)
            g = e != 0
            up -= e * 0.5
            k += g
            r = (y - at * np.cos(az)).round().astype(int).clip(0, h - 1)[g]
            c = (x + at * np.sin(az)).round().astype(int).clip(0, w - 1)[g]
            np.add.at(up, (r, c), e[g] * 0.5)
            np.add.at(k, (r, c), 1)
        z = z + 0.8 * cv2.GaussianBlur((up / np.maximum(k, 1)).astype('f4'), (0, 0), 1)
    # how much of the shade of each date the relief gives: hit, all
    s = (slice(EDGE, h - EDGE), slice(EDGE, w - EDGE))
    I = []
    for name, el, az, shade, lit in D:
        q = horizon(z, el, az, y, x)[0] > z + 0.3
        I.append(((q & shade)[s].sum(), (q | shade)[s].sum()))
    return z, np.array(I)


def carve(z, dates, n=50):
    """dates: name, height and direction of the sun (radians), what is in the shade, what is in the sun."""
    t = time.time()
    P = np.pad(z, EDGE, mode='edge')
    D = [(a, b, c, np.pad(s, EDGE), np.pad(l, EDGE)) for a, b, c, s, l in dates]
    J = [(i, j) for i in range(0, z.shape[0], TILE) for j in range(0, z.shape[1], TILE)]
    cut = lambda a, i, j: a[i : i + TILE + 2 * EDGE, j : j + TILE + 2 * EDGE]
    o = z.copy()
    I = 0
    with ProcessPoolExecutor(6) as e:
        A = ((cut(P, *q), [(a, b, c, cut(s, *q), cut(l, *q)) for a, b, c, s, l in D], n) for q in J)
        for (i, j), (r, k) in zip(J, e.map(tile, A)):
            r = r[EDGE:-EDGE, EDGE:-EDGE]
            o[i : i + r.shape[0], j : j + r.shape[1]] = r
            I = I + k
    print(
        'shade in common',
        {d[0]: round(float(a / b), 2) for d, (a, b) in zip(dates, I)},
        round(time.time() - t),
        's',
        flush=True,
    )
    return o
