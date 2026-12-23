"""Finer ground at five places. Rano Raraku comes from the drone model. The others start from the satellite image and the terrain model;
their stones, grass and shore rocks are invented. Platforms and footpaths follow the map."""

import json, numpy as np
from concurrent.futures import ProcessPoolExecutor
from PIL import Image, ImageDraw
from scipy import ndimage as nd
from grid import *
from ground import tint, srgb, WD
from coast import layer
from sites import *


def noise(sh, cell, seed, oct=3):
    g = np.random.default_rng(seed)
    o = np.zeros(sh, 'f4')
    a = 1
    for k in range(oct):
        c = max(cell / 2**k, 1)
        n = g.standard_normal((int(sh[0] / c) + 4, int(sh[1] / c) + 4)).astype('f4')
        y = np.arange(sh[0], dtype='f4') / c + 1
        x = np.arange(sh[1], dtype='f4') / c + 1
        o += a * nd.map_coordinates(nd.spline_filter(n), np.meshgrid(y, x, indexing='ij'), order=2, prefilter=False)
        a *= 0.55
    return o / o.std()


def boxed(a, X, Y):
    """Distance outside the core and the wings of a platform, and how far in front of its face a point lies."""
    s, f = np.array(side(a)), np.array([sin(radians(a['face'])), cos(radians(a['face']))])
    u = (X - a['c'][0]) * s[0] + (Y - a['c'][1]) * s[1]
    v = (X - a['c'][0]) * f[0] + (Y - a['c'][1]) * f[1]
    return u, v


