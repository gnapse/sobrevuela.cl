"""The ground right around the hand-made models, at 0.5 m: the 2 m image without the buildings, roads and levelled ground drawn from OpenStreetMap, heights with crags, and loose rocks. Writes c_ and z_NAME.npy to data/work, and data/web/rocks.bin."""

import json, numpy as np, shapely
from scipy import ndimage as nd
from rasterio.features import rasterize
from rasterio.transform import from_origin
from grid import *
from terrain import cells, sample, BOX
import pack

R = 0.5
UP = dict(rubin='pachon', gemini='pachon', cumbre='tololo', faro='costa', cruz='costa', cupulas='mamalluca')
WIDE = dict(
    primary=9,
    secondary=8,
    tertiary=7,
    primary_link=6,
    residential=6,
    unclassified=6,
    living_street=5,
    service=5.5,
    track=3.5,
    pedestrian=5,
    footway=1.8,
    path=1.2,
    steps=2.5,
    cycleway=2.2,
)
# Levelled ground: x, y, radius, height (None: the ground there), width of the slope around
PADS = dict(
    rubin=[
        (11670, -19182, 26, 2647, 16),
        (11716, -19236, 23, 2629.5, 14),
        (11745, -19222, 14, 2628, 14),
        (11836, -19186, 20, 2634, 10),
    ],
    gemini=[(12900, -18733, 40, 2715, 16), (12878, -18742, 34, 2714.6, 14), (13191, -18410, 19, None, 12)],
    cumbre=[
        (6071, -10908, 74, 2207, 22),
        (6157, -10742, 26, None, 12),
        (6216, -10709, 16, None, 9),
        (6286, -10683, 13, None, 9),
        (6192, -10720, 10, None, 9),
        (6316, -10798, 12, None, 9),
    ],
    faro=[(-39590, 17508, 31, 2.6, 16)],
    cruz=[(-46551, 12200, 20, None, 24), (-46524, 12212, 16, None, 18)],
    # The car park, the planetarium on its lower step, the round house under its roof, the big dome
    cupulas=[
        (17388, 9158, 24, 1072.6, 14),
        (17428, 9116, 17, 1069.6, 9),
        (17461, 9184, 13, 1082.6, 10),
        (17440, 9201, 11, 1081.8, 8),
    ],
)
E = json.loads((RAW / 'osm_close.json').read_text())['elements']


