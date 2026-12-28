"""Every building: outline, height, kind of roof and two colours. The page makes the walls and the roofs (build.worker.js). Adapted from valparaiso/buildings.py.

Heights, in this order: OSM height, OSM floors, Google Open Buildings 2.5D. The colour of the roof comes from the image where the roof is big enough. The colour of the walls is made up."""

import zlib
import numpy as np, shapely, shapely.affinity
from sklearn.isotonic import IsotonicRegression
from shapes import *
import pack

TILE = 1000
FLAT, GABLE, HIP, SHED = 0, 1, 2, 3
SHAPES = dict(gabled=1, hipped=2, half_hipped=2, skillion=3, flat=0, gambrel=1, mansard=2, round=1, dome=2, pyramidal=2)
# Made by hand in the page
HAND = {
    'Ruinas de Huanchaca': 0,
    'Catedral de Antofagasta': 0,
    'Museo Regional de Antofagasta': 0,
    'Estadio Regional Calvo y Bascuñán': 0,
    '2a0a5b0e-b1f9-4e16-ac37-1fe87f42380b': 0,  # at both sides of the cathedral: a bank in an old house
    'd918f879-fe69-4153-932f-29113e72dd8e': 0,  # and one of glass
}
srgb = lambda *c: (np.array(c, 'f4') / 255) ** 2.2
# Walls, by eye in photos: plaster in pale colours, bare blocks, and some strong ones
QUIET = [
    (srgb(236, 230, 216), 22),
    (srgb(226, 214, 190), 16),
    (srgb(212, 198, 172), 12),
    (srgb(196, 184, 166), 9),
    (srgb(172, 166, 158), 9),
    (srgb(214, 186, 150), 8),
    (srgb(186, 156, 128), 6),
    (srgb(206, 212, 208), 5),
]
STRONG = [
    (srgb(222, 184, 104), 20),
    (srgb(192, 120, 84), 16),
    (srgb(168, 88, 66), 10),
    (srgb(214, 160, 128), 14),
    (srgb(122, 156, 172), 10),
    (srgb(150, 178, 160), 8),
    (srgb(108, 130, 156), 6),
]
TOWER = [
    (srgb(240, 236, 228), 38),
    (srgb(226, 212, 188), 22),
    (srgb(206, 188, 160), 12),
    (srgb(182, 180, 176), 12),
    (srgb(176, 124, 96), 6),
]
# Roofs where the image does not tell: zinc, dusty concrete, some red
ROOF = [
    (srgb(172, 164, 152), 30),
    (srgb(150, 142, 130), 24),
    (srgb(196, 192, 184), 16),
    (srgb(132, 92, 74), 10),
    (srgb(120, 116, 112), 12),
]


def pick(rg, L):
    w = np.array([x[1] for x in L], float)
    return L[rg.choice(len(L), p=w / w.sum())][0] * rg.uniform(0.85, 1.1)


def inside(G, A, m, box, r):
    """Sorted values of A inside each outline: outline number, start and count."""
    lab = rasterize(((g, i + 1) for i, g in enumerate(G) if not g.is_empty), A.shape, transform=tr(box, r), dtype='i4')
    m = m & (lab > 0)
    l, h = lab[m], A[m]
    o = np.lexsort((h, l))
    u, s, c = np.unique(l[o], return_index=True, return_counts=True)
    return u - 1, s, c, m, o


def height80(G):
    """What Open Buildings says for each outline: the 80th percentile of the height inside."""
    p = np.full(len(G), np.nan)
    for k, box in dict(city=CITY).items():
        A = np.load(RAW / f'ob/{k}.npy')
        u, s, c, m, o = inside(G, A[0], A[1] > 0.2, box, 2)
        p[u] = A[0][m][o][s + (c * 0.8).astype(int).clip(0, c - 1)]
    return p


