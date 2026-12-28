"""The arch of La Portada by hand. Its plan is read in the grey image of 2 m, its outline in photos taken from the lookout, to the north. Writes data/web/arco.bin and arco-m.bin.

In the volumes: x east, n north, h up, metres. u goes west from the east end of the arch, as in the photos, from left to right."""

import sys
from shapes import *
from nets import *
import pack

EAST = -3168.5  # x of the east end
# Plan: the block of sandstone, the image moved 8 m east and 5 north
BLOCK = [
    (-3239, 15435),
    (-3238, 15442),
    (-3233, 15443.5),
    (-3226, 15441),
    (-3221, 15434),
    (-3214, 15430),
    (-3206, 15431.5),
    (-3203, 15436),
    (-3199, 15440),
    (-3192, 15440),
    (-3183, 15438),
    (-3174, 15437),
    (-3169.5, 15431),
    (-3168.5, 15421),
    (-3171, 15412),
    (-3178, 15408),
    (-3190, 15408),
    (-3200, 15411),
    (-3207, 15416),
    (-3214, 15417),
    (-3221, 15415),
    (-3226, 15410),
    (-3233, 15411),
    (-3238, 15418),
    (-3240, 15427),
]
# Profile from the photos: metres west, metres high
TOP = [
    (-4, 26),
    (0, 28.2),
    (4, 30.6),
    (12, 33.6),
    (19.5, 36),
    (26, 35.7),
    (36, 34.5),
    (46, 34.1),
    (53.6, 35.1),
    (61.4, 33.4),
    (67.3, 30.2),
    (70, 27.8),
    (74, 25),
]
LEFT = [
    (-3, 45.5),
    (0, 45.2),
    (5, 41),
    (10, 36),
    (14, 31),
    (17, 29.6),
    (19, 30.8),
    (21, 32.4),
    (23, 34.2),
    (25, 36.0),
    (26, 37.4),
    (27, 39.5),
]
RIGHT = [
    (-3, 51),
    (0, 51),
    (9, 50.4),
    (14, 50.4),
    (16, 50),
    (18, 48.8),
    (22, 48.1),
    (23.6, 47.4),
    (24.8, 44.4),
    (27, 43.6),
]
CROWN = 26.4
# Mounds of the volcanic foot and rocks around: x, n, half width, half depth, height, dark (0 white with guano, 1 black)
LUMPS = [
    (-3171, 15443, 9, 7, 12, 0.1),
    (-3192, 15448, 11, 8, 14, 0.15),
    (-3203, 15452, 8, 8, 9, 0.35),
    (-3180, 15447, 9, 8, 10, 0.2),
    (-3164, 15433, 9, 8, 9, 0.3),
    (-3162, 15418, 7, 9, 6, 0.6),
    (-3185, 15403, 12, 7, 10, 0.4),
    (-3172, 15401, 9, 6, 6, 0.6),
    (-3200, 15403, 8, 6, 7, 0.7),
    (-3225, 15447, 8, 7, 10, 0.3),
    (-3236, 15448, 8, 6, 8, 0.6),
    (-3245, 15432, 9, 9, 12, 0.8),
    (-3252, 15424, 9, 8, 7.5, 1),
    (-3259, 15430, 6, 6, 3.5, 1),
    (-3233, 15404, 9, 7, 9, 0.4),
    (-3242, 15410, 8, 7, 7, 0.9),
    (-3222, 15452, 6, 5, 4, 1),
    # skerries, where the image shows them
    (-3195, 15479, 5, 8, 5.5, 0.15),
    (-3174, 15478, 7, 8, 7.5, 0.05),
    (-3157, 15472, 5, 7, 5, 0.3),
    (-3175, 15451, 7, 5, 6, 0.1),
    (-3177, 15393, 4, 5, 3, 0.8),
    (-3163, 15400, 5, 8, 3.5, 0.5),
    (-3150, 15385, 9, 6, 2.6, 0.9),
    (-3182, 15376, 5, 10, 2.4, 0.8),
    (-3205, 15484, 4, 4, 2.2, 1),
    (-3186, 15492, 5, 4, 2.0, 1),
    (-3143, 15455, 6, 4, 1.8, 1),
    (-3135, 15470, 4, 5, 2.4, 1),
    (-3231, 15380, 6, 4, 2.0, 1),
    (-3272, 15422, 5, 4, 2.2, 1),
    (-3128, 15442, 5, 4, 2.0, 1),
]


