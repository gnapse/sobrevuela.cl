"""Turn data/raw/ into the files the page loads, in data/web/.
python chile/prep.py            everything
python chile/prep.py -45 -40    only the fine tiles in that band"""

import gzip, json, sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
import numpy as np
from PIL import Image
from scipy import ndimage as ni
from grid import *
import shade

D = Path(__file__).parent / 'data'
RAW = D / 'raw'
WEB = D / 'web'
WEB.mkdir(exist_ok=True)
G = 321
UNIT = 5  # height points per side of a fine tile, metres per step
M = 160  # extra pixels round a tile, so that shadows and blurs match at the seams


def load(kind, a, o, ch):
    fs = sorted(RAW.glob(f'{kind}_{a}_{o}_*.npy'), key=lambda p: -int(p.stem.split('_')[-1]))
    z = np.load(fs[0]) if fs else np.zeros(0, 'i2')
    return None if z.size == 0 else z.reshape((ch,) + z.shape[-2:])


def take(kind, west, north, px, py, W, H, ch=1):
    """Resample cells to a grid. px, py: pixels per degree"""
    out = np.zeros((ch, H, W), np.float32)
    X = west + (np.arange(W) + 0.5) / px
    Y = north - (np.arange(H) + 0.5) / py
    for a in range(int(np.floor(Y[-1])), int(np.floor(Y[0])) + 1):
        r = np.flatnonzero((Y >= a) & (Y < a + 1))
        for o in range(int(np.floor(X[0])), int(np.floor(X[-1])) + 1):
            c = np.flatnonzero((X >= o) & (X < o + 1))
            z = load(kind, a, o, ch)
            if z is None or not len(r) or not len(c):
                continue
            n = z.shape[-1]
            fy = (a + 1 - Y[r]) * n - 0.5
            fx = (X[c] - o) * n - 0.5
            for b in range(ch):
                q = z[b].astype(np.float32)
                if n > 1.6 * max(px, py):
                    q = ni.uniform_filter(q, n / max(px, py))
                if kind != 'dem':  # no blending across missing pixels
                    iy = np.clip(np.round(fy), 0, n - 1).astype(int)
                    ix = np.clip(np.round(fx), 0, n - 1).astype(int)
                    v = q[np.ix_(iy, ix)]
                    bad = (
                        ni.map_coordinates(
                            (z[b] == 0).astype(np.float32), np.meshgrid(fy, fx, indexing='ij'), order=1, mode='nearest'
                        )
                        > 0.02
                    )
                    s = ni.map_coordinates(q, np.meshgrid(fy, fx, indexing='ij'), order=1, mode='nearest')
                    out[b][np.ix_(r, c)] = np.where(bad, np.where(v > 0, v, 0), s)
                else:
                    out[b][np.ix_(r, c)] = (
                        ni.map_coordinates(q, np.meshgrid(fy, fx, indexing='ij'), order=1, mode='nearest') / 4
                    )
    return out


def pack(z, f, unit=UNIT):
    q = np.round(z / unit).astype('i4')
    d = np.zeros_like(q)
    p = np.pad(q, ((1, 0), (1, 0)))
    d = p[1:, 1:] - p[1:, :-1] - p[:-1, 1:] + p[:-1, :-1]
    u = ((d << 1) ^ (d >> 31)).astype('u2').ravel()
    f.write_bytes(gzip.compress((u & 255).astype('u1').tobytes() + (u >> 8).astype('u1').tobytes(), 9, mtime=0))


def image(c, f, q):
    Image.fromarray((shade.srgb(c / shade.WHITE) * 255 + 0.5).astype('u1').transpose(1, 2, 0)).save(
        f, quality=q, speed=4
    )


def odd(c):
    """How wrong a colour looks: pink or teal pixels, where one band failed"""
    r, g, b = np.maximum(c, 1)
    return np.maximum(np.minimum(r, b) / g, 0.8 * np.minimum(g, b) / r)


def colour(*a):
    """2021, or 2020 where 2021 has no data or false colours"""
    c = take('s22021', *a, 3)
    b = take('s22020', *a, 3)
    A = (c > 0).all(0)
    B = (b > 0).all(0)
    c = np.where(B & (~A | ((odd(c) > 1.12) & (odd(b) < odd(c) - 0.1) & (c.max(0) > 1200))), b, np.where(A, c, 0))
    r, g, _ = c
    return np.where((np.minimum(r, c[2]) > 1.12 * g) & (c.max(0) > 1500) & (c.max(0) < 4500), 0, c)


def fine(t):
    w, s = t
    n = f'{-w}_{round(-s * 10)}'
    px, py = N / TW, N / TH
    W = N + 2 * M
    a = (w - M / px, s + TH + M / py, px, py, W, W)
    c = colour(*a)
    h = take('dem', *a)[0]
    lat = a[1] - (np.arange(W) + 0.5) / py
    dy = 111132 / py
    dx = 111320 * np.cos(np.radians(lat)) / px
    o, sea = shade.grade(c, h, dx, dy, salt=lat[0] > -29)
    image(o[:, M:-M, M:-M], WEB / f'{n}.avif', 62)
    z = ni.gaussian_filter(np.where(sea, 0, h), 1.6)
    k = np.linspace(0, N, G) + M - 0.5
    z = ni.map_coordinates(z, np.meshgrid(k, k, indexing='ij'), order=1)
    pack(z, WEB / f'{n}.bin')
    return n, float(z.max())


def wide():
    p = 120
    w, s, e, n = WIDE
    W, H = (e - w) * p, (n - s) * p
    a = (w, n, p, p, W, H)
    c = colour(*a)
    h = take('dem', *a)[0]
    lat = n - (np.arange(H) + 0.5) / p
    o, sea = shade.grade(c, h, 111320 * np.cos(np.radians(lat)) / p, 111132 / p, 300, lat > -29)
    image(o, WEB / 'wide.avif', 60)
    z = ni.gaussian_filter(np.where(sea, 0, h), 2.0)
    r = 6
    y = np.arange((n - s) * p // r + 1) * r - 0.5
    x = np.arange((e - w) * p // r + 1) * r - 0.5
    pack(ni.map_coordinates(z, np.meshgrid(y, x, indexing='ij'), order=1, mode='nearest'), WEB / 'wide.bin')
    return dict(west=w, south=s, east=e, north=n, rows=len(y), cols=len(x))


def index():
    T = [t for t in tiles() if (WEB / f'{-t[0]}_{round(-t[1] * 10)}.avif').exists()]
    f = WEB / 'index.json'
    old = json.loads(f.read_text()) if f.exists() else {}
    sz = {p.name: p.stat().st_size for p in WEB.iterdir() if p.suffix in ('.avif', '.bin')}
    f.write_text(
        json.dumps(
            dict(
                old, tiles=T, w=TW, h=TH, grid=G, unit=UNIT, lift=shade.LIFT, white=shade.WHITE, sun=shade.SUN, sizes=sz
            )
        )
    )


if __name__ == '__main__':
    b = list(map(float, sys.argv[1:3])) if len(sys.argv) > 2 else None
    with ProcessPoolExecutor(8) as p:
        wd = None if b else p.submit(wide)
        for n, z in p.map(fine, [t for t in tiles() if not b or b[0] <= t[1] + TH / 2 <= b[1]]):
            print(n, round(z), flush=True)
        if wd:
            (WEB / 'index.json').write_text(json.dumps(dict(wide=wd.result())))
    index()
