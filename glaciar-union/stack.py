"""Ground colour without the light of the day: each satellite image divided by the light that falls on the relief, then the days joined.

stack.py [near] [mid]: only those."""

import json, sys, warnings, numpy as np
from scipy import ndimage as nd
from grid import *

DAYS = json.loads((HERE / 'days.json').read_text())


def fit(z, box0, r0, box, r):
    """Heights over box0 with cells of r0, onto cells of r over box."""
    m = nd.gaussian_filter(z, r / r0 * 0.4) if r > r0 * 1.2 else z
    y = np.arange(round((box[3] - box[1]) / r)) * r + r / 2 + box0[3] - box[3]
    x = np.arange(round((box[2] - box[0]) / r)) * r + r / 2 + box[0] - box0[0]
    return nd.map_coordinates(m, np.meshgrid(y / r0 - 0.5, x / r0 - 0.5, indexing='ij'), order=1, mode='nearest')


def grow(b, m):
    return b[0] - m, b[1] - m, b[2] + m, b[3] + m


def normals(z, r):
    b, a = np.gradient(z, r)
    k = 1 / np.sqrt(a * a + b * b + 1)
    return -a * k, b * k, k  # east, north, up


def shadow(z, r, az, el, reach=9000):
    """How many metres each point lies below the line of the sun that touches the hills in front of it."""
    s, c, t = np.sin(np.radians(az)), np.cos(np.radians(az)), np.tan(np.radians(el))
    top = np.full_like(z, -1e9)
    d = r
    while d < reach:
        i, j = round(-c * d / r), round(s * d / r)
        h, w = z.shape
        a = z[max(0, i) : h + min(0, i), max(0, j) : w + min(0, j)] - np.hypot(i, j) * r * t
        o = top[max(0, -i) : h + min(0, -i), max(0, -j) : w + min(0, -j)]
        np.maximum(o, a, out=o)
        d += max(r, d * 0.02)
    return top - z


def smooth(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def light(z, r, az, el):
    """Sun on the ground, 1 on flat ground, and how much of the point is out of the shadows."""
    x, y, u = normals(z, r)
    e, a = np.radians(el), np.radians(az)
    c = np.clip(x * np.sin(a) * np.cos(e) + y * np.cos(a) * np.cos(e) + u * np.sin(e), 0, 1) / np.sin(e)
    return c, 1 - smooth(-r * 0.15, r * 0.35, shadow(z, r, az, el))


def join(k, box, r, z):
    """The images are already corrected for the slope, but not well: snow in the shade comes out blue. So the light is not worked out but measured: how bright snow is for each angle of the sun."""
    A, G = [], []
    E = np.linspace(0, 2.6, 27)
    for d in DAYS:
        q = np.load(RAW / f's2_{d["day"]}_{k}.npy')[:3].astype('f4') / 1e4
        c, v = light(z, r, d['az'], d['sun'])
        base = np.array([np.median(b[(np.abs(c - 1) < 0.06) & (v > 0.99) & (q[0] > 0.8)]) for b in q])
        e = c * v
        n = np.clip((e / E[1]).astype(int), 0, len(E) - 1)
        clean = (v < 0.02) | (v > 0.98)
        curve = []
        for i in range(len(E)):
            m = clean & (n == i)
            curve.append(np.percentile(q[:, m][:, :200000], 80, axis=1) / base if m.sum() > 300 else curve[-1])
        curve = nd.gaussian_filter1d(np.array(curve), 0.7, axis=0)
        curve[12:] = np.maximum(curve[12:], 1.04)  # the steep sides in the sun are nearly all rock
        print(k, d['day'], 'snow', base.round(2), 'light', curve[[0, 5, 16]].round(2).tolist(), flush=True)
        a = np.stack([b / np.interp(e, E + E[1] / 2, g) for b, g in zip(q, curve.T)])
        a *= (np.array([0.93, 0.945, 0.955]) / base)[:, None, None]
        w = (0.05 + np.clip(e, 0, 1)) * np.where(np.abs(v - 0.5) < 0.49, 0.05, 1)
        A.append((a.astype('f2'), w.astype('f2')))
        G.append(np.where(w > 0.2, a[2], np.nan).astype('f2'))
    # Thin clouds and their shadows: days that differ from the rest at a point count less there
    m = np.zeros(z.shape, 'f4')
    for i in range(0, len(z), 100):
        with warnings.catch_warnings():
            warnings.simplefilter('ignore')
            m[i : i + 100] = np.nanmedian(np.stack([g[i : i + 100] for g in G]).astype('f4'), 0)
    T, W = 0, 0
    for (a, w), g in zip(A, G):
        w = w * np.where(np.isnan(g) | np.isnan(m), 1, 0.01 + np.exp(-(((g - m) / 0.035) ** 2)))
        T, W = T + a * w, W + w
    return np.clip(T / W, 0.01, 1.0)


if __name__ == '__main__':
    WORK.mkdir(exist_ok=True)
    todo = sys.argv[1:] or ('near', 'mid')
    if 'near' in todo:
        z = fit(np.load(RAW / 'near_z.npy'), grow(NEAR, 30), 3, NEAR, 10)
        np.save(WORK / 'near_c.npy', join('near', NEAR, 10, z))
    if 'mid' in todo:
        z = fit(np.load(RAW / 'mid_z.npy'), grow(MID, 100), 10, MID, 20)
        np.save(WORK / 'mid_c.npy', join('mid', MID, 20, z))
