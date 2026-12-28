"""Heights. Copernicus has 30 m and measures roofs and tree tops: the buildings and the woods are taken off. Every lake is level at its own height, and rivers follow the lowest ground across them.

Writes to data/work: z_villa.npy, z_pucon.npy (5 m), z_cone.npy (10 m), z_mid.npy (20 m), sd_*.npy (metres to the shore, positive on land: towns 2.5 m, mid 10 m) and wood.npy (forest, 0 to 1, 10 m).

terrain.py [villa] [pucon] [cone] [mid]: only those."""

import sys, time, numpy as np, rasterio
from rasterio.warp import reproject, Resampling
from scipy import ndimage as nd
from shapes import *

CONE = (-6400, -6400, 6400, 6400)  # the volcano, at 10 m
STEP = dict(villa=5, pucon=5, cone=10, mid=20)
BOX = dict(villa=VILLA, pucon=PUCON, cone=CONE, mid=MID)
CANOPY = 10  # metres that the forest adds to the heights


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
                num_threads=4,
            )
        o = np.where(np.isfinite(a), a, o)
    return np.nan_to_num(o)


def grow(b, m):
    return b[0] - m, b[1] - m, b[2] + m, b[3] + m


def step(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def forest():
    """Dark and green in the image: native woods and plantations, not meadows."""
    c = np.load(WORK / 'c_mid.npy').astype('f4')
    v = (c[3] - c[0]) / (c[3] + c[0] + 1e-3)
    f = step(0.72, 0.82, v) * step(0.062, 0.046, c[1])
    f = nd.gaussian_filter(f, 0.7) * (cover(water(), MID, 10, 2) < 0.3)
    return f.astype('f4')


def roofs(name, box, r):
    """Mean height of what is built, in metres, on the grid of r metres of the box."""
    B = np.load(RAW / f'ob/{name}.npy', mmap_mode='r')
    a = (np.minimum(B[0], 14) * (B[1] > 0.3)).astype('f4')
    X, Y = cells(box, r)
    b = BOX[name]
    return sample(nd.gaussian_filter(a, r / 4), b, 2, X, Y) * ((X > b[0]) & (X < b[2]) & (Y > b[1]) & (Y < b[3]))


def levels():
    """[(shape, height)] of the lakes that are large enough to measure. Computed once on 20 m."""
    f = WORK / 'lakes.json'
    if not f.exists():
        z = cop(MID, 20)
        o = {}
        for i, g in enumerate(water()):
            if g.area < 40000 or wide(g) < 60:
                continue
            m = cover([g.buffer(-25)], MID, 20) > 0.5
            if m.sum() > 12:
                o[i] = round(float(np.median(z[m])), 1)
        f.write_text(json.dumps(o))
    o = json.loads(f.read_text())
    return [(g, o.get(str(i))) for i, g in enumerate(water())]


def wide(g):
    """Mean width: lakes are wide for their outline, rivers are not."""
    return 4 * g.area / g.length


def main():
    t0 = time.time()
    f = forest()
    np.save(WORK / 'wood.npy', f)
    print('forest', (f > 0.5).mean().round(3), flush=True)
    L = levels()
    print(
        len([1 for _, l in L if l]),
        'lakes',
        sorted(((l, round(g.area / 1e6, 1)) for g, l in L if l and g.area > 1e6)),
        flush=True,
    )
    river = [g for g, l in L if not l]
    for k in sys.argv[1:] or BOX:
        r, m = STEP[k], 20 * STEP[k]
        b = grow(BOX[k], m)
        X, Y = cells(b, r)
        z = cop(b, r)
        town = k in TOWNS
        if town:
            d = shore(b, 2.5)
            np.save(WORK / f'sd_{k}.npy', d[40:-40, 40:-40].astype('f4'))
            d = d.reshape(d.shape[0] // 2, 2, d.shape[1] // 2, 2).mean((1, 3))
        else:
            d = shore(b, r)
            if k == 'mid':
                np.save(WORK / 'sd_mid.npy', shore(MID, 10))
        z = z - CANOPY * sample(nd.gaussian_filter(f, 2.0), MID, 10, X, Y)
        if town:
            # the streets are the lowest ground around: roofs stand out over them
            h = nd.gaussian_filter(roofs(k, b, r), 14 / r)
            low = nd.gaussian_filter(nd.percentile_filter(z[::3, ::3], 25, size=7), 1.5)
            low = sample(low, b, 3 * r, X, Y)
            t = step(0.5, 1.8, h)
            q = z - 0.6 * h
            z = nd.gaussian_filter(q * (1 - t) + np.minimum(q, low + 1.0) * t, 9 / r)
        # Rivers: the surface is the lowest ground across them, not the banks that the cells of 30 m mix in
        q = cover(river, b, r, 2)
        n = max(3, round(140 / r) | 1)
        if n > 9:
            s = round(n / 9)
            a = nd.zoom(nd.percentile_filter(z[::s, ::s], 12, size=9), s, order=1)[: z.shape[0], : z.shape[1]]
            a = np.pad(a, [(0, z.shape[0] - a.shape[0]), (0, z.shape[1] - a.shape[1])], 'edge')
        else:
            a = nd.percentile_filter(z, 12, size=n)
        a = nd.gaussian_filter(a, 30 / r)
        q = nd.gaussian_filter((q > 0.35).astype('f4'), 0.5)
        z = z * (1 - q) + np.minimum(z, a) * q
        # Lakes are flat, and the shore starts a little over them
        for g, l in L:
            if not l or not g.intersects(shapely.box(*b)):
                continue
            q = cover([g], b, r, 2)
            near = nd.binary_dilation(q > 0.3, iterations=round(90 / r))
            e = nd.distance_transform_edt(q < 0.5) * r * near
            z = np.where(near, np.clip(z, l + 0.25 + e.clip(0, 40) * 0.05, l + 0.4 + e * 0.8), z)
            z = np.where(q > 0.5, l, z)
        np.save(WORK / f'z_{k}.npy', z[20:-20, 20:-20].astype('f4'))
        print(
            k,
            z.shape,
            'highest',
            z.max().round(1),
            'lowest',
            z.min().round(1),
            round(time.time() - t0),
            's',
            flush=True,
        )


if __name__ == '__main__':
    main()
