"""Ground colour: the stacked satellite image at 2.5 m, without houses and foam, with roads and the runway from the map. Sea colour, surf and coast distance too."""

import json, numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd
from grid import *
from coast import layer, burn

Image.MAX_IMAGE_PIXELS = None
R = 2.5
H, W = shape(R)


def sharpen(m, s=1.15, k=0.012):
    """Undo the blur of the sensor and of the averaging (Wiener filter)."""
    h, w = m.shape
    fy = np.fft.fftfreq(h)[:, None]
    fx = np.fft.rfftfreq(w)[None]
    G = np.exp(-2 * np.pi**2 * s * s * (fx * fx + fy * fy))
    return np.fft.irfft2(np.fft.rfft2(m) * G / (G * G + k) * (1 + k), s=m.shape).astype('f4')


def spread(a, ok, s):
    """Fill the gaps in an image from the pixels around them: near ones first, then wider and wider averages."""
    f = np.where(ok, a, 0).astype('f4')
    done = ok.copy()
    o = f.copy()
    for k in (s, s * 3, s * 9, s * 27):
        w = nd.gaussian_filter(ok.astype('f4'), k)
        t = (~done) & (w > 0.03)
        for i in range(len(a)):
            o[i][t] = (nd.gaussian_filter(f[i], k) / np.maximum(w, 1e-6))[t]
        done |= t
    return np.where(done, o, 0.06)


srgb = lambda v: np.where(v < 0.0031308, v * 12.92, 1.055 * np.clip(v, 1e-6, 1) ** (1 / 2.4) - 0.055)
px = lambda c: [((x + C[0] - X0) / R, (Y1 - C[1] - y) / R) for x, y in np.asarray(c)[:, :2]]
WD = dict(
    secondary=8,
    tertiary=7,
    residential=6,
    living_street=5,
    unclassified=5.5,
    service=4,
    track=3.2,
    pedestrian=4,
    unknown=3.5,
    footway=2,
    path=1.8,
)


def tint(v):
    """More green and more depth than the raw reflectance."""
    l = v[0] * 0.3 + v[1] * 0.6 + v[2] * 0.1
    v = l + (v - l) * 1.3
    return np.clip(v * np.array([1.06, 1.04, 0.84])[:, None, None] * 2.0, 0, 1)


