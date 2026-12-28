"""Ground colour: Sentinel-2 of 10 m for the colour and the grey image of CBERS of 2 m for the detail, both of the morning of 11 March 2026. Without houses, because the page draws its own.

Writes data/work: c_city.npy (2 m, with houses: red, green, blue), g_city.npy (2 m, without them), g_mid.npy (10 m). Reflectance. The sea has a colour of its own, with the white water of the image."""

import sys, time
import numpy as np
from scipy import ndimage as nd
from shapes import *

SEA = np.array([0.0045, 0.0215, 0.0400])
NEAR = np.array([0.0200, 0.0900, 0.1080])  # over the sand of the shore
FOAM = np.array([0.66, 0.70, 0.70])


def step(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def fill(A, ok, sizes=((1.2, 1.0), (4, 0.02), (12, 5e-4), (40, 1e-5))):
    """What is not ok gets the colour of what is near."""
    H, W = ok.shape
    o = np.zeros_like(A)
    w = np.zeros(ok.shape, 'f4')
    k = ok.astype('f4')
    for s, q in sizes:
        d = max(1, int(s // 3))
        h, l = H // d * d, W // d * d
        down = lambda v: v[:h, :l].reshape(h // d, d, l // d, d).mean((1, 3)) if d > 1 else v
        up = lambda v: (
            nd.zoom(v, (H / v.shape[0], W / v.shape[1]), order=1, grid_mode=True, mode='nearest') if d > 1 else v
        )
        w += q * up(nd.gaussian_filter(down(k), s / d))
        for i in range(len(A)):
            o[i] += q * up(nd.gaussian_filter(down(A[i] * k), s / d))
    return np.where(ok, A, o / (w + 1e-9))


def moved():
    """Where the CBERS image falls against Sentinel-2: metres to move it, as a plane. The 856 blocks come from its red band."""
    R = np.load(WORK / 'reg_ms.npy')
    M = np.column_stack([np.ones(len(R)), R[:, 0] / 1e4, R[:, 1] / 1e4])
    K = np.ones(len(R), bool)
    for _ in range(6):
        k = np.linalg.lstsq(M[K], R[K, 2:4], rcond=None)[0]
        e = np.hypot(*(M @ k - R[:, 2:4]).T)
        K = e < max(2.5 * np.median(e), 2)
    print('image moved', k.round(1).tolist(), 'error', np.median(e[K]).round(1), 'm')
    return k


def grey(box, r):
    f = RAW / 'cbers/sur_0.npz'
    if f.exists():
        a = np.load(f)['a']
    else:
        P = [np.load(p) for i in range(48) if (p := RAW / f'cbers/part/sur_0_{i}.npy').exists()]
        a = np.concatenate(P)
    k = moved()
    X, Y = cells(box, r)
    dx, dy = (k[0, i] + k[1, i] * X / 1e4 + k[2, i] * Y / 1e4 for i in (0, 1))
    v = nd.map_coordinates(
        a, [(7404000 - (Y - dy + C[1])) / 2 - 0.5, (X - dx + C[0] - 334000) / 2 - 0.5], order=1, output='f4'
    )
    return v - 62  # the light of the air


def sharp():
    t0 = time.time()
    X, Y = cells(CITY, 2)
    c = np.load(WORK / 'c_mid.npy')[:3].astype('f4')
    A = np.stack([sample(v, MID, 10, X, Y, 1) for v in c])
    p = grey(CITY, 2).clip(4)
    np.save(WORK / 'pan.npy', p.astype('f2'))
    b = nd.gaussian_filter(p, 4.2)
    q = (p / b).clip(0.3, 3)
    q = np.where(p <= 4, 1, q)
    np.save(WORK / 'c_city.npy', (A * q).astype('f2'))
    print('sharp', round(time.time() - t0), 's')


def sea(a, foam, sd):
    """Water: deep blue, green over the sand by the shore, and white where the image has foam."""
    d = (-sd).clip(0)
    k = (0.75 * np.exp(-d / 55) + 0.25 * np.exp(-d / 260))[None]
    w = SEA[:, None, None] * (1 - k) + NEAR[:, None, None] * k
    f = foam[None]
    return w * (1 - f) + FOAM[:, None, None] * f


# what the map says of the ground: class, colour, how much of it
LAWN = (0.060, 0.092, 0.032)
PAINT = dict(
    grass=(LAWN, 0.7),
    park=(LAWN, 0.22),
    pitch=((0.075, 0.105, 0.045), 0.5),
    garden=(LAWN, 0.5),
    parking=((0.150, 0.145, 0.138), 0.6),
    pedestrian=((0.30, 0.28, 0.25), 0.5),
)


def layers():
    use, G = read(f"select class,ST_AsWKB(geom) from {tab('use')} where ST_Area(geom)>0")
    L = {}
    for (c,), g in zip(use, G):
        if c in PAINT:
            L.setdefault(c, []).append(g)
    r, G = read(f"select class,ST_AsWKB(geom) from {tab('infra')} where class='parking' and ST_Area(geom)>0")
    L['parking'] = list(G)
    return {k: list(shapely.make_valid(v)) for k, v in L.items()}


def islet(sd, X, Y):
    """Around the arch the water is measured from its rocks, made by arco.py: the map has them as one flat island."""
    d = np.load(WORK / 'arco.npz')
    x0, y0, x1, y1 = -3400, 15240, -3000, 15640
    k = np.hypot(X - (x0 + x1) / 2, Y - (y0 + y1) / 2) < 150
    if not k.any():
        return sd
    b = np.zeros((400, 400), bool)
    p = d['P'][np.abs(d['P'][:, 2]) < 0.7]
    b[(y1 - p[:, 1]).astype(int), (p[:, 0] - x0).astype(int)] = True
    b = nd.binary_fill_holes(nd.binary_closing(b, iterations=2))
    e = nd.distance_transform_edt(b) - nd.distance_transform_edt(~b)
    o = sd.copy()
    o[k] = sample(e.astype('f4'), (x0, y0, x1, y1), 1, X[k], Y[k])
    return o


def bare():
    t0 = time.time()
    P = layers()
    _, B = read(f"select ST_AsWKB(geom) from {tab('b')}")
    B = list(shapely.buffer(shapely.make_valid(B), 1.4))
    c = np.load(WORK / 'c_city.npy').astype('f4')
    pan = np.load(WORK / 'pan.npy').astype('f4')
    X, Y = cells(CITY, 2)
    sd = islet(sample(np.load(WORK / 'sd_city.npy'), CITY, 4, X, Y), X, Y)
    b = cover(B, CITY, 2, 1)
    town = step(0.05, 0.2, nd.gaussian_filter(b.astype('f4'), 14))
    l = c.mean(0)
    roof = (l > 0.42) & (town > 0.2)
    ok = (b < 0.5) & ~nd.binary_dilation(roof) & (sd > 3)
    a = fill(c, ok, ((2, 1.0), (6, 0.03), (20, 5e-4), (70, 1e-6)))
    m = np.stack([nd.uniform_filter(v, 13) for v in a])
    l, lm = a.mean(0), m.mean(0)
    # shadows and cars left behind
    a *= 1 + town * (l.clip(lm * 0.78, lm * 1.25) / l.clip(0.004) - 1)
    # the shade of the cliff is not on the ground: the page makes its own
    from cliff import Wall

    i, _, w = Wall()(X[::2, ::2], Y[::2, ::2])
    i, w = (np.kron(v, np.ones((2, 2), 'f4')) for v in (i, w))
    band = (w > 0.01) & (i < 9) & (i > -70) & (sd > 2)
    dark = band & ((l < 0.72 * np.median(l[band & (i < -8)])) | (i > -8))
    a = fill(a, ~nd.binary_dilation(dark, iterations=2), ((2, 1.0), (6, 0.03), (20, 5e-4), (70, 1e-6)))
    for n, (col, q) in PAINT.items():
        if n in P:
            m = cover(P[n], CITY, 2, 2) * q
            l = a.mean(0) / np.mean(col)
            a = a * (1 - m) + np.array(col)[:, None, None] * l.clip(0.7, 1.4) * m
    # blue on the ground is a few roofs and containers seen by the 10 m of the other image
    a[2] = np.minimum(a[2], 0.93 * (a[0] + a[1]) / 2)
    foam = step(90, 400, pan) * step(6, -1, sd) * step(-1100, -500, sd)
    m = step(1, -1, sd)
    a = a * (1 - m) + sea(a, foam, sd) * m
    np.save(WORK / 'g_city.npy', a.astype('f2'))
    print('city', a.shape, round(time.time() - t0), 's', flush=True)


def mid():
    c = np.load(WORK / 'c_mid.npy')[:3].astype('f4')
    X, Y = cells(MID, 10)
    sd = sample(np.load(WORK / 'sd_mid.npy'), MID, 16, X, Y)
    a = fill(c, sd > 12, ((1.0, 1.0), (3, 0.02), (12, 1e-4)))
    foam = step(0.09, 0.30, c.mean(0)) * step(12, -5, sd) * step(-900, -400, sd)
    m = step(5, -5, sd)
    a = a * (1 - m) + sea(a, foam, sd) * m
    np.save(WORK / 'g_mid.npy', a.astype('f2'))
    print('mid', a.shape, np.median(a[:, sd > 100], 1).round(3))


if __name__ == '__main__':
    for k in sys.argv[1:] or ('sharp', 'bare', 'mid'):
        globals()[k]()
