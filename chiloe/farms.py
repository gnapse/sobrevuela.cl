"""The farms of the sea, where the image of 3 December 2026 shows them: rafts of cages for salmon, and lines of floats with mussels. Writes data/web/farms.json. land.py goes first.

A raft is a bright rectangle; its cages are about 40 m wide. A line of mussels is thinner than a dot of 10 m and about 100 m long, and it always has others beside it, parallel: that tells it from the foam and the shine of the water."""

import json, numpy as np, shapely
from concurrent.futures import ThreadPoolExecutor
from scipy import ndimage as nd
from scipy.spatial import cKDTree
from land import WORK, WEB, H10, L10, MID, band


# Seen one by one in the image: these are piers, boats, wakes and foam
NOT = [
    [15570, 13710],
    [9361, 10867],
    [9236, 10840],
    [28205, 7965],
    [20615, 7805],
    [23724, 4636],
    [22567, 1149],
    [13827, 874],
    [8675, -516],
    [-2752, -4982],
    [23935, -9432],
    [570, -10730],
    [26918, -10972],
    [30670, -11165],
    [35272, -14175],
    [-565, -15235],
    [28366, -15709],
    [357, -16116],
    [329, -16507],
]


def place(x, y):
    return MID[0] + (x + 0.5) * 10, MID[3] - (y + 0.5) * 10


def rafts(g, off):
    d = g - nd.median_filter(g, 15)
    lab, _ = nd.label((d > 0.014) & (off > 5), np.ones((3, 3)))
    out = []
    for i, s in enumerate(nd.find_objects(lab)):
        m = lab[s] == i + 1
        if m.sum() < 14 or np.percentile(d[s][m], 80) < 0.032:
            continue
        y, x = np.nonzero(m)
        r = (
            shapely.MultiPoint(np.column_stack(place(x + s[1].start, y + s[0].start)))
            .buffer(4)
            .minimum_rotated_rectangle
        )
        p = np.array(r.exterior.coords)
        e = np.diff(p, axis=0)[:2]
        l = np.hypot(*e.T)
        k = l.argmax()
        if l.min() < 36 or l.min() > 130 or m.sum() * 100 / l.prod() < 0.38:
            continue
        a = np.arctan2(e[k][1], e[k][0]) % np.pi
        c = p[:4].mean(0)
        if min(np.hypot(c[0] - x, c[1] - y) for x, y in NOT) < 30:
            continue
        # Rows of cages: the big ones are about 45 m wide, one or two in a row; the small ones 25 m
        L, w = l.max(), l.min()
        n = 2 if w > 95 else 1 if L > 270 and w > 62 and w < 76 and abs(w - 64) > 0.6 else max(2, round(w / 25))
        out.append([round(float(v), 3) for v in (c[0], c[1], L, w, a)] + [n])
    return out


