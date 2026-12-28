"""Hand-shaped islands. East, north, height over the lake, in metres."""

import sys
from pathlib import Path
import numpy as np
from scipy.spatial import ConvexHull
import pack

sys.path.append(str(Path(__file__).resolve().parents[1] / 'antofagasta'))
import nets

# Convex shores read from the inner rings of the lake. The columns, roofs and
# cracks come from comparing the silhouettes seen from boats (README).
ISLANDS = [
    (
        -13557,
        14,
        [(-9, 2), (-8, -4), (-2, -8), (6, -7), (9, -2), (4, 7), (-1, 10)],
        16,
        [(-4, -1, 1.25, 2.3), (1, -3.5, 1.3, 1.35), (4, 1, 1.12, 1.9), (-1.7, 3.7, 1.45, 1.6)],
    ),
    (
        -13487,
        34,
        [(-19, -7), (-14, -15), (-6, -13), (18, -11), (19, -6), (2, 18), (-7, 19), (-16, 10)],
        26,
        [
            (-15, -5, 1.65, 2.2),
            (-10, -10, 0.95, 1.05),
            (-5, -10, 1.05, 1.3),
            (5, -9, 3.1, 2.3),
            (14, -7, 1.2, 1.6),
            (-12, 3, 2, 1.2),
            (-9, 11, 2.4, 2),
            (-2, 12, 1.5, 3),
            (6, 4, 1.45, 2.6),
            (1, 1, 1.8, 2.7),
            (-7, -1, 2.3, 1.4),
        ],
    ),
    (
        -13532,
        26,
        [(-12, 4), (4, -14), (10, -4), (8, 5), (1, 14), (-10, 9)],
        10,
        [(-6, 4, 3, 3), (4, -6, 2, 3), (2, 2, 4, 4), (-1, 8, 2, 2)],
    ),
]


def part(i, r):
    X, Y, ring, H, feet = ISLANDS[i]
    ax = [np.arange(a - 2, b + 2, r, dtype='f4') for a, b in zip(np.min(ring, axis=0), np.max(ring, axis=0))]
    ax.append(np.arange(-2, H + 3, r, dtype='f4'))
    x, n, h = np.ix_(*ax)
    shape = tuple(map(len, ax))

    def noise(a, b, c, s):
        return nets.noise(shape, np.array([a, b, c]) / r, s + 20 * i)

    def join(a, b, w):
        return np.maximum(a, b) + np.maximum(w - abs(a - b), 0) ** 2 / (4 * w)

    edge = np.minimum.reduce([-a * x - b * n - c for a, b, c in ConvexHull(ring).equations])
    if i == 0:
        # Tall prow at the south end, back sloping down towards the point.
        top = 15.2 - 0.42 * (n + 4) - 0.64 * abs(x + 0.7) - 0.35 * abs(n + 5)
        top = np.maximum(top, 9.8 - 0.22 * n - 0.21 * abs(x))
        cut = 0.075 * abs(h - 5) + 0.20 * np.maximum(h - 9, 0)
        arch = 3.2 + 0.065 * x + 0.04 * n
    elif i == 1:
        top = 22.1 - 0.12 * abs(n + 4) - 0.17 * abs(x + 1) + 0.22 * abs(x + 6) - 0.9 * np.maximum(x - 9, 0)
        cut = 0.07 * abs(h - 7) + 0.24 * np.maximum(h - 17, 0)
        arch = 4.6 + 0.055 * x + 0.03 * n + 0.66 * np.sin(x * 0.53 + n * 0.24)
    else:
        top = 8.5 + 0.21 * n - 0.21 * abs(x) + 1.1 * np.sin(n * 0.6)
        cut = 0.25 * abs(h - 3)
        arch = 1.8 + 0.06 * x
    # Flared feet grow into a vault. Keep light paths both across and along the group.
    support = -50.0
    for j, (a, b, u, v) in enumerate(feet):
        d = np.hypot((x - a + 0.12 * h * np.sin(j)) / u, (n - b + 0.12 * h * np.cos(j)) / v)
        support = join(support, (1 - d) * min(u, v), 0.35)
    flare = 0.22 * (h - 0.6) ** 2 + 0.8 * np.maximum(-h, 0)
    cavities = join(h - arch, support + flare, 1.9)
    erosion = noise(1.3, 1.4, 2.6, 2) * 0.086 + noise(0.48, 0.55, 1.7, 5) * 0.037
    rough = np.clip((h - arch + 0.4) * 0.7, 0, 1)
    V = -join(-cavities, cut - edge, 1.2)
    V = -join(-V, h - top, 1.4)
    V += erosion + 0.13 * noise(3.0, 3.0, 4.0, 1) * rough
    V += rough * (0.19 * nets.facets(ax, (3, 3, 4.2), 8) + 0.08 * nets.facets(ax, (1.2, 1.4, 1.75), 17))
    # Deep seams and sheared layers on the exposed faces.
    vein = x + 0.24 * n - 0.3 * h + 1.4 * np.sin(0.25 * h + 0.18 * n)
    V -= rough * (np.maximum(0, 0.68 - abs(vein + 5) * 2.1) + np.maximum(0, 0.5 - abs(vein - 4) * 1.7))
    V -= rough * np.maximum(0, 0.13 - abs(np.sin(0.91 * h + 0.39 * x + 0.18 * n)))
    V = np.minimum(V, h + 1.4)
    lo = [a[0] for a in ax]
    P, F = nets.nets(V, lo, r)
    N = nets.normals(V, P, lo, r)
    ao = nets.sky(V, P, N, lo, r, (0.55, 1.2, 2.5, 4))
    return P + [X, Y, 206], F, N, ao, np.full(len(P), i / 2), np.clip((P[:, 2] - H * 0.4) / 5, 0, 1)


def write(name, P, F, nm, ao, sand, dark, o=(-13500, 0)):
    """Points in steps of 2 cm from o, normals and what the shader needs to know of the rock."""
    e = pack.morton(((P[:, 0] - P[:, 0].min()) / 2).astype(int), ((P[:, 1] - P[:, 1].min()) / 2).astype(int)).argsort(
        kind='stable'
    )
    inv = np.empty(len(e), int)
    inv[e] = np.arange(len(e))
    P, nm, F = P[e], nm[e], inv[F]
    F = F[np.sort(F, 1)[:, 0].argsort(kind='stable')]
    Q = np.round(np.column_stack([P[:, 0] - o[0], P[:, 2], -(P[:, 1] - o[1])]) * 50).astype(int)
    M = np.round(np.column_stack([nm[:, 0], nm[:, 2], -nm[:, 1]]) * 127).astype(int)
    B = np.round(np.column_stack([ao[e], sand[e], dark[e]]).clip(0, 1) * 255).astype(int)
    pack.write(
        name,
        dict(n=len(P), m=len(F), x=o[0], z=-o[1]),
        [pack.diff(Q[:, i], 2) for i in range(3)]
        + [pack.diff(M[:, i], 2) for i in range(3)]
        + [pack.planes(B[:, i], 1) for i in range(3)]
        + [pack.diff(F.ravel(), 4)],
    )


if __name__ == '__main__':
    for suffix, r in [('', 0.18), ('-m', 0.29)]:
        A = [part(i, r * s) for i, s in enumerate([0.72, 1.15, 1.35])]
        for j in range(1, 3):
            A[j][1][:] += sum(len(v[0]) for v in A[:j])
        write('marble' + suffix + '.bin', *(np.concatenate(a) for a in zip(*A)))
    pack.manifest()
