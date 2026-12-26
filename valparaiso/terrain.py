"""Heights. Copernicus has 30 m and measures roofs. Here the buildings are taken off, and the slope between two streets is made steeper, so that the streets stay level from side to side: that is how the hills of Valparaíso are built.

terrain.py: writes data/work/z_bay.npy (8 m), z_val.npy and z_vin.npy (4 m), z_far.npy (120 m)."""

import sys, time, duckdb, numpy as np, rasterio
from rasterio.features import rasterize
from rasterio.warp import reproject, Resampling
from scipy import ndimage as nd
from shapely import from_wkb, transform as sht
from pyproj import Transformer
from grid import *

T = Transformer.from_crs(4326, CRS, always_xy=True).transform
SEA = -5.0  # drawn bottom of the sea
# Upper stations of funiculars, metres above the sea. Wikipedia in Spanish gives 47 for Concepción and a rise of 39 and 35 for the others
TOP = {'Ascensor Concepción': 47, 'Ascensor el Peral': 44, 'Ascensor Reina Victoria': 48}


def read(sql):
    q = duckdb.connect()
    q.execute('load spatial')
    r = q.execute(sql).fetchall()
    g = sht(from_wkb([bytes(x[-1]) for x in r]), lambda c: np.column_stack(T(c[:, 0], c[:, 1])) - np.array(C))
    return [x[:-1] for x in r], g


def tab(k):
    return f"'{RAW}/{k}.parquet'"


def cop(box, r):
    t, s = grid(box, r)
    o = np.full(s, np.nan, 'f4')
    for f in sorted((RAW / 'dem').glob('*.tif')):
        a = np.full(s, np.nan, 'f4')
        with rasterio.open(f) as d:
            reproject(
                rasterio.band(d, 1),
                a,
                dst_transform=t,
                dst_crs=f'EPSG:{CRS}',
                resampling=Resampling.cubic if r < 60 else Resampling.average,
                dst_nodata=np.nan,
            )
        o = np.where(np.isfinite(a), a, o)
    return np.nan_to_num(o)


def tr(box, r):
    from rasterio.transform import from_origin

    return from_origin(box[0], box[3], r, r)


def sea(box, r):
    _, g = read(f'select ST_AsWKB(geom) from {tab("water")} where class=\'ocean\' and ST_Area(geom)>0')
    _, s = grid(box, r)
    return rasterize([(x, 1) for x in g], out_shape=s, transform=tr(box, r), dtype='u1').astype(bool)


