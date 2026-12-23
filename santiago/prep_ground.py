"""Albedo textures (snow from NDSI, relief shading removed), terrain heights, tree positions."""

import numpy as np, os
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
from scipy import ndimage as nd
from ground import G, band
from park import park
from shapely import contains_xy

os.makedirs('data/scene', exist_ok=True)
C = (350602, 6301337)
need = [('far', 0, 'B11'), ('near', 0, 'B11'), ('near', 1, 'B08')]
fn = lambda n: f'data/s2/{n[0]}_{n[2]}.npy'
todo = [n for n in need if not os.path.exists(fn(n))]
with ThreadPoolExecutor(3) as e:
    for n, r in zip(todo, e.map(band, todo)):
        np.save(fn(n), r[2])


def norm(z, r):
    gy, gx = np.gradient(z, r)
    n = np.stack([-gx, gy, np.ones_like(z)])
    return n / np.linalg.norm(n, axis=0)  # E,N,up


az, al = np.radians(39), np.radians(37.3)
S = np.array([np.sin(az) * np.cos(al), np.cos(az) * np.cos(al), np.sin(al)])
for k in ('far', 'near'):
    x0, y0, x1, y1, r = G[k]
    z = np.load(f'data/dem/{k}.npy')
    a = np.load(f'data/s2/{k}.npy')
    b11 = np.load(fn((k, 0, 'B11')))
    if k == 'near':
        from rasterio.features import rasterize  # noqa

        h = np.load('data/ob/h.npy', mmap_mode='r')[1]
        d = np.zeros(z.shape, 'f4')
        q = np.asarray(h)[: h.shape[0] // 5 * 5, : h.shape[1] // 5 * 5].reshape(h.shape[0] // 5, 5, -1, 5).mean((1, 3))
        i = (y1 - 6313000) // 10
        j = (333000 - x0) // 10
        d[i : i + q.shape[0], j : j + q.shape[1]] = q
        u = np.clip(nd.gaussian_filter(d, 15) * 8, 0, 1)  # urban weight
        o = nd.gaussian_filter(nd.grey_opening(nd.gaussian_filter(z, 1.5), 21), 8)
        s = np.clip(1.6 - np.hypot(*np.gradient(nd.gaussian_filter(z, 12), 10)) * 9, 0, 1)
        e = x0 + r * (np.arange(z.shape[1]) + 0.5) - C[0]
        n_ = y1 - r * (np.arange(z.shape[0]) + 0.5) - C[1]
        for hx, hn, hr in (
            (-3380, -2634, 230),
            (-3498, -562, 300),
        ):  # Cerro Santa Lucia and Cerro Blanco are hills, not buildings
            s *= np.clip((np.hypot(e[None] - hx, n_[:, None] - hn) - hr) / 80, 0, 1)
        z = z * (1 - u * s) + o * u * s
        # level the ground under the landmarks drawn by landmarks.py: centre, direction of the long axis, half sizes, fade
        for hx, hn, ax, ay, hu, hv, fd in (
            (-4342.3, -2907.1, 0.148, -0.989, 62, 102, 70),
            (-276, -5277, 0.112, 0.9937, 106, 152, 50),
            (8937, -6459, 0, 1, 34, 34, 45),
        ):
            U = ay * (e[None] - hx) - ax * (n_[:, None] - hn)
            V = ax * (e[None] - hx) + ay * (n_[:, None] - hn)
            w = np.clip(1 - np.hypot(np.maximum(abs(U) - hu, 0), np.maximum(abs(V) - hv, 0)) / fd, 0, 1)
            w = w * w * (3 - 2 * w)
            z = z * (1 - w) + w * z[w > 0.99].mean()
        z = z.astype('f4')
    n = norm(z, r)
    ci = np.clip(np.tensordot(S, n, 1), 0, 1)
    corr = np.clip((S[2] + 0.25) / (ci + 0.25), 0.5, 2.6)
    alb = a * corr
    nds = (a[1] - b11) / (a[1] + b11 + 1e-4)
    sn = np.clip((nds - 0.15) / 0.35, 0, 1) * np.clip((a[1] - 0.07) / 0.1, 0, 1)
    sn *= np.clip((nd.gaussian_filter(z, 2) - 1000) / 300, 0, 1)
    alb = alb * (1 - sn) + np.array([0.86, 0.89, 0.93])[:, None, None] * sn
    srgb = lambda v: np.where(v < 0.0031308, v * 12.92, 1.055 * np.clip(v, 1e-6, 1) ** (1 / 2.4) - 0.055)
    Image.fromarray((np.clip(srgb(np.clip(alb, 0, 1)), 0, 1) * 255).astype('u1').transpose(1, 2, 0)).save(
        f'data/scene/{k}.png', compress_level=1
    )
    E = x0 + r * (np.arange(z.shape[1]) + 0.5) - C[0]
    N = y1 - r * (np.arange(z.shape[0]) + 0.5) - C[1]
    zc = z - (E[None] ** 2 + N[:, None] ** 2) * 0.87 / (2 * 6371000)
    Image.fromarray(((norm(zc, r) * 0.5 + 0.5) * 255).round().astype('u1').transpose(1, 2, 0)).save(
        f'data/scene/{k}_n.png', compress_level=1
    )
    st = 2 if k == 'far' else 2
    zc[::st, ::st].astype('<f4').tofile(f'data/scene/{k}_z.bin')
    print(k, zc[::st, ::st].shape, E[0], N[0], r * st)
    if k == 'near':
        np.save('data/scene/near_z.npy', zc)
        np.save('data/scene/near_alb.npy', alb.astype('f4'))
        nir = np.load(fn((k, 1, 'B08')))
        ndvi = (nir - a[0]) / (nir + a[0] + 1e-3)
        print('ndvi pct', np.percentile(ndvi, [10, 50, 90]))
        pres = np.repeat(np.repeat(d, 1, 0), 1, 1)
        rg = np.random.default_rng(3)
        P = []
        I, J = np.nonzero(
            (E[None] > -13000) & (E[None] < 11000) & (N[:, None] > -9500) & (N[:, None] < 8000) & (z < 1150)
        )
        p = np.clip((ndvi[I, J] - 0.22) / 0.35, 0, 1) * np.clip(1 - pres[I, J] * 1.0, 0, 1)
        for _ in range(2):
            m = rg.random(len(I)) < p * 0.55
            ii, jj = I[m], J[m]
            P.append(
                np.stack(
                    [
                        E[jj] + rg.uniform(-5, 5, len(ii)),
                        zc[ii, jj],
                        -(N[ii] + rg.uniform(-5, 5, len(ii))),
                        rg.uniform(3.5, 8, len(ii)),
                    ],
                    1,
                )
            )
        P = np.concatenate(P).astype('<f4')
        ax = np.clip(P[:, 0], -4600, 600)
        far = np.hypot(P[:, 0] - ax, P[:, 2] - (-ax * 0.68)) > 4500  # thin out trees far from the Costanera-Centro line
        far &= rg.random(len(P)) > 0.4
        far &= ~contains_xy(park(), P[:, 0], -P[:, 2])
        P = P[~far]
        # The south, down to La Florida. Its own random numbers, so that the trees above stay where they are
        rg = np.random.default_rng(4)
        I, J = np.nonzero(
            (E[None] > -13000) & (E[None] < 11000) & (N[:, None] > -14000) & (N[:, None] <= -9500) & (z < 1150)
        )
        p = np.clip((ndvi[I, J] - 0.22) / 0.35, 0, 1) * np.clip(1 - pres[I, J], 0, 1)
        for _ in range(2):
            m = rg.random(len(I)) < p * 0.55 * 0.4
            ii, jj = I[m], J[m]
            P = np.concatenate(
                [
                    P,
                    np.stack(
                        [
                            E[jj] + rg.uniform(-5, 5, len(ii)),
                            zc[ii, jj],
                            -(N[ii] + rg.uniform(-5, 5, len(ii))),
                            rg.uniform(3.5, 8, len(ii)),
                        ],
                        1,
                    ).astype('<f4'),
                ]
            )
        P.tofile('data/scene/trees_all.bin')
        print('trees', len(P))
import json


def info(k):
    x0, y0, x1, y1, r = G[k]
    st = r * 2
    return dict(
        cols=((x1 - x0) // r + 1) // 2,
        rows=((y1 - y0) // r + 1) // 2,
        e0=x0 + r / 2 - C[0],
        n0=y1 - r / 2 - C[1],
        step=st,
    )


json.dump({k: info(k) for k in G}, open('data/scene/terrain.json', 'w'))
