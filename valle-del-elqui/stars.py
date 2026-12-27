"""The sky of the night view: the stars of the HYG catalogue up to magnitude 8, and the Milky Way of NASA. Writes data/web/stars.bin, milky.avif and, in the header of stars.bin, how the sky is turned over Cerro Tololo at the moment in WHEN."""

import csv, io, numpy as np
from datetime import datetime
from PIL import Image
from grid import *
import pack

WHEN = datetime(2026, 4, 18, 3, 20)  # UTC: 17 April 2026, 23:20 in Chile (UTC−4)
LAT, LON = -30.1690, -70.8063
FAINT = 8


def turn():
    """From the equator of 2000 to the scene: x east, y up, z south."""
    d = (WHEN - datetime(2000, 1, 1, 12)).total_seconds() / 86400
    T = d / 36525
    s = lambda x: np.radians(x / 3600)
    ze, z, th = s(2306.2181 * T), s(2306.2181 * T), s(2004.3109 * T)  # precession, 1976
    Rz = lambda a: np.array([[np.cos(a), np.sin(a), 0], [-np.sin(a), np.cos(a), 0], [0, 0, 1]])
    Ry = lambda a: np.array([[np.cos(a), 0, -np.sin(a)], [0, 1, 0], [np.sin(a), 0, np.cos(a)]])
    P = Rz(-z) @ Ry(th) @ Rz(-ze)
    l = np.radians((280.46061837 + 360.98564736629 * d + LON) % 360)
    a = np.radians(LAT)
    east = [-np.sin(l), np.cos(l), 0]
    up = [np.cos(a) * np.cos(l), np.cos(a) * np.sin(l), np.sin(a)]
    north = [-np.sin(a) * np.cos(l), -np.sin(a) * np.sin(l), np.cos(a)]
    return np.array([east, up, -np.array(north)]) @ P


def unit(ra, dec):
    ra, dec = np.radians(ra), np.radians(dec)
    return np.stack([np.cos(dec) * np.cos(ra), np.cos(dec) * np.sin(ra), np.sin(dec)], -1)


def color(bv):
    """Colour of a star of this B−V, linear: the temperature of Ballesteros (2012), and the light of a black body at three wavelengths."""
    bv = np.clip(bv, -0.3, 1.9)
    t = 4600 * (1 / (0.92 * bv + 1.7) + 1 / (0.92 * bv + 0.62))
    b = lambda n: n**-5.0 / (np.exp(14388 / (n * t)) - 1)
    c = np.stack([b(0.61), b(0.55), b(0.465)], -1) / np.array(
        [
            0.61**-5 / (np.exp(14388 / 0.61 / 6500) - 1),
            0.55**-5 / (np.exp(14388 / 0.55 / 6500) - 1),
            0.465**-5 / (np.exp(14388 / 0.465 / 6500) - 1),
        ]
    )
    return c / c.max(-1, keepdims=True)


def main():
    M = turn()
    f = lambda v, d=0.0: float(v) if v else d
    R = [
        (f(r['ra']) * 15, f(r['dec']), f(r['mag'], 99), f(r['ci'], 0.6), r['proper'])
        for r in csv.DictReader(open(RAW / 'sky/hyg.csv.gz'))
        if r['id'] != '0'
    ]
    R = [r for r in R if r[2] < FAINT]
    ra, dec, m, ci = np.array([r[:4] for r in R]).T
    v = unit(ra, dec) @ M.T
    k = (v[:, 1] > -0.06) & (m > -2)
    say = lambda n, u: print(
        n,
        'altitude',
        np.degrees(np.arcsin(u[1])).round(1),
        'azimuth',
        (np.degrees(np.arctan2(u[0], -u[2])) % 360).round(1),
    )
    for n in ('Acrux', 'Rigil Kentaurus', 'Hadar', 'Antares', 'Canopus', 'Spica', 'Sirius'):
        i = next((i for i, r in enumerate(R) if r[4] == n), None)
        if i is not None:
            say(n, v[i])
    say('centre of the galaxy', M @ unit(266.405, -28.936))
    v, m, c = v[k], m[k], color(ci[k])
    o = m.argsort()
    v, m, c = v[o], m[o], c[o]
    print(len(m), 'stars')
    pack.write(
        'stars.bin',
        dict(n=len(m), eq=M.T.ravel().round(7).tolist()),
        [pack.planes(((v[:, i] + 1) * 32767).round(), 2) for i in range(3)]
        + [pack.planes(((m + 2) * 25).round(), 1)]
        + [pack.planes((c[:, i] * 255).round(), 1) for i in range(3)],
    )
    import OpenEXR

    with OpenEXR.File(str(RAW / 'sky/mw4k.exr')) as e:
        a = e.channels()
        a = a['RGB'].pixels if 'RGB' in a else np.stack([a[x].pixels for x in 'RGB'], -1)
    a = np.nan_to_num(np.asarray(a, 'f4')).clip(0)
    print('milky way', a.shape, np.percentile(a, [5, 50, 95, 99.9]).round(4))
    top = np.percentile(a, 99.95)
    Image.fromarray(((a / top).clip(0, 1) ** 0.5 * 255 + 0.5).astype('u1')).save(
        WEB / 'milky.avif', quality=78, speed=6
    )
    print('milky.avif', round((WEB / 'milky.avif').stat().st_size / 1e6, 2), 'MB')
    pack.manifest()


main()
