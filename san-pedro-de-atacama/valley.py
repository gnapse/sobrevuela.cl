"""The Anfiteatro and the Duna Mayor, by hand, on a finer grid (1.5 m) inside the salt range.

The edges are drawn on the images of 2 m. The heights come from what can be measured:
- Walls: the altitude of the edge from a photo taken on the dune (DD 176 of Diego Delso in Commons), which agrees with the shadows. The shadow of 18 February 2026 (high sun) gives the part that stands upright, and that of 22 May (low sun) the whole drop. Photos give the grooves and the slope of rubble at the foot.
- Dune: the crest from ALOS, which sees sand better than the other models. The light agrees: about 17 degrees to the south and 20 to 30 to the north.
Writes spot.npy (heights) and spot_c.npy (colour, 1 m) to data/work. Runs on the processor, some seconds. Needs OpenCV."""

import numpy as np, cv2
from scipy import ndimage as nd
from scipy.sparse import coo_matrix
from scipy.sparse.linalg import spsolve
from scipy.spatial import cKDTree
from grid import *
from pan import BOX as P

B, S = SPOT, FINE
# x, z, height of the upright part, how far the rubble goes, altitude of the edge (0: from the relief). The high side is on the left hand
WALLS = (
    [
        (-4512, 1822, 3, 14, 0),
        (-4545, 1872, 6, 15, 0),
        (-4592, 1932, 9, 16, 0),
        (-4626, 1977, 14, 18, 0),
        (-4642, 2012, 20, 20, 0),
        (-4645, 2062, 24, 20, 2601),
        (-4648, 2118, 28, 24, 2605),
        (-4641, 2133, 30, 44, 2606),
        (-4612, 2146, 26, 52, 2589),
        (-4580, 2156, 24, 52, 2573),
        (-4541, 2166, 24, 52, 2561),
        (-4513, 2173, 24, 50, 2556),
        (-4500, 2186, 28, 54, 2560),
        (-4482, 2196, 31, 60, 2565),
        (-4466, 2210, 34, 66, 2569),
        (-4447, 2226, 34, 66, 2570),
        (-4402, 2229, 26, 56, 2566),
        (-4381, 2226, 16, 44, 2558),
        (-4366, 2210, 8, 34, 2549),
    ],
    [
        (-4296, 2098, 4, 30, 0),
        (-4284, 2095, 6, 34, 0),
        (-4240, 2077, 8, 36, 0),
        (-4186, 2053, 8, 36, 0),
        (-4140, 2036, 7, 34, 0),
        (-4105, 2022, 6, 30, 0),
    ],
)
CREST = [
    (-4562, 2774, 2576),
    (-4536, 2786, 2569),
    (-4500, 2802, 2561),
    (-4440, 2829, 2553),
    (-4340, 2876, 2548),
    (-4230, 2927, 2547),
    (-4130, 2974, 2548),
    (-4036, 3021, 2551),
]
SAND = [
    (-4562, 2774),
    (-4545, 2705),
    (-4480, 2684),
    (-4425, 2700),
    (-4392, 2768),
    (-4300, 2806),
    (-4200, 2822),
    (-4100, 2834),
    (-4048, 2838),
    (-4046, 2890),
    (-4000, 2965),
    (-4036, 3021),
    (-4095, 3036),
    (-4160, 3024),
    (-4240, 3012),
    (-4320, 3004),
    (-4385, 2972),
    (-4402, 2930),
    (-4480, 2893),
    (-4520, 2872),
    (-4556, 2838),
    (-4576, 2800),
]
rng = np.random.default_rng(7)


def noise(s, l):
    """Even noise of about 1 with waves of l metres along s metres."""
    n = int(s.max() / l) + 4
    return np.interp(s / l, np.arange(n), rng.standard_normal(n))


def cells(a, r, s, w, h):
    """a, with cells of r metres over the box P, at cells of s metres over B."""
    x = (B[0] + np.arange(w) * s - P[0]) / r - 0.5
    y = (P[3] + B[1] + np.arange(h) * s) / r - 0.5
    return nd.map_coordinates(a.astype('f4'), np.meshgrid(y, x, indexing='ij'), order=3)


def line(N):
    """The nodes every metre, with a small wave, and the tangent."""
    N = np.array(N, 'f8')
    s = np.r_[0, np.cumsum(np.hypot(*np.diff(N[:, :2], axis=0).T))]
    t = np.arange(0, s[-1], 1.0)
    L = np.stack([np.interp(t, s, N[:, k]) for k in range(N.shape[1])], 1)
    L[:, :2] = nd.gaussian_filter1d(L[:, :2], 7, axis=0, mode='nearest')
    return t, L, np.gradient(nd.gaussian_filter1d(L[:, :2], 3, axis=0, mode='nearest'), axis=0)


