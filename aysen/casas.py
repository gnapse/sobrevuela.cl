"""Houses of Puerto Río Tranquilo and the shore, as boxes with a roof: place and outline from Overture, height, colours and shape of the roof invented. Writes data/web/houses.bin.

casas.py get: downloads them first."""

import sys, numpy as np, shapely
from grid import *
import pack

REL = 's3://overturemaps-us-west-2/release/2026-12-16.0'
BB = (-73.04, -47.04, -71.52, -46.30)


def get():
    import duckdb

    f = RAW / 'houses.parquet'
    if f.exists():
        return
    q = duckdb.connect()
    q.execute(
        "INSTALL httpfs;LOAD httpfs;INSTALL spatial;LOAD spatial;SET s3_region='us-west-2';SET enable_progress_bar=false"
    )
    w = f'bbox.xmax>{BB[0]} AND bbox.xmin<{BB[2]} AND bbox.ymax>{BB[1]} AND bbox.ymin<{BB[3]}'
    p = f.with_suffix('.part')
    q.execute(
        f"COPY (SELECT id,height,num_floors,class,geometry geom FROM read_parquet('{REL}/theme=buildings/type=building/*') WHERE {w}) TO '{p}' (FORMAT parquet)"
    )
    p.rename(f)


def main():
    import duckdb

    q = duckdb.connect()
    q.execute('load spatial')
    D = q.execute(f"select ST_AsWKB(geom),height,num_floors from '{RAW}/houses.parquet'").fetchall()
    g = shapely.from_wkb([bytes(r[0]) for r in D])
    g = shapely.transform(g, lambda p: np.column_stack(utm(p[:, 0], p[:, 1])))
    a = shapely.area(g)
    c = shapely.get_coordinates(shapely.centroid(g))
    ok = (
        (c[:, 0] < MID[2] - 100)
        & (c[:, 1] < MID[3] - 100)
        & (a > 14)
        & (c[:, 0] > MID[0] + 100)
        & (c[:, 1] > MID[1] + 100)
    )
    B = shapely.oriented_envelope(g[ok])
    P = np.array(
        [shapely.get_coordinates(b)[:4] if len(shapely.get_coordinates(b)) > 3 else np.zeros((4, 2)) for b in B]
    )
    u, v = P[:, 1] - P[:, 0], P[:, 2] - P[:, 1]
    lu, lv = np.hypot(*u.T), np.hypot(*v.T)
    long = lu >= lv
    L, W = np.where(long, lu, lv), np.where(long, lv, lu)
    d = np.where(long[:, None], u, v)
    # as long as the outline, so that an L does not turn into a big block
    k = np.sqrt((a[ok] / np.maximum(L * W, 1)).clip(0.35, 1))
    ang = np.arctan2(-d[:, 1], d[:, 0]) % np.pi
    m = P.mean(1)
    r = np.random.default_rng(5)
    tall = np.array([(q[1] or (q[2] or 0) * 3 or 0) for q in D])[ok]
    h = np.where(
        tall > 0,
        tall,
        np.where(a[ok] > 900, r.uniform(5, 8, len(m)), np.where(a[ok] > 60, r.uniform(3.2, 5.8, len(m)), 2.6)),
    )
    Q = np.column_stack([m[:, 0], -m[:, 1], L * k, W * k, ang, h, r.integers(0, 256, len(m))])[(L > 2) & (W > 2)]
    tx, tz = Q[:, 0] // 2000, Q[:, 1] // 2000
    o = np.lexsort((tx, tz))
    Q, tx, tz = Q[o], tx[o], tz[o]
    T, i = [], 0
    while i < len(Q):
        j = i + np.argmax(np.append((tx[i:] != tx[i]) | (tz[i:] != tz[i]), True))
        T.append([int(j - i), int(tx[i] * 2000), int(tz[i] * 2000)])
        i = j
    n = lambda a, k: pack.planes(np.round(a).astype(int).clip(0, 256**k - 1), k)
    print(len(Q), 'houses in', len(T), 'squares')
    pack.write(
        'houses.bin',
        dict(tiles=T),
        [
            n((Q[:, 0] - tx * 2000) * 20, 2),
            n((Q[:, 1] - tz * 2000) * 20, 2),
            n(Q[:, 2] * 20, 2),
            n(Q[:, 3] * 20, 2),
            n(Q[:, 4] / np.pi * 255, 1),
            n(Q[:, 5] * 5, 1),
            n(Q[:, 6], 1),
        ],
    )


if __name__ == '__main__':
    if 'get' in sys.argv:
        get()
    main()
    pack.manifest()
