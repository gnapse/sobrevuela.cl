"""Ground colour of the boxes of NEAR at 2 m: the detail of CBERS-4A, moved onto Sentinel-2 and with its colours. Writes c_NAME.npy (red, green, blue, near infrared) to data/work.

ground.py [NAME ...]"""

import sys, time, numpy as np
from concurrent.futures import ThreadPoolExecutor
from scipy import ndimage as nd
from grid import *
from heights import dem

R = 2
CLOSE = 'rubin', 'gemini', 'cumbre', 'faro', 'cruz', 'cupulas'  # those are for close.py


def s2(box, r=10):
    """Sentinel-2 over a box, 10 m."""
    a = np.load(WORK / 'c_mid.npy', mmap_mode='r')
    y, x = round((MID[3] - box[3]) / 10), round((box[0] - MID[0]) / 10)
    return np.array(a[:, y : y + round((box[3] - box[1]) / 10), x : x + round((box[2] - box[0]) / 10)], 'f4')


def warp(k, b, box, r, shift=(0, 0), order=1):
    """A band on a grid. shift: metres east and north that the image has to move, numbers or arrays."""
    z = np.load(RAW / f'cbers/{k}_{b}.npz')
    a, T = z['a'].astype('f4'), z['T']
    if r > T[0] * 1.5:
        a = nd.gaussian_filter(a, r / T[0] * 0.4)
    H, W = round((box[3] - box[1]) / r), round((box[2] - box[0]) / r)
    X, Y = np.meshgrid(box[0] + C[0] + (np.arange(W) + 0.5) * r, box[3] + C[1] - (np.arange(H) + 0.5) * r)
    return nd.map_coordinates(
        a, [(Y - shift[1] - T[5]) / T[4] - 0.5, (X - shift[0] - T[2]) / T[0] - 0.5], order=order, mode='nearest'
    ).astype('f4')


def corr(a, b, m):
    """Shift of b that best matches a, in pixels: (rows, columns), and the correlation."""
    f = lambda z: z - nd.gaussian_filter(z, 8)
    a, b = f(a), f(b)
    w = np.hanning(a.shape[0])[:, None] * np.hanning(a.shape[1])
    A, B = np.fft.rfft2(a * w), np.fft.rfft2(b * w)
    c = np.fft.fftshift(np.fft.irfft2(A * B.conj(), a.shape))
    h, k = a.shape[0] // 2, a.shape[1] // 2
    c = c[h - m : h + m + 1, k - m : k + m + 1] / np.sqrt(((a * w) ** 2).sum() * ((b * w) ** 2).sum())
    i, j = np.unravel_index(c.argmax(), c.shape)
    sub = lambda l, q, n: q + (0 if q in (0, n - 1) else (l[q - 1] - l[q + 1]) / (2 * (l[q - 1] - 2 * l[q] + l[q + 1])))
    return sub(c[:, j], i, len(c)) - m, sub(c[i], j, len(c)) - m, c.max()


def fit(k, box, S):
    """Shift of the image against Sentinel-2 as a plane in x, y and height."""
    r, n = 5, 160
    ref = nd.zoom(S[0], 2, order=1)
    a = warp(k, 3, box, r)
    z = dem('cop', *box, 5)
    Q = []
    for i in range(0, ref.shape[0] - n + 1, n // 4):
        for j in range(0, ref.shape[1] - n + 1, n // 4):
            q = corr(ref[i : i + n, j : j + n], a[i : i + n, j : j + n], n // 4)
            if q[2] > 0.35:
                Q.append((j / 200, i / 200, z[i + n // 2, j + n // 2] / 100, q[1] * r, -q[0] * r))
    Q = np.array(Q)
    M = np.column_stack([np.ones(len(Q)), Q[:, :3]])
    K = np.ones(len(Q), bool)
    lam = np.diag([1e-6, 0.3, 0.3, 0.3]) * len(Q) * 0.2
    for _ in range(6):
        A = M[K]
        w = np.linalg.solve(A.T @ A + lam, A.T @ Q[K, 3:])
        e = np.hypot(*(M @ w - Q[:, 3:]).T)
        K = e < max(2.5 * np.median(e), 2)
    print(k, len(Q), 'blocks', K.sum(), 'kept, error', np.median(e[K]).round(1), 'm', w.round(1).tolist(), flush=True)
    H, W = round((box[3] - box[1]) / R), round((box[2] - box[0]) / R)
    X, Y = np.meshgrid((np.arange(W) * R / 5 - n / 2) / 200, (np.arange(H) * R / 5 - n / 2) / 200)
    Zz = nd.zoom(z, 5 / R, order=1)[:H, :W] / 100
    return [w[0, i] + w[1, i] * X + w[2, i] * Y + w[3, i] * Zz for i in (0, 1)]


def down(a, k):
    return a.reshape(a.shape[0] // k, k, a.shape[1] // k, k).mean((1, 3))


def make(k):
    t = time.time()
    box = NEAR[k]
    S = s2(box)
    sh = fit(k, box, S)
    A = np.stack([warp(k, b, box, R, sh) for b in (3, 2, 1, 4)])
    land = nd.binary_erosion(S[3] > 0.1, iterations=2)
    g = 8  # 80 m: wider than a field, so that the fields keep their own colour of 2025
    n = nd.gaussian_filter(land.astype('f4'), g) + 1e-3
    for i in range(4):
        a, s = down(A[i], 5), S[i]
        lo, hi = np.percentile(a[land], [10, 90])
        sl, sh_ = np.percentile(s[land], [10, 90])
        A[i] = (A[i] - lo) * (sh_ - sl) / (hi - lo) + sl
        a = down(A[i], 5).clip(0.01)
        f = (nd.gaussian_filter(s * land, g) + 1e-3 * s[land].mean()) / (
            nd.gaussian_filter(a * land, g) + 1e-3 * s[land].mean()
        )
        A[i] = A[i] * nd.zoom(f, 5, order=1).clip(0.6, 1.6)
    # nothing on dry land is as dark or as strong in colour as the stretched bands say
    A = np.where(A < 0.05, 0.05 * np.exp((A.clip(-0.1) - 0.05) / 0.05), A)
    l = A[:3].mean(0)
    A[:3] = l + (A[:3] - l) * 0.9
    p = warp(k, 0, box, R, sh)
    w = A[:3].mean(0)
    # the grey image is a little sharper than the coloured one: how much sharper, at the size of the coloured dots
    b = nd.gaussian_filter(p, 2.4)
    q = nd.gaussian_filter(p, 0.4)
    m = (w > 0.03) & (w < 0.5)
    g = np.std(w[m]) / np.std(b[m])
    c = g, w[m].mean() - g * b[m].mean()
    A *= (np.polyval(c, q).clip(0.012) / np.polyval(c, b).clip(0.012)).clip(0.35, 2.6)
    np.save(WORK / f'c_{k}.npy', A.astype('f2'))
    print(
        k, A.shape, 'corr', np.corrcoef(b[m][::17], w[m][::17])[0, 1].round(2), round(time.time() - t), 's', flush=True
    )


if __name__ == '__main__':
    with ThreadPoolExecutor(3) as e:
        list(e.map(make, sys.argv[1:] or [k for k in NEAR if k not in CLOSE]))
