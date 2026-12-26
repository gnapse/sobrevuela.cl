"""Ground colour. CBERS-4A of 17 November 2025 (2 m grey, 8 m colour), moved onto Sentinel-2 and with its colours. Then the houses are taken out, because the page draws its own.

ground.py sharp: writes data/work/c_bay.npy, reflectance x 10000 at 2 m, red, green, blue, near infrared.
ground.py bare: g_bay.npy without buildings."""

import sys, time, numpy as np
from scipy import ndimage as nd
from grid import *
import reg

Y = '2025'
R = 2


def s2():
    return np.stack([np.load(RAW / f's2/{b}.npy') for b in ('B04', 'B03', 'B02', 'B08')]).clip(1000) / 10000 - 0.1


def down(a, k):
    return a.reshape(a.shape[0] // k, k, a.shape[1] // k, k).mean((1, 3))


def sharp():
    t0 = time.time()
    S = s2()
    k = np.load(WORK / f'shift_{Y}.npy')
    from concurrent.futures import ThreadPoolExecutor

    with ThreadPoolExecutor(4) as e:
        A = np.stack(list(e.map(lambda b: reg.warp2(Y, b, BAY, R, k), (3, 2, 1, 4))))
    print('warped', round(time.time() - t0))
    # colours of Sentinel-2: one line for each band, then the wide differences
    for i in range(4):
        a, s = down(A[i], 5), S[i]
        m = (s > 0.02) & (s < 0.45)
        b = nd.gaussian_filter(a, 0.6)
        g = np.std(s[m]) / np.std(b[m])
        A[i] = (A[i] - b[m].mean()) * g + s[m].mean()
        a = down(A[i], 5).clip(0.01)
        f = nd.gaussian_filter(s, 6) / nd.gaussian_filter(a, 6)
        print('band', i, 'gain', g.round(5), 'after', np.corrcoef(a[m], s[m])[0, 1].round(3))
        A[i] = (A[i] * nd.zoom(f, 5, order=1).clip(0.6, 1.6)).clip(0.008)
    if (RAW / f'cbers/{Y}_0.npz').exists():
        ref = nd.zoom(S[0], 2, order=1)
        kp = reg.field(Y, 0, ref, 5, n=200)
        p = reg.warp2(Y, 0, BAY, R, kp)
        # the dark end of the grey band is haze: take it off
        w = A[:3].mean(0)
        b = nd.gaussian_filter(p, 1.6)
        x, y = b[::7, ::7].ravel(), w[::7, ::7].ravel()
        m = (y > 0.03) & (y < 0.4)
        c = np.polyfit(x[m], y[m], 1)
        p, b = (np.polyval(c, v).clip(0.012) for v in (p, b))
        print('grey', c, 'corr', np.corrcoef(x[m], y[m])[0, 1].round(3))
        A *= (p / b).clip(0.35, 2.6)
    np.save(WORK / 'c_bay.npy', (A * 10000).clip(0, 9999).astype('u2'))
    print('done', round(time.time() - t0))


def masks():
    """Buildings, a little wider than their outlines, on the 2 m grid."""
    import shapely
    from rasterio.features import rasterize
    from terrain import read, tab, tr

    _, G = read(f"select ST_AsWKB(geom) from {tab('b')}")
    G = shapely.buffer(shapely.make_valid(G), 1.6)
    return rasterize(
        [(g, 1) for g in G if not g.is_empty], out_shape=grid(BAY, R)[1], transform=tr(BAY, R), dtype='u1'
    ).astype(bool)


def bare():
    from terrain import sea

    A = np.load(WORK / 'c_bay.npy').astype('f4') / 10000
    B, W = masks(), sea(BAY, R)
    H, W_ = A.shape[1:]
    lum = A[:3].mean(0)
    ndvi = (A[3] - A[0]) / (A[3] + A[0])
    hard = (lum > 0.24) & (ndvi < 0.25)  # roofs without an outline
    bad = B | nd.binary_dilation(W, iterations=2)
    out = []
    ok = ~bad
    for i in range(3):
        a = np.where(ok, A[i], 0)
        f, w = np.zeros_like(a), np.zeros_like(a)
        # what is near counts more
        for s, q in ((3, 1.0), (8, 0.05), (24, 0.002), (80, 1e-5)):
            d = max(1, s // 4)
            aa, kk = (down(v[: H // d * d, : W_ // d * d], d) if d > 1 else v for v in (a, ok.astype('f4')))
            aa, kk = nd.gaussian_filter(aa, s / d), nd.gaussian_filter(kk, s / d)
            z = [H / aa.shape[0], W_ / aa.shape[1]]
            if d > 1:
                aa, kk = (nd.zoom(v, z, order=1)[:H, :W_] for v in (aa, kk))
            f += q * aa
            w += q * kk
        f /= w + 1e-9
        out.append(np.where(ok, A[i], f))
    G = np.stack(out)
    # very bright or very dark spots left on the ground are cars, sheds and shadows
    m = np.stack([nd.uniform_filter(g, 9) for g in G])
    l, lm = G.mean(0), m.mean(0)
    G *= (l.clip(lm * 0.62, lm * 1.45)) / l.clip(0.005)
    np.save(WORK / 'g_bay.npy', (G * 10000).clip(0, 9999).astype('u2'))
    np.save(WORK / 'ndvi.npy', ndvi.astype('f2'))


if __name__ == '__main__':
    for k in sys.argv[1:] or ('sharp', 'bare'):
        globals()[k]()
