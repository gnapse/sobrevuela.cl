import numpy as np, json, glob, cv2, sys
from pathlib import Path

W = Path('data/work')


def load(f):
    return json.load(open(f))


def par(p):
    return cv2.Rodrigues(np.array(p['rv'], 'f8'))[0], np.array(p['tv'], 'f8'), p['f'], np.array([p['cx'], p['cy']])


def proj(p, X):
    R, t, f, c = par(p)
    q = X @ R.T + t
    return q[..., :2] / q[..., 2:] * f + c


def ray(p, q):
    R, t, f, c = par(p)
    d = np.c_[(q - c) / f, np.ones(len(q))] @ R
    return -R.T @ t, d / np.linalg.norm(d, axis=1, keepdims=True)


def tri(p, a, q, b):
    c1, d1 = ray(p, a)
    c2, d2 = ray(q, b)
    bb = c2 - c1
    m = (d1 * d2).sum(1)
    e = (d1 * bb).sum(1)
    f = (d2 * bb).sum(1)
    den = np.maximum(1 - m * m, 1e-9)
    s = (e - m * f) / den
    t = (m * e - f) / den
    P = c1 + d1 * s[:, None]
    Q = c2 + d2 * t[:, None]
    n = np.cross(d1, d2)
    sk = ((P - Q) * n).sum(1) / np.linalg.norm(n, axis=1).clip(1e-9)
    return (P + Q) / 2, sk, np.sqrt(np.median(den))


_H = np.load(W / 'hull.npz')
ZT, OK = _H['z'], _H['ok']


def dem(X):
    r = (12000 - X[:, 1]) / 10 - 0.5
    c = (X[:, 0] + 14000) / 10 - 0.5
    i = np.clip(np.nan_to_num(r).astype(int), 0, 2398)
    j = np.clip(np.nan_to_num(c).astype(int), 0, 2398)
    u = c - j
    v = r - i
    k = OK[i, j] & OK[i + 1, j + 1] & OK[i, j + 1] & OK[i + 1, j] & (abs(u - 0.5) <= 0.51) & (abs(v - 0.5) <= 0.51)
    return k, (ZT[i, j] * (1 - u) + ZT[i, j + 1] * u) * (1 - v) + (ZT[i + 1, j] * (1 - u) + ZT[i + 1, j + 1] * u) * v


def matches(*dirs):
    M = {}
    for d in dirs:
        for f in glob.glob(f'data/work/{d}/*.npz'):
            k = tuple(f.split('/')[-1][:-4].split('_', 2)[2].split('_'))
            M.setdefault(k, []).append(f)
    return {k: [np.concatenate([np.load(f)[i] for f in F]).astype('f8') for i in 'abc'] for k, F in M.items()}