def make(k):
    x0, y0, w, h, st, ppm = PATCH[k]
    Z = np.load(WORK / 'z10.npy')
    nr, nc = round(h / st) + 1, round(w / st) + 1
    y, x = np.mgrid[0:nr, 0:nc].astype('f4') * st
    E, N = x0 + x, y0 + h - y
    r = (Y1 - C[1] - N) / 10
    c = (E + C[0] - X0) / 10
    lin = nd.map_coordinates(Z, [r, c], order=1)
    z = nd.map_coordinates(np.pad(Z, 0), [r, c], order=3)
    edge = np.minimum.reduce([x, y, w - x, h - y])
    b = np.clip(edge / 25, 0, 1)
    b = b * b * (3 - 2 * b)
    H, W = round(h * ppm), round(w * ppm)
    py, px_ = np.mgrid[0:H, 0:W].astype('f4')
    PE = x0 + (px_ + 0.5) / ppm
    PN = y0 + h - (py + 0.5) / ppm
    d = nd.map_coordinates(
        np.load(WORK / 'coast.npy', mmap_mode='r'), [(Y1 - C[1] - N) / 2.5 - 0.5, (E + C[0] - X0) / 2.5 - 0.5], order=1
    )
    dp = nd.zoom(d, (H / nr, W / nc), order=1, grid_mode=True, mode='nearest')
    A = np.load(WORK / 'land5.npy', mmap_mode='r')
    i0, j0 = int((Y1 - C[1] - y0 - h) / 5) - 4, int((x0 + C[0] - X0) / 5) - 4
    sub = np.array(A[:, i0 : i0 + int(h / 5) + 10, j0 : j0 + int(w / 5) + 10])
    rr = (Y1 - C[1] - PN) / 5 - 0.5 - i0
    cc = (PE + C[0] - X0) / 5 - 0.5 - j0
    col = np.stack([nd.map_coordinates(v, [rr, cc], order=3) for v in sub]).clip(0.004, 1)
    heads = []
    if k == 'raraku':
        q = np.load(WORK / 'raraku.npz')
        n = q['z'].shape[0]
        S = n / 1200
        zr = q['z']
        ok = np.isfinite(zr)
        ix = nd.distance_transform_edt(~ok, return_distances=False, return_indices=True)
        zf = zr[ix[0], ix[1]]
        # Statues stand out from the slope: find them, note them, and take them out of the ground
        z1 = zf[::2, ::2][:1200, :1200]
        ok1 = ok[::2, ::2]
        g = nd.grey_opening(z1, (7, 7))
        dz = np.where(ok1, z1 - g, 0)
        from raraku import O

        R = lambda E, N: [(O[1] + 1200 - N), (E - O[0])]
        off = np.median(
            (zf - 0)[::20, ::20][ok[::20, ::20]]
            - nd.map_coordinates(
                Z,
                [
                    (Y1 - C[1] - (O[1] + 1200 - np.arange(0, n, 20)[:, None] / S * 1.0 + 0 * np.arange(0, n, 20)[None]))
                    / 10,
                    ((O[0] + np.arange(0, n, 20)[None] / S + 0 * np.arange(0, n, 20)[:, None]) + C[0] - X0) / 10,
                ],
                order=1,
            )[ok[::20, ::20]]
        )
        w_ = nd.gaussian_filter(nd.binary_erosion(ok1, iterations=14).astype('f4'), 6)
        flat = nd.gaussian_filter(nd.grey_opening(z1, (5, 5)), 0.8)
        steep = nd.gaussian_filter(np.hypot(*np.gradient(nd.gaussian_filter(z1, 3))), 4)
        zz = np.where(steep > 0.85, z1, flat)
        m = nd.map_coordinates(w_, R(E, N), order=1) * b
        z = z * (1 - m) + (nd.map_coordinates(zz, R(E, N), order=1) - off) * m
        print('raraku: geoid and datum offset', round(float(off), 2))
        nodes = [
            e
            for e in json.load(open(RAW / 'osm.json'))['elements']
            if e['tags'].get('artwork_type') == 'statue' and e['type'] == 'node'
        ]
        en = np.column_stack(utm([e['lon'] for e in nodes], [e['lat'] for e in nodes]))
        lab, n_ = nd.label((dz > 1.1) & (steep < 0.75))
        sl = nd.find_objects(lab)
        cand = []
        for i, s_ in enumerate(sl):
            mm = lab[s_] == i + 1
            if 2 <= mm.sum() <= 40:
                p = nd.maximum_position(dz[s_] * mm)
                yy, xx = p[0] + s_[0].start, p[1] + s_[1].start
                cand.append((O[0] + xx, O[1] + 1200 - yy, float(dz[yy, xx])))
        cand = np.array(cand)
        print(
            'statues in the drone model',
            len(cand),
            'mapped nearby',
            ((en[:, 0] > x0) & (en[:, 0] < x0 + w) & (en[:, 1] > y0) & (en[:, 1] < y0 + h)).sum(),
        )
        used = set()
        gy, gx = np.gradient(nd.gaussian_filter(z1, 12))
        for p in en:
            t = np.hypot(cand[:, 0] - p[0], cand[:, 1] - p[1])
            i = int(t.argmin())
            if t[i] < 9 and i not in used:
                used.add(i)
                yy, xx = int(O[1] + 1200 - cand[i, 1]), int(cand[i, 0] - O[0])
                face = np.degrees(np.arctan2(-gx[yy, xx], gy[yy, xx])) % 360
                heads.append([round(float(v), 2) for v in (*cand[i, :3], face)])
        print('placed', len(heads))
        im = np.stack([nd.zoom(q['c'][..., i], 1, order=1) for i in range(3)]).astype('f4')
        fill = im[:, ix[0], ix[1]]
        c3 = np.stack([nd.map_coordinates(v, [(O[1] + 1200 - PN) * S, (PE - O[0]) * S], order=1) for v in fill]) / 255
        c3 = np.where(c3 < 0.04045, c3 / 12.92, ((c3 + 0.055) / 1.055) ** 2.4)
        m2 = nd.map_coordinates(
            nd.gaussian_filter(nd.binary_erosion(ok1, iterations=9).astype('f4'), 5), R(PE, PN), order=1
        )
        s_ = 60 * ppm / 4
        lo = lambda v: nd.zoom(nd.gaussian_filter(v[::4, ::4], s_ / 2), 4, order=1)[:H, :W]
        cc3 = []
        for i in range(3):
            cc3.append(c3[i] * np.clip(lo(col[i] * m2) / np.maximum(lo(c3[i] * m2), 1e-3), 0.08, 4))
        c3 = np.stack(cc3)
        c3 = c3.mean(0) + (c3 - c3.mean(0)) * 1.1
        fine = 1 + 0.13 * noise((H, W), 18, 5, 4)
        col = col * (1 - m2) * fine + c3 * m2
    else:
        beach = nd.gaussian_filter(
            np.asarray(
                rast([g for _, g in layer('land', "class in('beach','sand')") if g.area > 0], x0, y0, w, h, ppm)
            ).astype('f4'),
            5 * ppm / 4,
        )
        sd = hash_(k)
        n1, n2, n3 = noise((H, W), 70, sd), noise((H, W), 14, sd + 1), noise((H, W), 3, sd + 2, 2)
        land = 1 - beach
        soil = np.array([0.105, 0.066, 0.042])[:, None, None]
        green = np.array([0.052, 0.075, 0.022])[:, None, None]
        t = np.clip(0.5 + 0.35 * n1 + 0.25 * n2, 0, 1)
        mix = green * t + soil * (1 - t)
        lum = col.mean(0)
        col = col * (1 - 0.38 * land) + mix * 0.38 * land * (lum / mix.mean(0).mean()) ** 0.5
        col *= 1 + land * (0.12 * n2 + 0.17 * n3) + beach * (0.03 * n2 + 0.035 * n3)
        # Loose lava stones, many near the shore
        g = np.random.default_rng(sd + 5)
        dens = 0.012 + 0.05 * np.exp(-np.maximum(dp, 0) / 45) + 0.03 * np.clip(n1 - 0.6, 0, 1)
        im = Image.new('L', (W, H))
        q = ImageDraw.Draw(im)
        cnt = int(w * h * 0.09)
        for a_, b_, s_, v in zip(
            g.uniform(0, W - 1, cnt), g.uniform(0, H - 1, cnt), g.lognormal(-0.75, 0.45, cnt), g.uniform(0, 1, cnt)
        ):
            if v < dens[int(b_), int(a_)] * 9 * (1 - 0.9 * beach[int(b_), int(a_)]):
                s2 = s_ * ppm * 0.75
                q.ellipse((a_ - s2, b_ - s2 * 0.8, a_ + s2, b_ + s2 * 0.8), int(140 + 110 * (v * 9 % 1)))
        t = np.asarray(im) / 255.0
        stone = np.array([0.055, 0.048, 0.043])[:, None, None] * (1 + 0.3 * n3)
        col = col * (1 - t * 0.85) + stone * t * 0.85
        t = np.clip((19 + 5 * n1 - dp) / 7, 0, 1) * land
        rock = np.array([0.050, 0.043, 0.040])[:, None, None] * (1 + 0.28 * n2 + 0.3 * n3)
        col = col * (1 - t) + rock * t
        col = np.where((dp < 6) & (beach > 0.4), col * 0.8, col)
        rz = noise((nr, nc), 9 / st, sd + 7, 4)
        shore = (
            np.clip((26 - d) / 14, 0, 1)
            * np.clip(d / 4 + 0.6, 0, 1)
            * (1 - nd.zoom(beach, (nr / H, nc / W), order=1, grid_mode=True, mode='nearest'))
        )
        z = z + b * (shore * np.abs(rz) * 1.3 + 0.07 * noise((nr, nc), 6 / st, sd + 8))
    # Footpaths and roads, then the platforms
    K = 2
    im = Image.new('RGBA', (W * K, H * K))
    q = ImageDraw.Draw(im)
    pp = lambda c: [((a - x0) * ppm * K, (y0 + h - b_) * ppm * K) for a, b_ in np.asarray(c)[:, :2]]
    if k != 'raraku':
        for (cl, surf), g in layer('roads', 'true', 'class,surf'):
            if cl in WD:
                q.line(
                    pp(g.coords),
                    (150, 112, 82, 190) if cl in ('track', 'path', 'footway', 'unknown') else (98, 92, 88, 235),
                    round(WD[cl] * ppm * K * 0.9),
                    joint='curve',
                )
    r_ = np.asarray(im.convert('RGBa').reduce(K)).astype('f4')
    r_ = nd.gaussian_filter(r_, (1.5, 1.5, 0))
    for a in AHU:
        if a['c'] is None or not (x0 < a['c'][0] < x0 + w and y0 < a['c'][1] < y0 + h):
            continue
        u, v = boxed(a, E, N)
        L = a['wing'][0] / 2 + 3
        m = np.clip(1 - np.hypot(np.maximum(abs(u) - L, 0), np.maximum(np.abs(v - 3) - 9, 0)) / 14, 0, 1)
        m = m * m * (3 - 2 * m)
        lev = float(np.median(z[(abs(u) < a['core'][0] / 2) & (v > 4) & (v < 9)]))
        z = z * (1 - m) + lev * m
        a['z'] = lev
        u, v = boxed(a, PE, PN)
        n3 = noise((H, W), 2.2, 77, 2)
        m = (abs(u) < a['wing'][0] / 2) & (v > -5) & (v < 5)
        p = (abs(u) < a['core'][0] / 2 + 2) & (v >= 5) & (v < a['core'][1] / 2 + a['ramp'] + 14)
        rows = np.clip(np.cos(v * 2 * np.pi / 1.6) * 3 - 1 + n3, 0, 1) * np.clip(1.4 - (v - 5) / 20, 0.2, 1)
        col = np.where(m, np.array([0.085, 0.075, 0.066])[:, None, None] * (1 + 0.25 * n3), col)
        col = np.where(p, col * (1 - 0.65 * rows) + 0.06 * 0.65 * rows, col)
    im = srgb(tint(col)) * 255
    im = im * (1 - r_[..., 3] / 255) + r_[..., :3].transpose(2, 0, 1)
    Image.fromarray(im.clip(0, 255).astype('u1').transpose(1, 2, 0)).save(WORK / f'p_{k}.png', compress_level=1)
    z = lin * (1 - b) + z * b
    np.save(WORK / f'p_{k}.npy', z.astype('f4'))
    return k, {a['id']: a['z'] for a in AHU if 'z' in a}, heads


def hash_(k):
    return sum(map(ord, k))


def rast(gs, x0, y0, w, h, ppm):
    from rasterio.features import rasterize
    from rasterio.transform import from_origin

    return rasterize(
        [(g, 1) for g in gs],
        out_shape=(round(h * ppm), round(w * ppm)),
        transform=from_origin(x0, y0 + h, 1 / ppm, 1 / ppm),
        dtype='u1',
    )


if __name__ == '__main__':
    with ProcessPoolExecutor(5) as e:
        r = list(e.map(make, PATCH))
    z = {}
    for _, a, _ in r:
        z.update(a)
    json.dump(dict(z=z, heads=[h for x in r for h in x[2]]), open(WORK / 'patches.json', 'w'))
    print(z)
