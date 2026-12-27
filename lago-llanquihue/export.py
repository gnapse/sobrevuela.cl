"""Writes data/web: heights, images as AVIF and the forest. The fourth channel of the images is the water.

export.py [terrain] [images] [woods]: only those."""

import json, os, sys, numpy as np
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
from scipy import ndimage as nd
from grid import *
from heights import dem
from terrain import cells, sample, BOX, STEP
import pack

SUN = 63.2, 59.0  # azimuth and height of the sun in the image, from data/raw/s2_2025-01-02.json
LLANQUIHUE = np.array([0.0035, 0.0185, 0.0400])  # blue and very clear


def avif(n, im, q):
    im.save(WEB / (n + '.avif'), quality=q, speed=int(os.environ.get('SPEED', 7)), subsampling='4:2:0')
    print(n, im.size, round((WEB / (n + '.avif')).stat().st_size / 1e6, 2), 'MB', flush=True)


def smooth(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def srgb(c):
    c = np.clip(c, 0, 1)
    return np.where(c < 0.0031308, c * 12.92, 1.055 * c ** (1 / 2.4) - 0.055)


def pic(c, w):
    a = (srgb(c) * 255 + 0.5).astype('u1').transpose(1, 2, 0)
    return Image.fromarray(np.dstack([a, 255 - (np.clip(w, 0, 1) * 127).astype('u1')]))


def even(c):
    """Takes the light of that morning off the slopes, so that the page can light them again."""
    z = nd.gaussian_filter(dem('cop', *MID, 10), 1.5)
    gy, gx = np.gradient(z, 10)
    a, e = np.radians(SUN)
    s = np.sin(a) * np.cos(e), np.cos(a) * np.cos(e), np.sin(e)
    # rows go south, so the slope to the north is +gy
    i = (-gx * s[0] + gy * s[1] + s[2]) / np.sqrt(1 + gx * gx + gy * gy)
    k = ((s[2] + 0.12) / (i.clip(0.08) + 0.12)) ** 0.75
    c = c * k.clip(0.7, 1.6)
    # Woods in deep shadow have only the blue light of the sky: they get the colour of the woods in the sun
    l = c.mean(0)
    g = np.load(WORK / 'c_mid.npy').astype('f4')
    v = smooth(0.35, 0.6, (g[3] - g[0]) / (g[3] + g[0] + 1e-3)) * smooth(1500, 1200, z)
    m = (v > 0.9) & (k < 1.05)
    t = np.median(c[:, m][:, ::97], 1)
    print('woods in the sun', t.round(3))
    v = v * smooth(1.12, 1.35, k)
    return c * (1 - v) + (t / t.mean())[:, None, None] * np.clip(l, t.mean() * 0.75, t.mean() * 1.25) * v


def middle():
    c, w = np.load(WORK / 'c_mid.npy').astype('f4')[:3], np.load(WORK / 'w_mid.npy').astype('f4')
    l = np.load(WORK / 'l_mid.npy').astype('f4')
    c = even(c)
    H, W = w.shape
    X, Y = cells(MID, 10)
    # Colour of the water: the other date, without waves. Lake Llanquihue is not whole there, and is even
    ok = (w > 0.98) & (l[1] > 0)
    ok = nd.binary_erosion(ok, iterations=3)
    f = ok.astype('f4')
    n = nd.gaussian_filter(f, 12) + 1e-4
    q = np.stack([nd.gaussian_filter(v * f, 12) / n for v in l]).clip(0.002)
    west = smooth(-3000, -6000, X)
    q = q * (1 - west) + LLANQUIHUE[:, None, None] * west
    # small water, such as rivers with foam, keeps the image
    big = nd.binary_opening(w > 0.5, iterations=12)
    big = nd.gaussian_filter(nd.binary_dilation(big, iterations=3).astype('f4'), 1) * smooth(0.25, 0.7, w)
    # the shore of the image has light of the water in it
    c = c * (1 - big) + q * big
    # The Petrohué near the falls has the colour of the water that is made by hand there
    k = smooth(0.35, 0.65, w) * smooth(2200, 900, np.hypot(X - 3950, Y + 7700))
    c = c * (1 - k) + np.array([0.022, 0.062, 0.064])[:, None, None] * k
    np.save(WORK / 'paint.npy', c.astype('f2'))
    return pic(np.maximum(c, 0.003), smooth(0.25, 0.75, w))


def horizon():
    f = np.load(WORK / 'far_c.npy') / 10000
    z = np.repeat(np.repeat(np.load(WORK / 'far_z.npy'), 2, 0), 2, 1)
    # The brightest snow is missing in the yearly picture, and black: Tronador and others
    hole = nd.gaussian_filter(
        ((f.mean(0) < 0.022) & (z > 1300) & (nd.maximum_filter(f.mean(0), 9) > 0.3)).astype('f4'), 0.8
    )
    f = f * (1 - hole) + np.array([0.78, 0.80, 0.80])[:, None, None] * hole
    # The yearly picture has other colours: those of the fine one, where both are
    c = np.load(WORK / 'paint.npy').astype('f4')
    c = c[:, : H10 // 10 * 10, :].reshape(3, H10 // 10, 10, L10 // 10, 10).mean((2, 4))
    y, x = (FAR[3] - MID[3]) // 100, (MID[0] - FAR[0]) // 100
    g = f[:, y : y + c.shape[1], x : x + c.shape[2]]
    m = (
        (g[1] < 0.12)
        & (c[1] < 0.12)
        & (np.load(WORK / 'w_mid.npy').reshape(H10 // 10, 10, L10 // 10, 10).mean((1, 3), dtype='f4') < 0.02)
    )
    k = [np.median(c[i][m]) / np.median(g[i][m]) for i in range(3)]
    print('horizon times', np.round(k, 2))
    k = np.array(k)[:, None, None]
    white = smooth(0.12, 0.4, f.mean(0))
    f = f * (k * (1 - white) + white)
    sea = nd.gaussian_filter((z < 0.5).astype('f4'), 0.7)
    f = f * (1 - sea) + LLANQUIHUE[:, None, None] * sea
    return pic(f, sea)


H10, L10 = (MID[3] - MID[1]) // 10, (MID[2] - MID[0]) // 10


def terrain():
    for sfx, m in (('', 1), ('-m', 2)):
        G, P = {}, []
        for k, st, u in (('cone', 10, 0.1), ('mid', 30, 0.2), ('far', 400, 1)):
            s = st * (1 if k == 'far' else m)
            if k == 'far':
                a, b, r, box = np.load(WORK / 'far_z.npy'), FAR, 200, FAR
            else:
                a, box, r = np.load(WORK / f'z_{k}.npy'), BOX[k], STEP[k]
                b = box[0] - 20 * r, box[1] - 20 * r, box[2] + 20 * r, box[3] + 20 * r
            if s > r * 1.5:
                a = nd.gaussian_filter(a, s / r * 0.35)
            x, y = np.arange(box[0], box[2] + 1, s), np.arange(box[3], box[1] - 1, -s)
            q = sample(a, b, r, *np.meshgrid(x, y)).clip(0)
            G[k] = dict(x0=box[0], z0=-box[3], step=s, rows=q.shape[0], cols=q.shape[1], unit=u, base=0)
            P.append(pack.grid(q, u))
        pack.write(f'terrain{sfx}.bin', G, P)


def woods():
    """What grows in each cell of 10 m: 0 nothing, 1 bushes on the lava, 2 open wood, 3 forest. The page plants the trees."""
    c, f, w = (
        np.load(WORK / 'c_mid.npy').astype('f4'),
        np.load(WORK / 'wood.npy').astype('f4'),
        np.load(WORK / 'w_mid.npy'),
    )
    v = (c[3] - c[0]) / (c[3] + c[0] + 1e-3)
    d = c[1] < 0.80 * nd.uniform_filter(c[1], 9)
    k = np.where(
        f > 0.5, 3, np.where((v > 0.76) & (c[1] < 0.047), 2, np.where((v > 0.62) & (c[1] < 0.062) & d, 1, 0))
    ).astype('u1')
    k[w > 0.05] = 0
    # The roads
    E = json.loads((RAW / 'osm.json').read_text())['elements']
    import shapely
    from terrain import part

    L = [
        shapely.LineString(
            np.column_stack(utm([p['lon'] for p in e['geometry']], [p['lat'] for p in e['geometry']]))
        ).buffer(6)
        for e in E
        if e['type'] == 'way' and 'highway' in e.get('tags', {})
    ]
    k[part(L, MID, 10) > 0.4] = 0
    print('woods', (np.bincount(k.ravel(), minlength=4) / k.size).round(3))
    q = k.reshape(H10, L10 // 4, 4)
    q = q[..., 0] | q[..., 1] << 2 | q[..., 2] << 4 | q[..., 3] << 6
    q = q ^ np.vstack([q[:1] * 0, q[:-1]])
    pack.write('woods.bin', dict(rows=H10, cols=L10, x0=MID[0], z0=-MID[3], step=10), [q.tobytes()])


def images():
    im = middle()
    J = [('mid', im), ('mid-m', im.resize((im.width // 2, im.height // 2), Image.LANCZOS))]
    im = horizon()
    J += [('far', im), ('far-m', im.resize((im.width // 2, im.height // 2), Image.LANCZOS))]
    with ThreadPoolExecutor(2) as e:
        list(e.map(lambda j: avif(*j, 74), J))


if __name__ == '__main__':
    WEB.mkdir(exist_ok=True, parents=True)
    ALL = dict(terrain=terrain, images=images, woods=woods)
    for k in sys.argv[1:] or ALL:
        ALL[k]()
    pack.manifest()
