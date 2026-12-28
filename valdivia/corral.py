"""The castle of Corral, the basics: a sharp shore with its stones, the paved street under the walls, the terrace of the guns and the sunken lawn behind it. Lines from looking at satellite pictures, moved to fit OpenStreetMap; heights by eye from photos. Writes data/web/corral.avif (0.25 m) and corral.bin (heights every 0.8 m). The walls themselves are in fuertes.js.

Coordinates below are those of the page: x to the east, z to the south."""

import sys
from shapes import *
from export import avif, half, pic
from niebla import poly
import pack

BOX = (-15532, -8166, -15304, -7954)
R = 0.25
S = 0.8
SHORE = [(-15560, 7900), (-15534, 7955), (-15522, 7974), (-15507, 7992), (-15498, 7995), (-15480, 7996), (-15455, 8001), (-15432, 8009), (-15403.5, 8016.5), (-15403, 8024.5), (-15412, 8029), (-15412.5, 8043), (-15406, 8053), (-15396, 8062), (-15382, 8069), (-15371, 8072), (-15352, 8071), (-15328, 8074), (-15326, 8067), (-15290, 8060), (-15290, 8300), (-15700, 8300), (-15700, 7900)]  # fmt: skip
# Foot of the walls, on the street
FOOT = [
    (-15496, 8014),
    (-15466, 8009),
    (-15419, 8019),
    (-15421.5, 8031),
    (-15426, 8036),
    (-15418, 8063.5),
    (-15381, 8081.5),
    (-15368, 8086),
    (-15361, 8076.5),
    (-15319, 8083),
    (-15330, 8128),
    (-15334, 8142),
]
# Line of the guns
GUNS = [(-15493.5, 8019), (-15463.5, 8015), (-15429, 8023), (-15436.5, 8034.5), (-15425, 8069), (-15366, 8094.5), (-15358.5, 8081.5), (-15325, 8088), (-15334, 8117)]  # fmt: skip
TERRACE = GUNS + [(-15338, 8140), (-15372, 8146), (-15394, 8128), (-15393, 8113.5), (-15396, 8109), (-15449, 8057.5), (-15444, 8050), (-15456, 8046), (-15489, 8044)]  # fmt: skip
LAWN = [(-15449, 8057.5), (-15396, 8109), (-15393, 8113.5), (-15394, 8119), (-15424, 8137), (-15441, 8124), (-15460, 8106), (-15466, 8084), (-15459, 8063)]  # fmt: skip
COL = dict(lawn=(0.095, 0.128, 0.040), dry=(0.185, 0.160, 0.072), path=(0.225, 0.190, 0.140), street=(0.235, 0.225, 0.205), stone=(0.165, 0.150, 0.130), road=(0.150, 0.148, 0.142), walk=(0.225, 0.215, 0.195))  # fmt: skip


