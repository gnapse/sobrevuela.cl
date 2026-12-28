"""Trees: those of OpenStreetMap, and others where the images show dense green outside houses and streets. Those are not real trees one by one. Writes data/web/trees.bin."""

import numpy as np, shapely
from rasterio.features import rasterize
from scipy import ndimage as nd
from terrain import read, tab, sea, tr
from tracks import PADS, outline
from ground import masks
from grid import *
import pack

TILE = 1000
CLEAR = [(2211, 700, 23), (4211, 6151, 36)]  # x, y, radius: lawns of the flower clock and of the gull of Reñaca
if __name__ == '__main__':
    rg = np.random.default_rng(5)
    S = [np.load(RAW / f's2/{b}.npy').clip(1000) - 1000 for b in ('B04', 'B08')]
    n10 = (S[1] - S[0]) / (S[1] + S[0] + 1)
    N = 0.5 * nd.zoom(n10, 5, order=1) + 0.5 * np.load(WORK / 'ndvi.npy').astype('f4')
    L = np.load(WORK / 'c_bay.npy')[:3].mean(0) / 1e4
    D = np.load(WORK / 'roads.npy')[0] / 255 * 14 - 6
    free = ~nd.binary_dilation(masks(), iterations=1) & (D > 1) & ~sea(BAY, 2)
    for n in PADS.values():  # not on the pitches
        free &= ~rasterize(
            [(shapely.Polygon(outline(n).exterior), 1)], out_shape=free.shape, transform=tr(BAY, 2)
        ).astype(bool)
    for a, b, m in CLEAR:
        i, j = np.ogrid[: free.shape[0], : free.shape[1]]
        free &= np.hypot(BAY[0] + j * 2 - a, BAY[3] - i * 2 - b) > m
    # dark and green: trees and bushes, not lawn
    p = np.clip((N - 0.42) / 0.25, 0, 1) * np.clip((0.092 - L) / 0.035, 0, 1) * free
    # bushes on the steepest sides, where no house stands
    z = nd.zoom(np.load(WORK / 'z_bay.npy'), 4, order=1)
    gy, gx = np.gradient(nd.gaussian_filter(z, 2)[::2, ::2], 4)
    sl = np.repeat(np.repeat(np.hypot(gx, gy), 2, 0), 2, 1)
    steep = np.clip((sl - 0.42) / 0.35, 0, 1) * free * np.clip((N - 0.12) / 0.15, 0, 1)
    small = steep * 0.55 > p
    p = np.maximum(p, steep * 0.55)
    print('share of land', (p > 0.3).mean().round(3))
    # one try for every cell of 10 m
    h, w = p.shape[0] // 5, p.shape[1] // 5
    i, j = np.mgrid[0:h, 0:w].reshape(2, -1)
    y, x = (i + rg.random(len(i))) * 5, (j + rg.random(len(j))) * 5
    q = p[y.astype(int), x.astype(int)]
    # woods far from the houses: fewer and wider crowns
    away = nd.distance_transform_edt(~masks()[2::5, 2::5])[:h, :w].ravel() * 10 > 250
    k = rg.random(len(q)) < q * np.where(away, 0.24, 0.75)
    X, Y = BAY[0] + x[k] * 2, BAY[3] - y[k] * 2
    s = 4 + 7 * q[k] * rg.uniform(0.6, 1.25, k.sum())
    s = np.where(small[y.astype(int), x.astype(int)][k], rg.uniform(2.2, 4.5, k.sum()), s)
    s *= np.where(away[k], 1.55, 1)
    r, g = read(f"select class,ST_AsWKB(geom) from {tab('land')} where class='tree'")
    P = np.array([[a.x, a.y] for a in g if a.geom_type == 'Point'])
    P = P[(P[:, 0] > BAY[0]) & (P[:, 0] < BAY[2]) & (P[:, 1] > BAY[1]) & (P[:, 1] < BAY[3])]
    for a, b, m in CLEAR:
        P = P[np.hypot(P[:, 0] - a, P[:, 1] - b) > m]
    print('from the images', k.sum(), 'from OpenStreetMap', len(P))
    X, Y = np.r_[X, P[:, 0]], np.r_[Y, P[:, 1]]
    s = np.r_[s, rg.uniform(5, 8.5, len(P))]
    x, z = X, -Y
    T, O = [], []
    tx, tz = (x // TILE).astype(int), (z // TILE).astype(int)
    for a, b in sorted(set(zip(tx, tz))):
        m = np.where((tx == a) & (tz == b))[0]
        u, v = ((x[m] - a * TILE) * 4).astype(int), ((z[m] - b * TILE) * 4).astype(int)
        e = pack.morton(u // 8, v // 8).argsort()
        O.append(np.column_stack([u, v, np.round(s[m] * 20)])[e])
        T.append([len(m), int(a * TILE), int(b * TILE)])
    O = np.concatenate(O).astype(int)
    pack.write(
        'trees.bin', dict(tiles=T), [pack.diff(O[:, 0], 2), pack.diff(O[:, 1], 2), pack.planes(O[:, 2].clip(0, 255), 1)]
    )
    pack.manifest()
