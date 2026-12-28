"""The crater of the Villarrica by hand, 640 by 640 m at 1 m. The shape follows the lines of equal height that Rosenblatt and others drew from a drone survey in January 2020 (see README.md), read into crater.json. What is smaller than those lines, ledges, gullies and blocks, is made up in the way of the photos.

Writes data/work/z_crater.npy and data/web/crater.bin, crater.avif."""

import json, sys, numpy as np
from scipy import ndimage as nd
from PIL import Image
from grid import *
from terrain import cells, sample, step, CONE
import pack

BOX = (-320, -320, 320, 320)
N = 640


def noise(n, cell, seed, oct=5, gain=0.5):
    """Smooth random relief from -1 to 1, with details from cell metres down."""
    rg = np.random.default_rng(seed)
    o, a, s = np.zeros((n, n), 'f4'), 1.0, 0
    r = 2 * -BOX[0] / n
    for _ in range(oct):
        k = max(4, int(np.ceil(n * r / cell)) + 4)
        g = nd.zoom(rg.uniform(-1, 1, (k, k)).astype('f4'), cell / r, order=3)[:n, :n]
        o += a * g
        s += a
        a *= gain
        cell /= 2
        if cell < 1.5 * r:
            break
    return o / s


def shape():
    """Heights over the line 0 of the plan, on the grid: the smoothest surface that goes through the lines."""
    import scipy.sparse as sp
    from scipy.sparse.linalg import spsolve

    r, n = 2.5, 256
    P = np.array([(x, y, l) for l, p in json.loads((HERE / 'crater.json').read_text()) for x, y in p])
    i, j = ((BOX[3] - P[:, 1]) / r - 0.5), ((P[:, 0] - BOX[0]) / r - 0.5)
    a, b = np.floor(i).astype(int), np.floor(j).astype(int)
    u, v, k = i - a, j - b, np.arange(len(P))
    A = sp.csr_matrix(
        (
            np.concatenate([(1 - u) * (1 - v), (1 - u) * v, u * (1 - v), u * v]),
            (np.tile(k, 4), np.concatenate([a * n + b, a * n + b + 1, a * n + n + b, a * n + n + b + 1])),
        ),
        (len(P), n * n),
    )
    D = sp.diags([1.0, -2.0, 1.0], [-1, 0, 1], (n, n), format='lil')
    D[0], D[-1] = 0, 0
    G = sp.diags([-1.0, 1.0], [0, 1], (n - 1, n))
    I = sp.identity(n)
    E = sp.kron(G, G)
    B = sp.kron(I, D)
    F = sp.kron(D, I)
    # a little tension, so that it does not swing between the lines
    T1, T2 = sp.kron(I, G), sp.kron(G, I)
    K = B.T @ B + F.T @ F + 2 * E.T @ E + 0.02 * (T1.T @ T1 + T2.T @ T2) + 3 * A.T @ A
    z = spsolve(K.tocsc(), 3 * A.T @ P[:, 2]).reshape(n, n)
    return nd.zoom(z, 2.5, order=3, grid_mode=True, mode='nearest').astype('f4')


def lip(A):
    """Distance of the crest from the middle of the crater, by direction (0 is east, pi/2 is north): between the lines 0 of the plan."""
    d = np.radians([-180, -150, -120, -90, -60, -30, 0, 30, 60, 90, 120, 150, 180])
    r = [102, 96, 92, 97, 99, 101, 96, 92, 91, 92, 98, 104, 102]
    return np.interp(A, d, r)