def colours(G):
    """Colour of the middle half of each roof, and how many cells of 2 m it has."""
    out, n = np.zeros((len(G), 3), 'f4'), np.zeros(len(G), int)
    g = shapely.buffer(G, -1.6)
    for k, box in dict(city=CITY).items():
        A = np.load(WORK / f'c_{k}.npy')[:3].astype('f4')
        u, s, c, m, o = inside(g, A.sum(0), np.ones(A.shape[1:], bool), box, 2)
        v = A[:, m][:, o]
        cs = np.concatenate([np.zeros((3, 1)), np.cumsum(v, 1, dtype='f8')], 1)
        a, b = s + c // 4, s + np.maximum((c * 3 + 3) // 4, c // 4 + 1)
        out[u], n[u] = ((cs[:, b] - cs[:, a]) / (b - a)).T, c
    l = out.mean(1, keepdims=True)
    # the image mixes the roofs with what is around: more of their own colour
    return (l + (out - l) * 1.5).clip(0.03, 0.6), n >= 9


class Ground:
    def __init__(s):
        s.L = [(np.load(WORK / f'z_{k}.npy'), b, r) for k, b, r in (('city', CITY, 8), ('mid', MID, 32))]

    def __call__(s, x, y):
        o, done = np.zeros(len(x)), np.zeros(len(x), bool)
        for z, b, r in s.L:
            m = ~done & (x > b[0] + r) & (x < b[2] - r) & (y > b[1] + r) & (y < b[3] - r)
            o[m] = sample(z, b, r, x[m], y[m])
            done |= m
        return o


def box4(g, small):
    """Four corners with the same area, the long side first, or None if the outline is not nearly a rectangle."""
    r = shapely.oriented_envelope(g)
    if r.geom_type != 'Polygon' or r.area < 1 or g.area / r.area < (0.70 if small else 0.82):
        return None
    r = shapely.affinity.scale(r, *(np.sqrt(g.area / r.area),) * 2)
    p = np.array(r.exterior.coords)[:4]
    if not r.exterior.is_ccw:
        p = p[::-1]
    if np.hypot(*(p[1] - p[0])) < np.hypot(*(p[2] - p[1])):
        p = np.roll(p, -1, 0)
    return p


def ring(q):
    p = np.array(q.exterior.coords)[:-1]
    return p if q.exterior.is_ccw else p[::-1]


def tame(c):
    """A roof as paint in the weather: no colour brighter or purer than old brick."""
    if c[1] < 1.08 * min(c[0], c[2]) and c[2] > 0.6 * c[0]:
        c = np.array([c[0], max(c[1], min(c[0], c[2])), c[2]])  # no violet roofs: that is the light of the sky on zinc
        c = c + (c.mean() - c) * 0.65
    c = np.maximum(c, c.max() * (np.array([0.30, 0.34, 0.24]) if c[0] == c.max() else 0.5))
    return c * min(1, (0.27 if c.max() > 2.2 * c.min() else 0.62) / c.max())


SUN = (64.2, 51.4)  # direction and height of the sun in the image of 11 March 2026


def shade(G):
    """Height of each building from the length of its shadow in the image of 2 m. Too low where the shadow falls on another roof, never much too high."""
    A = nd.gaussian_filter(np.load(WORK / 'pan.npy').astype('f4'), 0.5)
    street = nd.percentile_filter(A[::8, ::8], 45, size=11)
    a, e = np.radians(SUN)
    d = -np.array([np.sin(a), np.cos(a)])
    side = np.array([-d[1], d[0]])
    s = np.arange(-60, 90, 1.0)
    out = np.full(len(G), np.nan)
    for n, g in enumerate(G):
        c = np.array(g.centroid.coords[0])
        if not (CITY[0] + 100 < c[0] < CITY[2] - 100 and CITY[1] + 100 < c[1] < CITY[3] - 100):
            continue
        w = np.sqrt(g.area) / 2
        L = []
        for o in np.linspace(-0.6, 0.6, 5) * w:
            q = c + side * o + d * s[:, None]
            i = shapely.contains_xy(g, q[:, 0], q[:, 1])
            if not i.any():
                continue
            k = np.where(i)[0].max() + 1
            q = q[k:]
            v = sample(A, CITY, 2, q[:, 0], q[:, 1])
            t = sample(street, CITY, 16, q[:, 0], q[:, 1])
            lit = v > 0.62 * t
            j = 2  # the edge of the outline is a little off
            while j < len(lit) - 2 and not lit[j : j + 2].all():
                j += 1
            L.append(j if j > 3 else 0)
        if L:
            out[n] = np.median(L) * np.tan(e)
    return out