def build(r):
    lo, hi = (-3282, 15362, -3), (-3118, 15502, 40)
    n = [round((b - a) / r) + 1 for a, b in zip(lo, hi)]
    ax = [a + np.arange(k) * r for a, k in zip(lo, n)]
    X, N, H = np.meshgrid(*ax, indexing='ij')
    X, N, H = (q.astype('f4') for q in (X, N, H))
    u = EAST - X
    # everything leans on the same slow noise, so that nothing is straight
    f = lambda size, seed: noise(n, [s / r for s in size], seed)
    big, mid, low = f((11, 11, 9), 1), f((4.5, 4.5, 3.5), 2), f((1.9, 1.9, 1.5), 3)
    beds = f((26, 26, 1.3), 4)  # layers: long and thin
    crust = facets(ax, (2.6, 2.6, 1.1), 5)  # plates of the hard top
    stone, chip = facets(ax, (7.5, 6.5, 6), 6, 1.5), facets(ax, (2.6, 2.4, 2.1), 7, 1.3)  # blocks of the foot
    x2, n2 = ax[0][:, None], ax[1][None]
    D = shapely.Polygon(BLOCK)
    pts = shapely.points(*np.broadcast_arrays(x2, n2))
    sd = shapely.distance(D.exterior, pts) * np.where(shapely.contains(D, pts), 1, -1)
    sd = sd[..., None].astype('f4')
    prof = lambda L, v, i=0: np.interp(v, [p[i] for p in L], [p[1 - i] for p in L]).astype('f4')
    top = np.minimum(prof(TOP, u) + 0.4 * big, 27.4 + 0.95 * sd + 0.9 * big) + 0.30 * mid + 0.38 * crust
    # how far the wall steps back at each height: a hard crust on top, soft sand in the middle, a neck over the foot
    rec = np.interp(
        H, [12, 14.5, 16.5, 18.5, 21, 24, 27, 29, 31, 36], [2.5, 2.9, 2.4, 1.0, 0.7, 0.9, 0.5, 0.0, 0.3, 0.6]
    ).astype('f4')
    hard = np.interp(H, [15, 19, 26, 30], [0.25, 0.35, 0.6, 1.0]).astype('f4')
    wall = sd - rec + 0.75 * big + 0.5 * beds + hard * (0.40 * mid + 0.50 * crust) + 0.12 * low
    a, b = prof(LEFT, H), prof(RIGHT, H)
    # the hole, a little wider toward both ends
    fl = (np.abs(N - 15424) - 5).clip(0) * 0.12
    w = 0.7 * big + 0.55 * beds + 0.5 * mid * hard + 0.12 * low
    hole = np.minimum(u - (a - fl) - w, (b + fl) - u - w)
    hole = np.minimum(hole, CROWN + 0.35 * (np.abs(N - 15424) - 4).clip(0) - H - w * 0.8)
    hole = np.where(H < CROWN + 3, hole, -9)
    block = np.minimum(np.minimum(wall, (top - H) * 0.72), H - 10)
    block = np.minimum(block, -hole)
    # the foot: a slope around the pillars, and mounds
    foot = 15.8 + 1.5 * (sd - 2.6 + 1.3 * big) - 0.02 * sd * sd
    foot = np.where(sd > 3, np.minimum(foot, 17.5), foot)
    foot = np.minimum(foot, 60 * np.maximum((a - u), (u - b)) / 25 + H * 1.0 + 1.2 * mid)  # open at the hole
    G, K = np.full(X.shape[:2], -30, 'f4'), np.zeros(X.shape[:2], 'f4')
    for x0, n0, p, q, hh, dk in LUMPS:
        d = np.hypot((x2 - x0) / p, (n2 - n0) / q)
        g = hh * (1.06 - d**1.7 * 1.25)
        K = np.where(g > G, dk, K)
        G = np.maximum(G, g)
    K = nd.gaussian_filter(K, 1.2 / r)
    foot = np.maximum(foot, G[..., None])
    rough = 0.7 * big + 1.35 * stone + 0.55 * chip + 0.25 * low
    rock = (foot - H) * 0.55 + rough * np.interp(H, [-3, 1, 14, 18], [0.5, 0.8, 0.9, 0.35]).astype('f4')
    # rock breaks in planes, not in balls
    V = np.maximum(block, rock)
    V[:, :, 0] = np.minimum(V[:, :, 0], -0.1)
    V[[0, -1]] = V[:, [0, -1]] = -1
    P, F = nets(V, lo, r)
    # only the big pieces: no crumbs in the air
    from scipy.sparse import coo_matrix
    from scipy.sparse.csgraph import connected_components

    k, lab = connected_components(
        coo_matrix((np.ones(len(F) * 2), (np.r_[F[:, 0], F[:, 1]], np.r_[F[:, 1], F[:, 2]])), (len(P),) * 2)
    )
    c = np.bincount(lab)
    keep = c[lab] > 60 / r / r
    F = F[keep[F[:, 0]]]
    used = np.zeros(len(P), bool)
    used[F] = True
    new = np.cumsum(used) - 1
    P, F = P[used], new[F]
    nm = normals(V, P, lo, r)
    ao = sky(V, P, nm, lo, r)
    q = ((P - np.array(lo)) / r).T
    is_block = nd.map_coordinates((block - rock).clip(-1, 1), q, order=1) > 0
    dk = nd.map_coordinates(K, q[:2], order=1)
    s = nd.map_coordinates(sd[..., 0], q[:2], order=1)
    dk = np.where(s > -4, np.minimum(dk, 0.35), dk)
    # on the sandstone this number says how broken the hard top is
    dk = np.where(is_block, 0.55 * np.interp(P[:, 2], [23, 28], [0, 1]), dk)
    print(
        r,
        len(P),
        'points',
        len(F),
        'triangles, top',
        P[:, 2].max().round(1),
        'length',
        (P[is_block, 0].max() - P[is_block, 0].min()).round(1),
    )
    return P, F, nm, ao, is_block.astype(float), dk


def write(name, P, F, nm, ao, sand, dark, o=(-3200, 15430)):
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
    out = build(0.6)
    write('arco.bin', *out)
    np.savez(WORK / 'arco.npz', P=out[0], F=out[1], nm=out[2], ao=out[3], sand=out[4], dark=out[5])
    write('arco-m.bin', *build(1.0))
