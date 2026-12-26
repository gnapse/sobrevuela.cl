"""Heights finer than the open models, from pairs of CBERS-4A images taken days apart from neighbouring orbits: the same ground seen from two sides, about 8 degrees apart.
The images are already on the map, so what is left between the two is the error of the heights they were put on the map with. Runs on the processor, not on the graphics card. Needs OpenCV.

Writes data/work/st_A_B.npz for each of PAIRS: the shift of B against A in metres along the view, 4 m grid over BOX."""

import time, numpy as np, cv2
from scipy import ndimage as nd
from grid import *
from pan import BOX

# two images, and the degrees of longitude between the places the satellite was over
PAIRS = (
    ('20250716_231', '20250721_230', 0.760),
    ('20250515_231', '20250520_230', 0.786),
    ('20250414_231', '20250419_230', 0.792),
    ('20260522_231', '20250721_230', 0.623),
    ('20260522_231', '20250520_230', 0.662),
    ('20260522_231', '20260527_230', 0.768),
)
TILT = np.radians(12.5)  # the lines of the image run from west to east and 12.5 degrees to the south
cv2.setNumThreads(6)


def load(k):
    a = np.load(RAW / f'cbers/{k}_BAND0.npy').astype('f4')
    H, W = (BOX[3] - BOX[1]) // 2, (BOX[2] - BOX[0]) // 2
    return a[:H, :W]


def flat(a):
    """The texture without the brightness of each area."""
    v = (a > 0).astype('f4')
    g = lambda x, s: cv2.GaussianBlur(x, (0, 0), s)
    n = g(v, 12) + 1e-3
    h = g(a, 0.6) - g(a, 12) / n
    s = np.sqrt(g(h * h, 20) / (g(v, 20) + 1e-3)) + 1e-3
    return np.clip(h / s, -4, 4) * (cv2.erode(v, np.ones((9, 9))) > 0)


def align(a, b, n=512):
    """Smooth shift of b against a: a plane with a bend, from blocks."""
    P = []
    w = cv2.createHanningWindow((n, n), cv2.CV_32F)
    for i in range(0, a.shape[0] - n, n // 2):
        for j in range(0, a.shape[1] - n, n // 2):
            p, q = a[i : i + n, j : j + n], b[i : i + n, j : j + n]
            if (p == 0).mean() > 0.2 or (q == 0).mean() > 0.2:
                continue
            (dx, dy), r = cv2.phaseCorrelate(p, q, w)
            if r > 0.05 and abs(dx) < 40 and abs(dy) < 40:
                P.append((i + n / 2, j + n / 2, dx, dy, r))
    P = np.array(P)
    f = lambda y, x: np.stack([np.ones_like(x), x, y, x * y, x * x, y * y], -1)
    Y, X = P[:, 0] / 4000 - 1, P[:, 1] / 4000 - 1
    M, k = f(Y, X), np.ones(len(P), bool)
    for _ in range(8):
        c = np.linalg.lstsq(M[k], P[k, 2:4], rcond=None)[0]
        e = np.hypot(*(P[:, 2:4] - M @ c).T)
        k = e < max(1.0, 2.5 * np.median(e[k]))
    print(
        'blocks',
        len(P),
        'kept',
        k.sum(),
        'shift',
        c[0].round(2),
        'left',
        np.sqrt((e[k] ** 2).mean()).round(2),
        'px',
        flush=True,
    )
    y, x = np.mgrid[0 : a.shape[0], 0 : a.shape[1]].astype('f4')
    s = np.zeros(a.shape + (2,), 'f4')
    for t, m in enumerate(
        (1, x / 4000 - 1, y / 4000 - 1, (x / 4000 - 1) * (y / 4000 - 1), (x / 4000 - 1) ** 2, (y / 4000 - 1) ** 2)
    ):
        s[..., 0] += c[t, 0] * m
        s[..., 1] += c[t, 1] * m
    return s


def pair(ka, kb, up=2, reach=16):
    t = time.time()
    a, b = flat(load(ka)), flat(load(kb))
    s = align(a, b)
    y, x = np.mgrid[0 : a.shape[0], 0 : a.shape[1]].astype('f4')
    b = cv2.remap(b, x + s[..., 0], y + s[..., 1], cv2.INTER_CUBIC)
    # turn both so that the view runs along the rows, twice as fine
    H, W = a.shape
    c, n = np.cos(TILT), np.sin(TILT)
    h, w = int((H * c + W * n) * up), int((W * c + H * n) * up)
    # column u and row v of the turned image, from the middle: x = u c - v n, y = u n + v c
    M = np.array(
        [
            [c / up, -n / up, W / 2 - (c * w / 2 - n * h / 2) / up],
            [n / up, c / up, H / 2 - (n * w / 2 + c * h / 2) / up],
        ],
        'f4',
    )
    turn = lambda i: cv2.warpAffine(i, M, (w, h), flags=cv2.INTER_CUBIC | cv2.WARP_INVERSE_MAP)
    q = lambda i: np.clip(turn(i) * 30 + 128, 0, 255).astype('u1')
    A, B = q(a), q(b)
    out = np.full((h, w), np.nan, 'f4')
    m = cv2.StereoSGBM_create(
        minDisparity=-reach,
        numDisparities=2 * reach,
        blockSize=7,
        P1=8 * 49,
        P2=48 * 49,
        disp12MaxDiff=2,
        uniquenessRatio=3,
        speckleWindowSize=0,
        mode=cv2.STEREO_SGBM_MODE_SGBM_3WAY,
    )
    d = m.compute(A, B).astype('f4') / 16
    d[(d < -reach + 0.5) | (d > reach - 1.5)] = np.nan
    d[(cv2.blur((A == 128).astype('f4'), (15, 15)) > 0.9)] = np.nan
    # back to the map, 4 m
    N = cv2.invertAffineTransform(M)
    gx, gy = np.meshgrid(np.arange(0.5, W, 2, 'f4'), np.arange(0.5, H, 2, 'f4'))
    u, v = N[0, 0] * gx + N[0, 1] * gy + N[0, 2], N[1, 0] * gx + N[1, 1] * gy + N[1, 2]
    k = np.isfinite(d).astype('f4')
    g = lambda i: cv2.GaussianBlur(i, (0, 0), 1.5)
    f, e = g(np.nan_to_num(d)), g(k)
    r = cv2.remap(f, u.astype('f4'), v.astype('f4'), cv2.INTER_LINEAR)
    e = cv2.remap(e, u.astype('f4'), v.astype('f4'), cv2.INTER_LINEAR)
    r = np.where(e > 0.5, r / np.maximum(e, 1e-3), np.nan) * 2 / up
    np.savez(WORK / f'st_{ka}_{kb}.npz', d=r.astype('f4'), s=s[::8, ::8])
    print(ka, kb, 'found', np.isfinite(r).mean().round(3), round(time.time() - t), 's', flush=True)


if __name__ == '__main__':
    for a, b, _ in PAIRS:
        if not (WORK / f'st_{a}_{b}.npz').exists():
            pair(a, b)
