"""Writes data/web: heights, and images as AVIF.

export.py [terrain] [images] [places]: only those."""

import json, os, sys, numpy as np
from concurrent.futures import ThreadPoolExecutor
from PIL import Image, ImageDraw
from scipy import ndimage as nd
from grid import *
from heights import dem
import pack


def avif(n, im, q):
    im.save(WEB / (n + '.avif'), quality=q, speed=int(os.environ.get('SPEED', 6)), subsampling='4:2:0')
    print(n, im.size, round((WEB / (n + '.avif')).stat().st_size / 1e6, 2), 'MB', flush=True)


def points(z, box0, r, box, s):
    """Heights at the corners of a grid of step s over box, from cells of size r over box0."""
    x = np.arange(box[0], box[2] + 1, s)
    y = np.arange(box[3], box[1] - 1, -s)
    m = nd.gaussian_filter(z, s / r * 0.35) if s > r * 1.5 else z
    return nd.map_coordinates(
        m, np.meshgrid((box0[3] - y) / r - 0.5, (x - box0[0]) / r - 0.5, indexing='ij'), order=1, mode='nearest'
    )


def srgb(c):
    c = np.clip(c, 0, 1)
    return np.where(c < 0.0031308, c * 12.92, 1.055 * c ** (1 / 2.4) - 0.055)


def img(c, box=None):
    """With a box, the fourth channel says where there is water: half instead of full, so that no program throws the colour away."""
    a = (srgb(c) * 255 + 0.5).astype('u1').transpose(1, 2, 0)
    if box is None:
        return Image.fromarray(a)
    return Image.fromarray(np.dstack([a, 255 - (water(box, *a.shape[:2]) * 0.5).astype('u1')]))


def water(box, h, w):
    """Lagoons of OpenStreetMap, 0 to 255."""
    m = Image.new('L', (w, h))
    d = ImageDraw.Draw(m)
    for e in json.loads((RAW / 'osm.json').read_text())['elements']:
        t = e.get('tags', {})
        if t.get('natural') != 'water' or t.get('intermittent') == 'yes' or t.get('water') in ('river', 'basin'):
            continue
        for g in [e] if e['type'] == 'way' else [k for k in e.get('members', []) if k.get('role') == 'outer']:
            g = g.get('geometry')
            if not g or len(g) < 4:
                continue
            x, y = utm([p['lon'] for p in g], [p['lat'] for p in g])
            if x.max() < box[0] or x.min() > box[2] or y.max() < box[1] or y.min() > box[3]:
                continue
            d.polygon(list(zip((x - box[0]) / (box[2] - box[0]) * w, (box[3] - y) / (box[3] - box[1]) * h)), fill=255)
    return nd.gaussian_filter(np.asarray(m, 'f4'), 1)


def terrain():
    near = np.load(WORK / 'near.npy')  # 4 m over SALT
    spot = np.load(WORK / 'spot.npy')  # already at the corners
    grow = lambda b, n: (b[0] - n, b[1] - n, b[2] + n, b[3] + n)
    cop = lambda b, r: (dem('cop', *grow(b, 10 * r), r), grow(b, 10 * r), r)
    far = (np.load(WORK / 'far_z.npy'), FAR, 200)
    mid = cop(MID, 20)
    away = {k: cop(b, 25) for k, b in AWAY.items()}
    for sfx, m in (('', 1), ('-m', 2)):
        G, P = {}, []

        def add(k, q, x0, z0, st, u, base=0):
            G[k] = dict(x0=x0, z0=z0, step=st, rows=q.shape[0], cols=q.shape[1], unit=u, base=base)
            P.append(pack.grid(q - base, u))

        add('spot', spot[::m, ::m], SPOT[0], SPOT[1], FINE * m, 0.02, 2500)
        for k, a, box, st, u in (
            ('near', (near, SALT, 4), SALT, 6 * m, 0.1),
            ('mid', mid, MID, 40 * m, 0.3),
            *((k, away[k], AWAY[k], 50 * m, 0.4) for k in AWAY),
            ('far', far, grow(FAR, -200), 400, 1),
        ):
            add(k, points(*a, box, st), box[0], -box[3], st, u)
        pack.write(f'terrain{sfx}.bin', G, P)


def horizon():
    f = np.load(WORK / 'far_c.npy') / 10000
    # the mosaic lacks one or two colours, or all, on the brightest salt
    hi, lo = f.max(0), f.min(0)
    bad = nd.binary_dilation((lo <= 0) | (f[1] < 0.8 * np.minimum(f[0], f[2])) & (f[0] > 0.12), iterations=2)
    good = np.where(bad, 0, f)
    k = nd.gaussian_filter((~bad).astype('f4'), 6)
    around = np.stack([nd.gaussian_filter(b, 6) for b in good]) / (k + 1e-3)
    salt = np.array([0.42, 0.38, 0.34])[:, None, None]
    return np.where(
        bad,
        np.where(
            hi > 0.12,
            np.maximum(around, hi * np.array([1, 0.93, 0.85])[:, None, None]),
            0.5 * salt + 0.5 * np.minimum(around, 0.5),
        ),
        f,
    )


half = lambda i: i.resize((i.width // 2, i.height // 2), Image.LANCZOS)


def both(n, im, q):
    return [(n, im, q), (n + '-m', half(im), q)]


def images():
    j = both('spot', img(np.load(WORK / 'spot_c.npy')), 78)  # 1 m, see valley.py
    j += both('near', img(np.load(WORK / 'near_c.npy')), 78)  # 2 m
    j += both('mid', img(np.load(WORK / 'c_mid.npy'), MID), 78)  # 16 m
    j += [('far', img(horizon()), 78)]
    with ThreadPoolExecutor(4) as e:
        list(e.map(lambda a: avif(*a), j))


def places():
    j = []
    for k, (box, r, _) in PLACES.items():
        j += both('p-' + k, img(np.load(WORK / f'p_{k}.npy'), box), 74)
    for k, box in AWAY.items():
        j += both('w-' + k, img(np.load(WORK / f'c_{k}-w.npy'), box), 74)
    with ThreadPoolExecutor(4) as e:
        list(e.map(lambda a: avif(*a), j))


if __name__ == '__main__':
    WEB.mkdir(exist_ok=True, parents=True)
    ALL = dict(terrain=terrain, images=images, places=places)
    for k in sys.argv[1:] or ALL:
        ALL[k]()
    pack.manifest()
