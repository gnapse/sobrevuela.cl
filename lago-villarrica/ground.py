"""Ground colour without houses, because the page draws its own: data/work/g_villa.npy and g_pucon.npy, 2.5 m, and g_mid.npy, 10 m. Reflectance: red, green, blue.

The 5 m image is filled where there are houses and at the shore. Lawns, pitches, car parks and beaches (black sand of the volcano) of OpenStreetMap give it sharp edges. The light of that morning is taken off the slopes, so that the page can light them again. The water has the colour of the image, very smooth.
"""

import sys, time
import numpy as np
from scipy import ndimage as nd
from shapes import *

SUN = 68.1, 59.2  # azimuth and height of the sun in the image of stack.py: see properties in data/raw/s2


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
    sand=((0.066, 0.061, 0.055), 0.85),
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


def water_colour(c, sd, r):
    """The image inside the water, smooth, without the light of the banks, the boats and the waves. A lake has one colour that changes slowly; a river, its own."""
    ok = sd < -max(40, 2 * r)
    q = fill(c, ok, ((12 / r, 1e-3), (60 / r, 1.0), (300 / r, 1e-3), (900 / r, 1e-6)))
    s = np.stack([nd.gaussian_filter(v, 160 / r) for v in q])
    # Wide water: far from a shore, or near a place that is
    k = step(0.02, 0.2, nd.gaussian_filter((sd < -90).astype('f4'), 120 / r))
    # as blue as from the shore: the image looks straight down, where the lake is almost black
    s = q * (1 - k) + (0.35 * s + 0.65 * np.array([0.010, 0.037, 0.046])[:, None, None]) * k
    return np.minimum(s, np.array([0.045, 0.058, 0.058])[:, None, None])


def lake(c, sd, box):
    """The water of a town: the lake as in the image of 10 m, so that no edge shows between the two."""
    m = np.load(WORK / 'c_mid.npy', mmap_mode='r')[:3]
    s = np.load(WORK / 'sd_mid.npy', mmap_mode='r')
    e = 400
    i0, j0 = (MID[3] - box[3]) // 10 - e, (box[0] - MID[0]) // 10 - e
    n = (box[2] - box[0]) // 10
    a = tuple(slice(max(0, v), v + n + 2 * e) for v in (i0, j0))
    w = water_colour(np.array(m[(slice(None), *a)], 'f4'), np.array(s[a]), 10)
    y, x = i0 + e - a[0].start, j0 + e - a[1].start
    w = w[:, y : y + n, x : x + n]
    return np.stack([nd.zoom(v, 4, order=1, grid_mode=True, mode='nearest') for v in w])


def even(c, nir, z, r):
    """Takes the light of that morning off the slopes."""
    z = nd.gaussian_filter(z, 15 / r)
    gy, gx = np.gradient(z, r)
    a, e = np.radians(SUN)
    s = np.sin(a) * np.cos(e), np.cos(a) * np.cos(e), np.sin(e)
    # rows go south, so the slope to the north is +gy
    i = (-gx * s[0] + gy * s[1] + s[2]) / np.sqrt(1 + gx * gx + gy * gy)
    k = ((s[2] + 0.12) / (i.clip(0.08) + 0.12)) ** 0.75
    c = c * k.clip(0.7, 1.6)
    # Woods in deep shadow have only the blue light of the sky: they get the colour of the woods in the sun
    l = c.mean(0)
    v = step(0.35, 0.6, (nir - c[0]) / (nir + c[0] + 1e-3)) * step(1700, 1400, z)
    m = (v > 0.9) & (k < 1.05)
    t = np.median(c[:, m][:, ::97], 1)
    print('woods in the sun', t.round(3))
    v = v * step(1.12, 1.35, k)
    return c * (1 - v) + (t / t.mean())[:, None, None] * np.clip(l, t.mean() * 0.75, t.mean() * 1.25) * v


def main():
    t0 = time.time()
    only = sys.argv[1:]
    P = layers()
    _, B = read(f"select ST_AsWKB(geom) from {tab('b')}")
    B = list(shapely.buffer(shapely.make_valid(B), 1.0))
    for k, box in TOWNS.items():
        if only and k not in only:
            continue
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
        a[1] = np.minimum(a[1], (a[0] + a[2]) * 0.95)
        a = big(a)
        for n, (col, q) in PAINT.items():
            if n in P:
                m = cover(P[n], box, 2.5, 3) * q
                l = a.mean(0) / np.mean(col)
                a = a * (1 - m) + np.array(col)[:, None, None] * l.clip(0.75, 1.3) * m
        w = lake(big(c[:3]), sd, box)
        m = step(0.8, -0.8, sd)
        a = a * (1 - m) + w * m
        np.save(WORK / f'g_{k}.npy', a.astype('f2'))
        print(k, a.shape, 'filled', (~ok & (s5 > 4)).mean().round(3), round(time.time() - t0), 's', flush=True)
    if only and 'mid' not in only:
        return
    c = np.load(WORK / 'c_mid.npy').astype('f4')
    sd = np.load(WORK / 'sd_mid.npy')
    from terrain import cop

    a = even(c[:3], c[3], cop(MID, 10), 10)
    a = fill(a, sd > 6, ((1.0, 1.0), (3, 0.02), (12, 1e-4)))
    # narrow water, such as rivers with foam, keeps the image
    w = water_colour(c[:3], sd, 10)
    m = step(4, -4, sd)
    a = a * (1 - m) + w * m
    np.save(WORK / 'g_mid.npy', a.astype('f2'))
    print('mid', round(time.time() - t0), 's')


if __name__ == '__main__':
    main()