def main():
    M = np.load(WORK / 'mean5.npy')
    d5 = np.load(WORK / 'coast.npy').reshape(shape(5)[0], 2, -1, 2).mean((1, 3))
    b = burn([g.buffer(4) for _, g in layer('b', 'true', 'id') if g.area > 14], 5).astype(bool)
    l = M[:3].mean(0)
    soft = nd.gaussian_filter(nd.binary_dilation(b, iterations=4).astype('f4'), 1.5)
    A = np.stack([sharpen(M[i]) * (1 - soft) + M[i] * soft for i in (0, 1, 2)])
    bright = l > nd.median_filter(l, 9) * 1.45
    blue = (M[2] > M[0] * 0.98) & (d5 < 170)
    g3 = nd.binary_dilation(blue, iterations=2)
    ok = (d5 > 16) & ~g3 & ~nd.binary_dilation(b) & ~(bright & nd.binary_dilation(b, iterations=4))
    A = spread(np.clip(A, 0.004, 1), ok, 2.2)
    shore = (d5 < 30) & (d5 > -40)
    lum = A.mean(0)
    A = np.where(shore, A * np.minimum(1, 0.11 / np.maximum(lum, 0.01)), A)
    n = np.random.default_rng(1).standard_normal(d5.shape).astype('f4')
    n = nd.gaussian_filter(n, 1.2)
    n /= n.std()
    t = np.clip((24 + 9 * n - d5) / 14, 0, 1) * (d5 < 60)
    A = A * (1 - t) + np.array([0.052, 0.045, 0.040])[:, None, None] * (1 + 0.22 * n) * t
    beach = nd.gaussian_filter(
        burn([g for _, g in layer('land', "class in('beach','sand')") if g.area > 0], 5).astype('f4'), 1.2
    )
    sand = np.array([0.50, 0.41, 0.30])[:, None, None]
    A = np.where(shore | (beach > 0.02), A * (1 - beach) + np.maximum(A, sand) * beach, A)
    out = np.clip((-d5 - 25) / 20, 0, 1)
    A = A * (1 - out) + 0.06 * out
    np.save(WORK / 'land5.npy', A.astype('f4'))
    im = np.stack([nd.zoom(a, 2, order=3, grid_mode=True, mode='nearest') for a in A])
    im = (srgb(tint(im)) * 255).clip(0, 255).astype('u1').transpose(1, 2, 0)
    im = Image.fromarray(im)
    rd = [(c[0], c[1], g) for c, g in layer('roads', 'true', 'class,surf')]
    rd.sort(key=lambda a: WD.get(a[0], 0))
    # Roads are drawn four times larger, tile by tile, then reduced: a 4 m road is thinner than two pixels
    K = 4
    T = 1320
    base = np.asarray(im).astype('f4').copy()
    osm = json.load(open(RAW / 'osm.json'))['elements']
    aero = [
        (
            e['tags']['aeroway'],
            np.column_stack(utm([p['lon'] for p in e['geometry']], [p['lat'] for p in e['geometry']])),
        )
        for e in osm
        if e['type'] == 'way' and 'aeroway' in e['tags']
    ]
    for ty in range(0, H, T):
        for tx in range(0, W, T):
            t = Image.new('RGBA', (T * K, T * K))
            q = ImageDraw.Draw(t)
            p = lambda c: [((x - tx) * K, (y - ty) * K) for x, y in px(c)]
            n = 0
            x0, x1 = X0 - C[0] + tx * R, X0 - C[0] + (tx + T) * R
            y1, y0 = Y1 - C[1] - ty * R, Y1 - C[1] - (ty + T) * R
            hit = lambda bb: bb[2] > x0 - 60 and bb[0] < x1 + 60 and bb[3] > y0 - 60 and bb[1] < y1 + 60
            for c, surf, g in rd:
                if c not in WD or not hit(g.bounds):
                    continue
                n += 1
                dirt = c in ('track', 'path', 'footway', 'unknown') or (
                    surf and ('unpaved' in surf or 'dirt' in surf or 'gravel' in surf)
                )
                col = (150, 112, 82, 205) if dirt else (92, 88, 86, 235)
                w = WD[c]
                if not dirt:
                    q.line(p(g.coords), (146, 124, 98, 150), round((w + 3) / R * K), joint='curve')
                q.line(p(g.coords), col, max(3, round(w / R * K)), joint='curve')
            for k, c in aero:
                bb = (*c.min(0), *c.max(0))
                if not hit(bb):
                    continue
                closed = len(c) > 3 and np.allclose(c[0], c[-1])
                if k == 'apron':
                    q.polygon(p(c), (104, 102, 102, 255))
                    n += 1
                elif k in ('taxiway', 'stopway') and not closed:
                    q.line(p(c), (98, 96, 97, 255), round(20 / R * K), joint='curve')
                    n += 1
            for k, c in aero:
                if k != 'runway':
                    continue
                n += 1
                q.line(p(c), (82, 81, 84, 255), round(45 / R * K))
                a, e = c[0], c[-1]
                L = np.hypot(*(e - a))
                u = (e - a) / L
                v = np.array([-u[1], u[0]])
                ln = lambda s0, s1, o, w: q.line(
                    p([a + u * s0 + v * o, a + u * s1 + v * o]), (226, 226, 222, 255), max(2, round(w / R * K))
                )
                for s in np.arange(120, L - 150, 60):
                    ln(s, s + 30, 0, 0.9)
                for o in (-21, 21):
                    ln(5, L - 5, o, 0.9)
                for s in (12, L - 42):
                    for o in (-18, -14.5, -11, -7.5, -4, 4, 7.5, 11, 14.5, 18):
                        ln(s, s + 30, o, 1.8)
                for s in (400, L - 445):
                    for o in (-9, 9):
                        ln(s, s + 45, o, 6)
            if n:
                r = np.asarray(t.convert('RGBa').reduce(K)).astype('f4')[: H - ty, : W - tx]
                w = np.s_[ty : ty + r.shape[0], tx : tx + r.shape[1]]
                base[w] = base[w] * (1 - r[..., 3:] / 255) + r[..., :3]
    WEB.mkdir(exist_ok=True)
    Image.fromarray(base.clip(0, 255).astype('u1')).save(WORK / 'land.png', compress_level=1)
    # Sea: calm colour (six times brighter than real, the page divides again), surf, distance to the coast (128 = shore, 1 step = 1 m)
    s = np.load(WORK / 'sea10.npy')
    d = d5.reshape(H // 4, 2, -1, 2).mean((1, 3))
    f = np.load(WORK / 'foam10.npy')
    good = (d < -45) & (nd.uniform_filter(f, 3) < 0.12)
    s = spread(s, good, 3)
    s = np.stack([nd.gaussian_filter(nd.median_filter(v, 7), 1.5) for v in s])
    far = np.maximum(np.clip((-d - 350) / 900, 0, 1), np.clip((d - 150) / 200, 0, 1))
    deep = np.array([0.0045, 0.0095, 0.0275])[:, None, None]
    s = s * (1 - far) + deep * far
    Image.fromarray((srgb(np.clip(s * 6, 0, 1)) * 255).round().astype('u1').transpose(1, 2, 0)).save(WORK / 'sea.png')
    back = nd.gaussian_filter(np.where(d < -300, f, 0), 25) / np.maximum(
        nd.gaussian_filter((d < -300).astype('f4'), 25), 0.02
    )
    f = np.where((d < 15) & (d > -260), np.clip(f - back - 0.03, 0, 1), 0)
    Image.fromarray((np.clip(nd.gaussian_filter(f, 0.7) * 1.1, 0, 1) * 255).astype('u1')).save(WORK / 'surf.png')
    Image.fromarray(np.clip(d5 + 128, 0, 255).round().astype('u1')).save(WORK / 'coast.png')


if __name__ == '__main__':
    main()
