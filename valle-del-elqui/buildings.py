"""The buildings of the towns: outlines of Overture, heights of OpenStreetMap or Google Open Buildings, colour of the roofs from the images. Writes data/web/buildings.bin, read by build.worker.js. From the one of valparaiso/, shorter."""

import sys, zlib, duckdb, numpy as np, shapely, shapely.affinity
from rasterio.features import rasterize
from rasterio.transform import from_origin
from pyproj import Transformer
from grid import *
from terrain import cells, sample
import pack

T = Transformer.from_crs(4326, CRS, always_xy=True).transform
FLAT, GABLE, HIP, SHED = range(4)
TILE = 1000
SKIP = ('Cruz del Tercer Milenio', 'Faro Monumental La Serena', 'Faro Monumental de La Serena')
WALL = [
    ((0.62, 0.58, 0.50), 5),
    ((0.70, 0.68, 0.64), 5),
    ((0.55, 0.42, 0.28), 2),
    ((0.50, 0.30, 0.20), 1.4),
    ((0.40, 0.46, 0.48), 1),
    ((0.60, 0.50, 0.25), 1),
]
ROOF = [((0.30, 0.29, 0.28), 4), ((0.34, 0.17, 0.11), 3), ((0.42, 0.40, 0.37), 3)]
TOWER = [((0.66, 0.63, 0.57), 4), ((0.58, 0.48, 0.38), 2), ((0.70, 0.69, 0.67), 3), ((0.45, 0.30, 0.22), 1)]


def pick(rg, L):
    w = np.array([x[1] for x in L], float)
    return np.array(L[rg.choice(len(L), p=w / w.sum())][0]) * rg.uniform(0.82, 1.12)


def inside(G, A, b, p):
    """Per outline: the value at the part p of the cells inside, in order."""
    H, W = A.shape
    lab = rasterize(
        ((g, i + 1) for i, g in enumerate(G)), out_shape=(H, W), transform=from_origin(b[0], b[3], 2, 2), dtype='i4'
    )
    m = (lab > 0) & np.isfinite(A)
    l, h = lab[m], A[m]
    o = np.lexsort((h, l))
    l, h = l[o], h[o]
    u, s, c = np.unique(l, return_index=True, return_counts=True)
    v = np.full(len(G), np.nan)
    v[u - 1] = h[s + (c * p).astype(int).clip(0, c - 1)]
    return v


def box4(g):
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


