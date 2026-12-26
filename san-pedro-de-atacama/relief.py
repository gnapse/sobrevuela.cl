"""The relief of the salt range on a 4 m grid, and its colour without shadows at 2 m. Runs on the processor, about 3 minutes. Needs OpenCV.

1. Large shapes: Copernicus 30 m.
2. Ridges and gullies of more than about 15 m: the pairs of stereo.py, on top of the heights that INPE put its images on the map with (close to NASADEM).
3. Smaller shapes: the light. Eight images with the sun in different places tell the slope of each pixel from its colour.
4. Walls: carve.py makes them as steep as their shadows say.
Writes near_box.npy (heights) and rho2.npy (how bright the ground is, without the light) to data/work."""

import re, time, numpy as np, cv2
from scipy import ndimage as nd
from scipy.fft import dctn, idctn
from grid import *
from pan import BOX
from stereo import PAIRS, TILT, load, flat, align
from heights import dem
from carve import carve

# image, longitude of the satellite, height and direction of the sun
SUNS = {
    '20260522_231': (-68.508, 37.03, 37.66),
    '20250721_230': (-67.885, 38.15, 35.45),
    '20250520_230': (-67.846, 40.23, 32.47),
    '20250419_230': (-67.836, 47.36, 39.64),
    '20250414_231': (-68.628, 48.63, 41.51),
    '20260326_230': (-67.848, 49.51, 56.11),
    '20260321_231': (-68.614, 50.54, 58.79),
    '20260218_230': (-68.377, 55.71, 76.76),
}
REF = '20260522_231'
WET = '20260218_230'  # rain made the salt dark: only its small shapes tell the slope
# sharp dunes, x and y north
DUNES = (
    [
        (-4557, -2775),
        (-4487, -2690),
        (-4270, -2780),
        (-4035, -2875),
        (-3850, -2830),
        (-4030, -3020),
        (-4130, -3022),
        (-4345, -2975),
        (-4533, -2835),
    ],
    [(-3970, -2925), (-3700, -2830), (-3600, -2850), (-3600, -2950), (-3900, -3000), (-4000, -3010)],
    [(-5000, -2625), (-4900, -2570), (-4700, -2530), (-4640, -2560), (-4720, -2610), (-5000, -2690)],
    [(-4700, -2960), (-4590, -3020), (-4570, -3130), (-4720, -3280), (-4830, -3300), (-4850, -3230)],
)
KM = 102.6  # kilometres in a degree of longitude here
TALL = 1 / (1 / 628 + 1 / 6371)  # height of the satellite, with the curve of the Earth
SKY = 0.13  # light of the sky against that of the sun
blur = lambda a, s: cv2.GaussianBlur(a, (0, 0), s)


def smooth(a, k, s):
    return blur(np.where(k, a, 0).astype('f4'), s) / (blur(k.astype('f4'), s) + 1e-4)


def ridges():
    """Heights from the pairs, 4 m over BOX, and how sure they are."""
    nasa, cop = (dem(k, *BOX, 4).astype('f4') for k in ('nasa', 'cop'))
    N = W = 0
    D = []
    for a, b, deg in PAIRS:
        d = np.load(WORK / f'st_{a}_{b}.npz')['d'] / (deg * KM / TALL)
        k = np.isfinite(d)
        m = cv2.medianBlur(np.nan_to_num(d).astype('f4'), 5)
        # sand without marks gives noise: trust what is alike around it
        e = np.sqrt(smooth((np.nan_to_num(d) - m) ** 2, k, 3))
        D.append((m, np.where(k, 1 / (1.5 + e) ** 2, 0).astype('f4') * (np.abs(m) < 90)))
    m = np.stack([x[0] for x in D])
    w = np.stack([x[1] for x in D])
    c = (m * w).sum(0) / (w.sum(0) + 1e-6)
    for _ in range(3):  # leave out the pairs that say something else
        v = w / (1 + ((m - c) / 4) ** 2)
        c = (m * v).sum(0) / (v.sum(0) + 1e-6)
    sure = np.clip(v.sum(0) / 0.35, 0, 1)
    c = smooth(c * sure, np.ones_like(c, bool), 0.8) / (smooth(sure, np.ones_like(c, bool), 0.8) + 0.03)
    z = nasa + c * np.clip(sure * 3, 0, 1)
    # the wide shapes of Copernicus are better
    t = cop - z
    k = np.clip(sure, 0.05, 1)
    z += blur(t * k, 30) / blur(k, 30)
    s = np.clip(blur(sure, 2) * 2.5, 0, 1)
    return z * s + cop * (1 - s), s


