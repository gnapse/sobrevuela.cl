"""Colour of the massif at 4 m, the masks (water, ice, forest) and the heights where the granite starts and ends."""

import json, numpy as np
import solids
from PIL import Image, ImageDraw
from scipy import ndimage as nd
from grid import *
from stack import BOX
from relief import A

Q = 4
# x, y, upper and lower contact of the granite, in metres above the sea. Above and below it the rock is dark. Read by eye in photos from the ground and from the ISS
CONTACT = [
    (-420, -1950, 1850, 1330),
    (-700, -2300, 1850, 1380),
    (300, -1950, 1800, 1300),
    (-1060, -1500, 1880, 1300),
    (-1065, -411, 2050, 1000),
    (-1296, 166, 2100, 1000),
    (-1400, 907, 2200, 1000),
    (-924, 3270, 2420, 1100),
    (-1273, 4364, 2500, 1100),
    (1300, 3800, 3200, 1000),
    (1000, 3130, 3200, 1000),
    (1819, 4872, 2200, 1000),
    (2700, 4700, 1700, 900),
    (2958, 1259, 2150, 1100),
    (2700, 0, 2000, 950),
    (3300, -1500, 1500, 800),
    (-5732, -1024, 900, 650),
    (-6332, -1566, 900, 650),
    (-7300, 200, 900, 650),
    (-7050, -3900, 900, 650),
    (-5000, -950, 900, 650),
    (-2872, 4407, 2100, 1200),
    (-5400, 3600, 1900, 1100),
    (-8300, 2400, 1700, 900),
]


def up(a, r, x0, y1, q, box, order=3):
    x = np.arange(box[0] + q / 2, box[2], q)
    y = np.arange(box[3] - q / 2, box[1], -q)
    i = np.meshgrid((y1 - y) / r - 0.5, (x - x0) / r - 0.5, indexing='ij')
    return nd.map_coordinates(a, i, order=order, mode='nearest').astype('f4')


