"""Trees where the 2 m images show dark, dense green next to brighter ground: rows along the fields, gardens, the river. Not real trees one by one. The vineyards are not trees: they are wide and even. Writes data/web/trees.bin. From the one of valparaiso/."""

import json, numpy as np, shapely
from scipy import ndimage as nd
from rasterio.features import rasterize
from rasterio.transform import from_origin
import duckdb
from pyproj import Transformer
from grid import *
import pack

TILE = 500
T_ = Transformer.from_crs(4326, CRS, always_xy=True).transform


def one(k, a, seed):
    b, rg = NEAR[k], np.random.default_rng(seed)
    c = np.load(WORK / f'c_{k}.npy').astype('f4')
    l, nd_ = c[:3].mean(0), (c[3] - c[0]) / (c[3] + c[0] + 1e-3)
    q = duckdb.connect()
    q.execute('load spatial')
    G = shapely.from_wkb(
        [bytes(r[0]) for r in q.execute(f"select ST_AsWKB(geom) from '{RAW}/b_{a}.parquet'").fetchall()]
    )
    G = shapely.transform(G, lambda p: np.column_stack(T_(p[:, 0], p[:, 1])) - np.array(C))
    m = shapely.box(*b).intersects(G)
    houses = rasterize([(g, 1) for g in G[m]], l.shape, transform=from_origin(b[0], b[3], 2, 2), dtype='u1').astype(
        bool
    )
    # A crown is darker than what is 8 to 16 m around it, or stands on ground with texture. A vineyard is even
    wide = nd.uniform_filter(l, 13)
    dev = np.sqrt((nd.uniform_filter(l * l, 7) - nd.uniform_filter(l, 7) ** 2).clip(0)) / wide
    p = (
        np.clip((nd_ - 0.25) / 0.2, 0, 1)
        * np.clip((0.115 - l) / 0.03, 0, 1)
        * np.clip((dev - 0.10) / 0.10, 0, 1)
        * ~houses
    )
    print(k, 'share', (p > 0.4).mean().round(3))
    s = 3  # one try for every cell of 6 m
    h, w = p.shape[0] // s, p.shape[1] // s
    i, j = np.mgrid[0:h, 0:w].reshape(2, -1)
    y, x = (i + rg.random(len(i))) * s, (j + rg.random(len(j))) * s
    v = p[y.astype(int), x.astype(int)]
    t = rg.random(len(v)) < v * 0.42
    d = np.clip(3.2 + 5 * v[t] * rg.uniform(0.5, 1.2, t.sum()), 2.5, 9)
    return np.column_stack([b[0] + x[t] * 2, -(b[3] - y[t] * 2), d])


def lone(k, a=0.62):
    """Single trees of a dry slope, too few for the colour of 8 m: dark spots of the grey image, away from the houses."""
    b = NEAR[k]
    l = nd.gaussian_filter(np.load(WORK / f'c_{k}.npy')[:3].astype('f4').mean(0), 0.6)
    m = l < a * nd.median_filter(l, 21)
    n, _ = nd.label(m)
    i = np.arange(1, n.max() + 1)
    s = nd.sum(m, n, i) * 4
    y, x = np.array(nd.center_of_mass(m, n, i)).T
    t = (s > 11) & (s < 130)
    x, y, s = b[0] + (x[t] + 0.5) * 2, -(b[3] - (y[t] + 0.5) * 2), s[t]
    # not on the roofs nor in the shadow of the observatory
    far = np.ones(len(x), bool)
    for u, v, r in ((17427, -9122, 21), (17461, -9184, 16), (17431, -9198, 8), (17449, -9205, 11)):
        far &= np.hypot(x - u, y - v) > r
    print(k, far.sum(), 'single trees')
    return np.column_stack([x, y, np.clip(1.15 * np.sqrt(s), 3, 8)])[far]


if __name__ == '__main__':
    P = np.concatenate(
        [one('vicuna', 'valley', 1), one('pisco', 'valley', 2), one('mamalluca', 'valley', 3), lone('mamalluca')]
    )
    x, z, s = P.T
    T, O = [], []
    tx, tz = (x // TILE).astype(int), (z // TILE).astype(int)
    for a, b in sorted(set(zip(tx, tz))):
        m = np.where((tx == a) & (tz == b))[0]
        u, v = ((x[m] - a * TILE) * 4).astype(int), ((z[m] - b * TILE) * 4).astype(int)
        e = pack.morton(u // 8, v // 8).argsort()
        O.append(np.column_stack([u, v, np.round(s[m] * 20)])[e])
        T.append([len(m), int(a * TILE), int(b * TILE)])
    O = np.concatenate(O).astype(int)
    print(len(O), 'trees')
    pack.write(
        'trees.bin', dict(tiles=T), [pack.diff(O[:, 0], 2), pack.diff(O[:, 1], 2), pack.planes(O[:, 2].clip(0, 255), 1)]
    )
    pack.manifest()
