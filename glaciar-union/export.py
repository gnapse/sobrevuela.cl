"""Writes data/web: heights, and images as AVIF.

export.py [terrain] [images] [camps]: only those."""

import json, os, sys, numpy as np
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
from scipy import ndimage as nd
from grid import *
from stack import grow
import pack

GROW = dict(near=(30, 3), mid=(100, 10), far=(400, 100))  # margin and cell of the raw heights
BOX = dict(near=NEAR, mid=MID, far=FAR)


def avif(n, im, q):
    im.save(
        WEB / (n + '.avif'),
        quality=q,
        speed=int(os.environ.get('SPEED', 6)),
        subsampling='4:4:4' if n.startswith('near') else '4:2:0',
    )
    print(n, im.size, round((WEB / (n + '.avif')).stat().st_size / 1e6, 2), 'MB', flush=True)


def points(k, s):
    """Heights at the corners of a grid of step s."""
    m, r = GROW[k]
    z = np.load(RAW / f'{k}_z.npy')
    if np.isnan(z).any():
        z = np.where(np.isnan(z), nd.maximum_filter(np.nan_to_num(z), 5), z)
    b, o = BOX[k], grow(BOX[k], m)
    x, y = np.arange(b[0], b[2] + 1, s), np.arange(b[3], b[1] - 1, -s)
    z = nd.gaussian_filter(z, s / r * 0.35) if s > r * 1.5 else z
    return nd.map_coordinates(
        z, np.meshgrid((o[3] - y) / r - 0.5, (x - o[0]) / r - 0.5, indexing='ij'), order=1, mode='nearest'
    )


def terrain():
    for sfx, m in (('', 1), ('-m', 2)):
        G, P = {}, []
        for k, s, u in (('near', 6, 0.03), ('mid', 40, 0.1), ('far', 200, 0.5)):
            s = s * m if k != 'far' else 400 if m > 1 else s
            q = points(k, s)
            G[k] = dict(x0=BOX[k][0], z0=-BOX[k][3], step=s, rows=q.shape[0], cols=q.shape[1], unit=u, base=0)
            P.append(pack.grid(q, u))
        pack.write(f'terrain{sfx}.bin', G, P)


def img(c):
    c = np.clip(c, 0, 1)
    c = np.where(c < 0.0031308, c * 12.92, 1.055 * c ** (1 / 2.4) - 0.055)
    return Image.fromarray((c * 255 + 0.5).astype('u1').transpose(1, 2, 0))


def detail(c, k, r, day='20250125', gain=2.2):
    """The average of the days loses the tracks and the waves of the snow. They come back from one clear day with a low sun, with more contrast, only where there is snow or ice."""
    q = np.load(RAW / f's2_{day}_{k}.npy')[1].astype('f4') / 1e4
    s = 400 / r
    m = nd.gaussian_filter((c[1] > 0.6).astype('f4'), 30 / r) ** 4
    d = np.log(np.maximum(q, 0.05))
    n = nd.gaussian_filter(m, s) + 1e-3
    d = np.clip((d - nd.gaussian_filter(d * m, s) / n) * gain, -0.22, 0.10)
    return c * np.exp(d * m)


def images():
    j = []
    for k, q in (('near', 95), ('mid', 82), ('far', 80)):
        c = np.load(WORK / f'{k}_c.npy')
        c = c if k == 'far' else detail(c, k, 10 if k == 'near' else 20)
        if k == 'near':  # twice the pixels, on a smooth curve: close up, the squares of 10 m would show
            c = np.stack([nd.zoom(b, 2, order=3, grid_mode=True, mode='nearest') for b in c])
        i = img(c)
        j += [(k, i, q), (k + '-m', i.resize((i.width // 2, i.height // 2), Image.LANCZOS), q)]
    with ThreadPoolExecutor(4) as e:
        list(e.map(lambda a: avif(*a), j))


def camps(day='20261222'):
    """Where something dark stands on the snow in the image of that day: x, z, length, width, direction and how red it is, for the station and the camp next to it."""
    q = np.load(RAW / f's2_{day}_near.npy')[:3].astype('f4')
    out = {}
    for k, b in dict(station=(3850, 120, 4150, 420), camp=(4700, 950, 5750, 1520)).items():
        y0, x0 = (NEAR[3] - b[3]) // 10, (b[0] - NEAR[0]) // 10
        a = q[:, y0 : (NEAR[3] - b[1]) // 10, x0 : (b[2] - NEAR[0]) // 10]
        a = np.stack([nd.zoom(i / np.median(i), 4, order=3) for i in a])  # cells of 2.5 m
        d = 1 - a[1]
        peak = (d == nd.maximum_filter(d, 7)) & (d > 0.13)
        L = []
        for i, j in zip(*np.nonzero(peak)):
            w = d[max(0, i - 6) : i + 7, max(0, j - 6) : j + 7].clip(0)
            y, x = np.mgrid[: w.shape[0], : w.shape[1]]
            y, x = y - (w * y).sum() / w.sum(), x - (w * x).sum() / w.sum()
            cv = np.array([[(w * x * x).sum(), (w * x * y).sum()], [(w * x * y).sum(), (w * y * y).sum()]]) / w.sum()
            e, v = np.linalg.eigh(cv)
            t = np.arctan2(v[1, 1], v[0, 1])
            r = float((a[0, i, j] - a[2, i, j]))
            L.append(
                [
                    float(round(v, 2))
                    for v in (b[0] + (j + 0.5) * 2.5, -b[3] + (i + 0.5) * 2.5, d[i, j], np.sqrt(e[1] / e[0]), t, r)
                ]
            )
        out[k] = L
        print(k, len(L), L if k == 'station' else '')
    (WEB / 'camps.json').write_text(json.dumps(out, separators=(',', ':')))


if __name__ == '__main__':
    WEB.mkdir(exist_ok=True, parents=True)
    ALL = dict(terrain=terrain, images=images, camps=camps)
    for k in sys.argv[1:] or ALL:
        ALL[k]()
    pack.manifest()
