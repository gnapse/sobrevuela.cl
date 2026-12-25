"""Heights of summits from photos taken on the ground: known points fix each camera, the summits seen from several places come out."""

import numpy as np
from scipy.optimize import least_squares

K = dict(
    sho=(-4946, -950, 1994),
    ca1=(-6072, 4007, 2115),
    ca2=(-5508, 3797, 2103),
    izq=(-10283, 116, 1903),
    pir=(-1541, 3210, 2405),
    cn=(-1086, -1530, 2062),
    cp=(-394, -1795, 2235),
)
C = {  # x,y prior, sigma, z eye, width, height, horizon row, points
    'p1': (
        (786, -13424),
        300,
        37,
        960,
        720,
        405,
        dict(sho=(768, 174), ca1=(890, 225), ca2=(944, 224), bar=(346, 98), cen=(425, 111), pri=(614, 90)),
    ),
    'p3': ((-3800, -11900), 900, 37, 960, 640, 606, dict(sho=(757, 237), bar=(286, 26), pri=(511, 88))),
    'p7': (
        (-9117, -15031),
        500,
        70,
        960,
        827,
        520,
        dict(izq=(205, 350), pir=(757, 357), cn=(905, 345), bar=(485, 260), cen=(418, 265)),
    ),
    'p22': ((406, -9596), 150, 62, 960, 640, None, dict(bar=(251, 81), cen=(440, 121))),
}
U = dict(bar=(-7052, -3891, 2400), cen=(-7432, -2718, 2600), pri=(-6332, -1566, 2780))
G = dict(p1=(328, 8, 1650), p3=(348, 10, 2000), p7=(11, 5, 1250), p22=(316, 12, 2100))


def proj(c, z, q, P):
    x, y, yaw, pit, f, rol = c
    d = np.array(P) - [x, y, z]
    r = np.hypot(d[0], d[1])
    d = d.copy()
    d[2] -= r * r / 2 / 6371000 * 0.87
    a, b, g = np.radians([yaw, pit, rol])
    F = np.array([np.sin(a) * np.cos(b), np.cos(a) * np.cos(b), np.sin(b)])
    R = np.array([np.cos(a), -np.sin(a), 0])
    V = np.cross(R, F)
    u, v, w = d @ R, d @ V, d @ F
    u, v = u / w * f, -v / w * f
    return np.array([q[0] / 2 + u * np.cos(g) - v * np.sin(g), q[1] / 2 + u * np.sin(g) + v * np.cos(g)])


def hor(c, q):  # row of the horizon at the middle
    return q[1] / 2 + np.tan(np.radians(c[3])) * c[4]


names = [k for k in C]
pts = list(U)


def un(p):
    return {n: p[i * 6 : i * 6 + 6] for i, n in enumerate(names)}, {
        n: p[len(names) * 6 + i * 3 :][:3] for i, n in enumerate(pts)
    }


def res(p, show=False, skip=()):
    c, u = un(p)
    o = []
    for n, (xy, s, z, w, h, hz, q) in C.items():
        k = c[n]
        o += [(k[0] - xy[0]) / s, (k[1] - xy[1]) / s, k[5] / 0.7]
        if hz:
            o.append((hor(k, (w, h)) - hz) / 3)
        for m, t in q.items():
            if (n, m) in skip:
                continue
            e = proj(k, z, (w, h), u[m] if m in u else K[m]) - t
            sg = 5 if m in u else (6 if m in ('sho',) else 9)
            o += list(e / sg)
            if show:
                print(n, m, np.round(e, 1))
    return np.array(o)


p0 = np.concatenate([[*C[n][0], *G[n], 0] for n in names] + [U[n] for n in pts]).astype(float)
if __name__ == '__main__':
    sc = np.concatenate([[100, 100, 1, 1, 100, 1]] * len(names) + [[100, 100, 100]] * len(pts))
    r = least_squares(res, p0, x_scale=sc, loss='soft_l1')
    res(r.x, True)
    c, u = un(r.x)
    J = r.jac
    cov = np.linalg.pinv(J.T @ J)
    sd = np.sqrt(np.diag(cov))[len(names) * 6 :].reshape(-1, 3)
    for n in names:
        print(n, np.round(c[n], 1))
    for n, s in zip(pts, sd):
        print(n, np.round(u[n]), '+-', np.round(s))
    np.save('/tmp/ground.npy', r.x)
