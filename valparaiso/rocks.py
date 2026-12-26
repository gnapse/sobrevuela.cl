"""Rocks along the shore where there is neither beach nor port. Where the shore is rocky is known; the rocks one by one are invented. Writes data/web/rocks.bin."""

import numpy as np
from scipy import ndimage as nd
from rasterio.features import rasterize
from terrain import read, tab, tr
from grid import *
import pack

TILE = 1000


def centres(d):
    return BAY[0] + (np.arange(d.shape[1]) + 0.5) * 2, -BAY[3] + (np.arange(d.shape[0]) + 0.5) * 2


def open_shore(d):
    """Where the shore is neither beach nor port, on the 2 m grid."""
    cut = lambda k, w, b=0: rasterize(
        [(x.buffer(b), 1) for x in read(f"select ST_AsWKB(geom) from {tab(k)} where {w}")[1]],
        out_shape=d.shape,
        transform=tr(BAY, 2),
        dtype='u1',
    ).astype(bool)
    soft = cut('land', "class in ('beach','sand')", 14)
    built = cut('infra', "class in ('pier','breakwater','quay','dock')", 12)
    x, z = centres(d)
    port = (x[None] > -3900) & (x[None] < -900) & (z[:, None] > -640) & (z[:, None] < 1700)
    return ~soft & ~built & ~port


if __name__ == '__main__':
    rg = np.random.default_rng(8)
    d = np.load(WORK / 'coast.npy')
    # patches of many rocks and of few
    n = nd.gaussian_filter(rg.normal(size=(d.shape[0] // 8, d.shape[1] // 8)), 1.5)
    n = nd.zoom(n / n.std(), 8, order=1)
    n = np.pad(n, [(0, a - b) for a, b in zip(d.shape, n.shape)], mode='edge')
    p = np.where(d > 0, np.clip((9 - d) / 8, 0, 1) * 0.9, np.clip((d + 26) / 26, 0, 1) * np.clip(0.55 + n * 0.5, 0, 1))
    p = p * open_shore(d)
    i, j = np.where(rg.random(p.shape) < p * 0.11)
    s = 1.1 + 4.6 * rg.beta(1.2, 5, len(i)) * np.where(d[i, j] < 0, np.clip(1.25 + d[i, j] / 40, 0.5, 1), 1.1)
    x, z = centres(d)
    X, Z_ = x[j] + rg.uniform(-1, 1, len(i)), z[i] + rg.uniform(-1, 1, len(i))
    T, O = [], []
    tx, tz = (X // TILE).astype(int), (Z_ // TILE).astype(int)
    for a, b in sorted(set(zip(tx, tz))):
        m = np.where((tx == a) & (tz == b))[0]
        u, v = ((X[m] - a * TILE) * 4).astype(int), ((Z_[m] - b * TILE) * 4).astype(int)
        e = pack.morton(u // 8, v // 8).argsort()
        O.append(np.column_stack([u, v, np.round(s[m] * 20)])[e])
        T.append([len(m), int(a * TILE), int(b * TILE)])
    O = np.concatenate(O).astype(int)
    print(len(O), 'rocks, sizes', np.percentile(s, [5, 50, 95]).round(1))
    pack.write(
        'rocks.bin', dict(tiles=T), [pack.diff(O[:, 0], 2), pack.diff(O[:, 1], 2), pack.planes(O[:, 2].clip(0, 255), 1)]
    )
