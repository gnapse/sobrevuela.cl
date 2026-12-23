"""Rano Raraku from the drone model of Lipo and others (2025): heights at 1 m and colour at 0.5 m, seen from above."""

import pickle, struct, io, numpy as np
from PIL import Image
from grid import *

O = (5180, -950)
S = 1200  # west and south edge from the origin, and size, in metres


def main():
    o = pickle.load(open(RAW / 'raraku_l5.pkl', 'rb'))
    ids = sorted({k.split('/')[1] for k in o if 'geometries' in k})
    import json

    n = 2 * S
    Z = np.full((n, n), -1e9, 'f4')
    Cc = np.zeros((n, n, 3), 'f4')
    for i in ids:
        g = o[f'nodes/{i}/geometries/0.bin.gz']
        nv = struct.unpack('<I', g[:4])[0]
        c = json.loads(o[f'nodes/{i}/3dNodeIndexDocument.json.gz'])['mbs']
        p = np.frombuffer(g, '<f4', nv * 3, 8).reshape(-1, 3, 3).astype('f8')
        uv = np.frombuffer(g, '<f4', nv * 2, 8 + nv * 12).reshape(-1, 3, 2)
        im = np.asarray(Image.open(io.BytesIO(o[f'nodes/{i}/textures/0.jpg'])).convert('RGB').reduce(2)).astype('f4')
        h, w = im.shape[:2]
        x = (p[..., 0] + c[0] - C[0] - O[0]) * 2
        y = n - (p[..., 1] + c[1] - C[1] - O[1]) * 2
        z = p[..., 2] + c[2]
        for a in range(0, len(x), 20000):  # sample every triangle on a regular pattern dense enough for 0.5 m pixels
            X, Y, Zz, T = x[a : a + 20000], y[a : a + 20000], z[a : a + 20000], uv[a : a + 20000]
            L = np.maximum(np.ptp(X, 1), np.ptp(Y, 1))
            K = np.clip(np.ceil(L * 1.6), 1, 60).astype(int)
            for k in np.unique(K):
                m = K == k
                b = (np.arange(k) + 0.5) / k
                u, v = np.meshgrid(b, b)
                q = (u + v) < 1 + 1e-9
                u, v = u[q], v[q]
                if k == 1:
                    u = v = np.array([1 / 3])
                B = np.stack([1 - u - v, u, v])
                px = X[m] @ B
                py = Y[m] @ B
                pz = (Zz[m] @ B).ravel()
                tu = (T[m][..., 0] @ B).ravel()
                tv = (T[m][..., 1] @ B).ravel()
                r = py.ravel().astype(int)
                c_ = px.ravel().astype(int)
                ok = (r >= 0) & (r < n) & (c_ >= 0) & (c_ < n)
                r, c_, pz, tu, tv = r[ok], c_[ok], pz[ok], tu[ok], tv[ok]
                s = np.argsort(pz)
                r, c_, pz, tu, tv = r[s], c_[s], pz[s], tu[s], tv[s]
                up = pz >= Z[r, c_]
                r, c_, pz, tu, tv = r[up], c_[up], pz[up], tu[up], tv[up]
                Z[r, c_] = pz
                Cc[r, c_] = im[(tv * h).astype(int).clip(0, h - 1), (tu * w).astype(int).clip(0, w - 1)]
    np.savez_compressed(WORK / 'raraku.npz', z=np.where(Z < -1e8, np.nan, Z), c=Cc.astype('u1'))
    print('covered', (Z > -1e8).mean(), np.nanmin(np.where(Z < -1e8, np.nan, Z)), Z.max())


if __name__ == '__main__':
    main()
