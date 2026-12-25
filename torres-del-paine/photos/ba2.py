import os, sys

sys.path.insert(0, os.path.dirname(__file__))
from lib import *
from scipy.optimize import least_squares

P = {}
for f in glob.glob('data/work/pose2_*.json'):
    P.update(load(f))
if len(sys.argv) > 2 and Path('data/work/ba2.json').exists():
    for k, v in load('data/work/ba2.json').items():
        P[k].update(v)
P = {k: v for k, v in P.items() if '34-E' not in k}
N = sorted(P)
M = matches(*sys.argv[1].split(','))
M = {k: v for k, v in M.items() if k[0] in P and k[1] in P}
rng = np.random.default_rng(0)
G = {}
for n in N:
    X, q = np.array(P[n]['X']), np.array(P[n]['P'])
    i = rng.permutation(len(X))[:300]
    G[n] = X[i], q[i]
T = {}
for k, (a, b, c) in M.items():
    i = np.where(c > 0.35)[0]
    if len(i) < 400:
        i = np.where(c > 0.15)[0]
    if len(i) < 60:
        continue
    i = rng.permutation(i)[:2500]
    T[k] = a[i], b[i]
S = np.array([1e-5] * 3 + [30, 30, 300])
x0 = np.stack([np.r_[P[n]['rv'], P[n]['tv']] for n in N])


def up(x):
    v = x.reshape(-1, 6) * S + x0
    return {n: dict(P[n], rv=v[i][:3], tv=v[i][3:]) for i, n in enumerate(N)}


def res(x):
    p = up(x)
    o = []
    for n in N:
        o.append(((proj(p[n], G[n][0]) - G[n][1]) * 0.5).ravel())
    for (a, b), (u, v) in T.items():
        X, sk, sn = tri(p[a], u, p[b], v)
        o.append(sk / 4)
        if sn > 0.1:
            k, z = dem(X)
            o.append(np.where(k, X[:, 2] - z, 0) / (5 + 2.5 / sn))
    return np.concatenate(o)


r = least_squares(res, np.zeros(x0.size), loss='cauchy', max_nfev=40)
p = up(r.x)
print('cost', r.cost)
for n in N:
    print(n, 'gcp', np.median(np.linalg.norm(proj(p[n], G[n][0]) - G[n][1], axis=1)).round(2))
al = []
ids = []
for q, (k, (a, b, c)) in enumerate(M.items()):
    X, sk, sn = tri(p[k[0]], a, p[k[1]], b)
    g = (abs(sk) < 8) & (c > 0.12)
    X = X[g]
    o, z = dem(X)
    d = (X[:, 2] - z)[o]
    print(
        k[0][4:],
        k[1][4:],
        'ang',
        round(np.degrees(np.arcsin(sn)), 1),
        'n',
        len(X),
        'of',
        len(c),
        'bias/MAD %.1f %.1f' % (np.median(d), 1.48 * np.median(abs(d - np.median(d)))) if len(d) > 50 else '',
    )
    if sn > 0.09:
        al.append(np.c_[X, c[g], np.full(len(X), np.degrees(np.arcsin(sn)))])
np.save(W / 'cloud.npy', np.concatenate(al).astype('f4'))
json.dump(
    {n: dict(rv=list(p[n]['rv']), tv=list(p[n]['tv']), f=P[n]['f'], cx=P[n]['cx'], cy=P[n]['cy']) for n in N},
    open(W / 'ba2.json', 'w'),
)
