"""Writes data/web: heights, and images as AVIF. The fourth channel of the images is the water.

export.py [terrain] [images]: only those."""

import os, sys, numpy as np
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
from scipy import ndimage as nd
from grid import *
from heights import dem
import pack

DEEP = np.array([0.006, 0.021, 0.032])  # the open sea, from the clear parts of the images


def avif(n, im, q):
    im.save(WEB / (n + '.avif'), quality=q, speed=int(os.environ.get('SPEED', 8)), subsampling='4:2:0')
    print(n, im.size, round((WEB / (n + '.avif')).stat().st_size / 1e6, 2), 'MB', flush=True)


def smooth(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def grow(b, n):
    return b[0] - n, b[1] - n, b[2] + n, b[3] + n


def water(name, box, r):
    """0 to 1. The water of Copernicus is of 2011 to 2015: since then the glaciers went back, so the image decides near sea level."""
    f = WORK / f'w_{name}.npy'
    src = WORK / f'c_{name}.npy'
    if f.exists() and f.stat().st_mtime > src.stat().st_mtime:
        return np.load(f)
    c = np.load(src).astype('f4')
    w = dem('wbm', *box, r)
    z = dem('cop', *box, r)
    dark = (c[3] < 0.10) & (c[1] > c[3] * 0.9) & (c[0] < 0.25)
    # the coast and the lakes of Copernicus have steps of 30 m: within two of them, the image decides
    e = nd.distance_transform_edt(w > 0) * r
    o = nd.distance_transform_edt(w == 0) * r
    old = (e > 60) | ((o < 45) & (dark | (c[3] < 0.07)))
    new = dark & (z < 90) & (w == 0)
    new = nd.binary_opening(new, iterations=max(1, round(30 / r)))
    # only what touches the water that was there
    l, n = nd.label(new | old)
    ok = np.zeros(n + 1, bool)
    ok[np.unique(l[w > 0])] = True
    ok[0] = False
    m = old | (new & ok[l])
    # each new point takes the kind of the nearest old water: sea or lake
    k = nd.distance_transform_edt(w == 0, return_distances=False, return_indices=True)
    w = np.where(m & (w == 0), w[tuple(k)], w)
    out = np.where(m, np.where((w == 1) | (z < 5), 1, 2), 0).astype('u1')
    np.save(f, out)
    return out


def srgb(c):
    c = np.clip(c, 0, 1)
    return np.where(c < 0.0031308, c * 12.92, 1.055 * c ** (1 / 2.4) - 0.055)


def colour(name, box, r):
    c = np.load(WORK / f'c_{name}.npy').astype('f4')
    w = water(name, box, r)
    clear = np.load(WORK / f's_{name}.npy').astype('f4')
    if clear.min() < 0.98:
        # clouds in the three days: the yearly mosaic of the horizon, soft but clean
        f = np.load(WORK / 'far_c.npy') / 10000
        y = (FAR[3] - (box[3] - (np.arange(c.shape[1]) + 0.5) * r)) / 200 - 0.5
        x = ((box[0] + (np.arange(c.shape[2]) + 0.5) * r) - FAR[0]) / 200 - 0.5
        i, j = np.nonzero(clear < 0.98)
        v = np.stack([nd.map_coordinates(f[b], [y[i], x[j]], order=1, mode='nearest') for b in range(3)])
        # where the mosaic has snow, or nothing, the «cloud» of the day is snow too: it stays
        good = (f.mean(0) > 0.004) & (f.mean(0) < 0.25)
        good = nd.gaussian_filter(nd.binary_erosion(good, iterations=3).astype('f4'), 1)
        k = (1 - clear[i, j]) * nd.map_coordinates(good, [y[i], x[j]], order=1, mode='nearest')
        # and where no day has an image at all, the mosaic is all there is
        k = np.maximum(k, (clear[i, j] < 1e-4) * (v.mean(0) > 0.004))
        c[:3, i, j] = c[:3, i, j] * (1 - k) + v * k
    # in the east the water is shallow and full of sediment, with wide flats at low tide: there the image is right, and stays
    east = smooth(40000, 70000, box[0] + np.arange(c.shape[2]) * r)[None]
    # clear water is black in the infrared: what shines there is haze or glint, not ice or foam
    g = np.clip(c[3] - 0.012, 0, None) * (1 - smooth(0.09, 0.16, c[3])) * nd.binary_erosion(w > 0) * (1 - east)
    c = np.maximum(c[:3] - 0.9 * g, np.minimum(c[:3], DEEP[:, None, None] * 0.8))
    # snow is brighter than white in the images: a soft end keeps its shapes
    c = np.where(c > 0.55, 0.55 + 0.37 * (1 - np.exp(-(c - 0.55) / 0.42)), np.maximum(c, 0.002))
    sea = w == 1
    s = max(1, round(100 / r))
    d = nd.distance_transform_edt(sea[::s, ::s]) * r * s  # to the coast
    d = nd.zoom(d, np.array(sea.shape) / d.shape, order=1)
    # far from the coast the images show clouds, waves and the edges between days: one colour
    haze = smooth(0.035, 0.07, c[0]) * smooth(300, 1500, d) * (1 - east)
    k = np.where(
        sea,
        np.maximum(np.maximum(smooth(2500 + 12000 * east, 9000 + 16000 * east, d), haze), (1 - clear) * (1 - east)),
        0,
    )
    # the sun of October is low and the water by the coast almost black: no darker than the open sea
    c = np.where(sea, np.maximum(c, DEEP[:, None, None]), c)
    c = c + k * (DEEP[:, None, None] - c)
    a = (srgb(c) * 255 + 0.5).astype('u1').transpose(1, 2, 0)
    m = nd.gaussian_filter((w > 0).astype('f4'), 0.6)
    return Image.fromarray(np.dstack([a, 255 - (m * 127).astype('u1')]))


def horizon():
    f = np.load(WORK / 'far_c.npy') / 10000
    z = np.load(WORK / 'far_z.npy')
    sea = nd.gaussian_filter((z < 0.5).astype('f4'), 0.7)
    f = np.where(f > 0.5, 0.5 + 0.42 * (1 - np.exp(-(f - 0.5) / 0.4)), f)
    f = f * (1 - sea) + DEEP[:, None, None] * sea
    a = (srgb(f) * 255 + 0.5).astype('u1').transpose(1, 2, 0)
    return Image.fromarray(np.dstack([a, 255 - (sea * 127).astype('u1')]))


def points(z, box0, r, box, s):
    """Heights at the corners of a grid of step s over box, from cells of size r over box0."""
    x = np.arange(box[0], box[2] + 1, s)
    y = np.arange(box[3], box[1] - 1, -s)
    m = nd.gaussian_filter(z, s / r * 0.35) if s > r * 1.5 else z
    return nd.map_coordinates(
        m, np.meshgrid((box0[3] - y) / r - 0.5, (x - box0[0]) / r - 0.5, indexing='ij'), order=1, mode='nearest'
    )


def relief(name, box, r=30):
    """Heights with the water flat, also where there was ice when Copernicus was made."""
    b = grow(box, 10 * r)
    z = dem('cop', *b, r)
    q = JOB[name][1]
    w = water(name, box, q)
    y = (np.arange(z.shape[0]) - 10 + 0.5) * r / q - 0.5
    x = (np.arange(z.shape[1]) - 10 + 0.5) * r / q - 0.5
    sea = nd.map_coordinates((w == 1).astype('f4'), np.meshgrid(y, x, indexing='ij'), order=1, mode='nearest')
    return np.where(sea > 0.5, 0, np.maximum(z, 0) + 1.5 * (sea <= 0.5)), b, r


def terrain():
    R = {k: relief(k, b, 40 if k == 'mid' else 25) for k, (b, _) in JOB.items()}
    far = (np.load(WORK / 'far_z.npy'), FAR, 200)
    for sfx, m in (('', 1), ('-m', 2)):
        G, P = {}, []
        for k, a, box, st, u in (
            *((k, R[k], NEAR[k], 50 * m, 0.5) for k in NEAR),
            ('mid', R['mid'], MID, 150 * m, 1),
            ('far', far, FAR, 1000, 2),
        ):
            q = points(*a, box, st)
            G[k] = dict(x0=box[0], z0=-box[3], step=st, rows=q.shape[0], cols=q.shape[1], unit=u, base=0)
            P.append(pack.grid(q, u))
        pack.write(f'terrain{sfx}.bin', G, P)


def images(only):
    def one(k):
        im = horizon() if k == 'far' else colour(k, *JOB[k])
        avif(k, im, 74)
        avif(k + '-m', im.resize((im.width // 2, im.height // 2), Image.LANCZOS), 74)

    with ThreadPoolExecutor(3) as e:
        list(e.map(one, only))


if __name__ == '__main__':
    WEB.mkdir(exist_ok=True, parents=True)
    a = sys.argv[1:] or ['terrain', 'images']
    if 'images' in a:
        images([*JOB, 'far'])
    for k in a:
        if k in JOB or k == 'far':
            images([k])
    if 'terrain' in a:
        terrain()
    pack.manifest()