def build():
    X, Y = cells(BOX, 1)
    x, y = X - 6, Y - 2
    R, A = np.hypot(x, y), np.arctan2(y, x)
    z = shape()
    # height 0 of the plan over the sea: the ring around the crater must lie on the 30 m terrain
    c = np.load(WORK / 'z_cone.npy')
    q = sample(c, CONE, 10, X, Y, 1)
    ring = (np.hypot(X, Y) > 165) & (np.hypot(X, Y) < 195)
    base = float(np.median((q - z)[ring]))
    print('height 0 is at', round(base, 1))
    n1, n2, n3 = noise(N, 60, 1), noise(N, 17, 2), noise(N, 5, 3, 3)
    c1 = noise(N, 34, 5, 3)
    # The pit at the bottom has steep walls, as in the photos from above. The survey ends in a point
    h = z + n2 * 3 * step(75, 50, R)
    t = ((-26 - h) / 50).clip(0, 1)
    z = np.where((h < -26) & (R < 60), -26 - 52 * step(0.0, 0.66, t), z)
    # The crest: a low wall of welded lava, steep on the inside
    L = lip(A) + c1 * 11 + n2 * 4
    e = R - L
    z += np.where(e > 0, np.exp(-((e / 22) ** 2)), step(-9, 0, e) * 0.9 + 0.1 * step(-30, 0, e)) * (6.0 + 2.5 * n1)
    deep = step(1, -5, e)
    # Loose stones slide down in the east and the north-east. Elsewhere the walls are beds of lava: cliffs and ledges
    loose = step(-0.1, 0.9, np.cos(A - 0.3) + 0.5 * n1) * step(2, -8, z) * step(-44, -28, z)
    gy, gx = np.gradient(nd.gaussian_filter(z, 4))
    steep = step(0.22, 0.75, np.hypot(gx, gy))
    w = z + c1 * 13 + n2 * 4.0
    for h, k in ((15.0, 0.85), (6.1, 0.55)):
        t = w / h
        f = t - np.floor(t)
        led = (np.floor(t) + step(0.34, 0.74, f)) * h - w
        z = z + led * k * deep * steep * (1 - 0.9 * loose)
    # gullies that run down to the vent
    g = np.abs(noise_ring(A + n1 * 0.16 + n2 * 0.05, R, 7))
    z += deep * steep * (n2 * 2.4 + n3 * 1.0) * (1 - 0.6 * loose) - deep * steep * g * 2.4
    # blocks on the flat parts and on the crest
    z += (1 - steep) * deep * (n2 * 1.8 + n3 * 1.1) + np.exp(-((e / 12) ** 2)) * (n2 * 1.6 + n3 * 1.2)
    z += step(8, 40, e) * (n1 * 0.8 + n2 * 0.4 + n3 * 0.15)
    # meets the terrain
    k = step(120, 300, np.hypot(X, Y))
    z = (z + base) * (1 - k) + q * k
    print(
        'highest',
        round(float(z.max()), 1),
        'crest',
        [round(float(v)) for v in (z[np.abs(e) < 2].min(), np.median(z[np.abs(e) < 2]))],
        'bottom',
        round(float(z[R < 40].min()), 1),
        'terrain 30 m',
        q.max(),
    )
    return z.astype('f4'), base, X, Y, R, A, deep, loose


def noise_ring(a, r, seed):
    rg = np.random.default_rng(seed)
    o = 0
    for n, w in ((9, 1.0), (17, 0.7), (33, 0.45), (57, 0.25)):
        o = o + w * np.sin(n * a + rg.uniform(0, 6.3) + 0.012 * r * rg.uniform(-1, 1))
    return o / 2.4


def sky(z, dirs=20, far=140):
    """How much of the sky each point sees, 0 to 1."""
    o = np.zeros_like(z)
    for i in range(dirs):
        a = 2 * np.pi * i / dirs
        m = np.zeros_like(z)
        d = 1.5
        while d < far:
            s = nd.shift(z, (np.sin(a) * d, np.cos(a) * d), order=1, mode='nearest')
            np.maximum(m, (s - z) / d, out=m)
            d *= 1.35
        o += 1 - np.sin(np.arctan(m))
    return o / dirs


