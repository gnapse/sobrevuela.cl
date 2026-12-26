"""Writes data/web: heights, and images as AVIF. export.py [terrain] [images]: only those."""

import sys, numpy as np
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
from scipy import ndimage as nd
from grid import *
import pack


def avif(n, im, q, sub='4:2:0'):
    im.save(WEB / (n + '.avif'), quality=q, speed=6, subsampling=sub)
    print(n, im.size, round((WEB / (n + '.avif')).stat().st_size / 1e6, 2), 'MB', flush=True)


def coast():
    """Metres to the shore on the 2 m grid, positive on land. The old breakwater and the big piers count as land."""
    from rasterio.features import rasterize
    from terrain import read, tab, tr, sea

    w = sea(BAY, 2)
    _, g = read(f"select ST_AsWKB(geom) from {tab('infra')} where class in ('pier','breakwater')")
    p = rasterize([(x, 1) for x in g if x.area > 4000], out_shape=w.shape, transform=tr(BAY, 2), dtype='u1').astype(
        bool
    )
    w &= ~p
    d = nd.distance_transform_edt(~w) - nd.distance_transform_edt(w)
    return (d * 2).astype('f4'), p


def at(a, box, r, x, y, order=1):
    return nd.map_coordinates(
        a, np.meshgrid((box[3] - y) / r - 0.5, (x - box[0]) / r - 0.5, indexing='ij'), order=order, mode='nearest'
    )


def terrain():
    d, p = coast()
    np.save(WORK / 'coast.npy', d)
    d = nd.gaussian_filter(d, 1)
    zf = np.load(WORK / 'z_far.npy')
    for sfx, m in (('', 1), ('-m', 2)):
        G, P = {}, []
        for k, box, r in (('val', VAL, 4), ('vin', VIN, 4), ('bay', BAY, 8)):
            z = np.load(WORK / f'z_{k}{"" if k == "vin" else "_t"}.npy')
            s = r * m
            x, y = np.arange(box[0], box[2] + 1, s), np.arange(box[3], box[1] - 1, -s)
            q, c = at(z, box, r, x, y), at(d, BAY, 2, x, y)
            q = np.where(c > 0, np.maximum(q, 2.6), q)
            # the ground goes under the water right at the shore
            quay = (x[None] < -900) & (y[:, None] < 420) & (y[:, None] > -2200)
            q = np.minimum(q, np.maximum(c * np.where(quay, 0.9, 0.45), -5))
            G[k] = dict(x0=box[0], z0=-box[3], step=s, rows=len(y), cols=len(x), unit=0.05)
            P.append(pack.grid(q, 0.05))
        s = 200 * m
        x, y = np.arange(FAR[0], FAR[2] + 1, s), np.arange(FAR[3], FAR[1] - 1, -s)
        w = nd.binary_opening(zf <= 0.5, iterations=3)
        q = at(nd.gaussian_filter(np.where(w, -40, zf), 0.5 * m), FAR, 120, x, y)
        G['far'] = dict(x0=FAR[0], z0=-FAR[3], step=s, rows=len(y), cols=len(x), unit=1)
        P.append(pack.grid(q, 1))
        pack.write(f'terrain{sfx}.bin', G, P)


def extras():
    import json, heroes
    from buildings import Ground
    from tracks import funiculars
    from terrain import read, tab

    _, g = read(f"select ST_AsWKB(geom) from {tab('infra')} where class='pier'")
    P = [
        np.column_stack([np.array(q.exterior.coords)[:-1, 0], -np.array(q.exterior.coords)[:-1, 1]]).round(1).tolist()
        for q in g
        if 100 < q.area < 4000
    ]
    F = [
        dict(name=f['name'], a=[f['a'][0], f['a'][2], -f['a'][1]], b=[f['b'][0], f['b'][2], -f['b'][1]])
        for f in funiculars()
    ]
    (WEB / 'pieces.json').write_text(
        json.dumps(dict(piers=P, funiculars=F, **heroes.shapes(Ground())), separators=(',', ':'))
    )


def srgb(c):
    c = np.clip(c, 0, 1)
    return np.where(c < 0.0031308, c * 12.92, 1.055 * c ** (1 / 2.4) - 0.055)


def rgb(c):
    return Image.fromarray((srgb(c) * 255 + 0.5).astype('u1').transpose(1, 2, 0))


half = lambda i: i.resize((i.width // 2, i.height // 2), Image.LANCZOS)


def down(a, k):
    return a.reshape(*a.shape[:-2], a.shape[-2] // k, k, a.shape[-1] // k, k).mean((-1, -3))


def cut(a, box):
    return a[..., (BAY[3] - box[3]) // 2 : (BAY[3] - box[1]) // 2, (box[0] - BAY[0]) // 2 : (box[2] - BAY[0]) // 2]


def images():
    g = np.load(WORK / 'g_bay.npy') / np.float32(10000)
    r = np.load(WORK / 'roads.npy')
    c = np.load(WORK / 'coast.npy')
    from rasterio.features import rasterize
    from terrain import read, tab, tr

    _, q = read(
        f"select ST_AsWKB(geom) from {tab('use')} where class in ('industrial','port','commercial','retail') and ST_Area(geom)>0"
    )
    yard = rasterize([(x, 1) for x in q], out_shape=c.shape, transform=tr(BAY, 2), dtype='u1').astype(bool)
    k = nd.gaussian_filter(yard.astype('f4'), 2) * 0.8
    for i in range(3):
        g[i] = g[i] * (1 - k) + k * g.mean(0) * (1.06, 1.0, 0.92)[i]
    # bare rock by the sea, where there is no beach
    from rocks import open_shore

    s = nd.gaussian_filter((open_shore(c) & (c < 34)).astype('f4'), 4)
    for i in range(3):
        g[i] = g[i] * (1 - s * 0.75) + s * 0.75 * (0.150, 0.128, 0.100)[i]
    r[1][(s > 0.4) & (r[1] > 127)] = 127
    r[1][yard] = np.minimum(r[1][yard], 127)  # 1 m from a pavement: no weeds there
    f = np.load(WORK / 'far_c.npy') / 10000
    two = lambda a: Image.fromarray(np.dstack([a[0], a[1], a[1]]).round().astype('u1'))
    J = [
        ('bay', rgb(down(g, 2)), 66),
        ('val', rgb(cut(g, VAL)), 72),
        ('vin', rgb(cut(g, VIN)), 72),
        ('far', rgb(f), 66),
        ('bay-r', two(down(r.astype('f4'), 2)), 70, '4:4:4'),
        ('val-r', two(cut(r, VAL)), 85, '4:4:4'),
        ('vin-r', two(cut(r, VIN)), 85, '4:4:4'),
        ('coast', Image.fromarray((down(c, 4) + 128).clip(0, 255).round().astype('u1')).convert('RGB'), 80),
    ]
    J += [(n + '-m', half(i), *q) for n, i, *q in J if n != 'coast']
    with ThreadPoolExecutor(4) as e:
        list(e.map(lambda a: avif(*a), J))


if __name__ == '__main__':
    for k in sys.argv[1:] or ('terrain', 'images', 'extras'):
        globals()[k]()
    pack.manifest()