def main():
    X, Y = cells(BOX, R)
    H, W = X.shape
    rg = np.random.default_rng(7)
    noise = lambda s: nd.gaussian_filter(rg.standard_normal((H, W)).astype('f4'), s / R, mode='wrap') * s / R * 3.5
    n03, n1, n3, n8 = noise(0.35), noise(1), noise(3), noise(8)
    ss = lambda a, b, v: np.clip((v - a) / (b - a), 0, 1) ** 2 * (3 - 2 * np.clip((v - a) / (b - a), 0, 1))

    def dist(p):
        """Metres inside the line, negative outside."""
        m = cover([poly(p)], BOX, R) > 0.5
        return ((nd.distance_transform_edt(m) - nd.distance_transform_edt(~m)) * R).astype('f4')

    z0 = nd.gaussian_filter(sample(np.load(WORK / 'z_bay.npy'), BAY, 5, X, Y), 6)
    d0 = sample(np.load(WORK / 'sd_bay.npy'), BAY, 2.5, X, Y)
    b = np.minimum.reduce([X - BOX[0], BOX[2] - X, Y - BOX[1], BOX[3] - Y])
    e = ss(2, 24, b)
    # The line of the stones is not straight
    sd = d0 * (1 - e) + (dist(SHORE) + 0.35 * n1 + 0.25 * n3) * e
    dt, dl = dist(TERRACE), dist(LAWN)
    df = dist(FOOT + [(-15372, 8150), (-15394, 8128), (-15396, 8109), (-15449, 8057.5), (-15489, 8044)])
    # Street: flat, a little over the tide, to where the ground of the town takes over
    town = -dist(
        [(-15600, 7900), (-15534, 7940), (-15517, 7990), (-15505, 8016)]
        + FOOT[:10]
        + [(-15316, 8092), (-15290, 8092), (-15290, 7900)]
    )
    z = 2.7 + (np.maximum(z0, 2.7) - 2.7) * ss(-6, 10, town)
    z = z + (np.maximum(z, 3.6) - z) * ss(-0.4, 0.4, df)
    lawn = 4.3 + 0.05 * n3
    k = ss(-9, 0.5, dl)
    z = z * (1 - k) + np.minimum(z + 0 * k, lawn) * k
    top = 7.6 - 0.9 * ss(-15440, -15480, X) - 1.3 * ss(-15372, -15352, X) + 0.04 * n3
    k = ss(-0.4, 0.4, dt)
    z = z * (1 - k) + top * k
    # Under the water, and a bank of stones at the shore
    bank = (
        np.interp(sd, [-6, 0, 1.2, 4.2, 5], [-2, -0.3, 0.7, 2.6, 2.7])
        + 0.22 * n1 * ss(5, 2, sd)
        + 0.12 * n03 * ss(5, 2, sd)
    )
    z = np.where(sd < 5, np.minimum(z, bank), z)
    z = np.where(sd < -0.5, -1.6, z)
    z = np.where((sd > 0) | (e < 1), z0 * (1 - e) + z * e, z)
    np.save(WORK / 'corral_z.npy', z.astype('f4'))
    # --- Colour
    c3 = lambda k: np.array(COL[k])[:, None, None]
    mix = lambda A, k, m: A * (1 - m) + (c3(k) if isinstance(k, str) else k) * m
    G = np.stack([sample(v, BAY, 2.5, X, Y) for v in np.load(WORK / 'g_bay.npy').astype('f4')])
    A = G.copy()
    rw = [sample(q, BAY, 2, X, Y) for q in np.load(WORK / 'roads_bay.npy').astype('f4') / 255 * 14 - 6]
    A = mix(A, 'walk', np.clip(0.5 - rw[1] / 0.5, 0, 1) * 0.85)
    A = mix(A, 'road', np.clip(0.5 - rw[0] / 0.5, 0, 1))
    grass = mix(np.broadcast_to(c3('lawn'), (3, H, W)), 'dry', ss(-0.4, 1.4, n8 * 0.7 + n3 * 0.45) * 0.6)
    A = mix(A, 'street', ss(-1, -4, town) * (1 + 0.04 * n1).clip(0.8, 1.1))
    A = mix(A, grass, np.maximum.reduce([ss(-0.2, 0.2, df), ss(-0.2, 0.2, dt), ss(-7, -3, dl)]))
    # the path along the guns, worn by feet
    g = shapely.LineString([(x, -zz) for x, zz in GUNS[2:6]]).buffer(8)
    A = mix(A, 'path', cover([g], BOX, R) * ss(0, 1, dt) * ss(-0.9, 0.7, n3 + 0.5 * n8) * 0.8)
    stones = c3('stone') * (1 + 0.26 * n03 + 0.16 * n1)
    A = mix(A, stones.clip(0.03), ss(4.6, 4.0, sd + 0.3 * n1))
    A = A * (1 - 0.6 * ss(1.4, 0.2, sd)) * (1 + 0.05 * n03 + 0.04 * n1)
    sea = np.median(G[:, d0 < -25], axis=1)[:, None, None]
    w = sea * (1 - ss(-14, -30, d0)) + G * ss(-14, -30, d0)
    m = np.clip(0.5 - sd / 0.4, 0, 1)
    A = A * (1 - m) + w * m
    im = pic(A.clip(0.003), sd, 8)
    avif('corral', im, 76)
    avif('corral-m', half(im), 70)
    im.convert('RGB').save(WORK / 'corral.png')
    for sfx, s in (('', S), ('-m', 2 * S)):
        gx, gy = np.arange(BOX[0], BOX[2] + 0.1, s), np.arange(BOX[3], BOX[1] - 0.1, -s)
        a = nd.gaussian_filter(z, s / R * 0.28)
        q = nd.map_coordinates(
            a,
            [(BOX[3] - gy[:, None] + 0 * gx) / R - 0.5, (gx - BOX[0] + 0 * gy[:, None]) / R - 0.5],
            order=1,
            mode='nearest',
        )
        base = -3
        head = dict(x0=BOX[0], z0=-BOX[3], step=s, rows=q.shape[0], cols=q.shape[1], unit=0.03, base=base)
        pack.write(f'corral{sfx}.bin', dict(ground=head), [pack.grid(q - base, 0.03)])
    pack.manifest()


if __name__ == '__main__':
    main()
