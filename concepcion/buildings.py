"""Every building: outline, height, kind of roof and two colours. The page makes the walls and the roofs (build.worker.js). Adapted from valparaiso/buildings.py.

Heights, in this order: OSM height, OSM floors, Google Open Buildings 2.5D. The colour of the roof comes from the image where the roof is big enough. The colour of the walls is made up."""

import json, re, zlib
import numpy as np, shapely, shapely.affinity
from sklearn.isotonic import IsotonicRegression
from shapes import *
import pack

TILE = 1000
FLAT, GABLE, HIP, SHED = 0, 1, 2, 3
SHAPES = dict(gabled=1, hipped=2, half_hipped=2, skillion=3, flat=0, gambrel=1, mansard=2, round=1, dome=2, pyramidal=2)
# Made by hand in the page
HAND = {
    'Monitor Huáscar',
    'Campanil',
    'Facultad de Ciencias Biológicas (Arco)',
    'Catedral de Concepción',
    'Teatro Regional del Bío-Bío',
    'Mercado Central de Concepción',
}
# The same without a name: Mallplaza Trébol, the vault of the market, La Tortuga and its block (edificios.js). A point inside and the area
HAND_AT = [(-1287, -3879, 62360), (-138, -111, 2582), (-4898, -11900, 4895), (-4875, -11953, 109), (-4902, -11954, 190), (-4921, -11951, 429)]
# Towers that the map gives without an outline of their own: middle, long side, short side, turn from east to north, height
EXTRA = [('Torre del Centro', 558, -216, 34, 26, 45, 105)]
srgb = lambda *c: (np.array(c, 'f4') / 255) ** 2.2
# Walls, counted by eye in photos: painted wood in light colours, bare wood, and some strong ones
QUIET = [
    (srgb(238, 232, 214), 20),
    (srgb(242, 241, 236), 20),
    (srgb(226, 212, 176), 14),
    (srgb(206, 194, 168), 9),
    (srgb(182, 180, 174), 8),
    (srgb(150, 120, 92), 7),
    (srgb(116, 88, 66), 7),
    (srgb(214, 222, 218), 5),
]
STRONG = [
    (srgb(226, 196, 118), 20),
    (srgb(164, 84, 64), 12),
    (srgb(196, 128, 88), 8),
    (srgb(104, 136, 162), 10),
    (srgb(158, 188, 200), 12),
    (srgb(116, 146, 116), 12),
    (srgb(172, 190, 158), 12),
    (srgb(204, 164, 152), 6),
]
TOWER = [
    (srgb(238, 236, 230), 40),
    (srgb(224, 214, 194), 24),
    (srgb(204, 190, 164), 12),
    (srgb(186, 184, 180), 12),
    (srgb(168, 112, 88), 6),
]
# The shopping streets of the centre: plaster and concrete of three to nine floors, with shops below. Colours seen in photos
SHOPS = [
    (srgb(226, 223, 214), 18),
    (srgb(208, 200, 182), 18),
    (srgb(178, 174, 167), 16),
    (srgb(140, 137, 131), 10),
    (srgb(196, 174, 126), 6),
    (srgb(168, 124, 102), 5),
    (srgb(132, 74, 82), 2),
    (srgb(150, 160, 164), 7),
    (srgb(162, 170, 154), 5),
    (srgb(186, 160, 134), 7),
]
CENTRE = shapely.Point(85, -65).buffer(520)
# Real ones: floors, colour, way of drawing the front (see the worker)
# Ports, works and yards: sheds of metal sheets without windows, in greys and washed blues
METAL = [
    (srgb(196, 198, 196), 24),
    (srgb(168, 170, 168), 22),
    (srgb(142, 142, 138), 14),
    (srgb(206, 198, 180), 12),
    (srgb(128, 146, 160), 8),
    (srgb(150, 122, 104), 6),
]
NAMED = {
    'Palacio de los Tribunales de Justicia': (4, srgb(222, 216, 200), 1),
    'Gobierno Regional de Biobío': (4, srgb(214, 204, 178), 2),
    'Centro Plaza': (16, srgb(214, 208, 196), 0),
}
# Roofs where the image does not tell: zinc, red, green, grey
ROOF = [
    (srgb(140, 62, 48), 20),
    (srgb(162, 84, 66), 8),
    (srgb(158, 156, 152), 26),
    (srgb(186, 184, 180), 12),
    (srgb(110, 106, 102), 18),
    (srgb(70, 100, 78), 8),
    (srgb(84, 104, 124), 5),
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
    """Colour of the middle half of each roof, and how many cells of 2.5 m it has."""
    out, n = np.zeros((len(G), 3), 'f4'), np.zeros(len(G), int)
    g = shapely.buffer(G, -1.6)
    for k, box in dict(city=CITY).items():
        A = np.load(WORK / f'c_{k}.npy')[:3].astype('f4')
        A = np.stack([nd.zoom(v, 2, order=1, grid_mode=True, mode='nearest') for v in A])
        u, s, c, m, o = inside(g, A.sum(0), np.ones(A.shape[1:], bool), box, 2.5)
        v = A[:, m][:, o]
        cs = np.concatenate([np.zeros((3, 1)), np.cumsum(v, 1, dtype='f8')], 1)
        a, b = s + c // 4, s + np.maximum((c * 3 + 3) // 4, c // 4 + 1)
        out[u], n[u] = ((cs[:, b] - cs[:, a]) / (b - a)).T, c
    l = out.mean(1, keepdims=True)
    # the image mixes the roofs with what is around: more of their own colour
    return (l + (out - l) * 1.5).clip(0.03, 0.6), n >= 9


class Ground:
    def __init__(s):
        s.L = [
            (np.load(WORK / f'z_{k}.npy'), b, r) for k, b, r in (('city', CITY, 5), ('mid', MID, 20))
        ]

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
    if c[1] < min(c[0], c[2]) and c[2] > 0.6 * c[0]:
        c = np.array([c[0], min(c[0], c[2]), c[2]])  # no violet roofs: that is the light of the sky on zinc
    c = np.maximum(c, c.max() * (np.array([0.30, 0.34, 0.24]) if c[0] == c.max() else 0.5))
    return c * min(1, (0.27 if c.max() > 2.2 * c.min() else 0.62) / c.max())


def main():
    rows, G = read(
        f"select id,name,height,num_floors,class,roof_shape,roof_color,ST_AsWKB(geom) from {tab('b')} order by id"
    )
    G = shapely.make_valid(G)
    c = shapely.centroid(G)
    cx, cy, ar = shapely.get_x(c), shapely.get_y(c), shapely.area(G)
    k = (cx > MID[0] + 40) & (cx < MID[2] - 40) & (cy > MID[1] + 40) & (cy < MID[3] - 40)
    # Outside the fine image only what is bigger than a shed: it is seen from far
    k &= ar > np.where((cx > CITY[0]) & (cx < CITY[2]) & (cy > CITY[1]) & (cy < CITY[3]), 26, 42)
    # What the fire of January 2026 took, see fire.py
    burnt = sample(np.load(WORK / 'burnt.npy'), MID, 20, cx, cy) > 0.2
    print('burnt', (k & burnt).sum())
    k &= ~burnt
    # the round tanks are made by the page (puentes.js)
    for x, z, r, *_ in json.loads(re.sub(r',\s*\]', ']', re.search(r'TANKS = (\[.*?\]);', (HERE / 'puentes.mjs').read_text(), re.S)[1])):
        k &= ~((np.hypot(cx - x, cy + z) < r * 0.5) & (ar < 5 * r * r))
    rows = [r for r, q in zip(rows, k) if q]
    G, cx, cy, ar = G[k], cx[k], cy[k], ar[k]
    # houses that the map puts in the water
    wet = shapely.union_all(water())
    shapely.prepare(wet)
    wet = shapely.contains_xy(wet, cx, cy)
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
    _, yards = read(
        f"select class,ST_AsWKB(geom) from {tab('use')} where class in ('industrial','works') and ST_Area(geom)>0"
    )
    yards = shapely.union_all(shapely.make_valid(yards))
    shapely.prepare(yards)
    yard = shapely.contains_xy(yards, cx, cy) & np.array([r[4] not in ('house', 'residential', 'apartments') for r in rows])
    print('in yards', yard.sum())
    top_ = np.where(hill | ~town | (ar < 130), np.where(ar > 260, 8.6, 5.9), np.where(ar < 220, 14, 60))
    byhand = np.zeros(len(G), bool)
    for x, z, a in HAND_AT:
        byhand |= (np.hypot(cx - x, cy + z) < 6) & (np.abs(ar / a - 1) < 0.1)
    print('by hand', byhand.sum(), 'of', len(HAND_AT))
    # Kiosks and containers in the car parks of the mall would come out as little houses
    byhand |= (np.hypot(cx + 1290, cy - 3880) < 260) & (ar < 320)
    # Big shops and stores: so deep that they are not houses, schools or offices. Blank walls
    deep = np.zeros(len(G), bool)
    i = np.where((ar > 1500) & ~yard)[0]
    deep[i] = shapely.length(shapely.maximum_inscribed_circle(G[i])) > 16
    deep &= np.array([r[4] in (None, 'retail', 'commercial', 'supermarket', 'warehouse') for r in rows])
    print('big stores', deep.sum())
    B, src, kinds = {}, dict(height=0, floors=0, google=0, none=0), [0] * 4
    for n, (r, g) in enumerate(zip(rows, G)):
        if r[1] in HAND or byhand[n] or wet[n]:
            continue
        rg = np.random.default_rng(zlib.crc32(r[0].encode()))
        if r[2]:
            h, s = r[2], 'height'
        elif r[3]:
            h, s = r[3] * 2.75 + 0.5, 'floors'
        elif np.isfinite(p[n]) and p[n] > 1:
            h, s = min(cal[n] * rg.uniform(0.94, 1.06), top_[n]), 'google'
        else:
            # outside the area of Google's heights: one or two floors
            h, s = (8 if ar[n] > 600 else 5.8 if rg.random() < 0.38 else 3.1), 'none'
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
                kind = SHAPES.get(r[5]) or (GABLE if f < 0.66 or q.area > 500 else HIP if f < 0.86 else SHED)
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
            shop = r[1] in NAMED or (
                CENTRE.contains(q.centroid) and q.area > 120 and h > 5 and r[4] not in ('house', 'residential')
            )
            style = 0
            if shop:
                f = max(2, round(h / 2.95)) if r[1] not in NAMED else NAMED[r[1]][0]
                h = 3.6 + (f - 1) * 3
                kind, pts = FLAT, ring(q.simplify(0.6))
                z = Z(pts[:, 0], pts[:, 1])
                z0, z1 = z.min(), max(np.median(z), z.max() - 1.2)
                wall, cls = pick(rg, SHOPS), 3
                # strips, pilasters, frames, old, small windows, panels
                style = rg.choice(6, p=[0.25, 0.21, 0.25, 0.14, 0.15, 0])
                if r[1] in NAMED:
                    _, wall, style = NAMED[r[1]]
            elif h >= 15:
                wall, cls = pick(rg, TOWER), 2
            else:
                wall, cls = pick(rg, STRONG if ar[n] < 260 and rg.random() < 0.24 else QUIET if h < 8 else TOWER), 1
            if yard[n] and not shop and h < 15:
                wall, cls = pick(rg, METAL), 0
                kind = (GABLE if q.area > 260 else SHED if q.area > 160 else FLAT) if len(pts) == 4 else FLAT
            elif deep[n] and not shop and h < 15:
                wall, cls = pick(rg, METAL if rg.random() < 0.4 else QUIET[:4]), 0
            if r[6] and r[6][0] == '#':
                top = srgb(*bytes.fromhex(r[6][1:])) * 0.6 + 0.03
            elif sure[n]:
                top = roof[n]
            else:
                top = pick(rg, ROOF) if h < 15 else np.array([0.30, 0.29, 0.27]) * rg.uniform(0.7, 1.2)
            top = tame(np.asarray(top, float))
            if yard[n]:
                top = 0.45 * top + 0.55 * (0.5 * top.mean() + 0.5 * wall)
            if kind == FLAT and h >= 15:
                top = 0.4 * top + 0.6 * top.mean()
            e = (
                pts,
                max(z0 - 0.8, -1),
                z1,
                h,
                kind,
                cls,
                wall,
                top,
                int(rg.integers(42)) * 6 + int(style) if shop else int(rg.integers(256)),
            )
            B.setdefault((int(pts[0, 0] // TILE), int(pts[0, 1] // TILE)), []).append(e)
    for name, x, z, a, b, turn, h in EXTRA:
        q = shapely.affinity.translate(shapely.affinity.rotate(shapely.box(-a / 2, -b / 2, a / 2, b / 2), turn), x, -z)
        pts = ring(q)
        g0 = Z(pts[:, 0], pts[:, 1])
        B.setdefault((int(pts[0, 0] // TILE), int(pts[0, 1] // TILE)), []).append(
            (pts, g0.min(), g0.max(), h, FLAT, 2, srgb(214, 212, 206), np.array([0.3, 0.3, 0.3]), 77)
        )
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
    pack.manifest()
    print(len(H), 'buildings', len(P), 'corners', len(T), 'tiles')


if __name__ == '__main__':
    main()
