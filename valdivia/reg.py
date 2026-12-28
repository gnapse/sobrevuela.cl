"""How much one image has to move to match another."""

import numpy as np
from scipy import ndimage as nd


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
