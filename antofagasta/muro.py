"""The wall of the cliff north of the city, over the edge found by cliff.py. Writes data/web/muro.bin and muro-m.bin: blocks of rows and columns of points.

The edge and its height are real. The relief of the wall is made up, in the way of the photos: level beds of sandstone, a hard crust on top, buttresses, cones of sand and a dark foot."""

from shapes import *
from nets import noise
from cliff import Wall, LIP, STEP, soft
from terrain import BOX, STEP as ST
import pack


def build(sfx, ds, dh):
    W = Wall()
    c = W.c
    n = len(c)
    a = np.arange(0, n - 1, ds / STEP)
    i = a.astype(int)
    c = c[i] + (c[i + 1] - c[i]) * (a - i)[:, None]
    w = soft(n, n - 50, a)
    S = a * STEP
    # rows: the wall from its foot to the edge, and then the lip, inland
    m = round(46 / dh)
    t = np.linspace(0, 1, m + 1)
    inland = np.array([1.5, 4, 8, 13, 19, 27])
    H = c[:, 2] - LIP
    T = np.load(WORK / 'z_city.npy')
    ground = lambda x, y: sample(T, CITY, 8, x, y)
    k = len(S)
    f = lambda s, h, seed: noise((k, m + 1), (s / ds, h / dh), seed)
    h = -1.5 + (H[:, None] + 1.5) * t[None]
    u = h / H[:, None].clip(5)
    butt = noise((k,), (34 / ds,), 3)[:, None]
    rib = noise((k,), (9 / ds,), 5)[:, None]
    # level beds: the same all along, with a slow dip
    dip = 1.6 * noise((k,), (260 / ds,), 7)[:, None]
    lev = np.arange(-20, 80, 0.25)
    rg = np.random.default_rng(4)
    bed = (
        nd.gaussian_filter1d(rg.standard_normal(len(lev)), 1.6) * 2.2
        + nd.gaussian_filter1d(rg.standard_normal(len(lev)), 6) * 4
    )
    bed = np.interp(h + dip, lev, bed)
    hard = soft(0.70, 0.80, u + 0.05 * noise((k,), (60 / ds,), 8)[:, None])
    out = (0.30 + 0.55 * hard) * bed + 0.5 * f(22, 1.6, 11) + (0.25 + 0.75 * hard) * f(5, 1.1, 12)
    out += (1.5 * butt + 0.8 * rib) * (1.15 - 0.7 * u) + 1.0 * f(12, 9, 13)
    # crust: it sticks out over the soft sand under it
    out += 1.9 * hard - 1.2 * soft(0.45, 0.68, u) * (1 - soft(0.68, 0.76, u)) - 0.5
    # clefts
    cl = np.exp(-((noise((k,), (17 / ds,), 21) / 0.10) ** 2))[:, None] * (noise((k,), (90 / ds,), 22)[:, None] > 0.2)
    out -= 2.2 * cl
    # foot: dark rock, and sand fallen from above
    foot = soft(0.14, 0.02, u)
    rock = soft(-0.1, 0.6, noise((k,), (70 / ds,), 31))[:, None]
    out += foot * (2.5 + 2.5 * f(7, 5, 32)) * rock
    cone = nd.gaussian_filter1d(soft(0.2, 2.6, noise((k,), (75 / ds,), 41)), 9 / ds)[:, None]
    slide = (cone * 0.52 - u + 0.05 * f(14, 60, 42) + 0.02 * f(4, 5, 43)).clip(0) * H[:, None] * 1.4
    # The sand meets the wall softly, not along a line
    out = np.maximum(out, slide) + 0.9 * np.exp(-np.abs(out - slide) / 1.2) * (slide > 0)
    out *= w[:, None]
    P = np.zeros((k, m + 1 + len(inland), 3))
    P[:, : m + 1, 0] = c[:, :1] - c[:, 3:4] * out
    P[:, : m + 1, 1] = c[:, 1:2] - c[:, 4:5] * out
    P[:, : m + 1, 2] = h
    back = P[:, m, :2] + 0
    for j, q in enumerate(inland):
        e = c[:, :2] + c[:, 3:5] * q
        b = soft(0, 8, q)
        xy = (back + c[:, 3:5] * q) * (1 - b) + e * b
        P[:, m + 1 + j, :2] = xy
        z = c[:, 2] - LIP * (1 - soft(0, 20, q)) + 0.35 * noise((k,), (12 / ds,), 50 + j) * (q < 12)
        if q > 12:
            z = np.maximum(ground(*xy.T), z if q < 16 else -9) + (0.12 if q < 25 else -0.5)
        P[:, m + 1 + j, 2] = z
    # where the line turns sharply, points inland can cross: pulled together
    a1, a2 = np.gradient(P, axis=0), np.gradient(P, axis=1)
    nm = np.cross(a1, a2)
    nm /= np.linalg.norm(nm, axis=2, keepdims=True) + 1e-9
    nm *= np.sign((nm[..., 0] * -c[:, 3:4] + nm[..., 1] * -c[:, 4:5] + nm[..., 2] * 1.0).mean())
    hollow = nd.gaussian_filter(out, (5 / ds, 2.5 / dh)) - out
    ao = np.ones(P.shape[:2])
    ao[:, : m + 1] = (1 - 0.30 * hollow.clip(-0.6, 2.2)).clip(0.25, 1.1) * (0.66 + 0.34 * soft(0, 0.35, u))
    sand = np.ones(P.shape[:2])
    sand[:, : m + 1] = 1 - foot * rock * (slide < 0.5)
    dark = np.zeros(P.shape[:2])
    dark[:, : m + 1] = (foot * rock * (slide < 0.5)) * 0.9
    # on the sandstone this number says how broken the hard top is
    dark[:, : m + 1] = np.where(sand[:, : m + 1] > 0.6, hard, dark[:, : m + 1])
    dark[:, m + 1] = 0.5
    B, V = [], []
    N = 64
    for s0 in range(0, k - 1, N):
        q = slice(s0, min(k, s0 + N + 1))
        p = P[q]
        o = np.round([p[..., 0].mean(), p[..., 1].mean()])
        B.append([p.shape[0], int(o[0]), int(-o[1])])
        Q = np.stack([p[..., 0] - o[0], p[..., 2], -(p[..., 1] - o[1])], -1).reshape(-1, 3)
        M = np.stack([nm[q][..., 0], nm[q][..., 2], -nm[q][..., 1]], -1).reshape(-1, 3)
        V.append(
            np.column_stack([Q * 50, M * 127, np.stack([ao[q], sand[q], dark[q]], -1).reshape(-1, 3).clip(0, 1) * 255])
        )
    V = np.round(np.concatenate(V)).astype(int)
    assert np.abs(V[:, :3]).max() < 32768
    pack.write(
        f'muro{sfx}.bin',
        dict(rows=P.shape[1], blocks=B),
        [pack.diff(V[:, i], 2) for i in range(6)] + [pack.planes(V[:, i], 1) for i in range(6, 9)],
    )
    print(P.shape, 'points')


if __name__ == '__main__':
    build('', 1.6, 1.2)
    build('-m', 3, 2.4)
