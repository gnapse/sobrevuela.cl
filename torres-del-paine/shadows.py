"""Heights measured from shadows. The open terrain models have holes at the steepest peaks. But each clear satellite date shows how far the shadow of a ridge
reaches over ground whose height is known, and the sun's position gives the height of what casts it. Every sunlit pixel says: nothing between here and the sun rises
above this ray. The lowest of those limits over all dates is a ceiling that touches the ridges."""

import json, numpy as np
from datetime import datetime
from scipy import ndimage as nd
from concurrent.futures import ThreadPoolExecutor
from grid import *
from heights import dem

B = (-14000, -12000, 10000, 12000)
R = 10


def sun(t, lat=-50.97, lon=-73.05):
    """Azimuth and elevation of the sun, in degrees, with refraction. NOAA formulas."""
    d = datetime.fromisoformat(t.replace('Z', '+00:00'))
    jd = d.timestamp() / 86400 + 2440587.5
    T = (jd - 2451545) / 36525
    r = np.radians
    L = (280.46646 + T * (36000.76983 + T * 0.0003032)) % 360
    M = r(357.52911 + T * (35999.05029 - 0.0001537 * T))
    e = 0.016708634 - T * 0.000042037
    c = np.sin(M) * (1.914602 - T * 0.004817) + np.sin(2 * M) * 0.019993 + np.sin(3 * M) * 0.000289
    o = r(125.04 - 1934.136 * T)
    lam = r(L + c - 0.00569 - 0.00478 * np.sin(o))
    ep = r(23.439291 - T * 0.0130042 + 0.00256 * np.cos(o))
    dec = np.arcsin(np.sin(ep) * np.sin(lam))
    y = np.tan(ep / 2) ** 2
    l = r(L)
    eq = 4 * np.degrees(
        y * np.sin(2 * l)
        - 2 * e * np.sin(M)
        + 4 * e * y * np.sin(M) * np.cos(2 * l)
        - y * y / 2 * np.sin(4 * l)
        - 1.25 * e * e * np.sin(2 * M)
    )
    m = d.hour * 60 + d.minute + d.second / 60 + eq + 4 * lon
    h = r(m / 4 - 180)
    la = r(lat)
    el = np.arcsin(np.sin(la) * np.sin(dec) + np.cos(la) * np.cos(dec) * np.cos(h))
    az = np.arctan2(-np.sin(h) * np.cos(dec), np.sin(dec) * np.cos(la) - np.cos(dec) * np.sin(la) * np.cos(h))
    E = np.degrees(el)
    return np.degrees(az) % 360, E + 1.02 / np.tan(r(E + 10.3 / (E + 5.11))) / 60


def known():
    """The three terrain models where at least two agree, and where they do."""
    Z = np.stack([dem(k, *B, R) for k in ('cop', 'aw', 'nasa')])
    wb = dem('WBM', *B, R) > 0.5
    q = np.abs(Z[0] - Z[1])
    m = nd.median_filter(np.median(Z, 0), 3)
    rough = nd.uniform_filter(q, 7)
    ok = (rough < 14) & (nd.uniform_filter(np.abs(Z[0] - Z[2]), 7) < 40)
    z = np.where(ok, 0.65 * Z[0] + 0.35 * Z[1], m)
    return Z, z, ok & ~nd.binary_dilation(wb, iterations=2), wb


def light(k):
    a = np.load(RAW / f'sh/{k}.npy').astype('f4')
    b, r, n = np.clip(a * 1e-4 - 0.1, 0.001, 2)
    v = (a > 0).all(0)
    q = b / n
    lit = v & (q < 0.98) & (n > 0.10)
    dark = v & (q > 1.18)
    return nd.binary_erosion(lit, iterations=2), nd.binary_opening(dark, iterations=1)


def scan(z, ok, lit, az, el):
    """Ceiling at each point from all the sunlit ground on the side away from the sun."""
    A = np.radians(az)
    n = z.shape[0]
    s = int(n * 1.42) + 4
    t, u = np.mgrid[0:s, 0:s] - s / 2.0  # t runs towards the sun, u across
    # row (south) and column (east) in the source
    ro, co = n / 2 - t * np.cos(A) + u * np.sin(A), n / 2 + t * np.sin(A) + u * np.cos(A)
    src = np.where(ok & lit, z, 99999.0).astype('f4')
    g = nd.map_coordinates(src, [ro, co], order=0, cval=99999.0)
    step = R * np.tan(np.radians(el))
    o = np.empty_like(g)
    h = np.full(s, 99999.0, 'f4')
    for i in range(s):
        h = np.minimum(h + step, g[i])
        o[i] = h
    yy, xx = np.mgrid[0:n, 0:n] - n / 2.0
    # back: t = -y cos + x sin ; u = y sin + x cos
    T, U = -yy * np.cos(A) + xx * np.sin(A) + s / 2, yy * np.sin(A) + xx * np.cos(A) + s / 2
    return nd.map_coordinates(o, [T, U], order=0, cval=99999.0)


def main():
    Z, z, ok, wb = known()
    D = json.load(open(RAW / 'sh_dates.json'))
    skip = {'2021-02-06S2B'}
    K = [k for k in sorted(D) if k not in skip]

    def one(k):
        az, el = sun(D[k])
        lit, dark = light(k)
        lit &= ~wb
        # tolerance: the ground heights are good to a few metres
        return scan(z + 6, ok, lit, az, el), az, el

    with ThreadPoolExecutor(6) as e:
        O = list(e.map(one, K))
    H = np.sort(np.stack([o[0] for o in O]), 0)
    print([(k, round(o[1], 1), round(o[2], 1)) for k, o in zip(K, O)][:4])
    np.savez(WORK / 'hull.npz', h1=H[0], h2=H[1], h3=H[2], h5=H[4], z=z, ok=ok, Z=Z)
    return H, z, ok


if __name__ == '__main__':
    main()
