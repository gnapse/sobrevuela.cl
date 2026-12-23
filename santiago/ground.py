"""DEM + winter Sentinel-2 reflectance on two UTM19S grids: far (30 m) and near (10 m)."""

import rasterio, numpy as np, glob
from rasterio.warp import reproject, Resampling
from rasterio.transform import from_origin
from concurrent.futures import ThreadPoolExecutor

G = {'far': (301000, 6262000, 431000, 6340000, 30), 'near': (330000, 6280000, 374000, 6316000, 10)}
P = 'https://e84-earth-search-sentinel-data.s3.us-west-2.amazonaws.com/sentinel-2-c1-l2a/19/H/%s/2025/8/S2C_T19H%s_20250825T144218_L2A/%s.tif'


def grid(k):
    x0, y0, x1, y1, r = G[k]
    return from_origin(x0, y1, r, r), ((y1 - y0) // r, (x1 - x0) // r)


def dem(k):
    t, s = grid(k)
    o = np.zeros(s, 'f4')
    for f in glob.glob('data/dem/*.tif'):
        with rasterio.open(f) as d:
            a = np.full(s, np.nan, 'f4')
            reproject(
                rasterio.band(d, 1),
                a,
                dst_transform=t,
                dst_crs='EPSG:32719',
                resampling=Resampling.cubic,
                dst_nodata=np.nan,
            )
            o = np.where(np.isfinite(a) & (a > 0), a, o)
    np.save(f'data/dem/{k}.npy', o)
    print(k, 'dem', o.shape, o.min(), o.max(), flush=True)


def band(a):
    k, i, b = a
    t, s = grid(k)
    o = np.zeros(s, 'f4')
    for T in ('CC', 'DC', 'DD', 'CD'):
        if k == 'near' and T[0] == 'D':
            continue
        with rasterio.Env(GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR'), rasterio.open(P % (T, T, b)) as d:
            from rasterio.vrt import WarpedVRT

            with WarpedVRT(
                d,
                crs='EPSG:32719',
                transform=t,
                width=s[1],
                height=s[0],
                resampling=Resampling.average if k == 'far' else Resampling.bilinear,
                nodata=0,
            ) as v:
                a = v.read(1).astype('f4')
                o = np.where(a > 0, a, o)
    return k, i, np.clip(o * 1e-4 - 0.1, 0, 1.6) * (o > 0)


if __name__ == '__main__':
    with ThreadPoolExecutor(8) as e:
        d = [e.submit(dem, k) for k in G]
        r = list(e.map(band, [(k, i, b) for k in G for i, b in enumerate(('B04', 'B03', 'B02'))]))
        [x.result() for x in d]
    for k in G:
        a = np.stack([x[2] for x in sorted([x for x in r if x[0] == k], key=lambda x: x[1])])
        np.save(f'data/s2/{k}.npy', a)
        print(k, a.shape, np.percentile(a, [1, 50, 99]), 'missing', (a[0] == 0).mean())
