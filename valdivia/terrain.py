"""Heights. The rivers of Valdivia feel the tide as far as this scene goes, so all the open water is level, at 0. Copernicus has 30 m and measures roofs and tree tops: the buildings and the woods are taken off.

Writes to data/work: z_city.npy, z_bay.npy (5 m), z_mid.npy (20 m), sd_*.npy (metres to the shore, positive on land: city and bay 2.5 m, mid 10 m) and wood.npy (forest, 0 to 1, 10 m)."""

import sys, time, numpy as np, rasterio
from rasterio.warp import reproject, Resampling
from scipy import ndimage as nd
from shapes import *

STEP = dict(city=5, bay=5, mid=20)
BOX = dict(city=CITY, bay=BAY, mid=MID)
FINE = dict(city=2.5, bay=2.5, mid=10)
CANOPY = 11  # metres that the forest adds to the heights


def cop(box, r):
    t, s = grid(box, r)
    o = np.full(s, np.nan, 'f4')
    for f in sorted((RAW / 'dem').glob('*.tif')):
        a = np.full(s, np.nan, 'f4')
        with rasterio.open(f) as d:
            reproject(
                rasterio.band(d, 1),
                a,
                dst_transform=t,
                dst_crs=f'EPSG:{CRS}',
                resampling=Resampling.cubic if r < 60 else Resampling.average,
                dst_nodata=np.nan,
            )
        o = np.where(np.isfinite(a), a, o)
    return np.nan_to_num(o)


def grow(b, m):
    return b[0] - m, b[1] - m, b[2] + m, b[3] + m


def step(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def forest():
    """Dark and green in the image, and rough: native woods and plantations, not meadows."""
    c = np.load(WORK / 'c_mid.npy').astype('f4')
    v = (c[3] - c[0]) / (c[3] + c[0] + 1e-3)
    f = step(0.72, 0.82, v) * step(0.062, 0.046, c[1])
    f = nd.gaussian_filter(f, 0.7) * (cover(water(), MID, 10, 4) < 0.3)
    return f.astype('f4')


def roofs(name, box, r):
    """Mean height of what is built, in metres, on the grid of r metres of the box."""
    B = np.load(RAW / f'ob/{name}.npy', mmap_mode='r')
    a = (np.minimum(B[0], 14) * (B[1] > 0.3)).astype('f4')
    X, Y = cells(box, r)
    return sample(nd.gaussian_filter(a, r / 4), BOX[name], 2, X, Y) * (
        (X > BOX[name][0]) & (X < BOX[name][2]) & (Y > BOX[name][1]) & (Y < BOX[name][3])
    )


def main():
    t0 = time.time()
    f = forest()
    np.save(WORK / 'wood.npy', f)
    print('forest', (f > 0.5).mean().round(3), flush=True)
    marsh = wetlands()
    for k in sys.argv[1:] or BOX:
        r, m = STEP[k], 20 * STEP[k]
        b = grow(BOX[k], m)
        X, Y = cells(b, r)
        z = cop(b, r)
        d = shore(b, r if k == 'mid' else 2.5)
        if k != 'mid':
            np.save(WORK / f'sd_{k}.npy', d[2 * 20 : -2 * 20, 2 * 20 : -2 * 20].astype('f4'))
            d = d.reshape(d.shape[0] // 2, 2, d.shape[1] // 2, 2).mean((1, 3))
        else:
            np.save(WORK / 'sd_mid.npy', shore(MID, 10))
        z = z - CANOPY * sample(nd.gaussian_filter(f, 2.0), MID, 10, X, Y)
        if k != 'mid':
            # the streets are the lowest ground around: roofs stand out over them
            h = nd.gaussian_filter(roofs(k, b, r), 14 / r)
            low = nd.percentile_filter(z[::3, ::3], 25, size=7)
            low = nd.gaussian_filter(low, 1.5)
            low = sample(low, b, 3 * r, X, Y)
            town = step(0.5, 1.8, h)
            q = z - 0.6 * h
            z = nd.gaussian_filter(q * (1 - town) + np.minimum(q, low + 1.0) * town, 9 / r)
        # wetlands: a hand above the water
        w = nd.gaussian_filter(cover(marsh, b, r, 2 if k == 'mid' else 1), 1)
        z = z * (1 - w) + np.minimum(z, 0.7) * w
        # the shore: the cells of 30 m mix the water with the banks
        z = np.maximum(z, np.clip(0.25 + d * 0.10, 0.25, 1.6 - 1.0 * w))
        z = np.where(d <= 0, 0, z)
        # nothing rises like a wall from the water, but the banks can be steep
        z = np.minimum(z, 0.3 + d.clip(0) * 0.9)
        np.save(WORK / f'z_{k}.npy', z[20:-20, 20:-20].astype('f4'))
        print(k, z.shape, 'highest', z.max().round(1), round(time.time() - t0), 's', flush=True)


if __name__ == '__main__':
    main()
