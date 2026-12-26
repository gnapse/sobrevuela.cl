"""Writes data/web: heights, and images as AVIF."""

import os, sys, numpy as np
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
from scipy import ndimage as nd
from grid import *
from stack import BOX
import pack

A = (-9000, -6496, 7008, 8504)  # the salt range
F = 120000


def avif(n, im, q):
    im.save(WEB / (n + '.avif'), quality=q, speed=int(os.environ.get('SPEED', 6)), subsampling='4:2:0')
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
    spot = np.load(WORK / 'spot.npy')  # already at the corners
    near = np.load(WORK / 'near.npy')  # 4 m over A
    mid = np.load(WORK / 'mid10.npy')
    far = np.load(WORK / 'far_z.npy')
    for sfx, s in (('', 6), ('-m', 12)):
        G = {}
        P = []
        q = spot if s == 6 else spot[::2, ::2]
        G['spot'] = dict(
            x0=SPOT[0], z0=SPOT[1], step=FINE * s / 6, rows=q.shape[0], cols=q.shape[1], unit=0.02, base=2500
        )
        P.append(pack.grid(q - 2500, 0.02))
        for k, z, x0, y1, r, box, st, u in (
            ('near', near, A[0], A[3], 4, A, s, 0.1),
            ('mid', mid, BOX[0], BOX[3], 10, BOX, 30 if s == 6 else 40, 0.2),
            ('far', far, -F, F, 200, (-F + 200, -F + 200, F - 200, F - 200), 400, 1),
        ):
            q = points(z, x0, y1, r, box, st)
            G[k] = dict(x0=box[0], z0=-box[3], step=st, rows=q.shape[0], cols=q.shape[1], unit=u)
            P.append(pack.grid(q, u))
        pack.write(f'terrain{sfx}.bin', G, P)


def images():
    sp = img(np.load(WORK / 'spot_c.npy'))  # 1 m, see valley.py
    im = img(np.load(WORK / 'mid_c.npy'))  # 10 m over BOX
    nn = img(np.load(WORK / 'near_c.npy'))  # 2 m over A
    f = np.load(WORK / 'far_c.npy') / 10000
    # the mosaic lacks the green of the brightest salt
    bad = nd.binary_dilation((f[1] < 0.8 * np.minimum(f[0], f[2])) & (f[0] > 0.12), iterations=2)
    f[1] = np.where(bad, (f[0] + f[2]) / 2, f[1])
    f = np.where((f.max(0) <= 0)[None], np.array([0.45, 0.4, 0.36])[:, None, None], f)
    half = lambda i: i.resize((i.width // 2, i.height // 2), Image.LANCZOS)
    j = [
        ('spot', sp, 78),
        ('spot-m', half(sp), 78),
        ('near', nn, 78),
        ('near-m', half(nn), 78),
        ('mid', im, 80),
        ('mid-m', half(im), 80),
        ('far', img(f), 78),
    ]
    with ThreadPoolExecutor(4) as e:
        list(e.map(lambda a: avif(*a), j))


if __name__ == '__main__':
    WEB.mkdir(exist_ok=True, parents=True)
    if 'images' not in sys.argv[1:]:
        terrain()
    if 'terrain' not in sys.argv[1:]:
        images()
    pack.manifest()