def near(L, G, x, z):
    d, i = cKDTree(L[:, :2]).query(np.stack([x.ravel(), z.ravel()], 1), workers=4)
    i = i.reshape(x.shape)
    side = G[i, 0] * (z - L[i, 1]) - G[i, 1] * (x - L[i, 0])  # over 0: the right hand, the low side
    return d.reshape(x.shape) * np.where(side > 0, 1, -1), i


def wall(z, N, X, Y):
    t, L, G = line(N)
    n = G / np.hypot(*G.T)[:, None]
    n = np.stack([-n[:, 1], n[:, 0]], 1)  # to the low side
    look = lambda d: nd.map_coordinates(
        z, [(L[:, 1] + n[:, 1] * d - B[1]) / S, (L[:, 0] + n[:, 0] * d - B[0]) / S], order=1
    )
    a = nd.gaussian_filter1d(look(-14), 5, mode='nearest')
    top = np.max([look(q) for q in (-9, -6, -3, 0)], 0) + 3
    N = np.array(N, 'f8')
    s = np.r_[0, np.cumsum(np.hypot(*np.diff(N[:, :2], axis=0).T))]
    known = N[:, 4] > 0
    # where the altitude is known: that. Elsewhere the relief, with what is missing near the known part
    miss = np.interp(t, s, np.where(known, N[:, 4] - np.interp(s, t, top), 0))
    top = nd.gaussian_filter1d(top + miss, 6, mode='nearest') + noise(t, 11) * 0.2
    foot = nd.gaussian_filter1d(np.array([look(k)[i] for i, k in enumerate(L[:, 3])]), 6, mode='nearest')
    end = np.clip(np.minimum(t, t[-1] - t) / 18, 0, 1)
    d, i = near(L, G, X, Y)
    # grooves: the face goes in and out, more at the foot than at the top
    g = noise(t, 5) * 0.6 + noise(t, 13) * 0.8 + noise(t, 34) * 1.0
    e = d + g[i] * np.clip(d / 3, 0, 1)
    H, h, D = top[i], np.minimum(L[i, 2], np.maximum(top - foot, 1)[i] * 0.85), L[i, 3]
    F = foot[i]
    # high side: rises to the edge over the last 60 m, and keeps its own small shapes
    u = np.clip(1 + d / 60, 0, 1) ** 2
    f = np.clip((d + 24) / 16, 0, 1)
    hi = z * (1 - f) + (a[i] + z - nd.gaussian_filter(z, 6)) * f + (H - a[i]) * u
    # low side: the wall in the first 4 m, with ledges; then the rubble, steep at the top and flat at the foot
    v = np.clip(e / 4, 0, 1)
    q = np.clip((e - 4) / np.maximum(D - 4, 1), 0, 1)
    # gullies: narrow at the top, joined at the foot
    r = noise(t, 6)[i] * 1.0 * (1 - q) + noise(t, 15)[i] * 1.5 + noise(t, 40)[i] * 1.5
    r = r + nd.gaussian_filter(rng.standard_normal(z.shape), 2.5) * 4
    lo = H - h * v
    lo = np.where(e > 4, (H - h) * (1 - q) + F * q - (H - h - F) * 0.35 * q * (1 - q) + r * np.sin(np.pi * q), lo)
    k = np.clip((D + 8 - d) / 16, 0, 1) * (d >= 0) + (d < 0) * 1
    m = np.abs(d) < 90
    k = k * end[i] * m
    return z * (1 - k) + np.where(d < 0, hi, lo) * k, d, i, k * (d >= 0), e, L


def inside(P0, X, Y):
    m = np.zeros(X.shape, 'u1')
    cv2.fillPoly(m, [((np.array(P0) - B[:2]) / S).round().astype('i4')], 1)
    return m > 0


def dune(z, X, Y):
    """The crest and the ground around are fixed. Between them the sand hangs like a cloth, which gives the soft foot and the sharp crest."""
    m = inside(SAND, X, Y)
    t, L, _ = line(CREST)
    z = z.copy()
    top = np.zeros(z.shape, bool)
    q = np.linspace(0, len(t) - 1, len(t) * 3)
    r, c, h = (np.interp(q, t, v) for v in ((L[:, 1] - B[1]) / S, (L[:, 0] - B[0]) / S, L[:, 2]))
    r, c = r.round().astype(int), c.round().astype(int)
    z[r, c] = h
    top[r, c] = True
    f = m & ~top
    n = f.sum()
    I = -np.ones(z.shape, int)
    I[f] = np.arange(n)
    y, x = np.nonzero(f)
    R, K, V, b = [np.arange(n)], [np.arange(n)], [np.full(n, 4.0)], np.zeros(n)
    for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0)):
        j = I[y + dy, x + dx]
        g = j >= 0
        R.append(np.nonzero(g)[0])
        K.append(j[g])
        V.append(np.full(g.sum(), -1.0))
        b[~g] += z[y + dy, x + dx][~g]
    z[f] = spsolve(coo_matrix((np.concatenate(V), (np.concatenate(R), np.concatenate(K))), (n, n)).tocsc(), b)
    return z, m