def smooth(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def fractal(shape, r, sizes, seed):
    """Noise of the sizes in metres."""
    g, o = np.random.default_rng(seed), 0
    for s, w in sizes:
        k = max(s / r / 4, 1)
        a = g.standard_normal((int(shape[0] / k) + 6, int(shape[1] / k) + 6)).astype('f4')
        a = nd.gaussian_filter(a, 1.2)
        a = nd.zoom(a, k, order=1)[: shape[0], : shape[1]]
        o = o + w * a / a.std()
    return o


def make(k):
    box, up = NEAR[k], UP[k]
    H, W = round((box[3] - box[1]) / R), round((box[2] - box[0]) / R)
    X, Y = np.meshgrid(box[0] + (np.arange(W) + 0.5) * R, box[3] - (np.arange(H) + 0.5) * R)
    A = np.load(WORK / f'c_{up}.npy', mmap_mode='r')
    B = NEAR[up]
    y, x = round((B[3] - box[3]) / 2), round((box[0] - B[0]) / 2)
    P = 8
    a = np.array(A[:, max(0, y - P) : y + H // 4 + P, max(0, x - P) : x + W // 4 + P], 'f4')
    b0 = (B[0] + max(0, x - P) * 2, 0, 0, B[3] - max(0, y - P) * 2)
    c = np.stack([sample(v, b0, 2, X, Y, 3) for v in a]).clip(0.004)
    del a
    draw = (
        lambda G, touch=False: rasterize(
            [(g, 1) for g in G], (H, W), transform=from_origin(box[0], box[3], R, R), all_touched=touch, dtype='u1'
        ).astype(bool)
        if G
        else np.zeros((H, W), bool)
    )
    lines, homes, park = [], [], []
    for e in E:
        t = e.get('tags', {})
        p = np.column_stack(utm([g['lon'] for g in e['geometry']], [g['lat'] for g in e['geometry']]))
        ring = len(p) > 3 and (p[0] == p[-1]).all()
        if 'building' in t and ring:
            homes.append(shapely.make_valid(shapely.Polygon(p)))
        elif t.get('amenity') == 'parking' and ring or (t.get('highway') == 'pedestrian' and ring):
            park.append(shapely.make_valid(shapely.Polygon(p)))
        elif t.get('highway') in WIDE and not ring:
            lines.append((WIDE[t['highway']], t, shapely.LineString(p)))
    town = k in ('faro', 'cruz')
    z = sample(np.load(WORK / f'z_{up}.npy'), *cells(up)[:2], X, Y, 3 if not town else 1)
    # Without the buildings of the image, which stand there as models
    m = (
        draw([g.buffer(5) for g in homes])
        if not town
        else np.hypot(X - PADS[k][0][0], Y - PADS[k][0][1]) < (18 if k == 'faro' else 34)
    )
    l = c[:3].mean(0)
    if not town:
        base = nd.gaussian_filter(nd.zoom(l, 0.125, order=1), 14)
        base = nd.zoom(base, (H / base.shape[0], W / base.shape[1]), order=1)
        m |= nd.binary_dilation(l > base * 1.45, iterations=7)
    f = 1 - nd.gaussian_filter(nd.binary_dilation(m, iterations=2).astype('f4'), 2)
    s = 14
    small = lambda v: nd.gaussian_filter(nd.zoom(v, 0.25, order=1), s)
    big = lambda v: nd.zoom(v, (H / v.shape[0], W / v.shape[1]), order=1)
    ok = (~nd.binary_dilation(m, iterations=4)).astype('f4')
    n = big(small(ok)) + 1e-4
    c = np.stack([v * f + (1 - f) * big(small(v * ok)) / n for v in c])
    # Levelled ground
    pad = np.zeros((H, W), 'f4')
    for px, py, r, h, s in PADS[k]:
        d = np.hypot(X - px, Y - py)
        d = d + fractal((H, W), R, [(30, 1.2)], int(abs(px))) * (0 if town else 1)
        h = z[d < r * 0.8].mean() if h is None else h
        t = 1 - smooth(0, s, d - r)
        z = z * (1 - t) + h * t
        pad = np.maximum(pad, 1 - smooth(-1, 2, d - r))
        print(k, 'level', round(float(h), 1))
    road = np.zeros((H, W), 'f4')
    pave = np.zeros((H, W), 'f4')
    for w, t, g in lines:
        w = w if town or k == 'cupulas' else w * 1.7 if w > 3 else w  # the roads of the summits are wide shelves
        q = nd.gaussian_filter(draw([g.buffer(w / 2)]).astype('f4'), 1.0)
        if town and t['highway'] not in ('track', 'path'):
            pave = np.maximum(pave, q)
        road = np.maximum(road, q)
    paved = nd.gaussian_filter(draw(park).astype('f4'), 0.8)
    if not town:
        # Roads: a shelf in the slope, dust of a lighter tone
        zs = nd.gaussian_filter(z, 5 / R)
        near = nd.gaussian_filter((road > 0.5).astype('f4'), 2 / R).clip(0, 0.5) * 2 * (1 - pad)
        z = z * (1 - near) + zs * near
        gy, gx = np.gradient(z, R)
        steep = np.hypot(gx, gy)
        # nothing by hand at the edges of the box, so that it does not show as a patch
        fade = smooth(
            5,
            190,
            np.minimum(np.minimum(X - box[0], box[2] - X), np.minimum(Y - box[1], box[3] - Y))
            + fractal((H, W), R, [(60, 14)], 2),
        ).astype('f4')
        wild = (1 - np.maximum(pad, near)).clip(0, 1) * fade
        rock = smooth(0.22, 0.75, steep) * wild
        n = np.abs(fractal((H, W), R, [(26, 0.6), (11, 0.45), (5, 0.25)], 5))
        z = z + (0.9 - n) * (0.35 + 2.3 * rock) * wild
        tone = c[:3].mean((1, 2))
        dust = tone * np.array([1.42, 1.27, 1.09] if k != 'cupulas' else [1.5, 1.42, 1.3])
        g = fractal((H, W), R, [(9, 0.05), (2.5, 0.035), (1, 0.03)], 9)
        flat = np.maximum(road * 0.85, pad * 0.75)
        for i in range(3):
            c[i] = c[i] * (1 - flat) + dust[i] * (1 + g) * flat
        # Broken rock: dark cracks and pale faces
        q = fractal((H, W), R, [(14, 0.5), (6, 0.5), (2.4, 0.45), (1.1, 0.35)], 3)
        c[:3] *= 1 + (rock * 0.24 + 0.05 * wild) * np.tanh(q)
        c[:3] = c[:3] * (1 - rock * 0.35) + c[:3].mean(0) * np.array([1.16, 1, 0.86])[:, None, None] * rock * 0.35
        # Grit and stones, too small for the image
        q = fractal((H, W), R, [(3.2, 0.4), (1.2, 0.5), (0.6, 0.6)], 6)
        c[:3] *= 1 + 0.17 * wild * np.tanh(q)
        if k != 'cupulas':
            c[:3] *= 1 + (np.array([1.10, 0.99, 0.89])[:, None, None] - 1) * fade
        # Rubble pushed over the edge when the ground was levelled, and scree: pale and dark stones side by side
        rim = nd.gaussian_filter(np.maximum(pad, near), 8 / R).clip(0, 0.6) / 0.6 * wild
        q = fractal((H, W), R, [(1.5, 0.6), (0.7, 0.8)], 12)
        c[:3] *= 1 + 0.42 * np.maximum(rock, rim) * np.tanh(q)
        # Small dry bushes
        g = np.random.default_rng(8)
        dots = np.zeros((H, W), 'f4')
        i = g.integers(0, H * W, int(H * W * R * R * 0.014))
        dots.flat[i] = 1
        v = (nd.gaussian_filter(dots, 1.1) * 8).clip(0, 0.75) * wild * (1 - rock * 0.7)
        c[:3] = c[:3] * (1 - v) + np.array([0.105, 0.088, 0.050])[:, None, None] * v
        # Loose rocks: on the steep ground, and thick right under the levelled edges
        dens = rock * 0.10 + rim * 0.26 + wild * 0.012
        yy, xx = np.nonzero(g.random((H, W)) < dens * R * R)
        size = np.minimum(0.24 + g.exponential(0.26, len(xx)) * (1 + 1.2 * (g.random(len(xx)) < 0.12)), 3)
        if k == 'cupulas':  # a slope of stones, not a summit cut open
            t = g.random(len(xx)) < 0.45
            yy, xx, size = yy[t], xx[t], size[t] * 0.42
        ROCKS[k] = np.column_stack([xx * R + g.random(len(xx)) * R, yy * R + g.random(len(xx)) * R, size])
        print(k, len(xx), 'rocks')
    else:
        grey = np.array([0.125, 0.122, 0.118])[:, None, None]
        g = 1 + fractal((H, W), R, [(12, 0.05), (2, 0.03), (1, 0.03)], 9)
        v = pave * 0.55 * (z > 1.8)
        c[:3] = c[:3] * (1 - v) + grey * 1.25 * g * v
        if k == 'faro':
            # The beach: dark sand, from the walls to the water. The image has the grass and the wet sand mixed in
            sand = nd.gaussian_filter(
                draw(
                    [
                        shapely.make_valid(
                            shapely.Polygon(
                                np.column_stack(
                                    utm([g['lon'] for g in e['geometry']], [g['lat'] for g in e['geometry']])
                                )
                            )
                        )
                        for e in E
                        if e.get('tags', {}).get('natural') == 'beach' and len(e['geometry']) > 3
                    ]
                ).astype('f4'),
                4,
            )
            wet = 1 - smooth(0.8, 2.2, z)
            v = sand * 0.85 * smooth(0.5, 1.0, z)
            c[:3] = c[:3] * (1 - v) + np.array([0.215, 0.190, 0.165])[:, None, None] * (1 - 0.35 * wet) * g * v
        v = paved * 0.8
        c[:3] = c[:3] * (1 - v) + np.array([0.30, 0.27, 0.23])[:, None, None] * g * v
        if k == 'cruz':
            v = pad * 0.8
            c[:3] = c[:3] * (1 - v) + np.array([0.27, 0.25, 0.22])[:, None, None] * g * v
        c[:3] *= 1 + 0.05 * np.tanh(fractal((H, W), R, [(5, 0.5), (1.5, 0.5)], 4))
    np.save(WORK / f'c_{k}.npy', c.astype('f2'))
    np.save(WORK / f'z_{k}.npy', z.astype('f4'))
    print(k, c.shape, z.min().round(1), z.max().round(1), flush=True)


ROCKS = {}


def job(k):
    make(k)
    return ROCKS.get(k)


if __name__ == '__main__':
    from multiprocessing import Pool

    with Pool(6) as p:
        ROCKS = {k: a for k, a in zip(UP, p.map(job, UP, 1)) if a is not None}
    H, P = {}, []
    for k, a in ROCKS.items():
        a = a[np.lexsort((a[:, 0], a[:, 1] // 20))]
        H[k] = [len(a), NEAR[k][0], -NEAR[k][3]]
        for i, s in enumerate((50, 50, 60)):
            P.append(pack.planes((a[:, i] * s).round(), 2))
    pack.write('rocks.bin', dict(sites=H), P)
