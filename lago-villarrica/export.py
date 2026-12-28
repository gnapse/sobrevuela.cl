"""Writes data/web: heights, images as AVIF, distance to the streets and the forest. The fourth channel of the images is the distance to the shore.

export.py [terrain] [images] [streets] [woods] [trees]: only those."""

import os, sys
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
from shapes import *
from terrain import BOX, STEP

SEA = np.array([0.0060, 0.0200, 0.0260])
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
    c = np.load(WORK / 'g_mid.npy').astype('f4')
    c = c.reshape(3, c.shape[1] // 10, 10, c.shape[2] // 10, 10).mean((2, 4))
    y, x = (FAR[3] - MID[3]) // 100, (MID[0] - FAR[0]) // 100
    g = f[:, y : y + c.shape[1], x : x + c.shape[2]]
    d = np.load(WORK / 'sd_mid.npy')[5::10, 5::10]
    m = (g[1] < 0.12) & (c[1] < 0.12) & (d > 60)
    k = np.array([np.median(c[i][m]) / np.median(g[i][m]) for i in range(3)])[:, None, None]
    print('horizon times', np.round(k.ravel(), 2))
    white = smooth(0.12, 0.4, f.mean(0))
    f = f * (k * (1 - white) + white)
    sea = nd.gaussian_filter((z < 0.5).astype('f4'), 0.7)
    f = f * (1 - sea) + SEA[:, None, None] * sea
    return pic(f, 0.5 - sea, 250)


def half(im):
    # Channel by channel: Pillow turns the colour black where the fourth channel is 0, and that is the open water
    return Image.merge(im.mode, [c.resize((im.width // 2, im.height // 2), Image.LANCZOS) for c in im.split()])


def images():
    J = []
    for k, m in dict(villa=4, pucon=4, mid=1.5).items():
        im = pic(np.load(WORK / f'g_{k}.npy').astype('f4'), np.load(WORK / f'sd_{k}.npy'), m)
        J += [(k, im), (k + '-m', half(im))]
    im = horizon()
    J += [('far', im), ('far-m', half(im))]
    with ThreadPoolExecutor(3) as e:
        # The big one is most of the download
        list(e.map(lambda j: avif(*j, 60 if j[0] == 'mid' else 66 if j[0] == 'mid-m' else 76), J))


def streets():
    J = []
    for k in TOWNS:
        r = np.load(WORK / f'roads_{k}.npy')
        im = Image.fromarray(np.dstack([r[0], r[1], np.zeros_like(r[0])]))
        J += [(k + '-r', im), (k + '-r-m', half(im))]
    with ThreadPoolExecutor(3) as e:
        list(e.map(lambda j: avif(*j, 70), J))


def terrain():
    for sfx, m in (('', 1), ('-m', 2)):
        G, P = {}, []
        for k, st, u in (('villa', 10, 0.1), ('pucon', 10, 0.1), ('cone', 10, 0.2), ('mid', 30, 0.4), ('far', 400, 1)):
            s = st * (1 if k == 'far' else m)
            a, box, r = (
                (np.load(WORK / 'far_z.npy'), FAR, 200)
                if k == 'far'
                else (np.load(WORK / f'z_{k}.npy'), BOX[k], STEP[k])
            )
            if s > r * 1.5:
                a = nd.gaussian_filter(a, s / r * 0.35)
            x, y = np.arange(box[0], box[2] + 1, s), np.arange(box[3], box[1] - 1, -s)
            q = sample(a, box, r, *np.meshgrid(x, y)).clip(0)
            G[k] = dict(x0=box[0], z0=-box[3], step=s, rows=q.shape[0], cols=q.shape[1], unit=u, base=0)
            P.append(pack.grid(q, u))
        pack.write(f'terrain{sfx}.bin', G, P)


def built():
    """Where nothing grows: houses and streets, on the grid of 10 m."""
    _, B = read(f"select ST_AsWKB(geom) from {tab('b')}")
    from roads import lines, half as wide

    L = [g.buffer(wide(c)[1] + 2) for c, _, g, b in lines()]
    return cover(list(shapely.buffer(shapely.make_valid(B), 2)) + L, MID, 10, 2)


def woods():
    """What grows in each cell of 10 m: 0 nothing, 1 bushes, 2 open wood, 3 forest. The page plants the trees."""
    c, f = np.load(WORK / 'c_mid.npy').astype('f4'), np.load(WORK / 'wood.npy').astype('f4')
    sd = np.load(WORK / 'sd_mid.npy')
    v = (c[3] - c[0]) / (c[3] + c[0] + 1e-3)
    d = c[1] < 0.80 * nd.uniform_filter(c[1], 9)
    k = np.where(
        f > 0.5, 3, np.where((v > 0.74) & (c[1] < 0.050), 2, np.where((v > 0.62) & (c[1] < 0.062) & d, 1, 0))
    ).astype('u1')
    k[(sd < 5) | (cover(wetlands(), MID, 10, 2) > 0.5)] = 0
    k[built() > 0.45] = 0
    # A single cell that differs from all around it is noise, and heavy to send
    around = np.stack([nd.uniform_filter((k == i).astype('f4'), 3) for i in range(4)])
    k = np.where(np.take_along_axis(around, k[None].astype('i8'), 0)[0] < 0.2, around.argmax(0), k).astype('u1')
    far = [slice(None, 200), slice(-300, None)], [slice(None, 100), slice(-1300, None)]
    for a in far[0]:
        k[a] = 0  # out of reach of the camera: the image is enough
    for a in far[1]:
        k[:, a] = 0
    print('woods', (np.bincount(k.ravel(), minlength=4) / k.size).round(3))
    np.save(WORK / 'kind.npy', k)
    H, W = k.shape
    q = k.reshape(H, W // 4, 4)
    q = q[..., 0] | q[..., 1] << 2 | q[..., 2] << 4 | q[..., 3] << 6
    q = q ^ np.vstack([q[:1] * 0, q[:-1]])
    pack.write('woods.bin', dict(rows=H, cols=W, x0=MID[0], z0=-MID[3], step=10), [q.tobytes()])


CONIFER = (
    'araucaria',
    'pinus',
    'cupressus',
    'chamaecyparis',
    'sequoia',
    'abies',
    'picea',
    'cedrus',
    'thuja',
    'podocarpus',
    'taxus',
    'fitzroya',
    'austrocedrus',
    'pseudotsuga',
    'cryptomeria',
)


def trees():
    """The trees of OpenStreetMap, each in its place, with their height and kind where the map has them. Others, made up, where the image is green between the houses."""
    rg = np.random.default_rng(5)
    info = {}
    for n in ('osm_villa', 'osm_pucon'):
        for t, g in elements(n + '.json'):
            if t.get('natural') == 'tree' and g.geom_type == 'Point':
                info[round(g.x), round(g.y)] = t
    _, g = read(f"select class,ST_AsWKB(geom) from {tab('land')} where class='tree'")
    T = []
    for q in g:
        t = info.get((round(q.x), round(q.y)), {})
        s = (t.get('species') or t.get('genus') or '').lower()
        try:
            h = float(t.get('height', '').split()[0])
        except (ValueError, IndexError):
            h = rg.uniform(6, 11)
        palm = 'palm' in t.get('leaf_type', '') or any(
            p in s for p in ('phoenix', 'trachycarpus', 'jubaea', 'washingtonia', 'cordyline')
        )
        kind = 2 if palm else 1 if t.get('leaf_type') == 'needleleaved' or any(p in s for p in CONIFER) else 0
        T.append((q.x, q.y, min(max(h, 2), 38), kind))
    T = np.array(T)
    k = np.load(WORK / 'kind.npy')
    for box, n in ((VILLA, 'villa'), (PUCON, 'pucon')):
        c = np.load(WORK / f'c_{n}.npy').astype('f4')
        v = (c[3] - c[0]) / (c[3] + c[0] + 1e-3)
        H, W = v.shape
        R = np.load(WORK / f'roads_{n}.npy')[1] / 255 * 14 - 6
        # dark and green: trees and bushes, not lawn
        i, j = np.mgrid[0:H, 0:W].reshape(2, -1)
        x, y = box[0] + (j + rg.random(j.size)) * 5, box[3] - (i + rg.random(i.size)) * 5
        p = (smooth(0.50, 0.72, v) * smooth(0.070, 0.045, c[1])).ravel()
        ok = rg.random(p.size) < p * 0.42
        ok &= sample(k.astype('f4'), MID, 10, x, y, 0) < 0.5
        ok &= sample(np.load(WORK / f'sd_{n}.npy'), box, 2.5, x, y) > 3
        ok &= sample(R, box, 2, x, y) > 0.6
        _, B = read(f"select ST_AsWKB(geom) from {tab('b')}")
        ok &= sample(cover(list(shapely.buffer(shapely.make_valid(B), 1.2)), box, 2.5), box, 2.5, x, y, 0) < 0.5
        marsh = cover(wetlands(), box, 5)
        ok &= marsh.ravel() < 0.5
        x, y, p = x[ok], y[ok], p[ok]
        from scipy.spatial import cKDTree

        far = cKDTree(T[:, :2]).query(np.column_stack([x, y]))[0] > 6
        x, y, p = x[far], y[far], p[far]
        print(n, 'from the image', len(x))
        T = np.vstack([T, np.column_stack([x, y, rg.uniform(3, 8, len(x)) + 3 * p, np.zeros(len(x))])])
    T = T[sample(np.load(WORK / 'sd_mid.npy'), MID, 10, T[:, 0], T[:, 1]) > -3]
    T = T[(T[:, 0] > MID[0]) & (T[:, 0] < MID[2]) & (T[:, 1] > MID[1]) & (T[:, 1] < MID[3])]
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
    print('trees', len(O), 'conifers', (O[:, 3] == 1).sum(), 'palms', (O[:, 3] == 2).sum(), len(D), 'squares')
    pack.write(
        'trees.bin',
        dict(tiles=D),
        [pack.diff(O[:, 0], 2), pack.diff(O[:, 1], 2), pack.planes(O[:, 2], 1), pack.planes(O[:, 3], 1)],
    )


if __name__ == '__main__':
    WEB.mkdir(exist_ok=True, parents=True)
    ALL = dict(terrain=terrain, images=images, streets=streets, woods=woods, trees=trees)
    for k in sys.argv[1:] or ALL:
        ALL[k]()
    pack.manifest()
