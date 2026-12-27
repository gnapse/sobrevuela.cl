"""Writes data/web: heights, and images as AVIF. The fourth channel of the images is the water.

export.py [terrain] [images] [NAME]: only those."""

import json, os, sys, numpy as np
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
from scipy import ndimage as nd
from grid import *
from terrain import cells, sample, BOX, STEP
import pack

DEEP = np.array([0.010, 0.032, 0.048])
LAKE = np.array([0.018, 0.070, 0.078])
PIX = dict(
    mid=10, costa=4, rubin=0.5, gemini=0.5, cumbre=0.5, faro=0.5, cruz=0.5, cupulas=0.5
)  # metres of each dot of the images; 2 in the others


def avif(n, im, q):
    im.save(WEB / (n + '.avif'), quality=q, speed=int(os.environ.get('SPEED', 7)), subsampling='4:2:0')
    print(n, im.size, round((WEB / (n + '.avif')).stat().st_size / 1e6, 2), 'MB', flush=True)


def smooth(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def srgb(c):
    c = np.clip(c, 0, 1)
    return np.where(c < 0.0031308, c * 12.92, 1.055 * c ** (1 / 2.4) - 0.055)


def picture(k):
    """Image and water of a box."""
    box, r = BOX[k], PIX.get(k, 2)
    c = np.load(WORK / f'c_{k}.npy').astype('f4')
    if k == 'costa':
        c = c.reshape(4, c.shape[1] // 2, 2, c.shape[2] // 2, 2).mean((2, 4))
    H, W = c.shape[1:]
    X, Y = np.meshgrid(box[0] + (np.arange(W) + 0.5) * r, box[3] - (np.arange(H) + 0.5) * r)
    w = np.load(WORK / 'w_mid.npy')
    sea, lake = ((sample(nd.gaussian_filter((w == i).astype('f4'), 0.8), MID, 10, X, Y)) for i in (1, 2))
    full, c = c, c[:3]
    if k == 'puclaro':
        # the water was lower on the day of the fine image: the lake takes the colour of the other one, and so does the dry shore
        s = np.load(WORK / 'c_mid.npy')[:3].astype('f4')
        s = np.stack([sample(v, MID, 10, X, Y) for v in s])
        m = smooth(0.35, 0.65, lake)
        c = c * (1 - m) + s * m
    if k in ('vicuna', 'pisco', 'mamalluca'):
        # Leaves came out too dark in the fine image: fields and trees that are green in both take the light of the other one
        s = np.load(WORK / 'c_mid.npy')
        y, x = (MID[3] - box[3]) // 10, (box[0] - MID[0]) // 10
        s = s[:, y : y + H // 5, x : x + W // 5].astype('f4')
        v = lambda a: smooth(0.45, 0.65, (a[3] - a[0]) / (a[3] + a[0] + 1e-3))
        f5 = full.reshape(4, H // 5, 5, W // 5, 5).mean((2, 4))
        m = nd.zoom(nd.gaussian_filter(v(s) * v(f5), 0.6), 5, order=1)
        l = nd.gaussian_filter(s[:3].mean(0), 1.2) / nd.gaussian_filter(f5[:3].mean(0), 1.2).clip(0.008)
        c = c * (1 + m * (nd.zoom(l, 5, order=1).clip(0.8, 2.6) - 1))
        # and are a little less blue
        c = c + m * (c * np.array([1.22, 1, 0.85])[:, None, None] - c)
    c = np.where(c > 0.5, 0.5 + 0.42 * (1 - np.exp(-(c - 0.5) / 0.42)), np.maximum(c, 0.004))
    # far from the coast the image has waves and the edges of its strips: one colour
    d = nd.distance_transform_edt(sea[::5, ::5] > 0.5) * r * 5
    d = nd.zoom(d, np.array(sea.shape) / d.shape, order=1)
    q = smooth(150, 1800, d)
    c = c + q * (DEEP[:, None, None] - c)
    q = smooth(0.5, 0.9, lake) * 0.45
    c = c + q * (LAKE[:, None, None] - c)
    a = (srgb(c) * 255 + 0.5).astype('u1').transpose(1, 2, 0)
    m = smooth(0.3, 0.7, np.maximum(sea, lake))
    return Image.fromarray(np.dstack([a, 255 - (m * 127).astype('u1')]))


def horizon():
    f = np.load(WORK / 'far_c.npy') / 10000
    z = np.repeat(np.repeat(np.load(WORK / 'far_z.npy'), 2, 0), 2, 1)
    sea = nd.gaussian_filter((z < 0.5).astype('f4'), 0.7)
    f = np.where(f > 0.5, 0.5 + 0.42 * (1 - np.exp(-(f - 0.5) / 0.4)), f)
    f = f * (1 - sea) + DEEP[:, None, None] * sea
    a = (srgb(f) * 255 + 0.5).astype('u1').transpose(1, 2, 0)
    return Image.fromarray(np.dstack([a, 255 - (sea * 127).astype('u1')]))


def terrain():
    for sfx, m in (('', 1), ('-m', 2)):
        G, P = {}, []
        for k, st, u in (
            *((n, 2.5, 0.1) for n in ('rubin', 'gemini', 'cumbre', 'faro', 'cruz', 'cupulas')),
            ('puclaro', 5, 0.1),
            ('pachon', 5, 0.1),
            ('tololo', 5, 0.1),
            ('vicuna', 20, 0.2),
            ('pisco', 20, 0.2),
            ('mamalluca', 20, 0.2),
            ('costa', 20, 0.1),
            ('mid', 30, 0.5),
            ('far', 400, 1),
        ):
            s = st * (1 if k == 'far' else m)
            if k == 'far':
                a, b, r, box = np.load(WORK / 'far_z.npy'), FAR, 200, FAR
            else:
                a, box = np.load(WORK / f'z_{k}.npy'), BOX[k]
                b, r = cells(k)[:2] if k in STEP else (BOX[k], 0.5)
            if s > r * 1.5:
                a = nd.gaussian_filter(a, s / r * 0.35)
            x, y = np.arange(box[0], box[2] + 1, s), np.arange(box[3], box[1] - 1, -s)
            q = sample(a, b, r, *np.meshgrid(x, y))
            G[k] = dict(x0=box[0], z0=-box[3], step=s, rows=q.shape[0], cols=q.shape[1], unit=u, base=0)
            P.append(pack.grid(q, u))
        pack.write(f'terrain{sfx}.bin', G, P)


def images(only):
    def one(k):
        im = horizon() if k == 'far' else picture(k)
        q = 76 if k in ('mid', 'far') else 80
        avif(k, im, q)
        avif(k + '-m', im.resize((im.width // 2, im.height // 2), Image.LANCZOS), q)

    with ThreadPoolExecutor(3) as e:
        list(e.map(one, only))


if __name__ == '__main__':
    WEB.mkdir(exist_ok=True, parents=True)
    a = sys.argv[1:] or ['terrain', 'images']
    if 'images' in a:
        images([*BOX, 'far'])
    if any(k in BOX or k == 'far' for k in a):
        images([k for k in a if k in BOX or k == 'far'])
    if 'terrain' in a:
        terrain()
    pack.manifest()
