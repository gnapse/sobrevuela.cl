"""Extrude footprints. Height order: known towers, OSM height, OSM floors, calibrated Open Buildings 2.5D, 3.5 m."""

import numpy as np, duckdb, json, zlib
from multiprocessing import Pool
from shapely import from_wkb, transform as sht
from shapely.geometry import Polygon
from shapely import affinity
from pyproj import Transformer
from ground import G
import landmarks
import stages
from pack import write, planes, diff, grid, morton
import mapbox_earcut as ec

C = (350602, 6301337)
# Heights from en.wikipedia.org/wiki/List_of_tallest_buildings_in_Chile where OSM has none or differs
KNOWN = {
    'Edificio Titanium La Portada': 205,
    'Titanium La Portada': 205,
    'Edificio Millenium': 110,
    'Edificio El Bosque 500': 120,
    'Edificio Palladio': 104,
    'Edificio Santiago Centro': 110,
    'Nueva Santa María': 120,
    'Palacio de La Moneda': 14,
}
PAL = np.array(
    [
        [0.50, 0.46, 0.39],
        [0.60, 0.58, 0.54],
        [0.52, 0.42, 0.30],
        [0.40, 0.39, 0.38],
        [0.42, 0.23, 0.15],
        [0.55, 0.36, 0.22],
        [0.62, 0.55, 0.42],
        [0.33, 0.20, 0.15],
    ]
)
PW = [0.26, 0.2, 0.14, 0.1, 0.09, 0.07, 0.1, 0.04]
CROWN = 264.0  # above this the Costanera facade is an open lattice (top floor is at 261 m)


def one(a):
    """One building: a mesh for the Costanera tower, otherwise a list of outlines for the page to build walls and roofs from."""
    (wkb, h, mh, z, col, gl, seed, tower, core, tol) = a
    g = from_wkb(wkb)
    V = []
    I = []
    n0 = 0
    rec = []
    for p in g.geoms if g.geom_type == 'MultiPolygon' else [g]:
        p = p.simplify(tol)
        if p.is_empty or p.area < 12:
            continue
        rings = [np.array(r.coords)[:-1] for r in [p.exterior, *p.interiors]]
        base = z + mh - (3 if mh == 0 else 0)
        u0 = seed % 97
        for k, r in enumerate(rings):
            ccw = Polygon(r).exterior.is_ccw
            if ccw != (k == 0):
                r = r[::-1]
                rings[k] = r
        if tower is None and not core:
            rec.append(((h, mh, z, [int(round(min(max(c, 0), 1) * 255)) for c in col], gl, seed % 97), rings))
            continue
        for k, r in enumerate(rings):
            q = np.roll(r, -1, 0)
            d = q - r
            L = np.hypot(*d.T)
            nn = np.stack([d[:, 1], -d[:, 0]], 1) / np.maximum(L, 0.01)[:, None]
            top = np.full(len(r), z + h) if tower is None else z + tower(r)
            tq = np.roll(top, -1)
            u = np.concatenate([[0], np.cumsum(L)[:-1]]) + u0
            e = np.zeros((len(r) * 4, 12), 'f4')
            b = np.full(len(r), base)
            for m, (xy, y, uu, vv) in enumerate(
                [(r, b, u, b - z), (q, b, u + L, b - z), (q, tq, u + L, tq - z), (r, top, u, top - z)]
            ):
                s = e[m::4]
                s[:, 0] = xy[:, 0]
                s[:, 1] = y
                s[:, 2] = -xy[:, 1]
                s[:, 3] = nn[:, 0]
                s[:, 5] = -nn[:, 1]
                s[:, 6] = uu
                s[:, 7] = vv
                s[:, 8:11] = col
                s[:, 11] = [0.5, 0.75, 1.0][gl]
            V.append(e)
            o = n0 + 4 * np.arange(len(r))[:, None]
            I.append((o + np.array([[0, 1, 2, 0, 2, 3]])).ravel())
            n0 += len(e)
        A = np.concatenate(rings)
        t = ec.triangulate_float64(A, np.cumsum([len(r) for r in rings]).astype('u4')).reshape(-1, 3).astype(int)
        if len(t):
            c = A[t]
            s = (
                np.cross(c[:, 1] - c[:, 0], c[:, 2] - c[:, 0])
                if False
                else (c[:, 1, 0] - c[:, 0, 0]) * (c[:, 2, 1] - c[:, 0, 1])
                - (c[:, 1, 1] - c[:, 0, 1]) * (c[:, 2, 0] - c[:, 0, 0])
            )
            t[s < 0] = t[s < 0][:, ::-1]
        e = np.zeros((len(A), 12), 'f4')
        y = z + (np.full(len(A), h) if tower is None else tower(A))
        e[:, 0] = A[:, 0]
        e[:, 1] = y
        e[:, 2] = -A[:, 1]
        e[:, 4] = 1
        e[:, 8:11] = col
        if core:
            e[:, 1] = z + CROWN
        if tower is not None:  # sloped glass facet
            f = np.stack([A[:, 0], y, -A[:, 1]], 1)
            nn = np.cross(f[t[0, 1]] - f[t[0, 0]], f[t[0, 2]] - f[t[0, 0]])
            nn /= np.linalg.norm(nn)
            e[:, 3:6] = nn
            e[:, 11] = 1
            hd = np.array([-nn[2], nn[0]])
            hd /= np.hypot(*hd) + 1e-9
            e[:, 6] = A[:, 0] * hd[0] + -A[:, 1] * hd[1]
            e[:, 7] = y - z
        V.append(e)
        I.append((n0 + t).ravel())
        n0 += len(e)
    return ((np.concatenate(V), np.concatenate(I)) if V else None), rec


