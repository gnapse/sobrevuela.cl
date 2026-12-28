"""Surfaces from volumes: a mesh where a grid of numbers crosses zero (surface nets), and noise to roughen them."""

import numpy as np
from scipy import ndimage as nd


def nets(V, lo, r):
    """V[x, n, h] is positive inside the rock. Returns points (x, n, h), triangles, counterclockwise from outside."""
    S = V > 0
    c = np.zeros(tuple(s - 1 for s in V.shape), 'u1')
    for i in (0, 1):
        for j in (0, 1):
            for k in (0, 1):
                c += S[i : S.shape[0] - 1 + i, j : S.shape[1] - 1 + j, k : S.shape[2] - 1 + k]
    act = (c > 0) & (c < 8)
    I = np.argwhere(act)
    num = np.full(act.shape, -1, 'i4')
    num[act] = np.arange(len(I))
    P, W = np.zeros((len(I), 3)), np.zeros(len(I))
    E = []
    for a in range(3):
        b, d = [q for q in range(3) if q != a]
        for u in (0, 1):
            for v in (0, 1):
                o = [0, 0, 0]
                o[b], o[d] = u, v
                e = list(o)
                e[a] = 1
                E.append((a, o, e))
    for a, o, e in E:
        p, q = V[tuple((I + o).T)], V[tuple((I + e).T)]
        m = (p > 0) != (q > 0)
        t = np.where(m, p / np.where(m, p - q, 1), 0)
        g = np.array(o, float) + np.eye(3)[a] * t[:, None]
        P += g * m[:, None]
        W += m
    P = (I + P / W[:, None]) * r + np.array(lo)
    T = []
    for a in range(3):
        b, d = (a + 1) % 3, (a + 2) % 3
        sl = [slice(1, -1)] * 3
        sl[a] = slice(0, -1)
        s0 = S[tuple(sl)]
        sl[a] = slice(1, None)
        s1 = S[tuple(sl)]
        for sign, m in ((1, s0 & ~s1), (0, ~s0 & s1)):
            J = np.argwhere(m)
            for q in range(3):
                if q != a:
                    J[:, q] += 1
            g = lambda u, v: num[tuple((J - np.eye(3, dtype=int)[b] * u - np.eye(3, dtype=int)[d] * v).T)]
            A, B, C_, D = g(1, 1), g(0, 1), g(0, 0), g(1, 0)
            f = np.concatenate([np.column_stack([A, B, C_]), np.column_stack([A, C_, D])])
            T.append(f if sign else f[:, ::-1])
    return P, np.concatenate(T)


def noise(shape, size, seed):
    """Soft random numbers of deviation 1 on a grid. size: width of the lumps on each axis, in cells."""
    g = np.random.default_rng(seed)
    z = [max(1, s / 3) for s in size]
    n = [int(np.ceil(a / b)) + 6 for a, b in zip(shape, z)]
    a = nd.gaussian_filter(g.standard_normal(n), [s / b / 2.2 for s, b in zip(size, z)], mode='wrap')
    a /= a.std()
    q = np.meshgrid(*[np.arange(k) / b + 2 for k, b in zip(shape, z)], indexing='ij', sparse=False)
    return nd.map_coordinates(a, q, order=1).astype('f4')


def normals(V, P, lo, r):
    G = np.gradient(nd.gaussian_filter(V, 0.7))
    q = ((P - np.array(lo)) / r).T
    n = -np.column_stack([nd.map_coordinates(g, q, order=1) for g in G])
    return n / (np.linalg.norm(n, axis=1, keepdims=True) + 1e-9)


def sky(V, P, N, lo, r, far=(1.5, 3, 6, 11)):
    """How open the rock is at each point: 1 free, 0 deep in a hole. From how full the volume is around."""
    o = np.ones(len(P))
    S = (V > 0).astype('f4')
    for d in far:
        b = nd.gaussian_filter(S, d / r * 0.55)
        f = nd.map_coordinates(b, ((P + N * d * 0.6 - np.array(lo)) / r).T, order=1, mode='nearest')
        o -= 0.42 * (f - 0.12).clip(0)
    return o.clip(0.12, 1)


def facets(ax, size, seed, tilt=1.0):
    """Broken rock: space cut in cells of about size metres (x, n, h), each with a plane of its own. Deviation about 1."""
    from scipy.spatial import cKDTree

    g = np.random.default_rng(seed)
    s = np.array(size, float)
    lo, hi = np.array([a[0] for a in ax]) / s - 1, np.array([a[-1] for a in ax]) / s + 1
    q = np.stack(np.meshgrid(*[np.arange(a, b) for a, b in zip(lo, hi)], indexing='ij'), -1).reshape(-1, 3)
    q = q + g.uniform(-0.45, 0.45, q.shape)
    p = np.stack(np.meshgrid(*[a / k for a, k in zip(ax, s)], indexing='ij'), -1).reshape(-1, 3)
    _, i = cKDTree(q).query(p, workers=4)
    v = g.standard_normal(len(q))[i] * 0.6 + (g.uniform(-1.4, 1.4, q.shape)[i] * (p - q[i])).sum(1) * tilt
    return v.reshape([len(a) for a in ax]).astype('f4')
