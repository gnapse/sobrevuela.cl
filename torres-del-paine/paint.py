"""Colour of the massif at 4 m, the masks (water, ice, forest) and the heights where the granite starts and ends."""

import numpy as np
import solids
from scipy import ndimage as nd
from grid import *
from stack import BOX
from relief import A
from outlines import RETREAT, cells, shapes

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
    (2420, 4000, 3200, 700),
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


def masks():
    c = np.load(WORK / 's2c.npy')
    r, g, b, n = c
    wb = np.load(WORK / 'water10.npy')
    nd_ = (n - r) / (n + r + 1e-3)
    lum = (r + g + b) / 3
    wat = (wb & (n < 0.2)) | (
        ((g - n) / (g + n + 1e-3) > 0.25) & (lum < 0.3) & (n < 0.12) & (np.load(WORK / 's2lit.npy') > 0.2)
    )
    wat = nd.binary_opening(wat, iterations=1) | (shapes('water') & (lum < 0.35))
    z = np.load(WORK / 'mid10.npy')
    sl = np.hypot(*np.gradient(nd.gaussian_filter(z, 2), 10))
    wat &= (sl < 0.35) | wb
    y, x = np.ogrid[BOX[3] - 5 : BOX[1] : -10, BOX[0] + 5 : BOX[2] : 10]
    wat |= shapes('water') & (x > 2400) & (x < 4200) & (y > 3700) & (y < 4700)  # the lake Torres, half in the shade
    ice = np.clip((lum - 0.28) / 0.2, 0, 1) * np.clip((0.30 - nd_) / 0.1, 0, 1)
    gone = cells(RETREAT) & (n < 0.12) & (lum < 0.3)
    gone = nd.binary_closing(gone, iterations=3) & cells(RETREAT)
    wat |= nd.binary_closing(gone | wat, iterations=2) & cells(RETREAT)
    np.save(WORK / 'water.npy', wat)
    # the ice of the glaciers, which cracks: not the snow of the peaks
    s = nd.gaussian_filter(lum, 3)
    big = nd.zoom((s > 0.27) & (sl < 0.3) & ~wat, 0.25, order=0)
    big = nd.binary_opening(big, iterations=5)
    k, i = nd.label(big)
    big = np.append(False, nd.sum(big, k, np.arange(1, i + 1)) > 1200)[
        k
    ]  # 2 km²: the Grey and the ice field, whose outlines the map does not close
    big = nd.zoom(nd.binary_dilation(big, iterations=6), 4, order=0)[: s.shape[0], : s.shape[1]]
    gl = nd.gaussian_filter(((shapes('glacier') | big & (sl < 0.6)) & (s > 0.22) & ~wat).astype('f4'), 2)
    m = np.stack([nd.gaussian_filter(wat.astype('f4'), 0.5), ice, gl * (lum > 0.12)])
    return (np.clip(m, 0, 1) * 255).astype('u1')


def wall(x, y):
    """The wall between the lake Torres and the glacier."""
    return np.exp(-((((x[None] - 2420) / 230) ** 2 + ((y[:, None] - 4000) / 420) ** 2) ** 3))


def apron(x, y):
    """The slopes under the walls of the Cuernos."""
    return np.exp(-((((x[None] + 400) / 1500) ** 2 + ((y[:, None] + 2850) / 950) ** 2) ** 1.6))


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
    l = np.maximum(l, np.maximum(wall(x, y), apron(x, y)))
    return (np.clip(np.concatenate([o, l[None]]), 0, 1) * 255 + 0.5).astype('u1')


def calm(c, w, lit, r):
    """The colour of the lakes, in place: shade, ice and shallow edges take the colour of the sunny water around."""
    l = nd.uniform_filter(c.mean(0), 5)
    good = w & (lit > 0.3)
    k = lambda a: nd.zoom(a, 0.25, order=1)
    s = 500 / r / 4
    size = l.shape

    def local(m):
        g = nd.gaussian_filter(k(m.astype('f4')), s) + 1e-5
        o = [nd.gaussian_filter(k(np.where(m, v, 0).astype('f4')), s) / g for v in c]
        i = np.ix_(np.arange(size[0]) / 4, np.arange(size[1]) / 4)
        i = np.broadcast_arrays(*i)
        return np.stack([nd.map_coordinates(v, i, order=1, mode='nearest') for v in o]).astype('f4')

    a = local(good)
    good &= np.abs(l / np.maximum(a.mean(0), 0.01) - 1) < 0.3
    a = local(good)
    bad = w & ~good & (a.mean(0) > 0.01)
    bad = nd.gaussian_filter(nd.binary_dilation(bad, iterations=2).astype('f4'), 1) * w
    return c * (1 - bad) + a * bad


