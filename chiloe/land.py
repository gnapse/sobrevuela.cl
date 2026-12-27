"""Makes the files of the whole landscape from data/raw/wide: heights, ground colour, woods, houses, horizon. wide.py goes first.

land.py [heights colour streaks woods houses roads horizon grids]: without names, all of them, in this order. Writes data/web/."""

import sys, duckdb, numpy as np, shapely
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
from rasterio.features import rasterize
from rasterio.transform import from_origin
from scipy import ndimage as nd
from grid import *
import pack

W = RAW / 'wide'
H10, L10 = (MID[3] - MID[1]) // 10, (MID[2] - MID[0]) // 10
TILE = 2000  # metres, the squares of the houses


def smooth(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def read(k, s, w='true'):
    q = duckdb.connect()
    q.execute('load spatial')
    r = q.execute(f"select {s},ST_AsWKB(geom) from '{W}/{k}.parquet' where {w}").fetchall()
    g = shapely.transform(shapely.from_wkb([bytes(x[-1]) for x in r]), lambda c: np.column_stack(utm(c[:, 0], c[:, 1])))
    return [x[:-1] for x in r], g


def mask(gs, r=10):
    s = (MID[3] - MID[1]) // r, (MID[2] - MID[0]) // r
    gs = [(g, 1) for g in gs if not g.is_empty]
    return (
        rasterize(gs, out_shape=s, transform=from_origin(MID[0], MID[3], r, r), dtype='u1') if gs else np.zeros(s, 'u1')
    )


def band(b):
    """Reflectance on 3 December 2026. The four tiles overlap."""
    a = np.max([np.load(W / f's2_{t}_{b}.npy') for t in ('WU', 'WT', 'XU', 'XT')], 0).astype('f4')
    return ((a - 1000) / 10000).clip(0.002)  # 1000: offset of ESA since 2022


def heights():
    """Every 20 m, on the corners of the cells. The shore comes from the map, finer than the heights, so that it does not have steps."""
    rows, g = read('water', 'class,subtype', "ST_Dimension(geom)=2")
    sea = mask([x for (c, t), x in zip(rows, g) if t == 'ocean' or c in ('ocean', 'river', 'bay', 'strait')], 5)
    d = (nd.distance_transform_edt(sea == 0) - nd.distance_transform_edt(sea > 0)) * 5  # + on land
    z = np.load(W / 'dem.npy')
    z = nd.gaussian_filter(z, 0.9)
    H, L = z.shape
    I = np.meshgrid(np.arange(H + 1), np.arange(L + 1), indexing='ij')
    z = nd.map_coordinates(z, [I[0] - 0.5, I[1] - 0.5], order=1, mode='nearest')
    d = nd.map_coordinates(d, [I[0] * 4 - 0.5, I[1] * 4 - 0.5], order=1, mode='nearest')
    # The same slope on both sides of the shore, so that the water meets the land where the map says
    up = np.where(d < 20, d * 0.05, 1 + (d - 20) * 0.6)
    z = np.where(d > 0, np.minimum(np.maximum(z, 1.2), up), np.maximum(d, -400) * 0.05)
    np.save(WORK / 'z_mid.npy', z.astype('f4'))
    np.save(WORK / 'sea.npy', sea)
    print('heights', z.shape, z.min(), z.max(), 'sea', sea.mean().round(3))


def colour():
    f = np.stack([band(b) for b in ('B04', 'B03', 'B02')])
    n = band('B08')
    np.save(WORK / 'ndvi.npy', ((n - f[0]) / (n + f[0])).astype('f2'))
    np.save(WORK / 'green.npy', f[1].astype('f2'))
    sea = np.load(WORK / 'sea.npy')
    sea = sea.reshape(H10, 2, L10, 2).mean((1, 3))
    lake = mask(
        [
            x
            for x in read(
                'water', 'class', "ST_Dimension(geom)=2 and class in ('lake','pond','reservoir','lagoon','water')"
            )[1]
        ]
    )
    np.save(WORK / 'lake.npy', lake)
    # Under the sea there is mud. Near the shore the image keeps its colour: beaches and rocks that the tide leaves
    k = nd.gaussian_filter((sea > 0.5).astype('f4'), 1.2)
    wet = n < f[1]
    k = np.maximum(k, nd.gaussian_filter((wet & (nd.binary_dilation(sea > 0, iterations=6))).astype('f4'), 0.7))
    i = nd.distance_transform_edt(k > 0.25, return_distances=False, return_indices=True)
    f = np.where(k > 0.25, f[:, i[0], i[1]], f)
    # The nearest colours make rays under the open sea: there it is all one mud
    out_ = smooth(2, 7, nd.distance_transform_edt(sea > 0.5))
    f = f + (np.array([0.075, 0.068, 0.05], 'f4')[:, None, None] - f) * out_
    a = (f * 1.5).clip(0, 1)
    a = np.where(a <= 0.0031308, a * 12.92, 1.055 * a ** (1 / 2.4) - 0.055)
    a = (a * 255 + 0.5).astype('u1').transpose(1, 2, 0)
    # Fourth channel: 128 in a lake, and from 255 down to 220 the more is built
    city = nd.gaussian_filter(mask(read('b', 'id')[1], 5).reshape(H10, 2, L10, 2).mean((1, 3)), 1.2)
    w = 255 - (city * 2).clip(0, 1) * 35
    w += (128 - w) * nd.gaussian_filter(lake.astype('f4'), 0.6).clip(0, 1)
    w = w.astype('u1')
    im = Image.fromarray(np.dstack([a, w]))

    def out(j):
        n_, i_ = j
        i_.save(WEB / n_, quality=72, speed=6, subsampling='4:2:0')
        print(n_, i_.size, round((WEB / n_).stat().st_size / 1e6, 2), 'MB')

    with ThreadPoolExecutor(2) as e:
        list(e.map(out, [('mid.avif', im), ('mid-m.avif', im.resize((L10 // 2, H10 // 2), Image.LANCZOS))]))


def streaks():
    """The marks of the wind and the currents on the water, and the farms, as the image of 3 December 2026 shows them: how much lighter each point is than the water around it."""
    g = np.mean([band(b) for b in ('B04', 'B03', 'B02')], 0)
    s = (np.load(WORK / 'sea.npy').reshape(H10, 2, L10, 2).min((1, 3)) > 0) & (np.load(WORK / 'ndvi.npy') < 0.1)
    s = nd.binary_erosion(s, iterations=2).astype('f4')
    k = 12  # the slow part, in squares of 120 m
    h, w = H10 // k, L10 // k
    lo = lambda a: a[: h * k, : w * k].reshape(h, k, w, k).mean((1, 3))
    soft = nd.gaussian_filter(lo(np.minimum(g, 0.09) * s), 14) / nd.gaussian_filter(lo(s), 14).clip(0.002)
    y, x = np.meshgrid((np.arange(H10) + 0.5) / k - 0.5, (np.arange(L10) + 0.5) / k - 0.5, indexing='ij')
    soft = nd.map_coordinates(soft, [y, x], order=1, mode='nearest')
    d = (g - soft) * nd.gaussian_filter(s, 1)
    im = Image.fromarray(((0.5 + 0.5 * np.tanh(d / 0.016)) * 255 + 0.5).astype('u1'))
    for n, i in (('water.avif', im), ('water-m.avif', im.resize((L10 // 2, H10 // 2), Image.LANCZOS))):
        i.save(WEB / n, quality=55, speed=6)
        print(n, i.size, round((WEB / n).stat().st_size / 1e6, 2), 'MB')


def woods():
    """What grows in each cell of 10 m: 0 nothing, 1 a hedge or a lone tree, 2 young or open wood, 3 forest. The page plants the trees."""
    v, g = np.load(WORK / 'ndvi.npy').astype('f4'), np.load(WORK / 'green.npy').astype('f4')
    dark = nd.gaussian_filter(((v > 0.74) & (g < 0.046)).astype('f4'), 0.6)
    half = nd.gaussian_filter(((v > 0.68) & (g < 0.056)).astype('f4'), 0.6)
    # A row of trees between two fields: darker than what is around it
    row = (v > 0.6) & (g < 0.8 * nd.uniform_filter(g, 9)) & (g < 0.062)
    k = np.where(dark > 0.5, 3, np.where(half > 0.5, 2, np.where(row, 1, 0))).astype('u1')
    sea, lake = np.load(WORK / 'sea.npy').reshape(H10, 2, L10, 2).max((1, 3)), np.load(WORK / 'lake.npy')
    k[(sea > 0) | (lake > 0)] = 0
    rows, l = read(
        'roads',
        'class',
        "subtype='road' and class in ('motorway','trunk','primary','secondary','tertiary','residential','unclassified')",
    )
    k[mask([x.buffer(5) for x in l]) > 0] = 0
    _, b = read('b', 'id')
    k[mask([x.buffer(2) for x in b]) > 0] = 0
    np.save(WORK / 'woods.npy', k)
    print('woods', (np.bincount(k.ravel(), minlength=4) / k.size).round(3))
    # Four cells in a byte. Each byte minus the one over it, so that it packs better
    q = k.reshape(H10, L10 // 4, 4)
    q = q[..., 0] | q[..., 1] << 2 | q[..., 2] << 4 | q[..., 3] << 6
    q = q ^ np.vstack([q[:1] * 0, q[:-1]])
    pack.write('woods.bin', dict(rows=H10, cols=L10, x0=MID[0], z0=-MID[3], step=10), [q.tobytes()])


def houses():
    """Every building outside the detail of Castro, as rectangles. Height by its size: no source has it for the countryside."""
    from prep import cut

    f = np.stack([band(b) for b in ('B04', 'B03', 'B02')])
    rows, g = read('b', 'id,num_floors,height')
    c = shapely.centroid(g)
    x, y, ar = shapely.get_x(c), shapely.get_y(c), shapely.area(g)
    m = (x > MID[0] + 50) & (x < MID[2] - 50) & (y > MID[1] + 50) & (y < MID[3] - 50) & (ar > 14)
    m &= ~((x > BOX[0] + 6) & (x < BOX[2] - 6) & (y > BOX[1] + 6) & (y < BOX[3] - 6))
    print('buildings', len(g), 'here', m.sum())
    by = {}
    r = np.random.default_rng(3)
    for i in np.flatnonzero(m):
        p = shapely.make_valid(g[i])
        if p.geom_type != 'Polygon':
            p = max(
                (q for q in getattr(p, 'geoms', [p]) if q.geom_type == 'Polygon'), key=lambda q: q.area, default=None
            )
            if p is None:
                continue
        fl, h = rows[i][1:]
        h = h or (fl * 2.8 if fl else (2.6 if ar[i] < 45 else 3 if r.random() < 0.55 or ar[i] > 180 else 5.2))
        if ar[i] > 400:
            h = max(h, 5)
        col = (0, 0, 0)
        if ar[i] > 350:  # wide enough for the image to have its colour
            q = f[:, int((MID[3] - y[i]) / 10), int((x[i] - MID[0]) / 10)]
            col = tuple((q * 500).round().clip(1, 250).astype(int).tolist())
        s = int(r.integers(256))
        for X, Y, l, w, a in cut(p):
            if l < 2.5 or w < 2:
                continue
            t = int(X // TILE), int(Y // TILE)
            by.setdefault(t, []).append(
                [
                    (X - t[0] * TILE) * 20,
                    (Y - t[1] * TILE) * 20,
                    l * 20,
                    w * 20,
                    (a % np.pi) * 10000,
                    min(h, 12) * 20,
                    *col,
                    s,
                ]
            )
    T, O = [], []
    for t, l in sorted(by.items()):
        l = np.round(np.array(l)).astype(int)
        O.append(l[pack.morton(l[:, 0] // 40, l[:, 1] // 40).argsort()])
        T.append([len(l), t[0] * TILE, t[1] * TILE])
    O = np.concatenate(O)
    print('rectangles', len(O), 'squares', len(T))
    pack.write(
        'houses.bin',
        dict(tiles=T),
        [
            pack.diff(O[:, 0], 2),
            pack.diff(O[:, 1], 2),
            *[pack.planes(O[:, j], 2) for j in (2, 3, 4)],
            *[pack.planes(O[:, j], 1) for j in range(5, 10)],
        ],
    )


WIDE = dict(
    trunk=9,
    primary=8,
    secondary=7,
    tertiary=6.5,
    residential=6,
    living_street=5,
    unclassified=4.6,
    unknown=4,
    service=4,
    track=3,
)


def roads():
    """The roads outside the detail of Castro, as lines with a point every 12 m at most. Paved or not: from the map; where it does not say, by the kind of road."""
    rows, g = read('roads', 'class,surface', "subtype='road'")
    room = shapely.difference(
        shapely.box(MID[0] + 60, MID[1] + 60, MID[2] - 60, MID[3] - 60),
        shapely.box(BOX[0] + 4, BOX[1] + 4, BOX[2] - 4, BOX[3] - 4),
    )
    by, said = {}, 0
    for (c, s), x in zip(rows, g):
        if c not in WIDE:
            continue
        said += s is not None
        hard = (
            s in ('paved', 'paving_stones', 'metal')
            if s
            else c in ('trunk', 'primary', 'secondary', 'residential', 'living_street')
        )
        x = shapely.segmentize(shapely.simplify(shapely.intersection(x, room), 0.4), 12)
        for q in getattr(x, 'geoms', [x]):
            p = np.round(shapely.get_coordinates(q) * 4).astype(int)
            if len(p) < 2:
                continue
            m = p.mean(0) / 4
            by.setdefault((int(m[0] // 4000), int(m[1] // 4000)), []).append((p, WIDE[c] * 10, hard))
    P, N, K, T = [], [], [], []
    for t, l in sorted(by.items()):
        T.append(len(l))
        for p, w, h in l:
            P.append(p)
            N.append(len(p))
            K.append(int(w) * 2 + h)
    P = np.concatenate(P)
    print('roads', len(N), 'points', len(P), 'surface known', said)
    pack.write(
        'roads.bin',
        dict(tiles=T, points=len(P)),
        [pack.planes(N, 2), pack.planes(K, 1), pack.diff(P[:, 0], 4), pack.diff(P[:, 1], 4)],
    )


def horizon():
    """Colour every 100 m and the sea in the fourth channel."""
    f = np.load(W / 'far_c.npy') / 10000
    z = np.repeat(np.repeat(np.load(W / 'far_z.npy'), 2, 0), 2, 1)
    # The mosaic has holes in the brightest snow
    i = nd.distance_transform_edt((f.max(0) <= 0) & (z > 0.5), return_distances=False, return_indices=True)
    f = f[:, i[0], i[1]]
    # The same colours as the image of December, where both have them
    i, j = (FAR[3] - MID[3]) // 100, (MID[0] - FAR[0]) // 100
    h, w = H10 // 10, L10 // 10
    land = np.load(WORK / 'sea.npy').reshape(h, 20, w, 20).max((1, 3)) == 0
    k = []
    for n, b in enumerate(('B04', 'B03', 'B02')):
        k.append(
            np.median(band(b).reshape(h, 10, w, 10).mean((1, 3))[land])
            * 1.5
            / np.median(f[n, i : i + h, j : j + w][land])
        )
    print('colours', np.round(k, 2))
    f = f * np.array(k, 'f4')[:, None, None]
    sea = nd.gaussian_filter((z < 0.5).astype('f4'), 0.7)
    f = np.where(f > 0.5, 0.5 + 0.42 * (1 - np.exp(-(f - 0.5) / 0.4)), f)
    a = np.where(f <= 0.0031308, f * 12.92, 1.055 * f.clip(1e-5) ** (1 / 2.4) - 0.055)
    a = (a.clip(0, 1) * 255 + 0.5).astype('u1').transpose(1, 2, 0)
    im = Image.fromarray(np.dstack([a, np.full_like(a[..., 0], 255)]))
    for n, i in (('far.avif', im), ('far-m.avif', im.resize((im.width // 2, im.height // 2), Image.LANCZOS))):
        i.save(WEB / n, quality=72, speed=6, subsampling='4:2:0')
        print(n, i.size, round((WEB / n).stat().st_size / 1e6, 2), 'MB')


def grids():
    """The heights for the page, for computers and for phones."""
    for sfx, m in (('', 1), ('-m', 2)):
        G, P = {}, []
        z = np.load(WORK / 'z_mid.npy')
        far = np.load(W / 'far_z.npy')
        far = np.where(far < 0.5, -30, far)
        x, y = np.arange(0, far.shape[1] * 200 + 1, 400), np.arange(0, far.shape[0] * 200 + 1, 400)
        far = nd.map_coordinates(
            nd.gaussian_filter(far, 0.7),
            np.meshgrid(y / 200 - 0.5, x / 200 - 0.5, indexing='ij'),
            order=1,
            mode='nearest',
        )
        if m > 1:
            # Every second point, after a little smoothing on land. The shore stays
            z = np.where(z > 2, nd.gaussian_filter(z, 0.7), z)[::2, ::2]
        for k, a, s, u, b in (('mid', z, 20 * m, 0.2, MID), ('far', far, 400, 1, FAR)):
            G[k] = dict(x0=b[0], z0=-b[3], step=s, rows=a.shape[0], cols=a.shape[1], unit=u)
            P.append(pack.grid(a, u))
        pack.write(f'land{sfx}.bin', G, P)


if __name__ == '__main__':
    for d in (WORK, WEB):
        d.mkdir(parents=True, exist_ok=True)
    for k in sys.argv[1:] or ('heights', 'colour', 'streaks', 'woods', 'houses', 'roads', 'horizon', 'grids'):
        globals()[k]()
    pack.manifest()