def chunk(c):
    V = []
    I = []
    n = 0
    rec = []
    for a in c:
        r, k = one(a)
        rec += k
        if r:
            V.append(r[0])
            I.append(r[1] + n)
            n += len(r[0])
    return ((np.concatenate(V), np.concatenate(I)) if V else None), rec


class Facet:  # OSM skillion parts: 300 m at the core, 130 m at the outer edge
    def __init__(s, core):
        s.c = core

    def __call__(s, p):
        from shapely.geometry import Point

        return np.array([300.0 if s.c.distance(Point(q)) < 0.3 else 130.0 for q in p])


if __name__ == '__main__':
    q = duckdb.connect()
    q.execute('load spatial')
    B = q.execute(
        "select id,name,height,num_floors,0.0,has_parts,class,facade_material,ST_AsWKB(geom) from 'data/overture/b.parquet'"
    ).fetchall()
    P = q.execute(
        "select building_id,name,height,num_floors,coalesce(min_height,min_floor*3.3,0),false,roof_height::varchar,facade_material,ST_AsWKB(geom) from 'data/overture/p.parquet'"
    ).fetchall()
    p80 = np.concatenate([np.load('data/ob/p80.npy'), np.full(len(P), np.nan)])
    R = B + P
    T = Transformer.from_crs(4326, 32719, always_xy=True).transform
    g = sht(from_wkb([bytes(r[8]) for r in R]), lambda c: np.column_stack(T(c[:, 0], c[:, 1])) - np.array(C))
    cx = np.array([(b.bounds[0] + b.bounds[2]) / 2 for b in g])
    cy = np.array([(b.bounds[1] + b.bounds[3]) / 2 for b in g])
    ar = np.array([b.area for b in g])
    gx, gy = json.load(open('data/ob/cal.json'))
    cal = np.interp(p80, gx, gy)
    Z = np.load('data/scene/near_z.npy')
    A = np.load('data/scene/near_alb.npy')
    x0, _, _, y1, _ = G['near']
    j = ((cx + C[0] - x0) / 10).astype(int).clip(0, Z.shape[1] - 1)
    i = ((y1 - cy - C[1]) / 10).astype(int).clip(0, Z.shape[0] - 1)
    z = Z[i, j]
    al = A[:, i, j].T
    pa = {}
    for n, r in enumerate(P):
        pa[r[0]] = pa.get(r[0], 0) + ar[len(B) + n]
    ax = np.clip(cx, -4600, 600)
    dist = np.hypot(cx - ax, cy - ax * 0.68)
    tx, ty = np.floor(cx / 2500), np.floor(cy / 2500)
    core = [g[n] for n, r in enumerate(R) if n >= len(B) and r[2] == 300 and r[3] == 64][0]
    J = {}
    top = np.zeros((1320, 1200), 'f4')
    src = {'known': 0, 'osm height': 0, 'osm floors': 0, 'open buildings': 0, 'default': 0}
    for n, r in enumerate(R):
        full = dist[n] < 5500 or (
            0 < cx[n] < 11500 and abs(cy[n]) < 7000
        )  # the rest of the city keeps larger buildings only
        mid = -8000 < cx[n] < 7000 and -13500 < cy[n] < -4000  # San Miguel to La Florida: a little more detail
        if (
            not (-17500 < cx[n] < 12000 and -20000 < cy[n] < 11500)
            or n < len(B)
            and (ar[n] < (40 if full else 60 if mid else 100) or r[5] and pa.get(r[0], 0) > 0.7 * ar[n])
        ):
            continue
        if landmarks.replaces(r, n >= len(B), g[n], cx[n], cy[n]):
            continue
        rg = np.random.default_rng(zlib.crc32(bytes(r[8])))
        if r[1] in KNOWN:
            h = KNOWN[r[1]]
            s = 'known'
        elif r[2]:
            h = r[2]
            s = 'osm height'
        elif r[3]:
            h = r[3] * (3.7 if r[6] in ('office', 'commercial') else 3.0) + 1
            s = 'osm floors'
        elif np.isfinite(cal[n]):
            h = min(
                cal[n] * rg.uniform(0.93, 1.07),
                6.0 if -4500 < cx[n] < 1500 and -1500 < cy[n] < 5000 and z[n] > 690 else 999.0,
            )
            s = 'open buildings'
        else:
            h = 3.5
            s = 'default'
        if h <= r[4]:
            continue
        src[s] += 1
        tw = Facet(core) if n >= len(B) and r[2] == 300 and r[6] and float(r[6]) == 170 else None
        core_ = n >= len(B) and r[2] == 300 and r[3] == 64
        mat = r[7]
        big = -1500 < cx[n] < 3500 and -2000 < cy[n] < 2500
        gl = (
            2
            if tw or core_ or h >= 200
            else 1
            if mat == 'glass'
            else 0
            if mat
            else (1 if h > 42 and rg.random() < (0.5 if big else 0.12) else 0)
        )
        if 0 < cx[n] < 700 and 0 < cy[n] < 750 and h > 60 and not mat:
            gl = 1
        if gl == 1 and h >= 100 or r[1] in ('W Hotels', 'Torre 4 Costanera'):
            gl = 2
        if gl == 2:
            col = (0.030, 0.055, 0.075) if h >= 200 else np.array([0.03, 0.055, 0.07]) * rg.uniform(0.8, 1.4)
        elif gl:
            col = np.array(
                [[0.03, 0.06, 0.085], [0.035, 0.07, 0.07], [0.06, 0.055, 0.05], [0.05, 0.06, 0.07]][rg.integers(4)]
            ) * rg.uniform(0.8, 1.5)
        else:
            m = al[n].clip(0.05, 0.45)
            t = min(max((h - 7) / 9, 0), 1)
            w = PAL[rg.choice(8, p=PW)] * rg.uniform(0.8, 1.15)
            col = (m * 1.5 * rg.uniform(0.8, 1.35)) * (1 - t) + w * t
            if h < 11 and rg.random() < 0.38:
                col = np.array([0.40, 0.17, 0.095]) * rg.uniform(0.65, 1.25)
        st = landmarks.style(r, n >= len(B))
        if st:
            col, gl = st
        from shapely import to_wkb

        T_ = J.setdefault((tx[n], ty[n]), [])
        k_, l_ = int((cx[n] + 14000) / 20), int((cy[n] + 14000) / 20)
        if 0 <= k_ < 1200 and 0 <= l_ < 1320:
            b = (g[n].bounds + np.array([14000, 14000, 14000, 14000])) // 20
            b = b.astype(int)
            w = top[max(b[1], 0) : b[3] + 1, max(b[0], 0) : b[2] + 1]
            np.maximum(w, z[n] + h, out=w)
        T_.append(
            (
                to_wkb(g[n]),
                float(h),
                float(r[4]),
                float(z[n]),
                tuple(col),
                gl,
                int(rg.integers(1e6)),
                tw,
                core_,
                0.6 if full else 2.2,
            )
        )
        if full and h > 22 and h < 190 and ar[n] > 150 and n < len(B):  # lift housing on the roof (invented)
            k = affinity.scale(g[n].minimum_rotated_rectangle, 0.38, 0.38)
            if g[n].contains(k):
                T_.append(
                    (
                        to_wkb(k),
                        float(h + rg.uniform(3, 5)),
                        float(h),
                        float(z[n]),
                        tuple(np.array(col) * 0.9 + 0.03),
                        0,
                        0,
                        None,
                        False,
                        0.6,
                    )
                )
    src['buildings'] = sum(map(len, J.values()))
    print(src, flush=True)
    K = sorted(J, key=lambda k: -len(J[k]))
    with Pool(8) as p:
        O = p.map(chunk, [J[k] for k in K], chunksize=1)

    def zat(x, y):
        return float(Z[int((y1 - y - C[1]) / 10), int((x + C[0] - x0) / 10)])

    # Ordinary buildings: outlines only. Units of 5 cm, east and south of the tile corner, heights above 400 m
    tiles = []
    B_ = []
    R_ = []
    P_ = []
    nv = 0
    for k in sorted(K, key=lambda k: (k[1], k[0])):
        rec = O[K.index(k)][1]
        if not rec:
            continue
        q = np.array([r[1][0][0] for r in rec])
        o = np.concatenate([a for r in rec for a in r[1]])
        ox, oz = int(np.floor(o[:, 0].min())), int(np.floor(-o[:, 1].max()))
        e = morton(((q[:, 0] - ox) / 2).astype(int), ((-q[:, 1] - oz) / 2).astype(int)).argsort(kind='stable')
        rec = [rec[i] for i in e]
        rr = [a for r in rec for a in r[1]]
        pt = np.concatenate(rr)
        U = lambda v: np.round(np.asarray(v) * 20).astype('i8')
        qx, qz = U(pt[:, 0] - ox), U(-pt[:, 1] - oz)
        assert 0 <= qx.min() and qx.max() < 65536 and 0 <= qz.min() and qz.max() < 65536
        B_.append(
            np.array([[len(r[1]), U(r[0][2] - 400), U(r[0][0]), U(r[0][1]), r[0][4], *r[0][3], r[0][5]] for r in rec])
        )
        R_ += [len(a) for a in rr]
        P_.append(np.stack([qx, qz], 1))
        tiles.append([len(rec), len(rr), len(pt), ox, oz])
        nv += 5 * len(pt)
    b = np.concatenate(B_)
    n = [t[0] for t in tiles]
    pt = np.concatenate(P_)
    write(
        'buildings.bin',
        dict(tiles=tiles),
        [
            planes(b[:, 0], 2),
            diff(b[:, 1], 2),
            planes(b[:, 2], 2),
            planes(b[:, 3], 2),
            *[planes(b[:, j], 1) for j in (4, 5, 6, 7, 8)],
            planes(R_, 2),
            diff(pt[:, 0], 2),
            diff(pt[:, 1], 2),
        ],
    )
    # Costanera and the hand-made landmarks: finished meshes, in units of 2 mm
    M = [o[0] for o in O if o[0]] + [landmarks.build(zat)]
    write(
        'heroes.bin',
        dict(meshes=[[len(v), len(i)] for v, i in M]),
        [
            s
            for v, i in M
            for s in (
                *[diff(np.round(v[:, j] * 500), 3) for j in (0, 1, 2)],
                *[planes(np.round(v[:, j] * 127).astype('i8') & 255, 1) for j in (3, 4, 5)],
                *[diff(np.round(v[:, j] * 100), 3) for j in (6, 7)],
                *[planes(np.round(v[:, j].clip(0, 1) * 255), 1) for j in (8, 9, 10, 11)],
                diff(i, 3),
            )
        ],
    )
    for x, y, h in landmarks.TOPS:
        top[
            int((y + 14000) / 20) - 1 : int((y + 14000) / 20) + 3, int((x + 14000) / 20) - 1 : int((x + 14000) / 20) + 3
        ] = zat(x, y) + h
    gy, gx = np.mgrid[0:1320, 0:1200] * 20.0 + 10
    for x, y, r, h in landmarks.HIGH:
        k = np.hypot(gx - 14000 - x, gy - 14000 - y) < r + 8
        top[k] = np.maximum(top[k], zat(x, y) + h)
    write('top.bin', dict(rows=1320, cols=1200, unit=0.5), [grid(np.ceil(top * 2) / 2, 0.5)])
    print('corners', nv, 'heroes', sum(len(v) for v, _ in M), 'tiles', len(tiles))
    stages.buildings()
