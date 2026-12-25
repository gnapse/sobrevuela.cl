"""Writes data/web: heights, and images as AVIF."""

import os, sys, numpy as np
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
from scipy import ndimage as nd
from grid import *
from stack import BOX
import pack

A = (-9996, -4998, 4998, 8004)  # the massif
F = 120000


def avif(n, im, q):
    im.save(WEB / (n + '.avif'), quality=q, speed=int(os.environ.get('SPEED', 5)), subsampling='4:2:0')
    print(n, im.size, round((WEB / (n + '.avif')).stat().st_size / 1e6, 2), 'MB', flush=True)


def points(z, x0, y1, r, box, s):
    """Heights at the corners of a grid of step s, from cells of size r."""
    x = np.arange(box[0], box[2] + 1, s)
    y = np.arange(box[3], box[1] - 1, -s)
    m = nd.gaussian_filter(z, s / r * 0.35) if s > r * 1.5 else z
    return nd.map_coordinates(
        m, np.meshgrid((y1 - y) / r - 0.5, (x - x0) / r - 0.5, indexing='ij'), order=1, mode='nearest'
    )


def srgb(c):
    c = np.clip(c, 0, 1)
    return np.where(c < 0.0031308, c * 12.92, 1.055 * c ** (1 / 2.4) - 0.055)


def img(c):
    return Image.fromarray((srgb(c) * 255 + 0.5).astype('u1').transpose(1, 2, 0))


def terrain():
    near = np.load(WORK / 'near.npy')
    mid = np.load(WORK / 'mid10.npy')
    far = np.load(WORK / 'far_z.npy')
    for sfx, s in (('', 6), ('-m', 12)):
        G = {}
        P = []
        for k, z, x0, y1, r, box, st, u in (
            ('near', near, A[0], A[3], 6, A, s, 0.1),
            ('mid', mid, BOX[0], BOX[3], 10, BOX, 30 if s == 6 else 40, 0.2),
            ('far', far, -F, F, 200, (-F + 200, -F + 200, F - 200, F - 200), 400, 1),
        ):
            q = points(z, x0, y1, r, box, st)
            G[k] = dict(x0=box[0], z0=-box[3], step=st, rows=q.shape[0], cols=q.shape[1], unit=u)
            P.append(pack.grid(q, u))
        pack.write(f'terrain{sfx}.bin', G, P)


def images():
    c = np.load(WORK / 'mid_c.npy')  # 10 m over BOX
    n = np.load(WORK / 'near_c.npy')  # 4 m over A, made by paint.py
    f = np.load(WORK / 'far_c.npy') / 10000
    f = np.where((f.max(0) <= 0)[None], np.array([0.85, 0.88, 0.92])[:, None, None], f)
    m = np.load(WORK / 'masks.npy')
    nm = np.load(WORK / 'nmasks.npy')
    g = np.load(WORK / 'geo.npy')
    im, nn = img(c), img(n)
    half = lambda i: i.resize((i.width // 2, i.height // 2), Image.LANCZOS)
    j = [
        ('near', nn, 84),
        ('near-m', half(nn), 84),
        ('mid', im, 84),
        ('mid-m', half(im), 84),
        ('far', img(f * GAIN), 80),
    ]
    j += [
        ('midm', Image.fromarray(m.transpose(1, 2, 0)), 88),
        ('nearm', Image.fromarray(nm.transpose(1, 2, 0)), 88),
        ('geo', Image.fromarray(g.transpose(1, 2, 0)), 94),
    ]
    with ThreadPoolExecutor(8) as e:
        list(e.map(lambda a: avif(*a), j))


GAIN = np.array([1, 1, 1.0])[:, None, None]

if __name__ == '__main__':
    WEB.mkdir(exist_ok=True, parents=True)
    if 'images' not in sys.argv[1:]:
        terrain()
    if 'terrain' not in sys.argv[1:]:
        images()
    pack.manifest()
