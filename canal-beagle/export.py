"""Writes data/web: heights, and images as AVIF. The fourth channel of the images is the water.

export.py [terrain] [images]: only those."""

import json, os, sys, numpy as np
from concurrent.futures import ThreadPoolExecutor
from PIL import Image, ImageDraw
from scipy import ndimage as nd
from grid import *
from heights import dem
import pack

DEEP = np.array([0.006, 0.021, 0.032])  # the open sea, from the clear parts of the images


def avif(n, im, q):
    im.save(WEB / (n + '.avif'), quality=q, speed=int(os.environ.get('SPEED', 7)), subsampling='4:2:0')
    print(n, im.size, round((WEB / (n + '.avif')).stat().st_size / 1e6, 2), 'MB', flush=True)


def smooth(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def grow(b, n):
    return b[0] - n, b[1] - n, b[2] + n, b[3] + n


def water(name, box, r):
    """0 to 1. The water of Copernicus is of 2011 to 2015: since then the glaciers went back, so the image decides near sea level."""
    f = WORK / f'w_{name}.npy'
    if f.exists():
        return np.load(f)
    c = np.load(WORK / f'c_{name}.npy').astype('f4')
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
    # clear water is black in the infrared: what shines there is haze or glint, not ice or foam
    g = np.clip(c[3] - 0.012, 0, None) * (1 - smooth(0.09, 0.16, c[3])) * nd.binary_erosion(w > 0)
    c = np.maximum(c[:3] - 0.9 * g, np.minimum(c[:3], DEEP[:, None, None] * 0.8))
    # snow is brighter than white in the images: a soft end keeps its shapes
    c = np.where(c > 0.55, 0.55 + 0.37 * (1 - np.exp(-(c - 0.55) / 0.42)), np.maximum(c, 0.002))
    sea = w == 1
    s = max(1, round(100 / r))
    d = nd.distance_transform_edt(sea[::s, ::s]) * r * s  # to the coast
    d = nd.zoom(d, np.array(sea.shape) / d.shape, order=1)
    # far from the coast the images show clouds, waves and the edges between days: one colour
    k = np.where(sea, np.maximum(smooth(2500, 9000, d), smooth(0.035, 0.07, c[0]) * smooth(300, 1500, d)), 0)
    c = c + k * (DEEP[:, None, None] - c)
    a = (srgb(c) * 255 + 0.5).astype('u1').transpose(1, 2, 0)
    m = nd.gaussian_filter((w > 0).astype('f4'), 0.6)
    return Image.fromarray(np.dstack([a, 255 - (m * 127).astype('u1')]))


def horizon():
    f = np.load(WORK / 'far_c.npy') / 10000
    z = np.load(WORK / 'far_z.npy')
    z = np.repeat(np.repeat(z, 2, 0), 2, 1)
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


def town():
    """Puerto Williams at 2.5 m: the image of 10 m made smooth, with the streets, the runway and the piers of OpenStreetMap drawn on it."""
    big = colour('navarino', *JOB['navarino'])
    b, r = JOB['navarino']
    x0, y0 = (TOWN[0] - b[0]) / r, (b[3] - TOWN[3]) / r
    w, h = (TOWN[2] - TOWN[0]) / r, (TOWN[3] - TOWN[1]) / r
    im = big.crop([round(v) for v in (x0, y0, x0 + w, y0 + h)]).resize((round(w * 4), round(h * 4)), Image.BICUBIC)
    a = np.asarray(im).astype('f4')
    lay = {}
    for e in json.loads((RAW / 'osm_town.json').read_text())['elements']:
        t = e['tags']
        if 'highway' in t:
            k, wide = t['highway'], 6
            if k in ('path', 'footway', 'steps', 'track', 'pedestrian'):
                continue
            c = (112, 110, 106) if t.get('surface') in ('asphalt', 'concrete', 'paved') else (146, 137, 122)
            wide = dict(service=4.5, tertiary=7.5, unclassified=6.5).get(k, wide)
        elif t.get('aeroway') in ('runway', 'taxiway', 'apron'):
            c, wide = (104, 104, 104), float(t.get('width', 0) or 0) or dict(runway=30, taxiway=12).get(t['aeroway'], 0)
        elif t.get('man_made') in ('pier', 'breakwater'):
            c, wide = (120, 114, 106), 5
        else:
            continue
        x, y = utm([p['lon'] for p in e['geometry']], [p['lat'] for p in e['geometry']])
        P = list(zip((x - TOWN[0]) / 2.5 * 4, (TOWN[3] - y) / 2.5 * 4))
        if c not in lay:
            m = Image.new('L', (im.width * 4, im.height * 4))
            lay[c] = m, ImageDraw.Draw(m)
        d = lay[c][1]
        if t.get('aeroway') == 'apron':
            d.polygon(P, fill=255)
        else:
            n = max(1, round(wide / 2.5 * 4))
            d.line(P, fill=255, width=n, joint='curve')
    for c, (m, _) in lay.items():
        k = np.asarray(m.resize(im.size, Image.BOX), 'f4')[..., None] / 255 * 0.85
        a = a * (1 - k) + np.array([*c, 255]) * k
    return Image.fromarray((a + 0.5).astype('u1'))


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


JOB = dict(mid=(MID, 25), **{k: (b, 10) for k, b in NEAR.items()})


def terrain():
    R = {k: relief(k, b, 40 if k == 'mid' else 30) for k, (b, _) in JOB.items()}
    far = (np.load(WORK / 'far_z.npy'), FAR, 200)
    for sfx, m in (('', 1), ('-m', 2)):
        G, P = {}, []
        for k, a, box, st, u in (
            ('town', R['navarino'], TOWN, 10 * m, 0.1),
            *((k, R[k], NEAR[k], 30 * m, 0.25) for k in NEAR),
            ('mid', R['mid'], MID, 80 * m, 0.5),
            ('far', far, FAR, 400, 1),
        ):
            q = points(*a, box, st)
            G[k] = dict(x0=box[0], z0=-box[3], step=st, rows=q.shape[0], cols=q.shape[1], unit=u, base=0)
            P.append(pack.grid(q, u))
        pack.write(f'terrain{sfx}.bin', G, P)


def images(only):
    def one(k):
        im = horizon() if k == 'far' else town() if k == 'town' else colour(k, *JOB[k])
        avif(k, im, 74)
        avif(k + '-m', im.resize((im.width // 2, im.height // 2), Image.LANCZOS), 74)

    with ThreadPoolExecutor(3) as e:
        list(e.map(one, only))


if __name__ == '__main__':
    WEB.mkdir(exist_ok=True, parents=True)
    a = sys.argv[1:] or ['terrain', 'images']
    if 'images' in a:
        images([*JOB, 'far', 'town'])
    for k in a:
        if k in JOB or k in ('far', 'town'):
            images([k])
    if 'terrain' in a:
        terrain()
    pack.manifest()
