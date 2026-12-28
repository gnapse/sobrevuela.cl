"""Heights. Copernicus has 30 m and measures roofs and tree tops: the buildings and the woods are taken off. The sea is at 0, the Biobío climbs slowly inland, and each lake has its own level.

Writes to data/work: z_city.npy (5 m), z_mid.npy (20 m), sd_*.npy (metres to the shore, positive on land: city 2.5 m, mid 10 m) and wood.npy (forest, 0 to 1, 10 m). level.npy: height of the nearest water (20 m)."""

import sys, time, numpy as np, rasterio
from rasterio.warp import reproject, Resampling
from scipy import ndimage as nd
from shapes import *

STEP = dict(city=5, mid=20)
BOX = dict(city=CITY, mid=MID)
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


def levels():
    """Height of the nearest water on the grid of 20 m of MID: 0 in the sea, the slope of the rivers, and each lake flat."""
    b = grow(MID, 400)
    z = cop(b, 20)
    r, g = read(f"select class,ST_AsWKB(geom) from {tab('water')} where class='river' and ST_Area(geom)>0")
    sea, h = read(f"select class,ST_AsWKB(geom) from {tab('water')} where class='ocean' and ST_Area(geom)>0")
    R, S = (cover(list(shapely.make_valid(q)), b, 20, 2) > 0.95 for q in (g, h))
    w = R.astype('f4')
    # the lowest quarter of the water around: sand banks and bridges stand out of it
    low = np.where(R, z, 30)
    q = nd.percentile_filter(low[::4, ::4], 12, size=15)
    k = nd.gaussian_filter(w[::4, ::4] * (q < 25), 9)
    v = nd.gaussian_filter(np.where(q < 25, q, 0) * w[::4, ::4], 9) / (k + 1e-6)
    lev = np.kron(v, np.ones((4, 4), 'f4'))[: z.shape[0], : z.shape[1]] * R
    X, Y = cells(b, 20)
    # the tide goes up to the first bridges
    lev = np.maximum(lev - 0.6, 0) * step(-3000, 3000, X)
    known = R | S
    L = lakes()
    out = []
    for x in L:
        m = cover([x], b, 20, 2) > 0.6
        if not m.any():
            continue
        lev[m] = max(np.percentile(z[m], 20), 0.2)
        known |= m
        out.append((round(x.area / 1e4, 1), round(float(lev[m][0]), 1)))
    print('lakes, ha and level', sorted(out)[-12:])
    i = nd.distance_transform_edt(~known, return_distances=False, return_indices=True)
    o = lev[tuple(i)][20:-20, 20:-20].astype('f4')
    # the same with the sea and the rivers alone: a pond on a hill does not lift the town below it
    i = nd.distance_transform_edt(~(R | S), return_distances=False, return_indices=True)
    np.save(WORK / 'level_main.npy', np.where(R | S, lev, lev[tuple(i)])[20:-20, 20:-20].astype('f4'))
    print('river at the south edge', lev[R][-200:].mean().round(1), 'highest water', o.max().round(1))
    np.save(WORK / 'level.npy', o)
    return o


def main():
    t0 = time.time()
    lev = levels()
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
        # l: level of the nearest water. base: level of the sea or the river. A lake only rules near its shore
        l = sample(lev, MID, 20, X, Y, 0)
        base = sample(np.load(WORK / 'level_main.npy'), MID, 20, X, Y, 0)
        near = step(260, 60, d)
        # wetlands: a hand above the water
        w = nd.gaussian_filter(cover(marsh, b, r, 2 if k == 'mid' else 1), 1)
        z = z * (1 - w) + np.minimum(z, 0.7 + base + (l - base) * near) * w
        # the shore: the cells of 30 m mix the water with the banks
        bank = np.clip(0.25 + d * 0.10, 0.25, 1.6 - 1.0 * w)
        z = np.maximum(z, np.maximum(base + bank, l + bank - 0.3 * (d - 30).clip(0)))
        # nothing rises like a wall from the water, but the banks can be steep
        z = np.minimum(z, l + 0.3 + d.clip(0) * np.where(l > 1.5, 2.5, 1.1))
        z = np.where(d <= 0, l, z)
        np.save(WORK / f'z_{k}.npy', z[20:-20, 20:-20].astype('f4'))
        print(k, z.shape, 'highest', z.max().round(1), round(time.time() - t0), 's', flush=True)


if __name__ == '__main__':
    main()
