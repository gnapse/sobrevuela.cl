"""points -> grid: weighted median in each cell; keep cells with enough weight"""

import numpy as np, cv2, sys
from pathlib import Path
from scipy import ndimage as nd

W = Path('data/work')
A = (-9996, -4998, 4998, 8004)
r = 6
P = np.load(W / 'cloud.npy')
P = P[P[:, 4] > 5]
n, m = int((A[3] - A[1]) / r), int((A[2] - A[0]) / r)
i = ((A[3] - P[:, 1]) / r).astype(int)
j = ((P[:, 0] - A[0]) / r).astype(int)
v = (i >= 0) & (i < n) & (j >= 0) & (j < m)
P, i, j = P[v], i[v], j[v]
sg = 2.5 / np.sin(np.radians(P[:, 4]))
w = P[:, 3] / sg**2


def grid(i, j, z, w, n, m):
    k = i * m + j
    o = np.lexsort((z, k))
    k, z, w = k[o], z[o], w[o]
    u, s = np.unique(k, return_index=True)
    cw = np.cumsum(w)
    b = np.r_[0, cw[s[1:] - 1]]
    tot = np.add.reduceat(w, s)
    pos = np.searchsorted(cw, b + tot / 2).clip(0, len(z) - 1)
    Z = np.full(n * m, np.nan, 'f4')
    T = np.zeros(n * m, 'f4')
    Z[u] = z[pos]
    T[u] = tot
    return Z.reshape(n, m), T.reshape(n, m)


Z, T = grid(i, j, P[:, 2], w, n, m)
np.savez(W / 'mv.npz', Z=Z, T=T)
H = np.load(W / 'hull.npz')
x = np.arange(A[0] + r / 2, A[2], r)
y = np.arange(A[3] - r / 2, A[1], -r)
X, Y = np.meshgrid(x, y)
g = lambda a, f: cv2.remap(
    a.astype('f4'), ((X + 14000) / 10 - 0.5).astype('f4'), ((12000 - Y) / 10 - 0.5).astype('f4'), f
)
zb = g(H['z'], 1)
ok = g(H['ok'], 0) > 0
h = g(H['h3'], 0)
print('covered', (T > 0).mean(), 'in voids', (T > 0)[~ok & (zb > 300)].mean())
# spikes: far from the local median
f = np.where(np.isnan(Z), zb, Z)
import json

E = json.load(open('data/raw/osm.json'))['elements']
from pyproj import Transformer

tr = Transformer.from_crs(4326, 32718, always_xy=True)
for e in E:
    t = e.get('tags', {})
    if t.get('natural') == 'peak' and t.get('name') and 'lat' in e:
        a, b = tr.transform(e['lon'], e['lat'])
        a -= 640000
        b -= 4350000
        ii = int((A[3] - b) / r)
        jj = int((a - A[0]) / r)
        if 25 < ii < n - 25 and 25 < jj < m - 25:
            q = Z[ii - 20 : ii + 21, jj - 20 : jj + 21]
            q = q[~np.isnan(q)]
            print(
                f"{t['name']:24} osm {t.get('ele')} mv p99 {np.percentile(q, 99) if len(q) > 20 else 0:.0f} n{len(q)} old {zb[ii - 20 : ii + 21, jj - 20 : jj + 21].max():.0f} hull {h[ii, jj]:.0f}"
            )


def hs(z, az=315, al=40):
    gy, gx = np.gradient(z, r)
    az, al = np.radians(az), np.radians(al)
    k = np.stack([-gx, gy, np.ones_like(z)]) / np.sqrt(gx**2 + gy**2 + 1)
    return np.clip(k[0] * np.sin(az) * np.cos(al) + k[1] * np.cos(az) * np.cos(al) + k[2] * np.sin(al), 0, 1) * 255


F = nd.median_filter(f, 5)
im = np.stack([hs(F)] * 3, -1)
im[(T == 0) & ~ok] *= [0.5, 0.5, 1]
cv2.imwrite('/tmp/mv.png', cv2.resize(im, None, fx=0.62, fy=0.62, interpolation=cv2.INTER_AREA))
