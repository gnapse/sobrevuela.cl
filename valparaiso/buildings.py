"""Every building of the bay: outline, height, kind of roof and two colours. The page makes the walls and the roofs (build.worker.js).

Heights, in this order: OSM height, OSM floors, Google Open Buildings 2.5D. The colour of the roof comes from the images. The colour of the walls is made up."""

import json, sys, zlib, numpy as np, shapely
from sklearn.isotonic import IsotonicRegression
from terrain import read, tab
from grid import *
import fire, heroes, pack

TILE = 1000
FLAT, GABLE, HIP, SHED = 0, 1, 2, 3
srgb = lambda *c: (np.array(c, 'f4') / 255) ** 2.2
# Walls of the hills, counted by eye in photos of the cerros: mostly cream, white, grey and bare metal, and one in three with a strong colour
QUIET = [
    (srgb(236, 226, 200), 16),
    (srgb(240, 238, 230), 17),
    (srgb(214, 198, 160), 13),
    (srgb(196, 178, 146), 9),
    (srgb(176, 172, 164), 10),
    (srgb(150, 142, 130), 6),
    (srgb(118, 86, 66), 6),
    (srgb(92, 74, 64), 4),
    (srgb(228, 206, 190), 5),
]
STRONG = [
    (srgb(212, 176, 104), 18),
    (srgb(206, 148, 74), 10),
    (srgb(150, 74, 60), 13),
    (srgb(188, 104, 78), 12),
    (srgb(84, 116, 152), 9),
    (srgb(132, 168, 188), 12),
    (srgb(98, 142, 120), 8),
    (srgb(150, 178, 150), 9),
    (srgb(142, 124, 156), 3),
    (srgb(206, 158, 156), 7),
    (srgb(92, 150, 150), 4),
]
TOWER = [
    (srgb(240, 238, 232), 44),
    (srgb(226, 216, 196), 24),
    (srgb(206, 190, 162), 14),
    (srgb(190, 186, 180), 10),
    (srgb(172, 118, 96), 3),
    (srgb(150, 140, 126), 6),
    (srgb(214, 178, 128), 6),
]
# Roofs where no image tells: rust, zinc, fibre cement, painted
ROOF = [
    (srgb(132, 66, 48), 24),
    (srgb(160, 82, 62), 12),
    (srgb(150, 146, 140), 26),
    (srgb(178, 174, 166), 12),
    (srgb(112, 102, 92), 14),
    (srgb(206, 204, 198), 6),
    (srgb(76, 104, 130), 3),
    (srgb(84, 110, 92), 3),
]


def pick(rg, L):
    w = np.array([x[1] for x in L], float)
    return L[rg.choice(len(L), p=w / w.sum())][0] * rg.uniform(0.82, 1.12)


def height80(G):
    """What Open Buildings says for each outline: the 80th percentile of the height inside."""
    from rasterio.features import rasterize
    from rasterio.transform import from_origin

    A = np.load(RAW / 'ob/bay.npy')
    H, W = A.shape[1:]
    lab = rasterize(
        ((g, i + 1) for i, g in enumerate(G)), out_shape=(H, W), transform=from_origin(BAY[0], BAY[3], 2, 2), dtype='i4'
    )
    m = (lab > 0) & (A[1] > 0.2)
    l, h = lab[m], A[0][m]
    o = np.lexsort((h, l))
    l, h = l[o], h[o]
    u, s, c = np.unique(l, return_index=True, return_counts=True)
    p = np.full(len(G), np.nan)
    p[u - 1] = h[s + (c * 0.8).astype(int).clip(0, c - 1)]
    return p


class Ground:
    """Heights: the samples of 4 m where there are, the bay elsewhere."""

    def __init__(s):
        s.L = [
            (np.load(WORK / f'z_{k}.npy'), b, r) for k, b, r in (('val_t', VAL, 4), ('vin', VIN, 4), ('bay_t', BAY, 8))
        ]

    def __call__(s, x, y):
        from scipy.ndimage import map_coordinates

        o = np.zeros(len(x))
        done = np.zeros(len(x), bool)
        for z, b, r in s.L:
            m = ~done & (x > b[0] + r) & (x < b[2] - r) & (y > b[1] + r) & (y < b[3] - r)
            o[m] = map_coordinates(z, [(b[3] - y[m]) / r - 0.5, (x[m] - b[0]) / r - 0.5], order=1)
            done |= m
        return o


