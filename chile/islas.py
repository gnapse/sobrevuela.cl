"""Juan Fernández in relief: the islands Robinson Crusoe (with Santa Clara) and Alejandro Selkirk, about 13 m per pixel. Run after prep.py"""

import numpy as np
from prep import *
from fetch import S2  # also sets up GDAL
import rasterio
from rasterio.windows import from_bounds

DEM = 'https://copernicus-dem-30m.s3.amazonaws.com/Copernicus_DSM_COG_10_S{a:02d}_00_W{o:03d}_00_DEM/Copernicus_DSM_COG_10_S{a:02d}_00_W{o:03d}_00_DEM.tif'
# name, west, south. Each box lies inside one cell of one degree, with open sea all round
ISLANDS = [('isla_crusoe', -79.0, -33.785), ('isla_selkirk', -80.95, -33.895)]
W, H = 0.3, 0.25  # degrees
GI = 641
FINE = 1  # height points per side, metres per step


def cut(url, bands, box, f, fix=lambda z: z):
    """Part of a remote image, on the N by N grid of the island. fix: a change to make before that"""
    if not f.exists():
        with rasterio.open('/vsicurl/' + url) as d:
            z = d.read(bands, window=from_bounds(*box, d.transform)).astype('f4')
        np.save(f, z)
    z = fix(np.load(f))
    k = [(np.arange(N) + 0.5) * n / N - 0.5 for n in z.shape[1:]]
    g = np.meshgrid(*k, indexing='ij')
    return np.stack([ni.map_coordinates(b, g, order=1, mode='nearest') for b in z])


def mend(h):
    """The source has no heights for the west cliffs of Selkirk, and fills them with a table 145 m high. Other public sources have the same gap. Replace it with an even slope from the top of the cliffs to the sea"""
    q, n = ni.label((ni.maximum_filter(h, 7) - ni.minimum_filter(h, 7) < 12) & (h > 20))
    big = 1 + np.flatnonzero(np.bincount(q.ravel())[1:] > 1000)
    if not len(big):
        return h
    gap = ni.binary_dilation(np.isin(q, big), iterations=11) & (h > 0.6) & (h < 900)
    i = ni.distance_transform_edt(gap, return_distances=False, return_indices=True)
    z = h[i[0], i[1]]
    for _ in range(6000):
        z = np.where(gap, (np.roll(z, 1, 0) + np.roll(z, -1, 0) + np.roll(z, 1, 1) + np.roll(z, -1, 1)) / 4, h)
    print('  mended', int(gap.sum()), 'of', int((h > 0.6).sum()), 'points of land')
    return z


def island(name, w, s):
    box = (w, s, w + W, s + H)
    a, o = int(-np.floor(s)), int(-np.floor(w))
    # 2020 has fewer clouds over both islands than 2021
    c = cut(S2.format(y=2020, v=100, a=a, o=o), [1, 2, 3], box, RAW / f'{name}_s2.npy')
    h = cut(DEM.format(a=a, o=o), [1], box, RAW / f'{name}_dem.npy', lambda z: mend(z[0])[None])[0]
    lat = s + H - (np.arange(N) + 0.5) * H / N
    h = ni.gaussian_filter(h, 1.2)
    # The cliffs lie in real shadow, which is blue: make it a dull green. Land brighter, because the painted light darkens steep ground
    land = ni.gaussian_filter((h > 2).astype('f4'), 1)
    c[0] += land * np.maximum(0.8 * c[1] - c[0], 0) * (c[0] > 0)
    c[2] -= land * np.maximum(c[2] - 0.72 * c[1], 0)
    c = c * (1 + 0.3 * land)
    out, sea = shade.grade(c, h, 111320 * np.cos(np.radians(lat)) * W / N, 111132 * H / N, coast=0.7)
    image(out, WEB / f'{name}.avif', 66)
    k = np.linspace(0, N, GI) - 0.5
    z = ni.map_coordinates(np.where(sea, 0, h), np.meshgrid(k, k, indexing='ij'), order=1, mode='nearest')
    pack(z, WEB / f'{name}.bin', FINE)
    print(name, round(float(z.max())), 'm')
    return dict(name=name, a=w, b=s, w=W, h=H, grid=GI, unit=FINE)


if __name__ == '__main__':
    f = WEB / 'index.json'
    f.write_text(json.dumps(dict(json.loads(f.read_text()), islands=[island(*i) for i in ISLANDS])))
    index()
