"""Sharper ground colour: 44 clear Sentinel-2 dates, aligned to a fraction of a pixel and averaged on a 5 m grid.
Each date sees the ground through a slightly shifted pixel grid, so the average holds more detail than one image.
The sea gets its calm colour and the places where waves often break from the same dates."""

import json, numpy as np
from concurrent.futures import ThreadPoolExecutor
from scipy import ndimage as nd
from grid import *

R = 5
H, W = shape(R)


def shift_of(a, b, m):
    """The move (dx, dy) for which b, moved by it, looks like a."""
    gy, gx = np.gradient(b)
    A = np.stack([-gx[m], -gy[m]], 1)
    return np.linalg.lstsq(A, (a - b)[m], rcond=None)[0]


def load(k, scl):
    a = np.load(RAW / f's2/{k}.npy').astype('f4')
    s = scl[k].repeat(2, 0).repeat(2, 1)
    bad = np.isin(s, (0, 1, 3, 8, 9, 10)) | (a[2] < 1)
    return np.clip(a * 1e-4 - 0.1, 0, 1.5), nd.binary_dilation(bad, iterations=6)


def main():
    WORK.mkdir(exist_ok=True, parents=True)
    scl = np.load(RAW / 's2_scl.npz')
    K = json.load(open(RAW / 's2_rank.json'))[:44]
    scl = {k: scl[k] for k in K}
    with ThreadPoolExecutor(8) as e:
        L = list(e.map(lambda k: load(k, scl), K))
    I = np.stack([l[0] for l in L])
    B = np.stack([l[1] for l in L])
    del L
    # The first nine dates have almost no cloud: their median is the reference
    ref = np.median(I[:9], 0)
    LM = ref[3] > 0.12
    hp = lambda v: v - nd.gaussian_filter(v, 6)
    h = hp(nd.gaussian_filter(ref[0], 0.8))

    def align(i):
        a = I[i]
        m = LM & ~B[i]
        A = hp(nd.gaussian_filter(a[0], 0.8))
        A *= np.std(h[m]) / np.std(A[m])
        s = np.zeros(2)
        for _ in range(4):
            s += shift_of(A, nd.shift(h, s[::-1], order=1), m)
        b = (
            B[i]
            | nd.binary_dilation(nd.gaussian_filter(a[2] - ref[2], 2) > 0.035, iterations=5)
            | nd.binary_dilation((nd.gaussian_filter(a[3] / (ref[3] + 0.02), 2) < 0.62) & LM, iterations=4)
        )
        g = [np.median(ref[c][LM & ~b]) / np.median(a[c][LM & ~b]) for c in range(4)]
        return s, b, g

    with ThreadPoolExecutor(8) as e:
        P = list(e.map(align, range(len(K))))
    sh = np.array([p[0] for p in P])
    B = np.stack([p[1] for p in P])
    gain = np.array([p[2] for p in P])
    print('shifts m', (sh * 10).round(1).tolist())
    print('clear part of land', (1 - B[:, LM].mean(1)).round(2).tolist(), flush=True)
    yy, xx = np.mgrid[0:H, 0:W].astype('f4')
    yy = (yy + 0.5) / 2 - 0.5
    xx = (xx + 0.5) / 2 - 0.5

    def up(i):
        c = [yy + sh[i][1], xx + sh[i][0]]
        w = (nd.map_coordinates(1 - B[i].astype('f4'), c, order=1, mode='nearest') > 0.95).astype('f4')
        u = np.stack([nd.map_coordinates(I[i, b], c, order=3, mode='nearest') * gain[i, b] for b in range(4)])
        return u, w

    S = np.zeros((4, H, W), 'f4')
    N = np.zeros((H, W), 'f4')
    with ThreadPoolExecutor(6) as e:
        for u, w in e.map(up, range(len(K))):
            S += u * w
            N += w
    M = S / np.maximum(N, 1)
    fb = np.stack([nd.zoom(ref[b], 2, order=1) for b in range(4)])
    M = np.where(N < 2, fb, M)
    np.save(WORK / 'mean5.npy', M)
    np.save(WORK / 'count5.npy', N.astype('u1'))
    print('dates per pixel', np.percentile(N, [1, 50, 99]), flush=True)
    # The sea: a dark, calm value per pixel, and how often there is foam
    raw = np.stack([np.load(RAW / f's2/{k}.npy') for k in K[:24]]).astype('f4')
    miss = raw[:, 2:3] == 0
    raw = raw * 1e-4 - 0.1
    n = (~miss).sum(0)
    v = np.sort(np.where(miss, 9, raw[:, :3]), 0)
    r = np.arange(24)[:, None, None, None]
    w = (r >= n // 4) & (r < np.maximum(n // 2, n // 4 + 1))
    sea = (v * w).sum(0) / np.maximum(w.sum(0), 1)
    foam = ((raw[:, 3] > 0.09) & (raw[:, 2] > 0.10)).sum(0) / np.maximum(n[0], 1)
    np.save(WORK / 'sea10.npy', np.clip(sea, 0, 1).astype('f4'))
    np.save(WORK / 'foam10.npy', foam.astype('f4'))


if __name__ == '__main__':
    main()
