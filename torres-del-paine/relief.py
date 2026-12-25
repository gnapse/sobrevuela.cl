"""One surface for the massif, 6 m: the open models where they agree, the heights measured in the NASA photos on the walls and peaks (mv.npz), and the shadow ceiling as a limit."""

import numpy as np
import grande, solids
from scipy import ndimage as nd
from grid import *
from heights import dem
from stack import BOX
from outlines import GREY, RETREAT, cells

A = (-9996, -4998, 4998, 8004)
R = 6


def sample(a, x0, y1, r, order=1):
    x = np.arange(A[0] + R / 2, A[2], R)
    y = np.arange(A[3] - R / 2, A[1], -R)
    return nd.map_coordinates(
        a.astype('f4'), np.meshgrid((y1 - y) / r - 0.5, (x - x0) / r - 0.5, indexing='ij'), order=order, mode='nearest'
    )


def pull(v, w, n=9):
    """Fills the gaps of v (weights w) from coarser and coarser averages."""
    V, W = [v * w], [w]
    for _ in range(n):
        a, b = V[-1], W[-1]
        p = [(0, s % 2) for s in a.shape]
        a, b = np.pad(a, p), np.pad(b, p)
        f = lambda q: (q[::2, ::2] + q[1::2, ::2] + q[::2, 1::2] + q[1::2, 1::2]) / 4
        a, b = f(a), f(b)
        k = np.minimum(b * 4, 1) / np.maximum(b, 1e-9)
        V.append(a * k)
        W.append(b * k)
    o = V[-1] / np.maximum(W[-1], 1e-9)
    for a, b in zip(V[-2::-1], W[-2::-1]):
        i, j = np.meshgrid((np.arange(a.shape[0]) - 0.5) / 2, (np.arange(a.shape[1]) - 0.5) / 2, indexing='ij')
        u = nd.map_coordinates(o, [i, j], order=1, mode='nearest')
        o = a + u * (1 - np.minimum(b, 1))
    return o


def around():
    """The ground around the massif, 10 m. Copernicus is the sharpest open model, but it has gaps on the walls filled with nonsense: where it is far from the other two, the middle one of the three."""
    z = dem('cop', *BOX, 10)
    t = np.stack([z, dem('aw', *BOX, 10), dem('nasa', *BOX, 10)])
    m = nd.median_filter(np.median(t, 0), 3)
    wat = np.load(WORK / 'water.npy')
    b = nd.binary_opening((np.abs(z - m) > 45) & ~wat, iterations=2)
    b = nd.gaussian_filter(nd.binary_dilation(b, iterations=9).astype('f4'), 4)
    z = z * (1 - b) + m * b
    # the front of the Grey glacier has moved back: water where it was, and a wall of ice some 30 m high
    g = cells(RETREAT) & wat
    d = nd.distance_transform_edt(~g) * 10
    ice = (
        (d < 1400)
        & (
            (nd.gaussian_filter(np.load(WORK / 's2c.npy')[:3].mean(0), 3) > 0.2)
            | nd.binary_dilation(cells(RETREAT), iterations=12)
        )
        & ~wat
    )
    w = nd.gaussian_filter(ice.astype('f4'), 1)
    z = z * (1 - w) + np.minimum(z, GREY + 30 + d * 0.11) * w
    z = np.where(g, GREY, z)
    # the shore: flat for two cells, so that the steep banks do not cut the water in teeth
    d, i = nd.distance_transform_edt(~nd.binary_opening(wat, iterations=3), return_indices=True)
    return np.where(d < 2.9, z[tuple(i)], z).astype('f4')