def town(k, a, put, count):
    b = NEAR[k]
    q = duckdb.connect()
    q.execute('load spatial')
    R = q.execute(
        f"select id,name,height,num_floors,class,ST_AsWKB(geom) from '{RAW}/b_{a}.parquet' order by id"
    ).fetchall()
    G = shapely.transform(
        shapely.from_wkb([bytes(r[-1]) for r in R]), lambda c: np.column_stack(T(c[:, 0], c[:, 1])) - np.array(C)
    )
    G = shapely.make_valid(G)
    c = shapely.centroid(G)
    x, y, ar = shapely.get_x(c), shapely.get_y(c), shapely.area(G)
    m = (x > b[0] + 30) & (x < b[2] - 30) & (y > b[1] + 30) & (y < b[3] - 30) & (ar > 16)
    R = [r for r, i in zip(R, m) if i]
    G, x, y, ar = G[m], x[m], y[m], ar[m]
    ob = np.load(RAW / f'ob/{k}.npy').astype('f4')
    p = inside(G, np.where(ob[1] > 0.2, ob[0], np.nan), b, 0.8)
    img = np.load(WORK / f'c_{k}.npy')[:3].astype('f4')
    S = shapely.buffer(G, -0.8)
    S = np.where(shapely.is_empty(S), G, S)
    roof = np.stack([inside(S, i, b, 0.6) for i in img], 1)
    B, r = cells(k)[:2]
    zz = np.load(WORK / f'z_{k}.npy')
    Z = lambda x, y: sample(zz, B, r, x, y)
    zc = Z(x, y)
    wet = sample((np.load(WORK / 'w_mid.npy') == 1).astype('f4'), MID, 10, x, y) > 0.4
    for n, (w, g) in enumerate(zip(R, G)):
        if w[1] in SKIP or zc[n] < 1 or wet[n] or np.hypot(x[n] + 46545, y[n] - 12200) < 34:
            continue
        # the observatory of Mamalluca has models
        if (17395 < x[n] < 17477 and 9100 < y[n] < 9220) or np.hypot(x[n] - 17504, y[n] - 9262) < 5:
            continue
        rg = np.random.default_rng(zlib.crc32(w[0].encode()))
        if w[2]:
            h, s = w[2], 'height'
        elif w[3]:
            h, s = w[3] * 2.75 + 0.5, 'floors'
        elif p[n] > 1:
            h, s = p[n] * 1.15, 'google'
        else:
            h, s = 3.1, 'none'
        count[s] = count.get(s, 0) + 1
        if s == 'google' and ar[n] > 2500:
            h = min(h, 11)
        if s == 'google' and x[n] < -44000:
            h = min(h * 0.75, 9)  # on the hills and piers of Coquimbo the slope and the ships count as height
        if s in ('google', 'none') and ar[n] < 400:
            h = min(h, 3.1 if ar[n] < 60 or rg.random() < 0.45 else 5.8)
        h = max(h, 2.7)
        if h < 14:
            h = max(1, round(h / 2.75)) * 2.75 + 0.3
        for g_ in (v for v in getattr(g, 'geoms', [g]) if v.geom_type == 'Polygon' and v.area > 12):
            quad = box4(g_) if h < 13 and g_.area < 900 else None
            kind = FLAT
            if quad is not None:
                pts = quad
                f = rg.random()
                kind = GABLE if f < 0.45 else HIP if f < 0.60 else SHED if f < 0.75 and g_.area < 200 else FLAT
            else:
                e = g_.simplify(0.6)
                if e.is_empty or e.geom_type != 'Polygon':
                    continue
                pts = np.array(e.exterior.coords)[:-1]
                if len(pts) > 60:
                    pts = np.array(g_.simplify(1.5).exterior.coords)[:-1]
                pts = pts if shapely.LinearRing(pts).is_ccw else pts[::-1]
            z = Z(pts[:, 0], pts[:, 1])
            z0, z1 = z.min(), max(np.median(np.append(z, zc[n])), z.max() - 2.2)
            wall, cls = (pick(rg, TOWER), 2) if h >= 13 else (pick(rg, WALL), 1)
            t = roof[n] if np.isfinite(roof[n]).all() else pick(rg, ROOF)
            if h >= 13:
                t = 0.5 * t + 0.5 * t.mean()
            put((pts, max(z0 - 0.6, -1), max(z1, 0), h, kind, cls, wall, t.clip(0.03, 0.75), int(rg.integers(256))))


def main():
    B, count = {}, {}
    put = lambda e: B.setdefault((int(e[0][0, 0] // TILE), int(e[0][0, 1] // TILE)), []).append(e)
    for k, a in (('costa', 'coast'), ('vicuna', 'valley'), ('pisco', 'valley'), ('mamalluca', 'valley')):
        town(k, a, put, count)
        print(k, count, flush=True)
    t, H, P = [], [], []
    for (i, j), L in sorted(B.items()):
        o = np.concatenate([b[0] for b in L])
        ox, oz = int(np.floor(o[:, 0].min())), int(np.floor(-o[:, 1].max()))
        e = pack.morton(
            np.array([(b[0][0, 0] - ox) / 4 for b in L]).astype(int),
            np.array([(-b[0][0, 1] - oz) / 4 for b in L]).astype(int),
        )
        low = int(np.floor(min(b[1] for b in L)))  # each square counts its heights from its lowest house
        for q in e.argsort(kind='stable'):
            pts, z0, z1, h, kind, cls, wall, top, seed = L[q]
            c8 = lambda c: np.round(255 * np.clip(c, 0, 1) ** (1 / 2.2)).astype(int).tolist()
            H.append(
                [
                    len(pts),
                    round((z0 - low) * 20),
                    round((z1 - low) * 20),
                    round(h * 20),
                    kind * 4 + cls,
                    *c8(wall),
                    *c8(top),
                    seed,
                ]
            )
            P.append(np.round(np.column_stack([pts[:, 0] - ox, -pts[:, 1] - oz]) * 20))
        t.append([len(L), sum(len(b[0]) for b in L), ox, oz, low])
    H, P = np.array(H), np.concatenate(P)
    assert H.min() >= 0 and P.min() >= 0 and P.max() < 65536 and H[:, :4].max() < 60000, (H.min(0), H.max(0), P.max())
    pack.write(
        'buildings.bin',
        dict(tiles=t),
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
    print(len(H), 'buildings', len(P), 'corners', len(t), 'tiles')


if __name__ == '__main__':
    main()