def main():
    rows, G = read(
        f"select id,name,height,num_floors,class,roof_shape,roof_color,ST_AsWKB(geom) from {tab('b')} order by id"
    )
    G = shapely.make_valid(G)
    c = shapely.centroid(G)
    cx, cy, ar = shapely.get_x(c), shapely.get_y(c), shapely.area(G)
    k = (cx > MID[0] + 40) & (cx < MID[2] - 40) & (cy > MID[1] + 40) & (cy < MID[3] - 40) & (ar > 22)
    rows = [r for r, q in zip(rows, k) if q]
    G, cx, cy, ar = G[k], cx[k], cy[k], ar[k]
    # houses that the map puts in the water
    wet = shapely.union_all(water())
    shapely.prepare(wet)
    wet = shapely.contains_xy(wet, cx, cy)
    # what is small on the quays are containers and lorries: the page has its own
    quay = shapely.contains_xy(DECK, cx, cy)
    wet |= quay & (ar < 420)
    # and the small things of the square, which is made by hand
    wet |= (np.abs(cx + 86 + (cy + 26)) < 60) & (np.abs(cx + 86 - (cy + 26)) < 60)
    p = height80(G)
    ref = np.array([r[2] or (r[3] * 2.75 + 1 if r[3] else np.nan) for r in rows], float)
    t = np.isfinite(ref) & np.isfinite(p) & (ref > 2.4) & (ref < 80) & (ar > 40)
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
        'm; over 20 m',
        e[ref[b] > 20].mean().round(1),
    )
    cal = m.predict(np.nan_to_num(p, nan=0))
    Z = Ground()
    roof, sure = colours(G)
    zc = Z(cx, cy)
    # The heights of Google go wrong on hillsides and for small houses: there, two or three floors at most
    zz = [Z(cx + a, cy + b) for a, b in ((24, 0), (-24, 0), (0, 24), (0, -24))]
    hill = np.hypot(zz[0] - zz[1], zz[2] - zz[3]) / 48 > 0.12
    town = (cx > CITY[0]) & (cx < CITY[2]) & (cy > CITY[1]) & (cy < CITY[3])
    tall = (cal > 14) | (np.nan_to_num(ref) > 14)
    sh = np.full(len(G), np.nan)
    sh[tall] = shade(G[tall])
    t = tall & np.isfinite(ref) & np.isfinite(sh) & (ref > 14)
    print(
        'tagged and tall',
        t.sum(),
        'google',
        np.median(np.abs(cal - ref)[t]).round(1),
        'shadow',
        np.median(np.abs(sh - ref)[t]).round(1),
        'm of error;',
        np.round(np.column_stack([ref, cal, sh])[t][:14]).astype(int).tolist(),
    )
    # A tower of Google needs a shadow: many on the hillsides have none
    # Where the ground is flat they are right: 3 m of error in the towers with known floors
    false = tall & hill & ~(sh > 0.45 * cal) & ~(np.nan_to_num(ref) > 14)
    print('towers of Google', tall.sum(), 'without a shadow', false.sum())
    top_ = np.where(false, 8.6, 95)
    top_ = np.where(
        hill | ~town | (ar < 130),
        np.where(tall & ~false & (ar > 200), top_, np.where(ar > 260, 8.6, 5.9)),
        np.where(ar < 220, np.minimum(top_, 14), top_),
    )
    B, src, kinds = {}, dict(height=0, floors=0, google=0, none=0), [0] * 4
    for n, (r, g) in enumerate(zip(rows, G)):
        if r[1] in HAND or r[0] in HAND or wet[n]:
            continue
        rg = np.random.default_rng(zlib.crc32(r[0].encode()))
        if r[2]:
            h, s = r[2], 'height'
        elif r[3]:
            h, s = r[3] * 2.75 + 0.5, 'floors'
        elif np.isfinite(p[n]) and p[n] > 1:
            h, s = min(cal[n] * rg.uniform(0.94, 1.06), top_[n]), 'google'
        else:
            h, s = 3.1, 'none'
        src[s] += 1
        if s == 'google' and ar[n] > 1800 and r[4] in ('retail', 'warehouse', 'industrial', 'hangar', 'roof', None):
            h = min(h, 13)
        if s in ('google', 'none') and ar[n] < 90:
            h = min(h, 6.5)
        h = max(h, 2.7)
        if h < 14:
            h = max(1, round(h / 2.75)) * 2.75 + 0.3
        for q in getattr(g, 'geoms', [g]):
            if q.geom_type != 'Polygon' or q.area < 14:
                continue
            quad = box4(q, q.area < 220) if h < 15 and q.area < 6000 else None
            if quad is not None and SHAPES.get(r[5], 1):
                pts, f = quad, rg.random()
                kind = SHAPES.get(r[5]) or (
                    GABLE
                    if q.area > 1500 and h < 14
                    else FLAT
                    if f < 0.62 or h > 6 or q.area > 260
                    else GABLE
                    if f < 0.76
                    else SHED
                )
                if kind == SHED and q.area > 160:
                    kind = GABLE
            else:
                e = q.simplify(0.4)
                if e.is_empty or e.geom_type != 'Polygon':
                    continue
                pts, kind = ring(e), FLAT
                if len(pts) > 60:
                    pts = ring(q.simplify(1.5))
            kinds[kind] += 1
            z = Z(pts[:, 0], pts[:, 1])
            z0, z1 = z.min(), max(np.median(np.append(z, zc[n])), z.max() - 2.2)
            if ar[n] > 1200:
                # the walls of the big ones go down to the lowest ground: no posts under them
                h, z1 = h + max(z1 - z0, 0), min(z1, z0)
            if h >= 15:
                wall, cls = pick(rg, TOWER), 2
            else:
                wall, cls = pick(rg, STRONG if ar[n] < 260 and rg.random() < 0.24 else QUIET if h < 8 else TOWER), 1
            if quay[n]:
                # the long sheds of the port, blue in the photos
                wall, cls, h, kind = srgb(66, 84, 108), 0, 8.5, GABLE if len(pts) == 4 else FLAT
            if (r[1] or '').startswith('Mall ') and ar[n] > 4000:
                wall, cls = srgb(182, 176, 166), 0
            if r[1] == 'Museo del Desierto de Atacama':
                wall, cls, h, kind = srgb(150, 144, 130), 0, 5.2, FLAT
            elif ar[n] > 1500 and h < 14 and r[4] in ('warehouse', 'industrial', 'hangar', 'roof', 'retail', None):
                cls = 0  # sheds have no rows of windows
            if r[6] and r[6][0] == '#':
                top = srgb(*bytes.fromhex(r[6][1:])) * 0.6 + 0.03
            elif sure[n]:
                top = roof[n]
            else:
                top = pick(rg, ROOF) if h < 15 else np.array([0.30, 0.29, 0.27]) * rg.uniform(0.7, 1.2)
            top = tame(np.asarray(top, float))
            if kind == FLAT and h >= 15:
                top = 0.4 * top + 0.6 * top.mean()
            e = (pts, max(z0 - 0.8, -1), z1, h, kind, cls, wall, top, int(rg.integers(256)))
            B.setdefault((int(pts[0, 0] // TILE), int(pts[0, 1] // TILE)), []).append(e)
    print(src, 'flat, gable, hip, shed:', kinds, 'colour of the roof measured', sure.mean().round(2))
    T, H, P = [], [], []
    for _, L in sorted(B.items()):
        o = np.concatenate([b[0] for b in L])
        ox, oz = int(np.floor(o[:, 0].min())), int(np.floor(-o[:, 1].max()))
        e = pack.morton(
            np.array([(b[0][0, 0] - ox) / 4 for b in L]).astype(int),
            np.array([(-b[0][0, 1] - oz) / 4 for b in L]).astype(int),
        ).argsort(kind='stable')
        # heights of a tile from its lowest house: they fit in 16 bits
        base = int(np.floor(min(b[1] for b in L)))
        c8 = lambda c: np.round(255 * np.clip(c, 0, 1) ** (1 / 2.2)).astype(int).tolist()
        for q in e:
            pts, z0, z1, h, kind, cls, wall, top, seed = L[q]
            z = [round((z0 - base) * 20), round((z1 - base) * 20), round(h * 20)]
            H.append([len(pts), *z, kind * 4 + cls, *c8(wall), *c8(top), seed])
            P.append(np.round(np.column_stack([pts[:, 0] - ox, -pts[:, 1] - oz]) * 20))
        T.append([len(L), sum(len(b[0]) for b in L), ox, oz, base])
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