def roofs(box, r):
    """Mean height of what is built, in metres, on this grid."""
    B = np.load(RAW / 'ob/bay.npy', mmap_mode='r')
    a = (np.minimum(B[0], 11) * (B[1] > 0.3)).astype('f4')
    k = r // 2
    a = a.reshape(a.shape[0] // k, k, a.shape[1] // k, k).mean((1, 3))
    y, x = (BAY[3] - box[3]) // r, (box[0] - BAY[0]) // r
    _, s = grid(box, r)
    return a[y : y + s[0], x : x + s[1]]


def solve(box, r, steps=140):
    t0 = time.time()
    _, s = grid(box, r)
    w = sea(box, r)
    D = cop(box, r)
    sg = 6 / r
    G = lambda a: nd.gaussian_filter(a, sg, truncate=3, mode='nearest')
    D = D - 0.62 * G(roofs(box, r))
    D[w] = 0
    D = np.maximum(D, np.where(w, 0, 1.8))
    # flat part: the lowest ground around, because towers hide the streets
    low = nd.gaussian_filter(nd.percentile_filter(D[:: max(1, 16 // r), :: max(1, 16 // r)], 25, size=9), 1.5)
    low = nd.zoom(low, (s[0] / low.shape[0], s[1] / low.shape[1]), order=1)
    flat = np.clip((11 - low) / 4, 0, 1) * np.clip((low + 17 - D) / 6, 0, 1) * ~w
    D = D * (1 - flat) + np.minimum(low, 4 + low * 0.35) * flat
    # streets: pairs of points along them and across them
    rows, L = read(
        f"select class,subtype,name,ST_AsWKB(geom) from {tab('roads')} where subtype in ('road','rail') and class not in ('steps','path','track','footway')"
    )
    A, B_, W = [], [], []
    ends = []
    for (c, sub, n), g in zip(rows, L):
        x0, y0, x1, y1 = g.bounds
        if x1 < box[0] or x0 > box[2] or y1 < box[1] or y0 > box[3]:
            continue
        if c == 'funicular':
            if n in TOP:
                ends.append((g.coords[0], g.coords[-1], TOP[n]))
            continue
        k = max(2, int(g.length / r))
        d = np.linspace(0, g.length, k)
        P = np.array([g.interpolate(v).coords[0] for v in d])
        t = np.gradient(P, axis=0)
        t /= np.hypot(*t.T)[:, None] + 1e-9
        m = np.stack([-t[:, 1], t[:, 0]], 1) * max(3.2, r * 0.6)
        A += [P + m, P[1:]]
        B_ += [P - m, P[:-1]]
        W += [np.full(k, 1.0), np.full(k - 1, 0.10)]
    A, B_, W = np.concatenate(A), np.concatenate(B_), np.concatenate(W)

    def cells(P):
        c, q = (P[:, 0] - box[0]) / r - 0.5, (box[3] - P[:, 1]) / r - 0.5
        j, i = np.floor(c).astype(int), np.floor(q).astype(int)
        ok = (i >= 0) & (j >= 0) & (i < s[0] - 1) & (j < s[1] - 1)
        return i, j, q - i, c - j, ok

    ia, ja, ua, va, oa = cells(A)
    ib, jb, ub, vb, ob = cells(B_)
    k = oa & ob
    n = s[0] * s[1]

    def weights(i, j, u, v):
        i, j, u, v = i[k], j[k], u[k], v[k]
        q = i * s[1] + j
        return np.concatenate([q, q + 1, q + s[1], q + s[1] + 1]), np.concatenate(
            [(1 - u) * (1 - v), (1 - u) * v, u * (1 - v), u * v]
        )

    from scipy.sparse import csr_matrix, coo_matrix

    m = k.sum()
    qa, wa = weights(ia, ja, ua, va)
    qb, wb = weights(ib, jb, ub, vb)
    M = csr_matrix(
        (np.concatenate([wa, -wb]).astype('f4'), (np.tile(np.arange(m), 8), np.concatenate([qa, qb]))), shape=(m, n)
    )
    M = M.T @ (M.multiply(W[k][:, None].astype('f4'))).tocsr() * (4 / r)
    lap = lambda z: nd.laplace(z, mode='nearest')
    keep = w * 5.0 + flat * 1.0
    rhs = G(D) + keep * D
    yy, xx = np.mgrid[0 : s[0], 0 : s[1]]
    for p, q, h in ends:
        e = [(int((box[3] - a[1]) / r), int((a[0] - box[0]) / r)) for a in (p, q)]
        if all(1 < i < s[0] - 2 and 1 < j < s[1] - 2 for i, j in e):
            e = max(e, key=lambda k: nd.gaussian_filter(D, 3)[k])
            k = np.exp(-(((yy - e[0]) ** 2 + (xx - e[1]) ** 2) * r * r) / (2 * 14**2))
            print('  upper station', round(float(D[e]), 1), 'to', h)
            D += k * (h - D[e])

    def F(z):
        return G(G(z)) + keep * z + 0.35 * lap(lap(z)) * (4 / r) ** 2 + (M @ z.ravel()).reshape(s)

    rhs = G(D) + keep * D
    z = D.astype('f4')
    e = rhs - F(z)
    p = e.copy()
    g0 = g = float((e * e).sum(dtype='f8'))
    for i in range(steps):
        q = F(p)
        a = g / float((p * q).sum(dtype='f8'))
        z += a * p
        e -= a * q
        h = float((e * e).sum(dtype='f8'))
        if h < 1e-8 * g0:
            break
        p = e + h / g * p
        g = h
    z = np.where(w, SEA, np.maximum(z, 1.6))
    print(
        box,
        r,
        s,
        i,
        'steps',
        round(time.time() - t0),
        's, change',
        np.percentile(np.abs(z - D)[~w], [50, 90, 99]).round(1),
    )
    return z.astype('f4')


if __name__ == '__main__':
    J = sys.argv[1:] or ['far', 'val', 'vin', 'bay']
    if 'far' in J:
        z = cop(FAR, 120)
        np.save(WORK / 'z_far.npy', z)
        print('far', z.shape, z.max())
    for k, b in (('val', VAL), ('vin', VIN)):
        if k in J:
            e = [b[0] - 256, b[1] - 256, b[2] + 256, b[3] + 256]
            np.save(WORK / f'z_{k}.npy', solve(e, 4)[64:-64, 64:-64])
    if 'bay' in J:
        np.save(WORK / 'z_bay.npy', solve(BAY, 8, 90))