def up2(a, n):
    y, x = np.mgrid[0 : n[0], 0 : n[1]].astype('f4')
    return cv2.remap(a, (x - 0.5) / 2, (y - 0.5) / 2, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)


def half(a):
    return cv2.resize(a, (a.shape[1] // 2, a.shape[0] // 2), interpolation=cv2.INTER_AREA)


def join(gx, gy, reach):
    """The surface with these slopes that goes back to zero over this many metres."""
    H, W = gx.shape
    div = np.zeros((H, W), 'f4')
    hx = 2 * (gx[:, 1:] + gx[:, :-1])
    hy = -2 * (gy[1:] + gy[:-1])
    div[:, :-1] += hx
    div[:, 1:] -= hx
    div[:-1] += hy
    div[1:] -= hy
    F = dctn(div, type=2, norm='ortho', workers=6)
    lx = 2 * np.cos(np.pi * np.arange(W) / W) - 2
    ly = 2 * np.cos(np.pi * np.arange(H) / H) - 2
    F /= lx[None] + ly[:, None] - (4 / reach) ** 2
    return idctn(F, type=2, norm='ortho', workers=6).astype('f4')


def main():
    t = time.time()
    say = lambda *a: print(*a, round(time.time() - t), 's', flush=True)
    z, sure = ridges()
    np.save(WORK / 'stereo4.npy', z)
    say('ridges')
    ref = flat(load(REF))
    n = ref.shape
    err = up2(z - dem('nasa', *BOX, 4).astype('f4'), n)
    # degrees of longitude of each column
    E = (np.arange(n[1]) * 2 + 1 + BOX[0]) / 1000 / KM - 69 + (C[0] - 500000) / 1000 / KM
    E = E.astype('f4')
    q, p = np.gradient(blur(z, 1), 4)  # p to the east, q to the north
    q = -q
    M = np.zeros((6,) + z.shape, 'f4')  # the 3 x 3 sums of each pixel: 11 12 13 22 23 33
    V = np.zeros((3,) + z.shape, 'f4')
    flatland = blur(np.hypot(p, q), 4) < 0.05
    # smooth sand: no marks for the pairs, so there the light decides, also for the large shapes
    rough = np.ones(z.shape, 'f4')
    for d in DUNES:
        q4 = (np.array(d) - (BOX[0], BOX[3])) * (1, -1) / 4
        cv2.fillPoly(rough, [q4.round().astype('i4')], 0)
    rough = blur(rough, 2)
    keep = {}
    shades = []
    y, x = np.mgrid[0 : n[0], 0 : n[1]].astype('f4')
    for k, (lon, el, az) in SUNS.items():
        a = load(k)
        s = align(ref, flat(a)) if k != REF else np.zeros(n + (2,), 'f4')
        # what the height error moves in each image, against the reference
        lean = lambda l: (E - l) * KM / TALL * err / 2
        g = lean(lon) - lean(SUNS[REF][0])
        a = cv2.remap(
            a,
            (x + s[..., 0] + g * np.cos(TILT)).astype('f4'),
            (y + s[..., 1] + g * np.sin(TILT)).astype('f4'),
            cv2.INTER_CUBIC,
        )
        a[a < 1] = 0
        ok = cv2.erode(half((a > 0).astype('f4')), np.ones((25, 25))) > 0.99  # the edge of an image is not shade
        j = half(a)
        el, az = np.radians(el), np.radians(az)
        S = np.array([np.sin(az) * np.cos(el), np.cos(az) * np.cos(el), np.sin(el) + SKY], 'f4')
        q0, q1 = np.percentile(j[ok], 0.05), np.median(j[ok])
        shades.append((k, el, az, ok & (j < q0 + 0.16 * (q1 - q0)), ok & (j > q0 + 0.35 * (q1 - q0))))
        dark = np.percentile(j[ok], 0.1)  # deep shade: mostly the haze
        j = (j - 0.75 * dark) / (np.median(j[ok & flatland]) - 0.75 * dark) * S[2]
        if k == REF:
            dry = j / S[2], ok
        if k == WET:
            both = ok & dry[1]
            wet = smooth(dry[0], both, 20) / np.maximum(smooth(j / S[2], both, 20), 0.05)
            wet = np.where(both, wet, 1) * rough + 1 - rough
            j = j * wet
            a = a * up2(wet.astype('f4'), n) + 0.75 * dark * (1 - up2(wet.astype('f4'), n))
        w = ok * np.clip((j / S[2] - 0.22) / 0.12, 0, 1)
        w = np.minimum(w, cv2.erode(w.astype('f4'), np.ones((3, 3)))).astype('f4')
        i = 0
        for r in range(3):
            V[r] += w * j * S[r]
            for c in range(r, 3):
                M[i] += w * S[r] * S[c]
                i += 1
        g = np.median(half(a)[ok & flatland]) - 0.75 * dark
        keep[k] = (np.clip((a - 0.75 * dark) / g * 4096, 0, 32000).astype('u2'), S)
        say(k, 'haze', round(float(dark)), 'lit', w.mean().round(3))
    # m = colour x (-p, -q, 1), with the slope of the pairs as a first guess
    m0 = 0.002 + 0.038 * rough
    P, Q = p.astype('f4'), q.astype('f4')
    a, b, c, d, e, f = M
    a, c, d, e = a + m0, c + m0 * P, d + m0, e + m0 * Q
    f = f + m0 * (P * P + Q * Q) + 1e-4
    det = a * (d * f - e * e) - b * (b * f - c * e) + c * (b * e - c * d)
    u, v, w = V
    m1 = (u * (d * f - e * e) - b * (v * f - e * w) + c * (v * e - d * w)) / det
    m2 = (a * (v * f - e * w) - u * (b * f - c * e) + c * (b * w - v * c)) / det
    m3 = (a * (d * w - v * e) - b * (b * w - v * c) + u * (b * e - d * c)) / det
    m3 = np.maximum(m3, 0.05)
    lit = np.clip(M[5] / 1.2, 0, 1)
    gx = np.clip(-m1 / m3, -2.2, 2.2) * lit + P * (1 - lit)
    gy = np.clip(-m2 / m3, -2.2, 2.2) * lit + Q * (1 - lit)
    say('slopes', 'against the pairs', np.std(gx - P).round(3), np.std(gy - Q).round(3))
    # the surface with those slopes, that stays close to the pairs over some 60 m; over sand, some 400 m
    gx, gy = gx - P, gy - Q  # only what is new
    fine = join(*(np.clip(g - blur(g, 12), -1, 1) for g in (gx, gy)), 25)
    k = 1 - rough
    wide = join(gx * k, gy * k, 160)
    k = blur(k, 3)
    dz = fine * (1 - k) + wide * k
    z = z + dz
    say('surface: the light changes', np.std(dz).round(2), 'm')
    np.save(WORK / 'before.npy', z)
    z = carve(z, [d for d in shades if d[0] != '20260326_230'])
    np.save(WORK / 'near_box.npy', z)
    np.save(WORK / 'sure.npy', sure)
    # the colour at 2 m: each image divided by the light that falls on this surface
    q, p = np.gradient(z, 4)
    l = 1 / np.sqrt(1 + p * p + q * q)
    N = W = 0
    for name, (i, S) in keep.items():
        c = np.maximum((-p * S[0] + q * S[1] + S[2] - SKY) * l, 0) + SKY * (1 + l) / 2
        c = up2((c / S[2]).astype('f4'), n)
        j = i.astype('f4') / 4096
        w = np.clip((np.minimum(c, j / 0.8) - 0.3) / 0.3, 0, 1) ** 2 + 1e-4 * (i > 0)
        N = N + w * j / np.maximum(c, 0.25)
        W = W + w
        if name == REF:
            one, own = j / np.maximum(c, 0.25), np.clip((w - 0.1) / 0.3, 0, 1)
    r = N / np.maximum(W, 1e-6)
    # what the sun never reaches takes the colour around it
    k = np.clip(W / 0.3, 0, 1)
    r = r * k + blur(r * k, 12) / (blur(k, 12) + 1e-3) * (1 - k)
    # the average of several dates is a little out of focus: the finest grain comes from one
    own = blur(own, 2) * (own > 0.5)
    r = r + own * (one * 1.0 - blur(one.astype('f4'), 2.5) * 1.0) - own * (r - blur(r.astype('f4'), 2.5))
    r = r + 0.5 * (r - blur(r.astype('f4'), 1.2))
    # sand has one colour: what is left of the light on the dunes is an error
    k = up2(1 - rough, n)
    r = r * (1 - k) + k * (blur(r.astype('f4') * k, 40) / (blur(k, 40) + 1e-3))
    np.save(WORK / 'rho2.npy', np.clip(r, 0.05, 8).astype('f4'))
    say('colour')


if __name__ == '__main__':
    main()
