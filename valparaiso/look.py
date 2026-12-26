import sys, numpy as np, duckdb, rasterio
from rasterio.warp import reproject, Resampling
from grid import *
from PIL import Image
from scipy import ndimage as nd


def cop(box, r):
    t, s = grid(box, r)
    o = np.full(s, np.nan, 'f4')
    for f in sorted((RAW / 'dem').glob('*W072*.tif')):
        a = np.full(s, np.nan, 'f4')
        with rasterio.open(f) as d:
            reproject(
                rasterio.band(d, 1),
                a,
                dst_transform=t,
                dst_crs=f'EPSG:{CRS}',
                resampling=Resampling.cubic,
                dst_nodata=np.nan,
            )
        o = np.where(np.isfinite(a), a, o)
    return np.nan_to_num(o)


def shade(z, r, az=315, el=40):
    gy, gx = np.gradient(z, r)
    n = np.stack([-gx, gy, np.ones_like(z)])
    n /= np.linalg.norm(n, axis=0)
    a, e = np.radians(az), np.radians(el)
    l = np.array([np.sin(a) * np.cos(e), np.cos(a) * np.cos(e), np.sin(e)])
    return np.clip(np.tensordot(l, n, 1), 0, 1)


if __name__ == '__main__':
    z = cop(BAY, 10)
    np.save(WORK / 'cop10.npy', z)
    print(z.min(), z.max())
    Image.fromarray((shade(z, 10) * 255).astype('u1')).save(WORK / 'cop.png')
    B = np.load(RAW / 'ob/bay.npy')
    print(B.max((1, 2)))
    x0, y0, x1, y1 = VAL
    R = 2
    w = B[:, (BAY[3] - y1) // R : (BAY[3] - y0) // R, (x0 - BAY[0]) // R : (x1 - BAY[0]) // R]
    a = np.stack([w[0] * 8, w[1] * 255, w[1] * 0]).clip(0, 255).astype('u1').transpose(1, 2, 0)
    c = (cop(VAL, 2) * 2.5).clip(0, 255).astype('u1')
    Image.fromarray(np.hstack([a, np.repeat(c[..., None], 3, 2)])).save(WORK / 'ob.png')
