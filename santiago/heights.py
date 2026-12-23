"""Download Open Buildings 2.5D (2 m overview) and give each Overture footprint a height."""

import json, rasterio, numpy as np, duckdb, os
from concurrent.futures import ThreadPoolExecutor
from rasterio.windows import from_bounds, transform as wt
from rasterio.features import rasterize
from rasterio.transform import from_origin
from shapely import from_wkb
from shapely.ops import transform as st
from pyproj import Transformer
from scipy import ndimage

X0, Y0, X1, Y1 = 333000, 6281000, 363000, 6313000
R = 2
W, H = (X1 - X0) // R, (Y1 - Y0) // R
f = 'data/ob/h.npy'
if not os.path.exists(f):
    A = np.zeros((2, H, W), 'f4')

    def g(r):
        b = r[3]
        l, bo, ri, t = max(b[0], X0), max(b[1], Y0), min(b[2], X1), min(b[3], Y1)
        if ri <= l or t <= bo:
            return
        with (
            rasterio.Env(
                GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR',
                GDAL_HTTP_MULTIPLEX='YES',
                GDAL_HTTP_MERGE_CONSECUTIVE_RANGES='YES',
            ),
            rasterio.open('https://storage.googleapis.com/open-buildings-temporal-data/' + r[0]) as s,
        ):
            a = s.read(
                [2, 3],
                window=from_bounds(l, bo, ri, t, s.transform),
                out_shape=(2, int((t - bo) / R), int((ri - l) / R)),
            )
            y = int((Y1 - t) / R)
            x = int((l - X0) / R)
            A[:, y : y + a.shape[1], x : x + a.shape[2]] = np.nan_to_num(a)
            print(r[0], a.shape, flush=True)

    list(ThreadPoolExecutor(16).map(g, json.load(open('data/ob/idx.json'))))
    np.save(f, A)
A = np.load(f)
print('max h', A[0].max(), 'presence', A[1].max())
q = duckdb.connect()
q.execute('load spatial')
rows = q.execute("select id,name,height,num_floors,ST_AsWKB(geom),src[1] from 'data/overture/b.parquet'").fetchall()
T = Transformer.from_crs(4326, 32719, always_xy=True).transform
from shapely import transform as sht

G = sht(from_wkb([bytes(r[4]) for r in rows]), lambda c: np.column_stack(T(c[:, 0], c[:, 1])))
lab = rasterize(
    ((g, i + 1) for i, g in enumerate(G)), out_shape=(H, W), transform=from_origin(X0, Y1, R, R), dtype='int32'
)
m = (lab > 0) & (A[1] > 0.2)
l = lab[m]
h = A[0][m]
o = np.lexsort((h, l))
l = l[o]
h = h[o]
u, s, c = np.unique(l, return_index=True, return_counts=True)
p = np.full(len(rows), np.nan)
p[u - 1] = h[s + (c * 0.8).astype(int).clip(0, c - 1)]
np.save('data/ob/p80.npy', p)
area = np.array([g.area for g in G])
print('buildings', len(rows), 'OB height', np.isfinite(p).sum(), 'of those >40 m2', np.isfinite(p[area > 40]).mean())
ref = np.array([r[2] if r[2] else (r[3] * 3.1 if r[3] else np.nan) for r in rows], float)
k = np.isfinite(ref) & np.isfinite(p) & (area > 80)
for a, b in ((0, 10), (10, 20), (20, 40), (40, 70), (70, 100), (100, 400)):
    z = k & (ref >= a) & (ref < b)
    print(
        f'ref {a}-{b} m n={z.sum()} ref med={np.median(ref[z]):.1f} OB med={np.median(p[z]):.1f} MAE={np.abs(p - ref)[z].mean():.1f} p10/p90 ratio={np.percentile(p[z] / ref[z], [10, 90]).round(2)}'
    )
print('corr', np.corrcoef(ref[k], p[k])[0, 1])
print(
    'untagged buildings with OB >40m:',
    (~np.isfinite(ref) & (p > 40)).sum(),
    ' >20m:',
    (~np.isfinite(ref) & (p > 20)).sum(),
)
for i in np.argsort(-np.nan_to_num(ref))[:14]:
    print(rows[i][1], ref[i], round(float(p[i]), 1))
