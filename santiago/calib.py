import numpy as np, duckdb, json
from sklearn.isotonic import IsotonicRegression

q = duckdb.connect()
q.execute('load spatial;set geometry_always_xy=true')
r = q.execute("select height,num_floors,ST_Area_Spheroid(geom) from 'data/overture/b.parquet'").fetchnumpy()
h, f, a = [np.ma.filled(v.astype(float), np.nan) for v in r.values()]
p = np.load('data/ob/p80.npy')
ref = np.where(np.isfinite(h), h, f * 3.1)
k = np.where(np.isfinite(ref) & (ref >= 2.5) & np.isfinite(p) & (a > 80) & (ref < 100))[0]
rng = np.random.default_rng(1)
rng.shuffle(k)
n = len(k) * 7 // 10
tr, te = k[:n], k[n:]
m = IsotonicRegression(out_of_bounds='clip').fit(p[tr], ref[tr])
c = m.predict(p[te])
print(
    'test n',
    len(te),
    'raw MAE',
    np.abs(p[te] - ref[te]).mean().round(2),
    'calibrated MAE',
    np.abs(c - ref[te]).mean().round(2),
)
for lo, hi in ((0, 10), (10, 20), (20, 40), (40, 70), (70, 100)):
    z = (ref[te] >= lo) & (ref[te] < hi)
    print(
        lo,
        hi,
        z.sum(),
        'raw',
        np.abs(p[te] - ref[te])[z].mean().round(1),
        'cal',
        np.abs(c - ref[te])[z].mean().round(1),
        'bias',
        (c - ref[te])[z].mean().round(1),
    )
g = np.arange(0, 101, 2.0)
json.dump([g.tolist(), m.predict(g).tolist()], open('data/ob/cal.json', 'w'))
print(dict(zip(g[::5], m.predict(g)[::5].round(1))))