def paint(z, base, X, Y, R, A, deep, loose):
    """Colours of the photos: grey and brown lava, red where it was burnt, yellow and green at the vents of gas, snow outside."""
    gy, gx = np.gradient(z)
    sl = 1 - 1 / np.sqrt(1 + gx * gx + gy * gy)
    h = z - base
    n1, n2, n3, n4 = noise(N, 70, 11), noise(N, 23, 12), noise(N, 8, 13, 3), noise(N, 40, 14)
    mix = lambda c, col, k: c * (1 - k[None]) + np.array(col, 'f4')[:, None, None] * k[None]
    c = np.zeros((3, N, N), 'f4') + np.array([0.062, 0.056, 0.053], 'f4')[:, None, None]
    c = mix(c, (0.105, 0.095, 0.085), step(-0.15, 0.35, n2) * 0.7 * (0.35 + 0.65 * deep))
    # beds: lighter and darker lava
    b = np.sin((h + n1 * 9 + n2 * 3) * 0.85) * 0.5 + 0.5
    c = c * (0.74 + 0.48 * b)[None] ** deep[None]
    west = np.cos(A - 2.7)
    red = step(0.0, 0.30, n4 + 0.16 * west) * deep * step(-48, -20, h)
    c = mix(c, (0.128, 0.064, 0.047), red * 0.62 * (0.55 + 0.9 * step(-0.1, 0.25, n3)).clip(0, 1))
    pale = step(0.02, 0.32, -n4 + 0.10 * west) * deep * step(-52, -30, h) * step(12, 0, h) * (1 - loose)
    c = mix(c, (0.235, 0.198, 0.172), pale * 0.60)
    yellow = step(0.02, 0.30, n1 * 0.8 + 0.5 * n2) * step(-60, -34, h) * step(14, 0, h) * deep * (1 - 0.7 * loose)
    c = mix(c, (0.150, 0.136, 0.070), yellow * 0.62 * (0.4 + 1.1 * step(-0.05, 0.22, n3)).clip(0, 1))
    c = mix(c, (0.058, 0.052, 0.049), loose * deep * 0.75)
    c = mix(c, (0.026, 0.024, 0.024), step(-52, -72, h))
    c *= (1 + n3 * 0.45)[None]
    # The snow: up to the crest, with ash and stones where the wind leaves them bare. Shade keeps some inside
    e = R - lip(A)
    out = step(-1, 7, e + n2 * 14)
    bare = n2 * 0.55 + n3 * 0.40 + step(62, 0, e) * 0.62 - 0.42 + 0.26 * np.cos(A - 0.9)
    s = out * step(0.24, -0.02, bare + sl * 1.2)
    shelf = step(0.16, 0.05, sl) * step(-0.05, 0.25, n4 - 0.30 * np.sin(A)) * deep * step(-20, -4, h)
    s = np.maximum(s, shelf * step(-0.05, 0.12, n2) * 0.92)
    ash = (0.84 + 0.22 * n2 + 0.10 * n3)[None]
    return mix(c, (0.76, 0.79, 0.83), s) * np.where(s[None] > 0.5, ash, 1), s


def main():
    z, base, X, Y, R, A, deep, loose = build()
    np.save(WORK / 'z_crater.npy', z)
    v = sky(z)
    c, s = paint(z, base, X, Y, R, A, deep, loose)
    look(z, c, v)
    WEB.mkdir(exist_ok=True)
    # The sky that reaches each point goes into the colour: the page has no other shade for the bottom
    p = np.clip(c * (0.25 + 0.75 * v)[None], 0, 1)
    p = np.stack([nd.zoom(a, 2, order=1, grid_mode=True, mode='nearest') for a in p])
    p = np.where(p < 0.0031308, p * 12.92, 1.055 * p ** (1 / 2.4) - 0.055)
    im = Image.fromarray((np.clip(p, 0, 1) * 255 + 0.5).astype('u1').transpose(1, 2, 0))
    im.save(WEB / 'crater.avif', quality=82, speed=6, subsampling='4:4:4')
    im.resize((N, N), Image.LANCZOS).save(WEB / 'crater-m.avif', quality=80, speed=6)
    # heights at the corners of the cells
    e = np.pad(z, 1, 'edge')
    e = (e[:-1, :-1] + e[1:, :-1] + e[:-1, 1:] + e[1:, 1:]) / 4
    for sfx, m in (('', 1), ('-m', 2)):
        q = nd.gaussian_filter(e, 0.6)[::m, ::m] if m > 1 else e
        b0 = float(np.floor(q.min()))
        g = dict(x0=BOX[0], z0=-BOX[3], step=m, rows=q.shape[0], cols=q.shape[1], unit=0.05, base=b0)
        pack.write(f'crater{sfx}.bin', dict(ground=g), [pack.grid(q - b0, 0.05)])
    pack.manifest()


def look(z, c, v):
    """A quick picture from above, lit from the north-west, to check the shape without the page."""
    gy, gx = np.gradient(z)
    e, a = np.radians(50), np.radians(-50)
    s = np.sin(a) * np.cos(e), np.cos(a) * np.cos(e), np.sin(e)
    i = ((-gx * s[0] + gy * s[1] + s[2]) / np.sqrt(1 + gx * gx + gy * gy)).clip(0)
    p = c * (i * 2.2 + 0.7 * v)[None]
    im = lambda p: Image.fromarray((np.clip(p, 0, 1) ** (1 / 2.2) * 255).astype('u1').transpose(1, 2, 0))
    g = np.repeat(((i * 0.8 + 0.2 * v) * 0.7)[None], 3, 0)
    o = Image.new('RGB', (N * 2, N))
    o.paste(im(p), (0, 0))
    o.paste(im(g), (N, 0))
    o.save(WORK / 'crater_look.png')


if __name__ == '__main__':
    main()
