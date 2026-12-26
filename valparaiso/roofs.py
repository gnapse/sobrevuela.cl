"""Colour of each roof: the middle value of the image inside the outline. Drone photos where there are, CBERS-4A elsewhere. roofs.py: how well the two agree."""

import numpy as np, shapely
from scipy import ndimage as nd
from rasterio.features import rasterize
from terrain import tr
from grid import *


def medians(G, A, box, r, shrink):
    """Per outline: colour of the middle of its brightness, and how many cells."""
    H, W = A.shape[1:]
    g = shapely.buffer(G, -shrink)
    k = np.where(~shapely.is_empty(g) & (shapely.area(g) > r * r))[0]
    b = shapely.bounds(g[k])
    k = k[(b[:, 2] > box[0]) & (b[:, 0] < box[2]) & (b[:, 3] > box[1]) & (b[:, 1] < box[3])]
    lab = rasterize(((g[i], i + 1) for i in k), out_shape=(H, W), transform=tr(box, r), dtype='i4')
    m = (lab > 0) & (A.sum(0) > 0)
    l, v = lab[m], A[:, m].astype('f4')
    o = np.lexsort((v.sum(0), l))
    l, v = l[o], v[:, o]
    u, s, c = np.unique(l, return_index=True, return_counts=True)
    # mean of the middle half
    cs = np.concatenate([np.zeros((3, 1)), np.cumsum(v, 1, dtype='f8')], 1)
    a, b = s + c // 4, s + np.maximum((c * 3 + 3) // 4, c // 4 + 1)
    out, n = np.zeros((len(G), 3), 'f4'), np.zeros(len(G), int)
    out[u - 1] = ((cs[:, b] - cs[:, a]) / (b - a)).T
    n[u - 1] = c
    return out, n


def drone(G, name):
    d = np.load(RAW / f'oam/{name}.npz')
    a, b = d['a'], d['box']
    lin = (a.astype('f4') / 255) ** 2.2
    box = (b[0], b[1], b[0] + a.shape[2] * 0.5, b[1] + a.shape[1] * 0.5)
    box = (b[0], b[3] - a.shape[1] * 0.5, b[0] + a.shape[2] * 0.5, b[3])
    return medians(G, lin, box, 0.5, 0.8)


def colours(G, both=False):
    A = np.load(WORK / 'c_bay.npy')[:3] / np.float32(10000)
    c, n = medians(G, A, BAY, 2, 0.8)
    sure = n >= 2
    # the colour of 8 m mixes roofs with trees and streets: a little more of it
    l = c.mean(1, keepdims=True)
    c = (l + (c - l) * 1.45).clip(0.02, 0.75)
    P = {}
    for k in ('puerto', 'playaancha'):
        p, m = drone(G, k)
        q = m > 40
        # the photos have their own light: same mean as the satellite
        g = np.median(c[q & sure] / p[q & sure].clip(0.02), 0) if (q & sure).any() else 1
        P[k] = (p * g, q & sure)
        print(k, q.sum(), 'roofs, gain', np.round(g, 2))
        if both:
            continue
        c[q] = (p * g)[q].clip(0.02, 0.75)
        sure |= q
    return (c, sure, P) if both else (c * 1.1, sure)


if __name__ == '__main__':
    from terrain import read, tab

    _, G = read(f"select ST_AsWKB(geom) from {tab('b')}")
    G = shapely.make_valid(G)
    c, s, P = colours(G, True)
    for k, (p, q) in P.items():
        a, b = c[q], p[q]
        rg = lambda v: v[:, 0] / v.sum(1)
        print(
            k,
            q.sum(),
            'brightness corr',
            np.corrcoef(np.log(a.mean(1).clip(0.02)), np.log(b.mean(1).clip(0.02)))[0, 1].round(2),
            'redness corr',
            np.corrcoef(rg(a), rg(b))[0, 1].round(2),
        )
