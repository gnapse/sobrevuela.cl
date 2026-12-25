"""pano.py out cx cy eye az0 az1 el0 el1 : view of the terrain by angles, with a ruler; saves out.npz with x,y,z of each pixel"""

import sys

sys.path.insert(0, '.')
import numpy as np
from grid import *
from scipy import ndimage as nd
from PIL import Image, ImageDraw


def pano(cx, cy, eye, a0, a1, e0, e1, w=1600, near=None):
    zn = near if near is not None else np.load(WORK / 'near.npy')
    zm = np.load(WORK / 'mid10.npy')

    def h(x, y):
        m = nd.map_coordinates(zm, [(21000 - y) / 10 - 0.5, (x + 32000) / 10 - 0.5], order=1, mode='nearest')
        i, j = (8004 - y) / 6 - 0.5, (x + 9996) / 6 - 0.5
        k = (i > 0) & (j > 0) & (i < zn.shape[0] - 1) & (j < zn.shape[1] - 1)
        return np.where(k, nd.map_coordinates(zn, [i, j], order=1, mode='nearest'), m)

    az = np.radians(np.linspace(a0, a1, w))
    ht = int(w * (e1 - e0) / (a1 - a0))
    el = np.tan(np.radians(np.linspace(e1, e0, ht)))
    c = np.array([cx, cy])
    z0 = float(h(np.array([cx]), np.array([cy]))[0]) + eye
    R = np.arange(60, 30000, 12.0)
    out = np.full((ht, w, 3), np.nan, 'f4')
    mx = np.full(w, -9.0)
    H = np.empty((len(R), w), 'f4')
    for k, r in enumerate(R):
        H[k] = (h(cx + r * np.sin(az), cy + r * np.cos(az)) - z0 - r * r / 2 / 6371000 * 0.87) / r
    M = np.maximum.accumulate(H, 0)
    for j in range(w):
        k = np.searchsorted(M[:, j], el)
        ok = k < len(R)
        r = R[np.minimum(k, len(R) - 1)]
        out[ok, j, 0] = cx + r[ok] * np.sin(az[j])
        out[ok, j, 1] = cy + r[ok] * np.cos(az[j])
        out[ok, j, 2] = z0 + el[ok] * r[ok] + r[ok] ** 2 / 2 / 6371000 * 0.87
    return out, z0, h


def draw(o, out, z0, h, a0, a1, e0, e1):
    ht, w = out.shape[:2]
    X, Y = out[..., 0], out[..., 1]
    g = ~np.isnan(X)
    x, y = np.nan_to_num(X), np.nan_to_num(Y)
    d = 8
    gx = (h(x + d, y) - h(x - d, y)) / 2 / d
    gy = (h(x, y + d) - h(x, y - d)) / 2 / d
    s = np.clip((0.6 * gx * -1 + 0.5 * gy * 1 * -1 + 0.6) / np.sqrt(gx**2 + gy**2 + 1), 0, 1)
    im = np.zeros((ht, w, 3), 'u1') + np.uint8([120, 160, 220])
    im[g] = (s[g] * 255)[:, None].astype('u1')
    e = nd.sobel(np.nan_to_num(np.hypot(X, Y)), 0)
    im = Image.fromarray(im)
    dr = ImageDraw.Draw(im)
    for a in range(int(np.ceil(a0)), int(a1) + 1):
        dr.line(((a - a0) / (a1 - a0) * w, 0, (a - a0) / (a1 - a0) * w, 10), fill=(255, 0, 0))
        dr.text(((a - a0) / (a1 - a0) * w + 2, 0), str(a), fill=(255, 0, 0))
    for a in range(int(np.ceil(e0)), int(e1) + 1):
        dr.line((0, (e1 - a) / (e1 - e0) * ht, 10, (e1 - a) / (e1 - e0) * ht), fill=(255, 0, 0))
        dr.text((12, (e1 - a) / (e1 - e0) * ht - 5), str(a), fill=(255, 0, 0))
    im.save(o)


if __name__ == '__main__':
    o = sys.argv[1]
    v = list(map(float, sys.argv[2:9]))
    out, z0, h = pano(*v)
    print(o, z0)
    draw(o, out, z0, h, *v[3:])
    np.save(o + '.npy', out)
