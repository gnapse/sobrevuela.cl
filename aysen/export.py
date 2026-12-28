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

SUN = 55, 55  # azimuth and height of the sun in the image, from data/raw/s2_2026-12-02.json
DEEP = np.array([0.008, 0.055, 0.1])  # blue and very clear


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
    c = even(c)
    # Keep the sediment fans, but hold the colour through the last pixels of shore.
    ok = nd.binary_erosion(w > 0.85, iterations=2)
    f = ok.astype('f4')
    n = nd.gaussian_filter(f, 5)
    tint = np.array([0.006, 0.067, 0.115], dtype='f4')[:, None, None]
    q = np.stack([nd.gaussian_filter(v * f, 5) for v in c])
    q = (q + tint * 0.07) / (n + 0.07)
    big = nd.gaussian_filter(nd.binary_dilation(ok, iterations=4).astype('f4'), 0.9) * smooth(0.12, 0.75, w)
    c = c * (1 - big) + q * big
    np.save(WORK / 'paint.npy', c.astype('f2'))
    return pic(np.maximum(c, 0.003), smooth(0.25, 0.75, w))


def horizon():
    f = np.load(WORK / 'far_c.npy') / 10000
    z = np.repeat(np.repeat(np.load(WORK / 'far_z.npy'), 2, 0), 2, 1)
    # The brightest snow can be black in the yearly picture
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
    f = f * (1 - sea) + DEEP[:, None, None] * sea
    # The lake continues into Argentina beyond the 10 m image. Keep the
    # same water shader and deep blue through the join between the two grids.
    from terrain import outlines, part

    lake = max((g for _, g in outlines()), key=lambda g: g.area)
    mask = part([lake], FAR, 100, k=2)
    f = f * (1 - mask) + np.array([0.003, 0.0126, 0.0305])[:, None, None] * mask
    return pic(f, np.maximum(sea, mask))


H10, L10 = (MID[3] - MID[1]) // 10, (MID[2] - MID[0]) // 10


def terrain():
    for sfx, m in (('', 1), ('-m', 2)):
        G, P = {}, []
        for k, st, u in (('point', 1, 0.1), ('mid', 30, 0.2), ('far', 400, 1)):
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
    """What grows in each cell of 10 m: 0 nothing, 1 scrub, 2 open wood, 3 forest. The page plants the trees."""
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
    J = [('mid', im.resize((7875, 5625), Image.LANCZOS)), ('mid-m', im.resize((3920, 2800), Image.LANCZOS))]
    w = np.load(WORK / 'point_water.npy')
    d = nd.distance_transform_edt(w > 0.5)
    q = smooth(5, 220, d)
    water = (
        np.array([0.015, 0.235, 0.255])[:, None, None] * (1 - q) + np.array([0.006, 0.063, 0.112])[:, None, None] * q
    )
    land = nd.distance_transform_edt(w < 0.5)
    a = smooth(6, 40, land)
    rock = np.array([0.19, 0.18, 0.155])[:, None, None] * (1 - a) + np.array([0.028, 0.05, 0.017])[:, None, None] * a
    im = pic(water * w + rock * (1 - w), w)
    J.extend([('point', im), ('point-m', im)])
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