def shade(z, el=37.03, az=37.66):
    """What the sun of 22 May does not reach."""
    from carve import horizon

    y, x = np.mgrid[0 : z.shape[0], 0 : z.shape[1]].astype('f4')
    k = 4 / S
    q = cv2.resize(z.astype('f4'), None, fx=1 / k, fy=1 / k, interpolation=cv2.INTER_AREA)
    y, x = np.mgrid[0 : q.shape[0], 0 : q.shape[1]].astype('f4')
    return horizon(q, np.radians(el), np.radians(az), y, x)[0] > q + 0.3


def main():
    w, h = int((B[2] - B[0]) / S) + 1, int((B[3] - B[1]) / S) + 1
    X, Y = np.meshgrid(B[0] + np.arange(w) * S, B[1] + np.arange(h) * S)
    z0 = cells(nd.convolve(np.load(WORK / 'near_box.npy'), np.outer([1, 2, 1], [1, 2, 1]) / 16), 4, S, w, h).astype(
        'f8'
    )
    z = z0
    K = []
    for N in WALLS:
        z, *o = wall(z, N, X, Y)
        K.append(o)
    z, sand = dune(z, X, Y)
    e = np.clip(np.minimum.reduce([X - B[0], B[2] - X, Y - B[1], B[3] - Y]) / 40, 0, 1)
    z = z0 * (1 - e) + z * e
    np.save(WORK / 'spot.npy', z.astype('f4'))
    # check against the shadows of the image
    from stereo import load

    a = cells(load('20260522_231').astype('f4'), 2, 4, int(w * S / 4), int(h * S / 4))
    lo, m = np.percentile(a, 0.05), np.median(a)
    real = a < lo + 0.16 * (m - lo)
    for n, q in (('before', z0), ('after', z)):
        s = shade(q)[: real.shape[0], : real.shape[1]]
        r = real[: s.shape[0], : s.shape[1]]
        c = (slice(80, 135), slice(45, 135))  # the main wall
        print(n, 'shade in common', *(round(float((s & r)[k].sum() / (s | r)[k].sum()), 2) for k in (slice(None), c)))
    # Colour, 1 m
    w1, h1 = B[2] - B[0], B[3] - B[1]
    from export import A

    c = np.load(WORK / 'near_c.npy')
    x, y = np.meshgrid((B[0] + np.arange(w1) + 0.5 - A[0]) / 2 - 0.5, (B[1] + np.arange(h1) + 0.5 + A[3]) / 2 - 0.5)
    c = np.stack([cv2.remap(b, x.astype('f4'), y.astype('f4'), cv2.INTER_CUBIC) for b in c])
    up = lambda q: cv2.resize(q.astype('f4'), (w1, h1), interpolation=cv2.INTER_LINEAR)
    lin = lambda *v: (np.array(v, 'f4') / 255)[:, None, None] ** 2.2
    for d, i, k, e, L in K:
        d, k, e = up(d), up(k), up(e)
        i = cv2.resize(i.astype('i4'), (w1, h1), interpolation=cv2.INTER_NEAREST)
        t = np.arange(len(L), dtype='f8')
        streak = (noise(t, 3) * 0.07 + noise(t, 9) * 0.07)[i]
        rock = lin(176, 134, 108) * (1 + streak)
        # the shadow of the wall spoils the colour of the rubble: a mix of sand, red rock and salt instead
        g = noise(t, 14)[i] * 0.5 + nd.gaussian_filter(rng.standard_normal(d.shape), 5) * 6
        rub = lin(166, 140, 122) * (1 + streak * 0.5 + 0.08 * g) + lin(150, 146, 140) * np.clip(g - 0.5, 0, 1) * 0.5
        far = np.clip(e / np.maximum(L[i, 3], 1), 0, 1.2)
        rub = rub * (1 - np.clip((far - 0.75) / 0.4, 0, 1)) + c * np.clip((far - 0.75) / 0.4, 0, 1)
        f = np.clip((e - 4) / 5, 0, 1)
        c = c * (1 - k) + (rock * (1 - f) + rub * f) * k
    np.save(WORK / 'spot_c.npy', np.clip(c, 0.01, 1).astype('f4'))


if __name__ == '__main__':
    main()
