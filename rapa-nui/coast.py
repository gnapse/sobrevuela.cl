"""Heights on a 10 m grid. Copernicus GLO-30 blurs the shore, so the coastline of OpenStreetMap decides where land ends and how sharp the cliffs are."""

import duckdb, numpy as np, rasterio
from rasterio.warp import reproject, Resampling
from rasterio.features import rasterize
from rasterio.transform import from_origin
from scipy import ndimage as nd
from shapely import from_wkb, transform
from grid import *

NR, NC = (Y1 - Y0) // 10 + 1, (X1 - X0) // 10 + 1  # heights sit on the corners of the 10 m cells


def layer(t, where='true', cols='class,name'):
    q = duckdb.connect()
    q.execute('load spatial')
    r = q.execute(f"select {cols},ST_AsWKB(geom) from '{RAW}/{t}.parquet' where {where}").fetchall()
    return [
        (x[:-1], g)
        for x, g in zip(
            r, transform(from_wkb([bytes(x[-1]) for x in r]), lambda c: np.column_stack(utm(c[:, 0], c[:, 1])))
        )
    ]


def burn(gs, r, dtype='u1'):
    """Local geometries to a mask with pixels of r metres."""
    t = from_origin(X0 - C[0], Y1 - C[1], r, r)
    return rasterize([(g, 1) for g in gs], out_shape=shape(r), transform=t, dtype=dtype, all_touched=False)


def main():
    L = [g for _, g in layer('land', "class in('land','islet')") if g.geom_type == 'Polygon']
    r = 2.5
    m = burn(L, r).astype(bool)
    d = (nd.distance_transform_edt(m) - nd.distance_transform_edt(~m)) * r
    d -= np.sign(d) * r / 2
    np.save(WORK / 'coast.npy', d.astype('f4'))
    y, x = np.mgrid[0:NR, 0:NC] * 10 / r - 0.5
    D = nd.map_coordinates(nd.gaussian_filter(d, 1), [y, x], order=1, mode='nearest')
    z = np.zeros((NR, NC), 'f4')
    with rasterio.open(RAW / 'dem.tif') as s:
        reproject(
            rasterio.band(s, 1),
            z,
            dst_transform=from_origin(X0 - 5, Y1 + 5, 10, 10),
            dst_crs=CRS,
            resampling=Resampling.cubic_spline,
        )
    beach = nd.map_coordinates(
        nd.gaussian_filter(
            burn([g.buffer(12) for _, g in layer('land', "class='beach'") if g.area > 0], r).astype('f4'), 4
        ),
        [y, x],
        order=1,
    )
    ix = nd.distance_transform_edt(D < 35, return_distances=False, return_indices=True)
    inner = z[ix[0], ix[1]]
    near = np.hypot(ix[0] - np.arange(NR)[:, None], ix[1] - np.arange(NC)[None]) < 9  # islets have no inner point
    cl = np.clip((inner - 12) / 18, 0, 1) * near
    f = np.clip((35 - D) / 20, 0, 1)
    h = z * (1 - cl * f) + np.maximum(z, inner * 0.96) * cl * f
    k = 0.45 + 1.9 * cl
    k = k * (1 - beach) + 0.09 * beach
    up = 0.4 + np.maximum(D, 0) * k
    land = np.minimum(np.maximum(h, 0.5 + np.minimum(np.maximum(D, 0), 25) * 0.12 * (1 - beach)), up)
    # Small rocks that the terrain model leaves out: invented heights, except Motu Kao Kao
    for (c, n), g in layer('land', "class='islet'"):
        if g.area > 9000 or g.area < 30:
            continue
        a, b, c_, e = g.bounds
        i0, i1 = int((Y1 - C[1] - e) / 10) - 1, int((Y1 - C[1] - b) / 10) + 3
        j0, j1 = int((a - X0 + C[0]) / 10) - 1, int((c_ - X0 + C[0]) / 10) + 3
        top = 22 if 'Kaokao' in (n or '') else 1.5 + g.area**0.5 * 0.16
        w = np.s_[i0:i1, j0:j1]
        land[w] = np.maximum(land[w], np.where(D[w] > 0, np.minimum(top, 0.6 + D[w] * (2.4 if top > 20 else 0.8)), 0))
    sea = np.maximum(-1.2 + D * np.where(beach > 0.3, 0.03, 0.45), -14)
    out = np.where(D > 0, land, sea).astype('f4')
    np.save(WORK / 'z10.npy', out)
    np.save(WORK / 'd10.npy', D.astype('f4'))
    print(
        'land km2',
        (D > 0).sum() * 1e-4,
        'top',
        out.max(),
        'Motu Nui',
        out[
            int((Y1 - C[1] + 8666) / 10) - 15 : int((Y1 - C[1] + 8666) / 10) + 15,
            int((C[0] - X0 - 10796) / 10) - 15 : int((C[0] - X0 - 10796) / 10) + 15,
        ].max(),
    )


if __name__ == '__main__':
    main()
