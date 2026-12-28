"""Writes data/web: heights, images as AVIF, distance to the streets, trees. The fourth channel of the images is the distance to the shore.

export.py [terrain] [images] [streets] [trees]: only those."""

import os, sys
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
from shapes import *
from terrain import BOX, STEP
from ground import SEA, fill, islet
import pack


def avif(n, im, q):
    im.save(WEB / (n + '.avif'), quality=q, speed=int(os.environ.get('SPEED', 7)), subsampling='4:2:0')
    print(n, im.size, round((WEB / (n + '.avif')).stat().st_size / 1e6, 2), 'MB', flush=True)


def smooth(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def srgb(c):
    c = np.clip(c, 0, 1)
    return np.where(c < 0.0031308, c * 12.92, 1.055 * c ** (1 / 2.4) - 0.055)


def pic(c, sd, k):
    """k: steps of the fourth channel for a metre. 128 is the shore, more is land."""
    a = (srgb(c) * 255 + 0.5).astype('u1').transpose(1, 2, 0)
    return Image.fromarray(np.dstack([a, np.clip(128 + sd * k, 0, 255).round().astype('u1')]))


def horizon():
    f = np.load(WORK / 'far_c.npy') / 10000
    z = np.repeat(np.repeat(np.load(WORK / 'far_z.npy'), 2, 0), 2, 1)
    # The brightest snow is missing in the yearly picture, and black
    hole = nd.gaussian_filter(
        ((f.mean(0) < 0.022) & (z > 1300) & (nd.maximum_filter(f.mean(0), 9) > 0.3)).astype('f4'), 0.8
    )
    f = f * (1 - hole) + np.array([0.78, 0.80, 0.80])[:, None, None] * hole
    # The yearly picture has other colours: those of the fine one, where both are
    X, Y = cells(FAR, 100)
    k = (X > MID[0] + 100) & (X < MID[2] - 100) & (Y > MID[1] + 100) & (Y < MID[3] - 100)
    x, y = X[k], Y[k]
    c = np.stack([sample(nd.uniform_filter(v, 10), MID, 10, x, y) for v in np.load(WORK / 'g_mid.npy').astype('f4')])
    g = np.stack([v[k] for v in f])
    m = (sample(np.load(WORK / 'sd_mid.npy'), MID, 16, x, y) > 60) & (g[1] > 0.02)
    k = np.array([np.median(c[i][m]) / np.median(g[i][m]) for i in range(3)])[:, None, None]
    print('horizon times', np.round(k.ravel(), 2))
    white = smooth(0.12, 0.4, f.mean(0))
    f = f * (k * (1 - white) + white)
    sea = nd.gaussian_filter((z < 0.5).astype('f4'), 0.7)
    # By the shore the picture mixes land and dark water. The land there takes the colour of the land behind, or the coast has a black rim
    f = fill(f.astype('f4'), nd.maximum_filter(sea, 5) < 0.02, ((1.0, 1.0), (3, 0.02), (10, 1e-4)))
    f = f * (1 - sea) + SEA[:, None, None] * sea
    return pic(f, 0.5 - sea, 250)


def half(im):
    # Channel by channel: Pillow turns the colour black where the fourth channel is 0, and that is the open water
    return Image.merge(im.mode, [c.resize((im.width // 2, im.height // 2), Image.LANCZOS) for c in im.split()])


def images():
    J = []
    for k, m, r in (('city', 4, 2), ('mid', 1.5, 10)):
        a = np.load(WORK / f'g_{k}.npy').astype('f4')
        X, Y = cells(BOX[k], r)
        sd = sample(np.load(WORK / f'sd_{k}.npy'), BOX[k], STEP[k] / 2, X, Y)
        im = pic(a, islet(sd, X, Y) if k == 'city' else sd, m)
        J += [(k, im), (k + '-m', half(im))]
    im = horizon()
    J += [('far', im), ('far-m', half(im))]
    with ThreadPoolExecutor(3) as e:
        list(e.map(lambda j: avif(*j, 76), J))


def streets():
    r = np.load(WORK / 'roads_city.npy')
    im = Image.fromarray(np.dstack([r[0], r[1], np.zeros_like(r[0])]))
    avif('city-r', im, 66)
    avif('city-r-m', half(im), 66)


def terrain():
    for sfx, m in (('', 1), ('-m', 2)):
        G, P = {}, []
        for k, st, u in (('city', 8, 0.1), ('mid', 32, 0.2), ('far', 400, 1)):
            s = st * (1 if k == 'far' else m)
            a, box, r = (
                (np.load(WORK / 'far_z.npy'), FAR, 200)
                if k == 'far'
                else (np.load(WORK / f'z_{k}.npy'), BOX[k], STEP[k])
            )
            if s > r * 1.5:
                a = nd.gaussian_filter(a, s / r * 0.35)
            x, y = np.arange(box[0], box[2] + 1, s), np.arange(box[3], box[1] - 1, -s)
            X, Y = np.meshgrid(x, y)
            q = sample(a, box, r, X, Y).clip(0)
            if k == 'city':
                q = np.where(np.hypot(X + 3200, Y - 15440) < 150, 0, q)
            G[k] = dict(x0=box[0], z0=-box[3], step=s, rows=q.shape[0], cols=q.shape[1], unit=u, base=0)
            P.append(pack.grid(q, u))
        pack.write(f'terrain{sfx}.bin', G, P)


def trees():
    """The trees of OpenStreetMap, each in its place. Their height and kind are ours where the map does not say."""
    rg = np.random.default_rng(5)
    info = {}
    for n in ('osm_centro', 'osm_huanchaca', 'osm_puerto', 'osm_mejillones'):
        for t, g in elements(n + '.json'):
            if t.get('natural') == 'tree' and g.geom_type == 'Point':
                info[round(g.x), round(g.y)] = t
    _, G = read(f"select class,ST_AsWKB(geom) from {tab('land')} where class='tree'")
    sd = np.load(WORK / 'sd_city.npy')
    d = sample(sd, CITY, 4, np.array([q.x for q in G]), np.array([q.y for q in G]))
    sea_side = {q.x for q, v in zip(G, d) if v < 130}
    T = []
    for q in G:
        t = info.get((round(q.x), round(q.y)), {})
        s = (t.get('species') or t.get('genus') or '').lower()
        palm = 'palm' in s + t.get('leaf_type', '') or any(p in s for p in ('phoenix', 'trachycarpus', 'washingtonia'))
        kind = 2 if palm else 1 if 'araucaria' in s else 0
        # The map gives the kind of few. In the photos the square and the promenade have many palms
        if not s and rg.random() < (0.5 if -155 < q.x < -15 and -95 < q.y < 45 else 0.45 if q.x in sea_side else 0.08):
            kind = 2
        T.append((q.x, q.y, rg.uniform(3.2, 6.5) if kind == 0 else rg.uniform(7, 11), kind))
    T = np.array(T)
    T = T[(T[:, 0] > MID[0]) & (T[:, 0] < MID[2]) & (T[:, 1] > MID[1]) & (T[:, 1] < MID[3])]
    # The palms have a shape of their own, see palmas.js
    P, T = T[T[:, 3] == 2], T[T[:, 3] != 2]
    P = P[np.lexsort((P[:, 1] // 100, P[:, 0] // 400))]
    print('palms', len(P))
    pack.write(
        'palms.bin',
        dict(n=len(P), x0=MID[0], z0=-MID[3]),
        [
            pack.diff(np.round((P[:, 0] - MID[0]) * 5).astype(int), 4),
            pack.diff(np.round((MID[3] - P[:, 1]) * 5).astype(int), 4),
            pack.planes(np.round(P[:, 2] * 10).astype(int), 1),
        ],
    )
    S, O, D = 400, [], []
    x, z = T[:, 0], -T[:, 1]
    tx, tz = (x // S).astype(int), (z // S).astype(int)
    key = tz * 10000 + tx
    for q in np.unique(key):
        m = np.where(key == q)[0]
        a, b = tx[m[0]], tz[m[0]]
        u, w = ((x[m] - a * S) * 20).astype(int), ((z[m] - b * S) * 20).astype(int)
        e = pack.morton(u // 64, w // 64).argsort()
        O.append(np.column_stack([u, w, np.round(T[m, 2] * 6), T[m, 3]])[e])
        D.append([len(m), int(a * S), int(b * S)])
    O = np.concatenate(O).astype(int)
    print('trees', len(O), len(D), 'squares')
    pack.write(
        'trees.bin',
        dict(tiles=D),
        [pack.diff(O[:, 0], 2), pack.diff(O[:, 1], 2), pack.planes(O[:, 2], 1), pack.planes(O[:, 3], 1)],
    )


if __name__ == '__main__':
    WEB.mkdir(exist_ok=True, parents=True)
    ALL = dict(terrain=terrain, images=images, streets=streets, trees=trees)
    for k in sys.argv[1:] or ALL:
        ALL[k]()
    pack.manifest()
