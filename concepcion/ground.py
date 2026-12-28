"""Ground colour without houses, because the page draws its own: data/work/g_city.npy, 2.5 m, and g_mid.npy, 10 m. Reflectance: red, green, blue.

The 5 m image is filled where there are houses and at the shore. Lawns, pitches, car parks and beaches of OpenStreetMap give it sharp edges. The water has the colour of the image, smooth; the open sea has one colour, without the glint of the sun."""

import time
import numpy as np
from scipy import ndimage as nd
from shapes import *

SEA = np.array([0.0060, 0.0200, 0.0260])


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


def big(a):
    return np.stack([nd.zoom(v, 2, order=1, grid_mode=True, mode='nearest') for v in a])


# what the map says of the ground: class, colour, how much of it
LAWN = (0.052, 0.088, 0.030)
PAINT = dict(
    grass=(LAWN, 0.60),
    park=(LAWN, 0.35),
    pitch=((0.050, 0.100, 0.030), 0.65),
    golf=(LAWN, 0.5),
    garden=(LAWN, 0.4),
    flowerbed=((0.070, 0.075, 0.035), 0.5),
    playground=((0.20, 0.16, 0.11), 0.5),
    parking=((0.115, 0.112, 0.108), 0.75),
    pedestrian=((0.24, 0.23, 0.21), 0.7),
    sand=((0.24, 0.21, 0.165), 0.65),
)


def layers():
    use, G = read(f"select class,ST_AsWKB(geom) from {tab('use')} where ST_Area(geom)>0")
    L = {}
    for (c,), g in zip(use, G):
        c = dict(green='golf', fairway='golf', tee='golf').get(c, c)
        if c in PAINT:
            L.setdefault(c, []).append(g)
    r, G = read(f"select class,ST_AsWKB(geom) from {tab('infra')} where class='parking' and ST_Area(geom)>0")
    L['parking'] = list(G)
    r, G = read(f"select class,ST_AsWKB(geom) from {tab('land')} where class in ('beach','sand') and ST_Area(geom)>0")
    L['sand'] = list(G)
    return {k: list(shapely.make_valid(v)) for k, v in L.items()}


def decks():
    """Bridges and piers: they are not water."""
    _, g = read(f"select class,ST_AsWKB(geom) from {tab('infra')} where class in ('bridge','pier')")
    return list(shapely.buffer(g, 18))


def water_colour(c, sd, r, X, Y, box):
    """The image inside the water. The Biobío keeps its channels and its sand under the water, only a little smooth. The sea loses its waves: they stand still in the image."""
    ok = (sd < -1.5 * r) & (cover(decks(), box, r) < 0.5)
    q = fill(c, ok, ((12 / r, 1.0), (60 / r, 0.01), (300 / r, 1e-4), (900 / r, 1e-6)))
    fine = np.stack([nd.gaussian_filter(v, 6 / r) for v in q])
    k = nd.gaussian_filter(sample(np.load(WORK / 'salt.npy'), MID, 20, X, Y), 120 / r)
    if k.max() > 0:
        n = max(1, round(20 / r))
        h, w = (v // n * n for v in q.shape[1:])
        d = q[:, :h, :w].reshape(3, h // n, n, w // n, n).mean((2, 4))
        z = np.stack([nd.gaussian_filter(v, 320 / (r * n)) for v in d])
        z = np.stack([nd.zoom(v, (q.shape[1] / v.shape[0], q.shape[2] / v.shape[1]), order=1, grid_mode=True, mode='nearest') for v in z])
        # far from the coast one colour: the image has clouds and the shine of the sun there. Near it, that of the river that comes out
        far = step(1200, 5200, -sample(np.load(WORK / 'sd_mid.npy'), MID, 10, X, Y))
        z = np.minimum(z, np.array([0.030, 0.040, 0.040])[:, None, None])
        # never violet nor black: that is the haze and the shine of the image
        g = z[1].clip(0.0185)
        z = np.stack([np.minimum(z[0], 0.30 * g + 0.35 * (g - 0.0185)), g, z[2].clip(1.0 * g, 1.3 * g)])
        z = z * (1 - far) + SEA[:, None, None] * far
        fine = fine * (1 - k) + z * k
    return np.minimum(fine, np.array([0.105, 0.100, 0.085])[:, None, None])


def salt():
    """1 in the sea and the bays, 0 in the rivers and the lakes, on the grid of 20 m of MID."""
    r, g = read(f"select class,ST_AsWKB(geom) from {tab('water')} where class='ocean' and ST_Area(geom)>0")
    np.save(WORK / 'salt.npy', cover(list(shapely.make_valid(g)), MID, 20, 2))


def main():
    t0 = time.time()
    salt()
    P = layers()
    _, B = read(f"select ST_AsWKB(geom) from {tab('b')}")
    B = list(shapely.buffer(shapely.make_valid(B), 1.0))
    for k, box in dict(city=CITY).items():
        c = np.load(WORK / f'c_{k}.npy').astype('f4')
        sd = np.load(WORK / f'sd_{k}.npy')
        s5 = sd.reshape(sd.shape[0] // 2, 2, -1, 2).mean((1, 3))
        b = cover(B, box, 5, 3)
        ndvi = (c[3] - c[0]) / (c[3] + c[0] + 1e-3)
        roof = (c[:3].mean(0) > 0.17) & (ndvi < 0.35)
        ok = (b < 0.16) & (s5 > 4) & ~roof
        a = fill(c[:3], ok)
        # shadows and cars left behind
        m = np.stack([nd.gaussian_filter(v, 5) for v in a])
        l, lm = a.mean(0), m.mean(0)
        town = step(0.02, 0.15, nd.gaussian_filter(b, 6))
        a *= 1 + town * (l.clip(lm * 0.6, lm * 1.4) / l.clip(0.004) - 1)
        a = big(a)
        for n, (col, q) in PAINT.items():
            if n in P:
                m = cover(P[n], box, 2.5, 3) * q
                l = a.mean(0) / np.mean(col)
                a = a * (1 - m) + np.array(col)[:, None, None] * l.clip(0.75, 1.3) * m
        w = water_colour(big(c[:3]), sd, 2.5, *cells(box, 2.5), box)
        m = step(0.8, -0.8, sd)
        a = a * (1 - m) + w * m
        np.save(WORK / f'g_{k}.npy', a.astype('f2'))
        print(k, a.shape, 'filled', (~ok & (s5 > 4)).mean().round(3), round(time.time() - t0), 's', flush=True)
    c = np.load(WORK / 'c_mid.npy').astype('f4')
    sd = np.load(WORK / 'sd_mid.npy')
    a = fill(c[:3], sd > 6, ((1.0, 1.0), (3, 0.02), (12, 1e-4)))
    m = step(4, -4, sd)
    a = a * (1 - m) + water_colour(c[:3], sd, 10, *cells(MID, 10), MID) * m
    np.save(WORK / 'g_mid.npy', a.astype('f2'))
    print('mid', round(time.time() - t0), 's')


if __name__ == '__main__':
    main()
