"""Ground colour: about a dozen summer dates of Sentinel-2, aligned and averaged on a 5 m grid. Clouds, cloud shadows and the shadows of the mountains are left out where another date shows the spot in the sun."""

import json, os, numpy as np

os.environ.update(GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR', GDAL_HTTP_MAX_RETRY='4', GDAL_HTTP_TIMEOUT='40')
import rasterio
from rasterio.windows import from_bounds
from concurrent.futures import ThreadPoolExecutor
from grid import *
from scipy import ndimage as nd
from rasterio.warp import Resampling
from heights import dem
from shadows import sun

BOX = (-32000, -31000, 32000, 21000)
DAYS = (
    '2026-12-02',
    '2026-01-21',
    '2021-12-18',
    '2021-03-03',
    '2021-02-26',
    '2021-02-06',
    '2020-02-07',
    '2021-03-13',
    '2023-01-17',
    '2024-02-26',
    '2021-03-28',
    '2026-03-22S2B',
)


def get():
    (RAW / 's2').mkdir(exist_ok=True)
    J = []
    for f in json.load(open(RAW / 's2_items.json')):
        k = f['properties']['datetime'][:10] + f['id'][:3]
        if k.startswith(DAYS) and f['properties']['s2:nodata_pixel_percentage'] < 5:
            J += [(k, b, f['assets'][b]['href']) for b in ('red', 'green', 'blue', 'nir', 'scl')]

    def one(j):
        k, b, u = j
        o = RAW / f's2/{k}_{b}.npy'
        if not o.exists():
            with rasterio.open(u) as d:
                w = from_bounds(BOX[0] + C[0], BOX[1] + C[1], BOX[2] + C[0], BOX[3] + C[1], d.transform)
                np.save(o, d.read(1, window=w.round_offsets().round_lengths()))

    with ThreadPoolExecutor(12) as e:
        list(e.map(one, J))
    print(len(J))


def day(k, r0, r1, nx, ny, nz):
    """One date, rows r0 to r1: reflectance with the slope of the ground taken out, and how much to trust each pixel."""
    a = np.stack(
        [np.load(RAW / f's2/{k}_{b}.npy', mmap_mode='r')[r0:r1] for b in ('red', 'green', 'blue', 'nir')]
    ).astype('f4')
    v = (a > 0).all(0)
    a = np.clip(a * 1e-4 - 0.1, 0.002, 1.6)
    s = np.load(RAW / f's2/{k}_scl.npy', mmap_mode='r')
    i = np.arange(r0, r1) * s.shape[0] // (s.shape[0] * 2 if s.shape[0] < 4000 else s.shape[0])
    s = np.repeat(s[i.clip(0, s.shape[0] - 1)], 2 if s.shape[1] < 5000 else 1, 1)
    c = nd.binary_dilation(np.isin(s, (3, 8, 9, 10)), iterations=4)
    az, el = SUN[k]
    A, E = np.radians(az), np.radians(el)
    ci = nx * np.sin(A) * np.cos(E) + ny * np.cos(A) * np.cos(E) + nz * np.sin(E)
    q = a[2] / a[3]
    dark = nd.binary_dilation((q > 1.12) & (a[3] < 0.16), iterations=1)
    f = np.clip((np.sin(E) + 0.55) / (ci.clip(0) + 0.55), 0.6, 1.6)
    w = np.where(v & ~c, 1.0, 0.0) * np.where(dark, 0.02, 1.0) * ci.clip(0.08, 1)
    return a, f, w.astype('f4')


def compose(z10):
    """z10: the best heights on this 10 m grid."""
    K = sorted({p.name[:13] for p in (RAW / 's2').glob('*_red.npy')})
    items = {
        f['properties']['datetime'][:10] + f['id'][:3]: f['properties']['datetime']
        for f in json.load(open(RAW / 's2_items.json'))
    }
    SUN.update({k: sun(items[k]) for k in K})
    g = nd.gaussian_filter(z10, 0.8)
    gy, gx = np.gradient(g, 10.0)
    l = np.sqrt(gx * gx + gy * gy + 1)
    nx, ny, nz = -gx / l, gy / l, 1 / l
    H, W = z10.shape
    wat = nd.binary_dilation(np.load(WORK / 'water10.npy'), iterations=1)

    def strip(r0):
        r1 = min(r0 + 325, H)
        sl = slice(r0, r1)
        D = [day(k, r0, r1, nx[sl], ny[sl], nz[sl]) for k in K]
        a = np.stack([d[0] for d in D])
        f = np.stack([d[1] for d in D])
        w = np.stack([d[2] for d in D])
        w = np.where(wat[sl], (w > 0) * 1.0, w)
        f = np.where(wat[sl], 1, f)
        # snow comes and goes: weight the dates with less of it
        n = np.sort(np.where(w > 0.05, a[:, 2] * f, np.nan), 0)
        o = np.zeros((4, r1 - r0, W), 'f4')
        for b in range(4):
            v = a[:, b] * f
            i = np.argsort(v, 0)
            x = np.take_along_axis(v, i, 0)
            c = np.cumsum(np.take_along_axis(w, i, 0), 0)
            j = (c < c[-1] * 0.42).sum(0).clip(0, len(K) - 1)
            o[b] = np.take_along_axis(x, j[None], 0)[0]
        return o, w.max(0)

    with ThreadPoolExecutor(4) as e:
        R = list(e.map(strip, range(0, H, 325)))
    return np.concatenate([r[0] for r in R], 1), np.concatenate([r[1] for r in R], 0)


def main():
    get()
    z = heights()
    c, lit = compose(z)
    # what the sun never reaches at the hour of the satellite only has the blue light of the sky: bring it to the colour it would have in the sun
    k = 1 - np.clip(nd.gaussian_filter(lit, 1) / 0.12, 0, 1)
    k[np.load(WORK / 'water10.npy')] = 0
    g = np.clip(c * np.array([3.6, 2.5, 1.8, 4.5])[:, None, None], 0, 1)
    l = g[:3].mean(0)
    green = np.clip(((g[3] - g[0]) / (g[3] + g[0] + 1e-3) - 0.35) / 0.2, 0, 1)
    snow = np.clip((l - 0.42) / 0.2, 0, 1)
    rock = np.array([0.125, 0.112, 0.102])[:, None, None] * (0.55 + 2.2 * np.clip(l, 0.05, 0.45))
    p = rock * (1 - green) + np.array([0.045, 0.06, 0.03])[:, None, None] * green
    p = p * (1 - snow) + np.array([0.72, 0.75, 0.79])[:, None, None] * snow
    c[:3] = c[:3] * (1 - k) + p * k
    c = c.astype('f4')
    np.save(WORK / 's2c.npy', c)
    np.save(WORK / 's2lit.npy', lit)


def heights():
    """10 m heights over BOX: the massif where it is done, the open model elsewhere."""
    z = dem('cop', *BOX, 10)
    f = WORK / 'hull.npz'
    h = np.load(f)
    q = h['z']
    # hull.npz: 10 m from (-14000, 12000)
    r, c = (BOX[3] - 12000) // 10, (-14000 - BOX[0]) // 10
    w = np.clip(np.minimum.reduce([np.arange(2400), np.arange(2400)[::-1]]) / 60, 0, 1)
    w = np.minimum(w[:, None], w[None])
    z[r : r + 2400, c : c + 2400] = z[r : r + 2400, c : c + 2400] * (1 - w) + q * w
    np.save(WORK / 'water10.npy', dem('WBM', *BOX, 10, Resampling.nearest) > 0.5)
    return z


SUN = {}

if __name__ == '__main__':
    main()
