"""Hanga Roa from close by: a finer picture of its ground, and the outlines of the places that town.js draws one by one.
Streets, pitches, pools, cemetery and outlines come from the map. Grass, soil, kerbs, painted lines and yards are invented over the satellite colour."""

import json, numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd
from scipy.spatial import Delaunay
from shapely import LineString, Point, STRtree, Polygon, contains_xy, distance, points, union_all
from grid import *
from coast import layer
from ground import srgb, tint, WD
from houses import mapped, named, special
import pack

X, Y, W, H, PPM = (
    -9500,
    -4150,
    2100,
    2000,
    2,
)  # west, south, width and height in metres from the origin; pixels per metre


def noise(cell, seed, oct=3):
    from patches import noise as n

    return n((H * PPM, W * PPM), cell * PPM, seed, oct)


def ground():
    w, h = W * PPM, H * PPM
    A = np.load(WORK / 'land5.npy', mmap_mode='r')
    r0, c0 = int((Y1 - C[1] - Y - H) / 5), int((X + C[0] - X0) / 5)
    s = np.array(A[:, r0 : r0 + H // 5, c0 : c0 + W // 5])
    col = np.stack([nd.zoom(v, 5 * PPM, order=1, grid_mode=True, mode='nearest') for v in s]).clip(0.004, 1)
    d = np.load(WORK / 'coast.npy', mmap_mode='r')
    r0, c0 = int((Y1 - C[1] - Y - H) / 2.5), int((X + C[0] - X0) / 2.5)
    d = nd.zoom(d[r0 : r0 + int(H / 2.5), c0 : c0 + int(W / 2.5)], 2.5 * PPM, order=1, grid_mode=True, mode='nearest')

    def mask(gs, blur=0):
        # Drawn twice as large and then reduced, so that thin lines stay whole
        im = Image.new('L', (w * 2, h * 2))
        q = ImageDraw.Draw(im)
        px = lambda c: [((x - X) * PPM * 2, (Y + H - y) * PPM * 2) for x, y in np.asarray(c)[:, :2]]
        g = union_all(gs)
        for p in getattr(g, 'geoms', [g]):
            q.polygon(px(p.exterior.coords), fill=255)
            for i in p.interiors:
                q.polygon(px(i.coords), fill=0)
        a = np.asarray(im.reduce(2)).astype('f4') / 255
        return nd.gaussian_filter(a, blur * PPM) if blur else a

    n1, n2, n3 = noise(60, 1), noise(9, 2), noise(1.6, 3, 2)
    B = [q for _, q in layer('b', 'true', 'id') if q.area > 9]
    yard = mask([q.buffer(4) for q in B], 2.5)
    lum = col.mean(0)
    # Lawns and red soil, as the satellite colour leans to one or the other
    lean = np.clip((col[1] / np.maximum(col[0], 0.01) - 0.95) * 2.2 + 0.5, 0, 1)
    t = np.clip(lean + 0.32 * n2 + 0.18 * n1 - 0.45 * yard * (n1 > -0.3), 0, 1)
    v = lambda *c: np.array(c, 'f4')[:, None, None]
    mix = v(0.056, 0.076, 0.028) * t + v(0.118, 0.080, 0.056) * (1 - t)
    land = np.clip((d - 14) / 10, 0, 1)
    col = col * (1 - 0.62 * land) + mix * 0.62 * land * np.clip(lum / 0.075, 0.6, 1.6) ** 0.5
    col *= 1 + land * (0.10 * n2 + 0.13 * n3)
    rock = v(0.050, 0.043, 0.040) * (1 + 0.28 * n2 + 0.3 * n3)
    k = np.clip((15 + 4 * n1 - d) / 6, 0, 1)
    col = col * (1 - k) + rock * k
    beach = mask([g for _, g in layer('land', "class in('beach','sand')") if g.area > 0], 1.5)
    col = col * (1 - beach) + v(0.46, 0.38, 0.28) * (1 + 0.03 * n3) * beach
    im = (srgb(tint(col)) * 255).clip(0, 255)
    del col, mix, rock

    def paint(m, c, grain=0.05):
        nonlocal im
        im = im * (1 - m) + v(*c) * (1 + grain * n3 + 0.04 * n2) * m

    # Plazas and cemeteries, then streets: verge, kerb, surface
    M = [(t, p) for t, p in mapped() if len(p) > 3 and X < p[:, 0].mean() < X + W and Y < p[:, 1].mean() < Y + H]
    pick = lambda **k: [Polygon(p).buffer(0) for t, p in M if all(t.get(a) in b for a, b in k.items())]
    paint(0.55 * mask(pick(leisure=('park',)), 0.5), (98, 122, 58))
    paint(0.75 * mask(pick(amenity=('parking',)), 0.4), (132, 112, 96))
    R = [(c, s or '', g) for (c, s), g in layer('roads', 'true', 'class,surf') if c in WD and g.length > 1]
    R = [r for r in R if r[2].intersects(Polygon([(X, Y), (X + W, Y), (X + W, Y + H), (X, Y + H)]))]
    main = ('secondary', 'tertiary', 'residential', 'living_street')
    dirt = (
        lambda c, s: c in ('track', 'path')
        or any(k in s for k in ('unpaved', 'dirt', 'gravel'))
        or (c == 'service' and not s)
    )
    paint(0.6 * mask([g.buffer(WD[c] / 2 + 3.4) for c, s, g in R if c in main], 0.8), (150, 116, 88))
    paint(0.8 * mask([g.buffer(WD[c] / 2) for c, s, g in R if dirt(c, s)], 0.5), (158, 116, 84), 0.07)
    hard = [(c, s, g) for c, s, g in R if not dirt(c, s)]
    street = [r for r in hard if r[0] in main]
    paint(0.85 * mask([g.buffer(WD[c] / 2 + 1.7) for c, s, g in street], 0.25), (168, 146, 128))
    paint(0.9 * mask([g.buffer(WD[c] / 2 + 0.3) for c, s, g in street], 0.2), (188, 182, 172))
    paint(0.95 * mask([g.buffer(WD[c] / 2) for c, s, g in hard], 0.2), (122, 104, 95), 0.06)
    brick = [g.buffer(WD[c] / 2) for c, s, g in hard if 'paving' in s]
    paint(0.8 * mask(brick, 0.2), (150, 104, 84), 0.08)

    # Airport apron and taxiways, with the yellow line
    aero = [
        (
            e['tags']['aeroway'],
            np.column_stack(utm([p['lon'] for p in e['geometry']], [p['lat'] for p in e['geometry']])),
        )
        for e in json.load(open(RAW / 'osm.json'))['elements']
        if e['type'] == 'way' and 'aeroway' in e['tags']
    ]
    paint(
        mask(
            [Polygon(p) for k, p in aero if k == 'apron']
            + [LineString(p).buffer(10) for k, p in aero if k == 'taxiway'],
            0.3,
        ),
        (112, 109, 108),
        0.04,
    )
    paint(0.8 * mask([LineString(p).buffer(0.22) for k, p in aero if k == 'taxiway']), (214, 176, 62), 0)

    a, b = next(p for k, p in aero if k == 'runway')[[0, -1]]
    if a[0] > b[0]:
        a, b = b, a
    L = np.hypot(*(b - a))
    f = lambda s, o: a + (b - a) / L * s + np.array([a[1] - b[1], b[0] - a[0]]) / L * o
    bar = lambda s0, s1, o, w_: LineString([f(s0, o), f(s1, o)]).buffer(w_ / 2, cap_style='flat')
    paint(mask([bar(0, L, 0, 45)], 0.3), (86, 85, 88), 0.05)
    lines = [bar(s, s + 30, 0, 0.9) for s in range(120, 1500, 60)] + [bar(5, L - 5, o, 0.9) for o in (-21, 21)]
    lines += [bar(12, 42, o, 1.8) for o in (-18, -14.5, -11, -7.5, -4, 4, 7.5, 11, 14.5, 18)] + [
        bar(400, 445, o, 6) for o in (-9, 9)
    ]
    paint(0.85 * mask(lines), (222, 222, 216), 0)

    # Pitches with their lines, pools, piers
    for t, p in M:
        k, s = t.get('leisure'), t.get('sport', '')
        q = Polygon(p).buffer(0)
        if k == 'pitch':
            turf = t.get('surface') == 'artificial_turf'
            c = np.asarray(q.minimum_rotated_rectangle.exterior.coords)
            a, b = c[1] - c[0], c[3] - c[0]
            if np.hypot(*a) < np.hypot(*b):
                a, b = b, a
            L, D = np.hypot(*a), np.hypot(*b)
            f = lambda u, w_: c[0] + a * u + b * w_
            if turf:
                paint(mask([q.buffer(5)], 0.3), (150, 84, 62))
            paint(
                mask([q], 0.2),
                (74, 104, 50) if turf or s == 'soccer' else (118, 92, 76) if s != 'tennis' else (96, 116, 88),
                0.03,
            )
            if turf:
                paint(
                    0.25
                    * mask(
                        [
                            Polygon([f(i / 14, 0), f((i + 1) / 14, 0), f((i + 1) / 14, 1), f(i / 14, 1)])
                            for i in range(0, 14, 2)
                        ]
                    ),
                    (92, 124, 62),
                    0,
                )
            e = 2.5 / L
            g = 2.5 / D
            box = lambda u0, u1, w0, w1: LineString([f(u0, w0), f(u1, w0), f(u1, w1), f(u0, w1), f(u0, w0)])
            l = [box(e, 1 - e, g, 1 - g), LineString([f(0.5, g), f(0.5, 1 - g)])]
            if L > 60:
                l += [Point(f(0.5, 0.5)).buffer(8).exterior]
                for i in (0, 1):
                    for x, y in ((15, 19), (5, 9)):
                        u = [e, e + x / L]
                        l.append(box(*(u if not i else [1 - u[1], 1 - u[0]]), 0.5 - y / D, 0.5 + y / D))
            paint(0.8 * mask([v_.buffer(0.14) for v_ in l]), (236, 236, 228), 0)
        elif k == 'swimming_pool':
            paint(mask([q.buffer(1.6)], 0.2), (196, 186, 170))
            paint(mask([q], 0.15), (46, 150, 178), 0.02)
    paint(
        mask(
            [
                (Polygon(p) if np.allclose(p[0], p[-1]) else LineString(p)).buffer(1.2)
                for t, p in mapped()
                if t.get('man_made') == 'pier' and len(p) > 1
            ],
            0.15,
        ),
        (158, 150, 140),
    )
    im = im.clip(0, 255).astype('u1').transpose(1, 2, 0)
    Image.fromarray(im).save(WORK / 'town.png', compress_level=1)


def dome(q, wall, rise, over, step, flat=1.0):
    """A roof over any outline: `rise` metres higher at `over` metres from the edge, as triangles.
    Returns points (x, height, z), triangles, and where the outline and each courtyard end in the list of points."""
    q = q.simplify(0.25)
    ring, ends, edge = [], [], min(step, 1.5)
    for r in [q.exterior, *(i for i in q.interiors if Polygon(i).area > 20)]:
        # The outline runs counterclockwise and courtyards clockwise, so that their walls face out
        if r.is_ccw != (r is q.exterior or r.equals(q.exterior)):
            r = LineString(r.coords[::-1])
        c = np.asarray(r.coords)[:, :2]
        for a, b in zip(c, c[1:]):
            n = max(1, round(np.hypot(*(b - a)) / edge))
            ring += [tuple(a + (b - a) * i / n) for i in range(n)]
        ends.append(len(ring))
    q = Polygon(q.exterior, [i for i in q.interiors if Polygon(i).area > 20])
    x0, y0, x1, y1 = q.bounds
    gx, gy = np.meshgrid(np.arange(x0, x1, step), np.arange(y0, y1, step))
    g = np.column_stack([gx.ravel(), gy.ravel()])
    g = g[contains_xy(q.buffer(-step * 0.45), g[:, 0], g[:, 1])]
    # Points along the inner edge of the slope keep it straight
    i = q.buffer(-over)
    if flat == 1 and not i.is_empty:
        e = [
            np.array([l.exterior.interpolate(s).coords[0] for s in np.arange(0, l.exterior.length, edge)])
            for l in getattr(i, 'geoms', [i])
        ]
        g = np.concatenate([g[abs(distance(points(g), i.boundary)) > step * 0.45], *e])
    p = np.concatenate([ring, g])
    t = Delaunay(p).simplices
    c = p[t].mean(1)
    a, b, c_ = p[t[:, 0]], p[t[:, 1]], p[t[:, 2]]
    area = (b[:, 0] - a[:, 0]) * (c_[:, 1] - a[:, 1]) - (b[:, 1] - a[:, 1]) * (c_[:, 0] - a[:, 0])
    ok = contains_xy(q, c[:, 0], c[:, 1]) & (abs(area) > 1e-3)
    t = np.where((area < 0)[:, None], t[:, ::-1], t)[ok]
    u = np.clip(distance(points(p), q.boundary) / over, 0, 1)
    z = wall + rise * (u if flat == 1 else np.sin(u * np.pi / 2) ** flat)
    return dict(
        rings=ends, p=np.round(np.column_stack([p[:, 0], z, -p[:, 1]]), 2).ravel().tolist(), t=t.ravel().tolist()
    )


def places():
    o = dict(box=[X, -(Y + H), W, H], domes=[], tanks=[], walls=[], church=None, tower=None)
    look = dict(
        eco=(3.4, 1.7, 6, 2.2, 0.8),
        explora=(3.0, 1.0, 7, 2.6, 0.8),
        market=(2.6, 2.9, 6, 1.2, 1.0),
        hospital=(5.2, 0.5, 1.5, 6, 1.0),
        airport=(3.6, 2.0, 9, 2.5, 1.0),
    )
    for k, q in special():
        c = np.asarray(q.exterior.coords)[:, :2] * [1, -1]
        if k in look:
            o['domes'].append(dict(k=k, **dome(q, *look[k])))
        elif k == 'tank':
            o['tanks'].append([round(v, 1) for v in c[:-1].mean(0)] + [round((q.area / np.pi) ** 0.5, 1)])
        else:
            o[k] = np.round(c[:-1], 1).tolist()
    for t, p in mapped():
        if t.get('barrier') == 'wall' and len(p) > 1:
            o['walls'].append(np.round(p * [1, -1], 1).ravel().tolist())
    for k, n in dict(graves='Cementerio Tahai', old='Antiguo Cementerio').items():
        o[k] = np.round(np.asarray(named(n).exterior.coords)[:, :2] * [1, -1], 1).tolist()
    # Street lamps along the main streets, and cars parked at the kerb: invented, every so many metres
    g = np.random.default_rng(7)
    o['lamps'], o['cars'] = [], []
    B = [q for _, q in layer('b', 'true', 'id') if q.area > 9 and X < q.centroid.x < X + W and Y < q.centroid.y < Y + H]
    T = STRtree(B)
    free = lambda p, r: not len(T.query(Point(p).buffer(r), 'intersects'))
    for (c,), l in layer('roads', "class in('secondary','tertiary','residential')", 'class'):
        if not (X < l.centroid.x < X + W and Y < l.centroid.y < Y + H):
            continue
        for s in np.arange(12, l.length - 6, 6.5):
            a, b = (np.array(l.interpolate(s + e).coords[0][:2]) for e in (-1, 1))
            u = (b - a) / max(np.hypot(*(b - a)), 1e-6)
            v = np.array([-u[1], u[0]])
            m = (a + b) / 2
            ang = float(np.degrees(np.arctan2(u[1], u[0])))
            if round((s - 12) / 6.5) % 6 == 0 and free(m + v * (WD[c] / 2 + 1.2), 0.5):
                q = m + v * (WD[c] / 2 + 1.2)
                o['lamps'].append([round(float(q[0]), 1), round(float(-q[1]), 1), round(ang)])
            if g.random() < (0.13 if c == 'residential' else 0.3):
                q = m - v * (WD[c] / 2 - 0.8)
                if free(q, 1.5):
                    o['cars'].append([round(float(q[0]), 1), round(float(-q[1]), 1), round(ang), int(g.integers(0, 7))])
    for t, p in mapped():
        if t.get('amenity') == 'parking' and len(p) > 3:
            q = Polygon(p).buffer(0).buffer(-2.6)
            for r in getattr(q, 'geoms', [q]):
                if r.is_empty or r.geom_type != 'Polygon':
                    continue
                for s in np.arange(0, r.exterior.length, 3.1):
                    if g.random() < 0.42:
                        a, b = (np.array(r.exterior.interpolate(max(0, s + e)).coords[0]) for e in (-0.5, 0.5))
                        if free(a, 1):
                            o['cars'].append(
                                [
                                    round(float(a[0]), 1),
                                    round(float(-a[1]), 1),
                                    round(float(np.degrees(np.arctan2(*(b - a)[::-1])) + 90)),
                                    int(g.integers(0, 7)),
                                ]
                            )
    palm = [
        [round(float(v), 1) for v in np.ravel(utm(e['lon'], e['lat'])) * [1, -1]]
        for e in json.load(open(RAW / 'osm.json'))['elements']
        if e['type'] == 'node'
        and e['tags'].get('natural') == 'tree'
        and ('palm' in e['tags'].get('leaf_type', '') or e['tags'].get('genus') in ('Jubaea', 'Cocos'))
    ]
    o['palms'] = palm
    pack.write('town.bin', o, [])
    print({k: len(v) for k, v in o.items() if v})


if __name__ == '__main__':
    import sys

    if 'places' not in sys.argv:
        ground()
    places()
