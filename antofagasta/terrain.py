"""Heights. Copernicus has 30 m and measures roofs too: the buildings are taken off.

Writes to data/work: z_city.npy (8 m), z_mejillones.npy (8 m), z_mid.npy (32 m), sd_*.npy (metres to the shore, positive on land: city and Mejillones 4 m, mid 16 m)."""

import sys, time, numpy as np, rasterio
from rasterio.warp import reproject, Resampling
from scipy import ndimage as nd
from shapes import *

STEP = dict(city=8, mejillones=8, mid=32)
BOX = dict(city=CITY, mejillones=MEJILLONES, mid=MID)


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


def roofs(name, box, r):
    """Mean height of what is built, in metres, on the grid of r metres of the box."""
    B = np.load(RAW / f'ob/{name}.npy', mmap_mode='r')
    a = (np.minimum(B[0], 14) * (B[1] > 0.3)).astype('f4')
    X, Y = cells(box, r)
    return sample(nd.gaussian_filter(a, r / 4), BOX[name], 2, X, Y) * (
        (X > BOX[name][0]) & (X < BOX[name][2]) & (Y > BOX[name][1]) & (Y < BOX[name][3])
    )


BACK = 11  # the ground falls this far behind the edge, under the wall made by muro.py


def cut(z, d, X, Y):
    """The cliff of the north, straight: the plateau goes to its edge, and below there is a beach. In 30 m it was a slope."""
    from cliff import Wall, LIP

    i, p, w = Wall()(X, Y)
    # near the edge the heights of 30 m are a mix: what counts is the plateau further in
    far = step(25, 70, i)
    top = p * (1 - far) + z * far - LIP * (1 - step(0, 20, i))
    low = np.minimum(0.4 + d.clip(0) * 0.055, 4.5)
    q = np.where(i > BACK, top, low)
    return z * (1 - w) + np.where(i > 400, z, q) * w


# The terraces of Huanchaca, as in ruinas.js: px, px, py, py, height
FLOORS = [(-115, 700, 36, 126, 46.5), (-115, 702, 126, 236, 49.5), (-505, 655, 236, 386, 52.5), (40, 742, 386, 528, 60), (80, 760, 528, 676, 62.5), (768, 1243, 204, 290, 49.5), (848, 1330, 290, 412, 56.5), (785, 1330, 412, 540, 60), (800, 1330, 540, 676, 62.5)]  # fmt: skip


def dig(z, X, Y):
    """The ground goes under the terraces of the ruins, and the hill behind them stays lower than the walls."""
    a, b = (X + 1386.1), (Y + 4474.2)
    px = (a * 0.1668 + b * 0.986) * 7.9 + 90
    py = 675 + (a * 0.986 - b * 0.1668) * 7.9
    k = (px > -520) & (px < 1345)
    for x0, x1, y0, y1, h in FLOORS:
        z = np.where((px > x0 + 25) & (px < x1 - 25) & (py > y0 + 25) & (py < y1 + 25), np.minimum(z, h - 2.5), z)
    # the plaza in front
    z = np.where(k & (py < 30) & (py > -260), np.minimum(z, 42.5), z)
    out = np.hypot((80 - px).clip(0) + (px - 1335).clip(0), (660 - py).clip(0)) / 7.9
    return np.where(py > 640, np.minimum(z, 70.2 + 0.05 * (py - 676).clip(0) / 7.9 * 2 + 0.5 * out), z)


def main():
    t0 = time.time()
    for k in sys.argv[1:] or BOX:
        r, m = STEP[k], 20 * STEP[k]
        b = grow(BOX[k], m)
        X, Y = cells(b, r)
        z = cop(b, r)
        d = shore(b, r / 2)
        np.save(WORK / f'sd_{k}.npy', d[40:-40, 40:-40].astype('f4'))
        d = d.reshape(d.shape[0] // 2, 2, d.shape[1] // 2, 2).mean((1, 3))
        if k != 'mid':
            # the streets are the lowest ground around: roofs stand out over them
            h = nd.gaussian_filter(roofs(k, b, r), 14 / r)
            low = nd.percentile_filter(z[::3, ::3], 25, size=5)
            low = nd.gaussian_filter(low, 1.2)
            low = sample(low, b, 3 * r, X, Y)
            town = step(0.5, 1.8, h)
            # on a slope the lowest ground around is the foot of the hill, not the street
            gy, gx = np.gradient(nd.gaussian_filter(z, 60 / r), r)
            flat = step(0.16, 0.06, np.hypot(gx, gy))
            q = z - 0.6 * h
            z = nd.gaussian_filter(
                q * (1 - town) + np.where(flat > 0, q * (1 - flat) + np.minimum(q, low + 1.0) * flat, q) * town, 9 / r
            )
        if k == 'city':
            z = dig(cut(z, d, X, Y), X, Y)
            # the port is flat, and a little lower than its paving
            z = np.where((X < -700) & (X > -1230) & (Y < 60) & (Y > -1000), z.clip(0, 2.8), z)
            w = step(34, 2, shapely.distance(DECK, shapely.points(X, Y)))
            z = np.where(w > 0, z * (1 - w) + np.minimum(z, 2.8) * w, z)
        # the shore: the cells of 30 m mix the water with the land
        z = np.maximum(z, np.clip(0.3 + d * 0.05, 0.3, 2.0))
        z = np.where(d <= 0, 0, z)
        z = np.minimum(z, 0.5 + d.clip(0) * 1.6 + 60 * (d > 0) * (k == 'city'))
        np.save(WORK / f'z_{k}.npy', z[20:-20, 20:-20].astype('f4'))
        print(k, z.shape, 'highest', z.max().round(1), round(time.time() - t0), 's', flush=True)


if __name__ == '__main__':
    main()
