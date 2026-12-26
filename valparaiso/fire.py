"""The fire of 2 February 2024. fire.py: finds the burnt ground with Sentinel-2 of 18 January and 12 February 2024, and writes data/work/burnt.npy, 10 m over BAY.

gone() says which houses no longer stand in the image of November 2025. The outlines and the heights are older than the fire."""

import numpy as np, shapely
from concurrent.futures import ThreadPoolExecutor
from rasterio.features import rasterize
from scipy import ndimage as nd
from grid import *

S = 'https://e84-earth-search-sentinel-data.s3.us-west-2.amazonaws.com/sentinel-2-c1-l2a/19/H/BD/2024/%s/%s.tif'
DAYS = {'0118': '1/S2B_T19HBD_20240118T144527_L2A', '0212': '2/S2A_T19HBD_20240212T144410_L2A'}


def fetch():
    from fetch import warp, save

    J = [(f's2/fire_{d}_{b}.npy', S % (n, b)) for d, n in DAYS.items() for b in ('B04', 'B08', 'B12')]
    with ThreadPoolExecutor(6) as e:
        list(e.map(lambda j: save(j[0], lambda: warp(j[1], BAY, 10)), J))


def burnt():
    R = lambda d, b: np.load(RAW / f's2/fire_{d}_{b}.npy').clip(1000) - 1000
    nbr = {d: (R(d, 'B08') - R(d, 'B12')) / (R(d, 'B08') + R(d, 'B12') + 1) for d in DAYS}
    d = nd.median_filter(nbr['0118'] - nbr['0212'], 3)
    seed = nd.gaussian_filter(d, 3) > 0.20
    m = nd.binary_closing(seed, iterations=12)
    l, n = nd.label(m)
    a = np.bincount(l.ravel())
    k = a > 3000  # 30 ha
    k[0] = False
    return k[l], d


def dimmed():
    """Streets that lost their light in the fire: ashes are darker than roofs. Mean change of red and near infrared, natural logarithm."""
    R = lambda d: sum(np.load(RAW / f's2/fire_{d}_{b}.npy').clip(1000) - 1000.0 for b in ('B04', 'B08'))
    r = np.log((R('0212') + 50) / (R('0118') + 50))
    return nd.gaussian_filter(r.clip(-1, 1), 1.5)


def gone(G):
    """True for the outlines of the burnt streets where the image of November 2025 shows the same bare earth inside and around. Most of the lots have a roof again.

    Only for streets that got much darker: there every roof of 2025 is new, and new sheets of zinc are bright. Elsewhere this rule is no good, because old roofs also look like earth."""
    c = shapely.centroid(G)
    x, y = shapely.get_x(c), shapely.get_y(c)
    i, j = ((BAY[3] - y) / 10).astype(int), ((x - BAY[0]) / 10).astype(int)
    m, _ = burnt()
    near = nd.distance_transform_edt(~m) < 25
    ok = (i >= 0) & (j >= 0) & (i < m.shape[0]) & (j < m.shape[1]) & (x > 5500) & (y < 6000)
    k = np.where(ok)[0]
    k = k[near[i[k], j[k]] & (dimmed()[i[k], j[k]] < -0.22)]
    out = np.zeros(len(G), bool)
    out[k] = bare(G[k])
    return out


def bare(G):
    from roofs import medians

    A = np.load(WORK / 'c_bay.npy', mmap_mode='r')[:3] / np.float32(1e4)
    a, n = medians(G, A, BAY, 2, 0.4)
    b, _ = medians(shapely.difference(shapely.buffer(G, 7), shapely.buffer(G, 2)), A, BAY, 2, 0)
    L, M = a.mean(1), b.mean(1)
    brown = lambda v: (v[:, 0] - v[:, 2]) / (v[:, 0] + v[:, 2] + 1e-6)
    return (
        (n > 1)
        & (np.abs(np.log((L + 1e-3) / (M + 1e-3))) < 0.16)
        & (brown(a) > 0.17)
        & (np.abs(brown(a) - brown(b)) < 0.07)
        & (L < 0.24)
    )


if __name__ == '__main__':
    fetch()
    m, d = burnt()
    np.save(WORK / 'burnt.npy', m)
    print('burnt', round(m.sum() / 1e4, 1), 'km2')
