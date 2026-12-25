import cv2, numpy as np, sys, json, os

sys.path.insert(0, os.path.dirname(__file__))
from kk import intr
from pathlib import Path

R = Path('data/raw')
W = Path('data/work')
B = (-14000, -12000, 10000, 12000)
z = np.load(W / 'hull.npz')
Zf = z['z']
ok = z['ok']


def s2(k, ch):
    a = np.clip(np.load(R / f'sh/{k}.npy')[ch] * 1e-4 - 0.1, 0, 0.5) / 0.5
    return cv2.createCLAHE(4, (12, 12)).apply((a**0.6 * 255).astype('u1'))


sift = cv2.SIFT_create(60000, contrastThreshold=0.01)


def rs(f):
    f0 = f[1]
    n = np.sqrt(f0 / (np.abs(f0).sum(1, keepdims=True) + 1e-9))
    return f[0], n


refs = {}
for k, ch in [
    ('2021-01-15S2A', 1),
    ('2021-02-26S2B', 1),
    ('2026-01-21S2B', 1),
    ('2026-10-08S2B', 1),
    ('2025-11-07S2C', 1),
    ('2021-12-18S2A', 1),
    ('2021-02-26S2B', 2),
]:
    im = cv2.resize(s2(k, ch), None, fx=2, fy=2, interpolation=cv2.INTER_CUBIC)
    refs[k, ch] = rs(sift.detectAndCompute(im, None))
out = {}
for n in sys.argv[1:]:
    im = cv2.imread(str(R / f'iss/large_{n}.jpg'))
    g = im[:, :, 2]
    sc = 0.6
    F, cx, cy, HH = intr(n)
    g = cv2.createCLAHE(4, (12, 12)).apply(cv2.resize(g[:HH], None, fx=sc, fy=sc, interpolation=cv2.INTER_AREA))
    kp, d = rs(sift.detectAndCompute(g, None))
    P = []
    Q = []
    for key, (kr, dr) in refs.items():
        m = cv2.FlannBasedMatcher(dict(algorithm=1, trees=5), dict(checks=120)).knnMatch(d, dr, k=2)
        g_ = [a for a, b in m if a.distance < 0.82 * b.distance]
        p = np.float32([kp[a.queryIdx].pt for a in g_]) / sc
        q = np.float32([kr[a.trainIdx].pt for a in g_]) / 2
        H, mk = (
            cv2.findHomography(p, q, cv2.RANSAC, 25, maxIters=20000, confidence=0.999) if len(p) > 8 else (None, None)
        )
        c = 0 if mk is None else int(mk.sum())
        print(n, key, len(g_), c)
        if c > 14:
            P.append(p[mk[:, 0] > 0])
            Q.append(q[mk[:, 0] > 0])
    if not P:
        continue
    P = np.vstack(P)
    Q = np.vstack(Q)
    X = np.c_[
        B[0] + Q[:, 0] * 10,
        B[3] - Q[:, 1] * 10,
        Zf[Q[:, 1].astype(int).clip(0, 2399), Q[:, 0].astype(int).clip(0, 2399)],
    ].astype('f8')
    o = ok[Q[:, 1].astype(int).clip(0, 2399), Q[:, 0].astype(int).clip(0, 2399)] | (X[:, 2] < 120)
    P, X = P[o], X[o]
    f = F
    K = np.array([[f, 0, cx], [0, f, cy], [0, 0, 1.0]])
    r = cv2.solvePnPRansac(
        X, P.astype('f8'), K, None, iterationsCount=20000, reprojectionError=6, flags=cv2.SOLVEPNP_SQPNP
    )
    if r[0]:
        i = r[3][:, 0]
        rv, tv = cv2.solvePnPRefineLM(X[i], P[i].astype('f8'), K, None, r[1], r[2])
        Rm = cv2.Rodrigues(rv)[0]
        c = (-Rm.T @ tv)[:, 0]
        e = np.linalg.norm(cv2.projectPoints(X[i], rv, tv, K, None)[0][:, 0] - P[i], axis=1)
        az = np.degrees(np.arctan2(c[0], c[1]))
        print(
            'POSE',
            n,
            len(X),
            len(i),
            'err',
            e.mean().round(2),
            'cam km',
            (c / 1000).round(1),
            'az',
            az.round(),
            'el',
            np.degrees(np.arctan2(c[2], np.hypot(c[0], c[1]))).round(1),
        )
        out[n] = dict(
            cx=cx, cy=cy, rv=rv.ravel().tolist(), tv=tv.ravel().tolist(), f=f, X=X[i].tolist(), P=P[i].tolist()
        )
json.dump(out, open(W / f'pose2_{sys.argv[1]}.json', 'w'))