def warm(c, n, w):
    """In the shade the satellite sees only the blue of the sky: woods and rock take their colour back, in place."""
    l = c.mean(0)
    k = np.clip((c[2] / np.maximum(c[0], 1e-3) - 1.0) / 0.25, 0, 1) * np.clip((0.22 - l) / 0.06, 0, 1) * ~w
    k = nd.gaussian_filter(k.astype('f4'), 1)
    g = np.clip(((n - c[0]) / (n + c[0] + 0.02) - 0.3) / 0.25, 0, 1)
    t = np.array([1.08, 1.0, 0.92])[:, None, None] * (1 - g) + np.array([0.85, 1.4, 0.72])[:, None, None] * g
    return (c * (1 - k) + np.maximum(l, 0.035) * t * k).astype('f4')


def mid():
    """The colour around the massif, 10 m."""
    c = np.load(WORK / 's2c.npy')[:3].copy()
    ice = c.mean(0) > 0.27  # icebergs stay white
    wat = np.load(WORK / 'water.npy')
    old = c.copy()
    c = warm(c, np.load(WORK / 's2c.npy')[3], wat)
    c = calm(c, wat, np.load(WORK / 's2lit.npy'), 10)
    # the new water in front of the Grey glacier still had the colour of ice and mud
    m = nd.gaussian_filter((wat & cells(RETREAT)).astype('f4'), 1)
    y, x = int((BOX[3] + 1500) / 10), int((-13000 - BOX[0]) / 10)
    c = c * (1 - m) + np.median(c[:, y - 20 : y + 20, x - 20 : x + 20], (1, 2))[:, None, None] * m
    b = (ice & wat & cells(RETREAT)).astype('f4')
    return (c * (1 - b) + old * b).astype('f4')


def near():
    c = np.load(WORK / 's2c.npy')
    n = np.stack([up(c[i], 10, BOX[0], BOX[3], Q, A) for i in range(3)])
    # lakes in the shade of a wall take the colour of their sunny part
    w = up(np.load(WORK / 'water.npy').astype('f4'), 10, BOX[0], BOX[3], Q, A, 1) > 0.3
    lit = up(np.load(WORK / 's2lit.npy'), 10, BOX[0], BOX[3], Q, A, 1)
    n = warm(n, up(c[3], 10, BOX[0], BOX[3], Q, A, 1), w)
    n = calm(n, w, lit, Q)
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
    q = np.load(WORK / 's2c.npy')
    green = up((q[3] - q[0]) / (q[3] + q[0] + 0.02), 10, BOX[0], BOX[3], Q, A, 1)
    b = apron(x, y) * np.clip((0.55 - green) / 0.2, 0, 1)  # not the woods
    l = n.mean(0)
    d = 0.10 + 0.05 * np.clip(l / np.maximum(nd.gaussian_filter(l, 30), 0.02), 0.4, 1.6) / 1.6
    b = 0.85 * nd.gaussian_filter(b, 1.5)
    n = n * (1 - b) + d * np.array([1.08, 0.99, 0.93])[:, None, None] * b
    sl = np.hypot(*np.gradient(nd.gaussian_filter(z, 2), Q))
    # crumbs of snow on the walls, left by the mixing of dates
    l = n.mean(0)
    o = nd.grey_opening(l, 13)
    b = nd.gaussian_filter(((l - o > 0.1) & (sl > 0.8)).astype('f4'), 1)
    n = n * (1 - b + b * o / np.maximum(l, 1e-3))
    # the wall between the lake Torres and the glacier: granite with dark streaks of water, that run down it to the east
    b = nd.gaussian_filter(wall(x, y) * np.clip((sl - 0.55) / 0.3, 0, 1), 1.5) * ~w
    v = nd.gaussian_filter(np.random.default_rng(4).standard_normal(l.shape), (1.3, 14))
    v = np.clip(0.5 + 0.35 * v / v.std(), 0, 1)
    v = (0.05 + 0.15 * v) * np.array([1.05, 1.0, 0.95])[:, None, None]
    n = n * (1 - b) + v * b
    dark = np.maximum(np.clip((z - hi) / 30 + 0.5, 0, 1), np.clip((lo - z) / 60 + 0.5, 0, 1))
    p = (
        np.array([0.30, 0.272, 0.245])[:, None, None] * (1 - dark)
        + np.array([0.082, 0.073, 0.069])[:, None, None] * dark
    )
    sl = np.hypot(*np.gradient(nd.gaussian_filter(z, 5), Q))
    s = np.clip((n.mean(0) - 0.45) / 0.15, 0, 1) * np.clip((0.9 - sl) / 0.2, 0, 1)
    p = p * (1 - s) + np.array([0.74, 0.77, 0.80])[:, None, None] * s
    return (n * (1 - f) + p * f).astype('f4')


if __name__ == '__main__':
    m = masks()
    np.save(WORK / 'masks.npy', m)
    np.save(WORK / 'geo.npy', geo())
    np.save(WORK / 'near_c.npy', near())
    np.save(WORK / 'mid_c.npy', mid())
    np.save(
        WORK / 'nmasks.npy',
        np.stack([up(m[i].astype('f4'), 10, BOX[0], BOX[3], 6, A, 1) for i in range(3)]).astype('u1'),
    )