def lakes():
    """Lakes of the map, on the 10 m grid."""
    im = Image.new('1', ((BOX[2] - BOX[0]) // 10, (BOX[3] - BOX[1]) // 10))
    d = ImageDraw.Draw(im)
    E = [e for e in json.load(open(RAW / 'osm.json'))['elements'] if e.get('tags', {}).get('natural') == 'water']
    for hole in (0, 1):
        for e in E:
            for g in (
                [e['geometry']]
                if 'geometry' in e and not hole
                else [
                    m['geometry']
                    for m in e.get('members', [])
                    if (m.get('role') == 'inner') == bool(hole) and 'geometry' in m
                ]
            ):
                x, y = utm([p['lon'] for p in g], [p['lat'] for p in g])
                if len(g) > 3 and g[0] == g[-1]:
                    d.polygon(list(zip((x - BOX[0]) / 10, (BOX[3] - y) / 10)), fill=1 - hole)
    return np.array(im)


def masks():
    c = np.load(WORK / 's2c.npy')
    r, g, b, n = c
    wb = np.load(WORK / 'water10.npy')
    nd_ = (n - r) / (n + r + 1e-3)
    lum = (r + g + b) / 3
    wat = (wb & (n < 0.2)) | (
        ((g - n) / (g + n + 1e-3) > 0.25) & (lum < 0.3) & (n < 0.12) & (np.load(WORK / 's2lit.npy') > 0.2)
    )
    wat = nd.binary_opening(wat, iterations=1) | (lakes() & (lum < 0.35))
    z = np.load(WORK / 'mid10.npy')
    sl = np.hypot(*np.gradient(nd.gaussian_filter(z, 2), 10))
    wat &= (sl < 0.35) | wb
    np.save(WORK / 'water.npy', wat)
    ice = np.clip((lum - 0.28) / 0.2, 0, 1) * np.clip((0.30 - nd_) / 0.1, 0, 1)
    wood = np.clip((nd_ - 0.45) / 0.2, 0, 1) * np.clip((0.09 - r) / 0.04, 0, 1)
    m = np.stack([nd.gaussian_filter(wat.astype('f4'), 0.5), ice, wood])
    return (np.clip(m, 0, 1) * 255).astype('u1')


def geo():
    P = np.array(CONTACT, 'f4')
    x = np.arange(A[0] + 20, A[2], 40)
    y = np.arange(A[3] - 20, A[1], -40)
    X, Y = np.meshgrid(x, y)
    w = 1 / ((X[..., None] - P[:, 0]) ** 2 + (Y[..., None] - P[:, 1]) ** 2 + 300**2) ** 1.5
    w /= w.sum(-1, keepdims=True)
    o = np.stack([(w * P[:, 2]).sum(-1), (w * P[:, 3]).sum(-1)]) / 3200
    lit = nd.gaussian_filter(np.clip(np.load(WORK / 's2lit.npy') / 0.3, 0, 1), 1)
    l = up(lit, 10, BOX[0], BOX[3], 40, A, 1)[: len(y), : len(x)]
    f = solids.footprint(A, 6)[np.ix_(((A[3] - y) / 6).astype(int), ((x - A[0]) / 6).astype(int))]
    l = l * (1 - nd.gaussian_filter(nd.binary_dilation(f).astype('f4'), 0.7))
    return (np.clip(np.concatenate([o, l[None]]), 0, 1) * 255 + 0.5).astype('u1')


def near():
    c = np.load(WORK / 's2c.npy')
    n = np.stack([up(c[i], 10, BOX[0], BOX[3], Q, A) for i in range(3)])
    # lakes in the shade of a wall take the colour of their sunny part
    w = up(np.load(WORK / 'water.npy').astype('f4'), 10, BOX[0], BOX[3], Q, A, 1) > 0.3
    lit = up(np.load(WORK / 's2lit.npy'), 10, BOX[0], BOX[3], Q, A, 1)
    k = nd.label(w)[0]
    for i, o in enumerate(nd.find_objects(k), 1):
        m = k[o] == i
        v = n[(slice(None), *o)]
        l = nd.uniform_filter(v.mean(0), 9)
        good = m & (lit[o] > 0.3)
        if good.sum() > 60:
            med = np.median(v[:, good], 1)
            bad = nd.gaussian_filter((m & (l < med.mean() * 0.75)).astype('f4'), 2)
            v[:] = v * (1 - bad) + med[:, None, None] * bad
    # shade that the map of the open model takes for water
    l = n.mean(0)
    b = nd.gaussian_filter(
        (
            ~nd.binary_dilation(w, iterations=2)
            & (l < 0.03)
            & (up(np.load(WORK / 's2c.npy')[3], 10, BOX[0], BOX[3], Q, A, 1) < 0.08)
        ).astype('f4'),
        1.5,
    )
    n = n * (1 - b) + np.array([0.13, 0.12, 0.11])[:, None, None] * b
    # on the modelled peaks the satellite colour does not fit the walls: granite, dark rock above and below, and its snow
    z = up(np.load(WORK / 'near.npy'), 6, A[0], A[3], Q, A, 1)
    f = nd.gaussian_filter(
        up(nd.binary_dilation(solids.footprint(A, 6), iterations=4).astype('f4'), 6, A[0], A[3], Q, A, 1), 4
    )
    g = np.load(WORK / 'geo.npy')[:2] / 255 * 3200
    hi, lo = (up(q.astype('f4'), 40, A[0], A[3], Q, A, 1) for q in g)
    # the slopes under the walls of the Cuernos never get direct sun at the hour of the satellite, and come out too pale
    x, y = np.arange(A[0] + Q / 2, A[2], Q), np.arange(A[3] - Q / 2, A[1], -Q)
    b = np.exp(-((((x[None] + 380) / 1000) ** 2 + ((y[:, None] + 2850) / 850) ** 2) ** 2))
    b = b * np.clip(1 - (n[1] / np.maximum(n[0], 1e-3) - 1.02) / 0.12, 0, 1)  # not the woods
    l = n.mean(0)
    d = 0.06 + 0.12 * np.clip(l / np.maximum(nd.gaussian_filter(l, 30), 0.02), 0.4, 1.6) / 1.6
    b = 0.85 * nd.gaussian_filter(b, 1.5)
    n = n * (1 - b) + d * np.array([1.08, 0.99, 0.93])[:, None, None] * b
    dark = np.maximum(np.clip((z - hi) / 30 + 0.5, 0, 1), np.clip((lo - z) / 60 + 0.5, 0, 1))
    p = (
        np.array([0.30, 0.272, 0.245])[:, None, None] * (1 - dark)
        + np.array([0.082, 0.073, 0.069])[:, None, None] * dark
    )
    sl = np.hypot(*np.gradient(nd.gaussian_filter(z, 2), Q))
    s = np.clip((n.mean(0) - 0.45) / 0.15, 0, 1) * np.clip((1.0 - sl) / 0.3, 0, 1)
    p = p * (1 - s) + np.array([0.74, 0.77, 0.80])[:, None, None] * s
    return (n * (1 - f) + p * f).astype('f4')


if __name__ == '__main__':
    m = masks()
    np.save(WORK / 'masks.npy', m)
    np.save(WORK / 'geo.npy', geo())
    np.save(WORK / 'near_c.npy', near())
    np.save(
        WORK / 'nmasks.npy',
        np.stack([up(m[i].astype('f4'), 10, BOX[0], BOX[3], 6, A, 1) for i in range(3)]).astype('u1'),
    )