def box4(g):
    """Four corners with the same area, the long side first, or None if the outline is not nearly a rectangle."""
    r = shapely.oriented_envelope(g)
    if r.geom_type != 'Polygon' or r.area < 1 or g.area / r.area < 0.80:
        return None
    r = shapely.affinity.scale(r, *(np.sqrt(g.area / r.area),) * 2)
    p = np.array(r.exterior.coords)[:4]
    if not r.exterior.is_ccw:
        p = p[::-1]
    if np.hypot(*(p[1] - p[0])) < np.hypot(*(p[2] - p[1])):
        p = np.roll(p, -1, 0)
    return p


def main():
    import shapely.affinity

    rows, G = read(
        f"select id,name,height,num_floors,class,roof_shape,src[1],ST_AsWKB(geom) from {tab('b')} order by id"
    )
    G = shapely.make_valid(G)
    c = shapely.centroid(G)
    cx, cy, ar = shapely.get_x(c), shapely.get_y(c), shapely.area(G)
    k = (cx > BAY[0] + 40) & (cx < BAY[2] - 40) & (cy > BAY[1] + 40) & (cy < BAY[3] - 40) & (ar > 16)
    rows = [r for r, q in zip(rows, k) if q]
    G, cx, cy, ar = G[k], cx[k], cy[k], ar[k]
    p = height80(G)
    ref = np.array([r[2] or (r[3] * 2.75 + 1 if r[3] else np.nan) for r in rows], float)
    t = np.isfinite(ref) & np.isfinite(p) & (ref > 2.4) & (ref < 110) & (ar > 40)
    rg = np.random.default_rng(1)
    i = rg.permutation(np.where(t)[0])
    a, b = i[: len(i) * 7 // 10], i[len(i) * 7 // 10 :]
    m = IsotonicRegression(out_of_bounds='clip').fit(p[a], ref[a])
    e = np.abs(m.predict(p[b]) - ref[b])
    print(
        'height: tagged',
        len(i),
        'error on those left out',
        e.mean().round(1),
        'm; over 30 m',
        e[ref[b] > 30].mean().round(1),
        'n',
        (ref[b] > 30).sum(),
    )
    cal = m.predict(np.nan_to_num(p, nan=0))
    Z = Ground()
    lost = fire.gone(G)
    print('burnt in 2024 and not there in 2025:', lost.sum())
    try:
        from roofs import colours

        roof, sure = colours(G)
    except (ImportError, FileNotFoundError) as x:
        print('no colours of roofs yet:', x)
        roof, sure = None, np.zeros(len(G), bool)
    zc = Z(cx, cy)
    B = {}
    src = dict(height=0, floors=0, google=0, none=0)
    kinds = [0] * 4
    put = lambda e: B.setdefault((int(e[0][0, 0] // TILE), int(e[0][0, 1] // TILE)), []).append(
        (e[0], max(e[1], -1), max(e[2], 0), *e[3:])
    )
    steps = 0
    for n, (r, g) in enumerate(zip(rows, G)):
        if any(r[0].startswith(k) for k in heroes.SKIP) or lost[n]:
            continue
        own = next((v for k, v in heroes.AS.items() if r[0].startswith(k)), None)
        rg = np.random.default_rng(zlib.crc32(r[0].encode()))
        if r[2]:
            h, s = r[2], 'height'
        elif r[3]:
            h, s = r[3] * 2.75 + 0.5, 'floors'
        elif np.isfinite(p[n]) and p[n] > 1:
            h, s = cal[n] * rg.uniform(0.92, 1.08), 'google'
        else:
            h, s = 3.1, 'none'
        src[s] += 1
        if (
            s == 'google'
            and ar[n] > 2500
            and r[4] in ('retail', 'warehouse', 'industrial', 'train_station', 'hangar', 'roof', None)
        ):
            h = min(h, 11)  # sheds: the model of the heights fails with them
        if s in ('google', 'none') and ar[n] < 60:
            h = min(h, 9)
        h = max(h, 2.7)
        if h < 14:
            h = max(1, round(h / 2.75)) * 2.75 + 0.3
        if own:
            h = own[0]
        parts = [q for q in getattr(g, 'geoms', [g]) if q.geom_type == 'Polygon' and q.area > 12]
        hill = zc[n] > 13
        for q in parts:
            quad = box4(q) if h < 13 and q.area < 900 else None
            if quad is not None:
                pts = quad
                w = np.hypot(*(quad[2] - quad[1]))
                f = rg.random()
                kind = GABLE if f < 0.50 else HIP if f < 0.66 else SHED if f < 0.88 and w < 11 else FLAT
                if q.area > 260 and kind == SHED:
                    kind = GABLE
            else:
                s_ = q.simplify(0.4)
                if s_.is_empty or s_.geom_type != 'Polygon':
                    continue
                pts = np.array(shapely.normalize(s_).exterior.coords)[:-1]
                pts = pts[::-1] if not shapely.LinearRing(pts).is_ccw else pts
                kind = FLAT
                if len(pts) > 60:
                    pts = np.array(q.simplify(1.5).exterior.coords)[:-1]
                    pts = pts[::-1] if not shapely.LinearRing(pts).is_ccw else pts
            kinds[kind] += 1
            z = Z(pts[:, 0], pts[:, 1])
            z0, z1 = z.min(), np.median(np.append(z, zc[n]))
            z1 = max(z1, z.max() - 2.2)  # the uphill side is never buried
            if h >= 13:
                wall, cls = pick(rg, TOWER), 2
            else:
                wall, cls = pick(rg, STRONG if ar[n] < 260 and rg.random() < (0.33 if hill else 0.20) else QUIET), 1
            if sure[n]:
                top = roof[n]
            else:
                top = pick(rg, ROOF) if h < 13 else np.array([0.30, 0.29, 0.27]) * rg.uniform(0.7, 1.25)
            if kind == FLAT and h >= 13 and sure[n]:
                top = 0.5 * top + 0.5 * top.mean()
            if own:
                _, wall, top, cls = own
                kind = FLAT
            # Terraced buildings of Reñaca and Concón
            elif h >= 8 and q.area > 150 and cy[n] > 4500 and cx[n] < 5200:
                e = heroes.stairs(q, h, Z, wall if h >= 13 else pick(rg, TOWER), top, int(rg.integers(256)))
                if e:
                    steps += 1
                    for v in e:
                        put(v)
                    continue
            put((pts, max(z0 - 0.6, -1), z1, h, kind, cls, wall, top, int(rg.integers(256))))
    for e in heroes.blocks(Z):
        put(e)
    print(steps, 'terraced')
    print(src, 'flat, gable, hip, shed:', kinds, 'colour of the roof measured', sure.mean().round(2))
    T, H, P = [], [], []
    for (i, j), L in sorted(B.items()):
        o = np.concatenate([b[0] for b in L])
        ox, oz = int(np.floor(o[:, 0].min())), int(np.floor(-o[:, 1].max()))
        e = pack.morton(
            np.array([(b[0][0, 0] - ox) / 4 for b in L]).astype(int),
            np.array([(-b[0][0, 1] - oz) / 4 for b in L]).astype(int),
        ).argsort(kind='stable')
        for q in e:
            pts, z0, z1, h, kind, cls, wall, top, seed = L[q]
            c8 = lambda c: np.round(255 * np.clip(c, 0, 1) ** (1 / 2.2)).astype(int).tolist()
            H.append(
                [
                    len(pts),
                    round((z0 + 2) * 20),
                    round((z1 + 2) * 20),
                    round(h * 20),
                    kind * 4 + cls,
                    *c8(wall),
                    *c8(top),
                    seed,
                ]
            )
            P.append(np.round(np.column_stack([pts[:, 0] - ox, -pts[:, 1] - oz]) * 20))
        T.append([len(L), sum(len(b[0]) for b in L), ox, oz])
    H, P = np.array(H), np.concatenate(P)
    assert H.min() >= 0 and P.min() >= 0 and P.max() < 65536 and H[:, :4].max() < 65536
    pack.write(
        'buildings.bin',
        dict(tiles=T),
        [
            pack.planes(H[:, 0], 1),
            pack.diff(H[:, 1], 2),
            pack.planes(H[:, 2] - H[:, 1], 2),
            pack.planes(H[:, 3], 2),
            *[pack.planes(H[:, j], 1) for j in range(4, 12)],
            pack.diff(P[:, 0], 2),
            pack.diff(P[:, 1], 2),
        ],
    )
    print(len(H), 'buildings', len(P), 'corners', len(T), 'tiles')


if __name__ == '__main__':
    main()
