"""Where the CBERS images fall: shift against Sentinel-2, in blocks of 2 km. reg.py 2025"""

import sys
from scipy import ndimage as nd
from grid import *


def load(y, b):
    d = np.load(RAW / f'cbers/{y}_{b}.npz')
    return d['a'].astype('f4'), d['T'], int(d['crs'])


def warp(y, b, box, r, shift=(0, 0), order=1):
    """Band on a grid. shift: metres east and north that the image has to move."""
    a, T, crs = load(y, b)
    assert crs == CRS
    s = grid(box, r)[1]
    X = box[0] + C[0] + (np.arange(s[1]) + 0.5) * r - shift[0]
    Y = box[3] + C[1] - (np.arange(s[0]) + 0.5) * r - shift[1]
    if r > abs(T[0]) * 1.5:
        a = nd.gaussian_filter(a, r / abs(T[0]) * 0.4)
    return nd.map_coordinates(
        a, np.meshgrid((Y - T[5]) / T[4] - 0.5, (X - T[2]) / T[0] - 0.5, indexing='ij'), order=order, mode='nearest'
    ).astype('f4')


def field(y, b, ref, r, box=BAY, n=60, least=0.55, start=None):
    """Shift of band b against ref (a grey image on box every r metres), as a plane in x, y and height: a function of (x, y, z)."""
    z8 = np.load(WORK / 'z_bay.npy')
    a = warp(y, b, box, r) if start is None else warp2(y, b, box, r, start)
    R = []
    for i in range(0, ref.shape[0] - n + 1, n // 2):
        for j in range(0, ref.shape[1] - n + 1, n // 2):
            q = corr(ref[i : i + n, j : j + n], a[i : i + n, j : j + n], n // 4)
            if q[2] > least:
                x, yy = box[0] + (j + n / 2) * r, box[3] - (i + n / 2) * r
                h = z8[int((BAY[3] - yy) / 8), int((x - BAY[0]) / 8)]
                R.append((x, yy, max(h, 0), q[1] * r, -q[0] * r))
    R = np.array(R)
    M = np.column_stack([np.ones(len(R)), R[:, 0] / 1e4, R[:, 1] / 1e4, R[:, 2] / 100])
    K = np.ones(len(R), bool)
    for _ in range(5):
        k = np.linalg.lstsq(M[K], R[K, 3:], rcond=None)[0]
        e = np.hypot(*(M @ k - R[:, 3:]).T)
        K = e < max(3 * np.median(e), 1.0)
    print(
        y, b, len(R), 'blocks', K.sum(), 'kept, error', np.median(e[K]).round(1), 'm', k.round(1).tolist(), flush=True
    )
    return k


def warp2(y, b, box, r, k, order=1):
    """Band on a grid, moved by the plane k of field()."""
    a, T, crs = load(y, b)
    s = grid(box, r)[1]
    X, Y = np.meshgrid(box[0] + (np.arange(s[1]) + 0.5) * r, box[3] - (np.arange(s[0]) + 0.5) * r)
    z = nd.map_coordinates(
        np.load(WORK / 'z_bay.npy'), [(BAY[3] - Y) / 8 - 0.5, (X - BAY[0]) / 8 - 0.5], order=1, mode='nearest'
    ).clip(0)
    d = [k[0, i] + k[1, i] * X / 1e4 + k[2, i] * Y / 1e4 + k[3, i] * z / 100 for i in (0, 1)]
    if r > abs(T[0]) * 1.5:
        a = nd.gaussian_filter(a, r / abs(T[0]) * 0.4)
    return nd.map_coordinates(
        a, [(Y + C[1] - d[1] - T[5]) / T[4] - 0.5, (X + C[0] - d[0] - T[2]) / T[0] - 0.5], order=order, mode='nearest'
    ).astype('f4')


def corr(a, b, m=12):
    """Shift of b that best matches a, in pixels: (rows, columns), and the correlation."""
    f = lambda z: (z - nd.gaussian_filter(z, 8))
    a, b = f(a), f(b)
    w = np.hanning(a.shape[0])[:, None] * np.hanning(a.shape[1])
    A, B = np.fft.rfft2(a * w), np.fft.rfft2(b * w)
    c = np.fft.fftshift(np.fft.irfft2(A * B.conj(), a.shape))
    h, k = a.shape[0] // 2, a.shape[1] // 2
    c = c[h - m : h + m + 1, k - m : k + m + 1] / np.sqrt(((a * w) ** 2).sum() * ((b * w) ** 2).sum())
    i, j = np.unravel_index(c.argmax(), c.shape)
    sub = lambda l, q, n: q + (0 if q in (0, n - 1) else (l[q - 1] - l[q + 1]) / (2 * (l[q - 1] - 2 * l[q] + l[q + 1])))
    return sub(c[:, j], i, len(c)) - m, sub(c[i], j, len(c)) - m, c.max()


if __name__ == '__main__':
    y = sys.argv[1]
    S = nd.zoom(np.load(RAW / 's2/B04.npy'), 2, order=1)
    k = field(y, 3, S, 5, n=200)
    np.save(WORK / f'shift_{y}.npy', k)
    field(y, 3, S, 5, n=200, start=k)