def main():
    mid = around()
    H = np.load(WORK / 'hull.npz')
    zb, ok, h = (
        sample(H['z'], -14000, 12000, 10),
        sample(H['ok'], -14000, 12000, 10, 0) > 0.5,
        sample(H['h3'], -14000, 12000, 10, 0),
    )
    wat = sample(np.load(WORK / 'water.npy'), BOX[0], BOX[3], 10, 0) > 0.5
    # the ceiling has gaps and scan lines of its own: only where the open models fail, and smoothed
    h = nd.median_filter(h, 7)
    h = np.where(nd.binary_dilation(~ok, iterations=6), h, 9999)
    M = np.load(WORK / 'mv.npz')
    z, t = M['Z'], M['T']
    g = ~np.isnan(z) & ~wat & (t > 0.004)
    # where the open models are good, a point far from them is a bad match; nowhere may the ground rise above the light, or fall far below the models
    near_ok = nd.distance_transform_edt(~ok) * R
    sl = np.hypot(*np.gradient(nd.gaussian_filter(zb, 2), R))
    lim = 14 + 14 * sl + near_ok * 2.5
    g &= np.abs(np.nan_to_num(z) - zb) < lim
    g &= np.nan_to_num(z) < h + 25
    # spikes: far from the median of the points around
    for n, k in ((15, 60), (7, 28), (5, 18)):
        f = pull(np.where(g, z, 0).astype('f4'), g.astype('f4'))
        m = nd.median_filter(f, n)
        gm = np.hypot(*np.gradient(nd.gaussian_filter(m, 1.5), R))
        g &= np.abs(np.nan_to_num(z) - m) < k * (0.6 + gm)
    # few points alone are not trusted
    d = nd.uniform_filter(g.astype('f4'), 7)
    g &= d > 0.12
    q = nd.binary_opening(ok, iterations=2)
    w = np.where(g, np.clip(t * 12, 0.15, 1), 0).astype('f4')
    wo = np.where(q & ~wat, np.where(sl < 0.7, 0.6, 0.15), 0).astype('f4')
    wo = np.where(wat, 1, wo)
    W = w + wo
    v = np.where(W > 0, (np.nan_to_num(z) * w + zb * wo) / np.maximum(W, 1e-9), 0).astype('f4')
    r = pull(np.where(W > 0, v - zb, 0).astype('f4'), np.minimum(W, 1)) + zb
    # calm the noise of the matching, keep the edges
    c = r.copy()
    for _ in range(3):
        m = nd.median_filter(c, 5)
        k = np.clip(W, 0, 1) * 0.35
        c = m * (1 - k) + r * k
    c = np.where(q & (d < 0.1), r, c)
    c = np.minimum(c, h + 12)
    c = nd.gaussian_filter(c, 0.6)
    c = np.where(wat, zb, c)
    np.save(WORK / 'near0.npy', c.astype('f4'))
    # under the walls of the Cuernos the matching leaves lumps: a calm slope, with gullies that run down to the lake
    X, Y = np.meshgrid(np.arange(A[0] + R / 2, A[2], R), np.arange(A[3] - R / 2, A[1], -R))
    b = np.exp(-((((X + 350) / 1250) ** 2 + ((Y + 2800) / 850) ** 2) ** 2)) * (
        1 - 0.25 * nd.gaussian_filter(q.astype('f4'), 6)
    )
    G = np.random.default_rng(2)
    n = 0
    for size, deep in (((60, 11), 26), ((30, 4.5), 9)):
        v = nd.gaussian_filter(G.standard_normal(c.shape), size)
        n = n + deep * (0.8 - np.abs(v / v.std()))
    c = c * (1 - b) + (nd.gaussian_filter(c, 24) + n) * b
    # north of the lake Torres the matching leaves fins
    b = nd.gaussian_filter(((X > 2550) & (X < 3650) & (Y > 4480) & (Y < 5250)).astype('f4'), 8)
    c = c * (1 - b) + nd.gaussian_filter(nd.median_filter(c, 25), 2) * b
    c = solids.add(c.astype('f4').copy(), A, R, ok, sample(H['Z'].min(0), -14000, 12000, 10))
    c = grande.add(c, A, R, h)
    # still water is flat
    wat = nd.binary_dilation(wat, iterations=2)
    n = nd.label(wat)[0]
    for i, o in enumerate(nd.find_objects(n), 1):
        m = n[o] == i
        if m.sum() > 40:
            c[o][m] = np.percentile(zb[o][m], 20)
    np.save(WORK / 'near_w.npy', (g | q | wat))
    # the grid around it
    z10 = mid.copy()
    x = np.arange(BOX[0] + 5, BOX[2], 10)
    y = np.arange(BOX[3] - 5, BOX[1], -10)
    ii = np.where((y < A[3]) & (y > A[1]))[0]
    jj = np.where((x > A[0]) & (x < A[2]))[0]
    s = nd.map_coordinates(
        nd.gaussian_filter(c, 0.8),
        np.meshgrid((A[3] - y[ii]) / R - 0.5, (x[jj] - A[0]) / R - 0.5, indexing='ij'),
        order=1,
        mode='nearest',
    )
    fy = np.minimum(A[3] - y[ii], y[ii] - A[1])
    fx = np.minimum(x[jj] - A[0], A[2] - x[jj])
    e = np.clip(np.minimum(fy[:, None], fx[None]) / 300, 0, 1)
    sl_ = np.s_[ii[0] : ii[-1] + 1, jj[0] : jj[-1] + 1]
    z10[sl_] = z10[sl_] * (1 - e) + s * e
    np.save(WORK / 'mid10.npy', z10)
    # and the edge of the near grid meets it
    x = np.arange(A[0] + R / 2, A[2], R)
    y = np.arange(A[3] - R / 2, A[1], -R)
    e = np.clip(np.minimum(np.minimum(A[3] - y, y - A[1])[:, None], np.minimum(x - A[0], A[2] - x)[None]) / 300, 0, 1)
    o = sample(mid, BOX[0], BOX[3], 10)
    np.save(WORK / 'near.npy', (c * e + o * (1 - e)).astype('f4'))
    print('measured', g.mean(), 'open', q.mean(), 'guessed', (~(g | q | wat)).mean())


def shade(z, r, az=315, al=40):
    gy, gx = np.gradient(z, r)
    a, l = np.radians(az), np.radians(al)
    k = 1 / np.sqrt(gx**2 + gy**2 + 1)
    return np.clip((-gx * np.sin(a) * np.cos(l) + gy * np.cos(a) * np.cos(l) + np.sin(l)) * k, 0, 1)


if __name__ == '__main__':
    main()
    from PIL import Image

    z = np.load(WORK / 'near.npy')
    Image.fromarray((shade(z, 6) * 255).astype('u1')).resize((1500, 1300), 1).save('/tmp/near.png')