def lines(g, off, water, r):
    """Only the clear blocks, in calm water: many short lines side by side, all in one direction."""
    f = np.where(water, g, 0)
    n = nd.uniform_filter(water.astype('f4'), 7).clip(0.1)
    base = nd.uniform_filter(f, 7) / n
    f = np.where(off > 3, (f - base).clip(-0.006, 0.012), 0).astype('f4')
    A = np.arange(24) * np.pi / 24

    # How much a short line stands out from what is beside it, in 24 directions, and how strong each direction is around
    def turn(a):
        c, s = np.cos(a), np.sin(a)
        y, x = np.mgrid[-5:6, -5:6]
        u, v = x * c - y * s, x * s + y * c
        m = (abs(u) < 4.2) & (abs(v) < 2.3)
        k = m * np.exp(-((v / 0.7) ** 2))
        k = k - m * k.sum() / m.sum()
        q = nd.convolve(f, (k / abs(k).sum()).astype('f4'))
        return q, nd.uniform_filter(q.clip(0) ** 2, 13)

    best = top = tot = None
    with ThreadPoolExecutor(6) as e:
        for i, (q, w) in enumerate(e.map(turn, A)):
            if best is None:
                best, arg, top, dir_, tot = (
                    q.copy(),
                    np.zeros(q.shape, 'i1'),
                    w.copy(),
                    np.zeros(q.shape, 'i1'),
                    w.copy(),
                )
                continue
            m = q > best
            best[m], arg[m] = q[m], i
            m = w > top
            top[m], dir_[m] = w[m], i
            tot += w
    one = top * 24 / tot.clip(1e-12)
    # Foam and shine are wide stains too; the water around a farm is even
    soft = nd.gaussian_filter(np.where(water, g, 0), 2.2) / nd.gaussian_filter(water.astype('f4'), 2.2).clip(0.1)
    slow = soft - nd.uniform_filter(soft, 21)
    rough = np.sqrt(nd.uniform_filter(np.where(off > 3, slow, 0) ** 2, 21).clip(0))
    M = (one > 3.3) & (top > 0.00035**2) & (rough < 0.0011) & (off > 14) & (off < 260)
    H = np.zeros(M.shape, bool)
    for x, y, L, *_ in r:
        i, j, k = int((MID[3] - y) / 10), int((x - MID[0]) / 10), int(L / 20 + 12)
        H[max(0, i - k) : i + k, max(0, j - k) : j + k] = True
    M = nd.binary_closing(M & ~H, iterations=2)
    lab, k = nd.label(M)
    size = np.bincount(lab.ravel())
    M &= (size >= 150)[lab]
    t, u = A[dir_], abs(dir_.astype('i2') - arg)
    y, x = np.nonzero(M & (best > 0.0004) & (np.minimum(u, 24 - u) <= 2))
    a, b = t[y, x], best[y, x]
    q = lambda s: nd.map_coordinates(best, [y + s * np.cos(a), x + s * np.sin(a)], order=1)
    k = (b >= q(1)) & (b >= q(-1))
    R = np.zeros(M.shape, bool)
    R[y[k], x[k]] = True
    lab, n = nd.label(R, np.ones((3, 3)))
    out = []
    for i, s in enumerate(nd.find_objects(lab)):
        y, x = np.nonzero(lab[s] == i + 1)
        if len(x) < 5:
            continue
        y, x = y + s[0].start, x + s[1].start
        c = np.array([x.mean(), y.mean()])
        P = np.column_stack([x, y]) - c
        w, v = np.linalg.eigh(P.T @ P / len(x))
        L = np.ptp(P @ v[:, 1]) + 1
        if w[0] > 0.8 or L > 30:
            continue
        out.append((*place(*c), L * 10, np.arctan2(-v[1, 1], v[0, 1]) % np.pi))
    # A farm has many lines: the few that are alone are foam
    o = np.array(out)
    t = cKDTree(o[:, :2]).query_ball_point(o[:, :2], 260)
    m = [sum(abs((o[j, 3] - o[i, 3] + np.pi / 2) % np.pi - np.pi / 2) < 0.2 for j in k) > 6 for i, k in enumerate(t)]
    print('lines', len(o), 'in farms', sum(m))
    return o[m]


if __name__ == '__main__':
    g = np.mean([band(b) for b in ('B04', 'B03', 'B02')], 0)
    s = np.load(WORK / 'sea.npy').reshape(H10, 2, L10, 2).min((1, 3)) > 0
    off = nd.distance_transform_edt(s)
    r = rafts(g, off)
    print('rafts', len(r))
    l = lines(g, off, s, r)
    np.save(WORK / 'lines.npy', l)
    json.dump(
        dict(
            rafts=r, lines=[[round(float(x)), round(float(y)), round(float(L)), round(float(a), 2)] for x, y, L, a in l]
        ),
        open(WEB / 'farms.json', 'w'),
        separators=(',', ':'),
    )
    print((WEB / 'farms.json').stat().st_size)
