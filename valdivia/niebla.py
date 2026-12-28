"""The castle of Niebla, by hand: its rock cut by men, the battery at the edge of the cliff, the wide moat, the lawns and paths. The lines are from OpenStreetMap and from looking at photos and at satellite pictures; the heights are measured by eye in the photos and hang from the 33 m that Copernicus gives to the flat ground of the moat. Writes data/web/niebla.avif (0.25 m) and niebla.bin (heights every 0.8 m).

Coordinates below are those of the page: x to the east, z to the south."""

import sys
from PIL import Image
from scipy.interpolate import RBFInterpolator
from shapes import *
from export import avif, half, pic
import pack

BOX = (-13484, -6212, -13236, -5876)
R = 0.25
S = 0.8
# Top of the cliffs, all around
TOP = [(-13230, 5912), (-13262, 5915), (-13283, 5920), (-13300, 5926), (-13318, 5934), (-13338, 5946), (-13346, 5964), (-13349, 5982), (-13354, 5997), (-13366, 6003), (-13382, 6001), (-13397, 6000), (-13407, 6005), (-13413.5, 6014), (-13418, 6027), (-13420, 6045), (-13420, 6066), (-13417, 6083), (-13412.5, 6093), (-13404, 6097), (-13397, 6101), (-13395, 6112), (-13391, 6130), (-13387, 6150), (-13381, 6166), (-13368, 6171), (-13361, 6158), (-13352, 6142), (-13328, 6132), (-13300, 6128), (-13272, 6125), (-13250, 6129), (-13230, 6140)]  # fmt: skip
# The mass of rock left standing between the moat and the sea
ROCK = [(-13343, 5957), (-13332, 5958), (-13314, 5951.5), (-13298, 5946), (-13290, 5946), (-13286.5, 5951), (-13290, 5972), (-13303, 5975.5), (-13317, 5979), (-13316.5, 6000), (-13317, 6024), (-13312, 6038), (-13307, 6052), (-13313, 6056), (-13322, 6048), (-13332, 6040), (-13345, 6010), (-13350, 5985), (-13347, 5964)]  # fmt: skip
BATTERY = [(-13406, 6007), (-13412.5, 6015), (-13417.2, 6027), (-13419, 6045), (-13419, 6066), (-13416, 6082), (-13411, 6091), (-13400, 6093), (-13400.5, 6078), (-13404, 6062), (-13406, 6048), (-13407.5, 6030), (-13404, 6012)]  # fmt: skip
STUMP = [
    (-13355, 6090),
    (-13351, 6083),
    (-13342, 6081.5),
    (-13333, 6086),
    (-13334, 6094),
    (-13340, 6102),
    (-13346, 6107),
    (-13354, 6103),
]
PIT = [(-13393.5, 6040), (-13381, 6039), (-13380, 6052.5), (-13392.5, 6054)]
# Wall of rock at the east side of the moat
EAST = [
    (-13278, 5918),
    (-13279, 5975),
    (-13280, 6030),
    (-13272, 6050),
    (-13261, 6066),
    (-13245, 6100),
    (-13230, 6100),
    (-13230, 5900),
    (-13278, 5900),
]
ROAD = [
    (-13282, 5932),
    (-13281.5, 5975),
    (-13282, 6028),
    (-13274, 6054),
    (-13262, 6080),
    (-13254, 6100),
    (-13244, 6104),
]
# Ground of each part: x, z, height
MOAT = [(-13285, 5930, 33.8), (-13310, 5933, 33.6), (-13300, 5985, 33.2), (-13284, 6000, 33.2), (-13310, 6020, 33), (-13285, 6040, 32.2), (-13300, 6060, 31.8), (-13290, 6080, 31), (-13260, 6095, 29.8), (-13250, 6110, 29.2)]  # fmt: skip
YARD = [(-13305, 6095, 31.2), (-13275, 6112, 30.4), (-13270, 6122, 29.8), (-13330, 6072, 32.8), (-13330, 6118, 30.2), (-13345, 6080, 32.4), (-13365, 6098, 31), (-13376, 6100, 30.6), (-13376, 6130, 30.2), (-13362, 6140, 29.4), (-13382, 6160, 28), (-13394, 6106, 30.2), (-13360, 6062, 34.6), (-13380, 6068, 34), (-13394, 6072, 33.4), (-13394, 6090, 31.2), (-13340, 6055, 35.4), (-13320, 6060, 33.4), (-13352, 6030, 37.6), (-13384, 6028, 38.6), (-13394, 6028, 38.2), (-13400, 6012, 37.4), (-13370, 6008, 38.6), (-13340, 6020, 39.6), (-13310, 6068, 32.2)]  # fmt: skip
CREST = [(-13325, 5985, 43.6), (-13325, 6005, 43.2), (-13325, 6022, 41.4), (-13316, 6042, 37), (-13310, 6052, 34.4), (-13336, 5990, 40), (-13347, 5990, 36.4), (-13340, 6012, 39.8), (-13314, 5953, 42.6), (-13292, 5948, 41.8), (-13338, 5959, 38.5), (-13330, 5972, 43.2), (-13305, 5968, 42.6), (-13289, 5966, 41.2), (-13345, 5968, 36.8)]  # fmt: skip
COL = dict(lawn=(0.098, 0.122, 0.044), dry=(0.190, 0.165, 0.068), rock=(0.100, 0.088, 0.075), pale=(0.205, 0.172, 0.142), dirt=(0.215, 0.155, 0.122), slab=(0.300, 0.290, 0.265), gravel=(0.330, 0.310, 0.265), scrub=(0.030, 0.052, 0.018))  # fmt: skip
FOOT = [  # paths of stone and gravel: line, width
    ([(-13277, 6054), (-13310, 6060), (-13330, 6064), (-13360, 6068), (-13380, 6068), (-13394, 6060)], 2.4, 'slab'),
    ([(-13363, 6066), (-13366, 6048), (-13363, 6034)], 1.8, 'slab'),
    ([(-13319, 5934.5), (-13300, 5929), (-13284, 5925), (-13281, 5934)], 6, 'gravel'),
    ([(-13396, 6104), (-13392, 6120), (-13389, 6134)], 1.6, 'gravel'),
]


def poly(p):
    return shapely.Polygon([(x, -z) for x, z in p])


def surf(p, X, Y):
    p = np.array(p, float)
    f = RBFInterpolator(np.column_stack([p[:, 0], -p[:, 1]]), p[:, 2], kernel='thin_plate_spline', smoothing=20)
    c = slice(None, None, 8)
    q = f(np.column_stack([X[c, c].ravel(), Y[c, c].ravel()])).reshape(X[c, c].shape)
    i, j = np.mgrid[0 : X.shape[0], 0 : X.shape[1]] / 8
    return nd.map_coordinates(q, [i, j], order=1, mode='nearest')


def main():
    X, Y = cells(BOX, R)
    H, W = X.shape
    rg = np.random.default_rng(4)
    noise = lambda s: nd.gaussian_filter(rg.standard_normal((H, W)).astype('f4'), s / R, mode='wrap') * s / R * 3.5
    n1, n3, n8, n03 = noise(1), noise(3), noise(8), noise(0.35)
    # Lines cut by hand and worn by rain: they wander half a metre
    wx, wy = noise(2.2) * 0.45, noise(2.2) * 0.45

    def inside(p, soft=0.35, wander=1.0):
        """1 inside, 0 outside, with a soft line."""
        m = cover([poly(p)], BOX, R, 2)
        d = (nd.distance_transform_edt(m > 0.5) - nd.distance_transform_edt(m <= 0.5)) * R
        i, j = np.mgrid[0:H, 0:W]
        if wander:
            d = nd.map_coordinates(d, [i + wy / R * wander, j + wx / R * wander], order=1, mode='nearest')
        return np.clip(0.5 + d / (2 * soft), 0, 1), d

    top, dt = inside(TOP, 0.4)
    moat, yard, crest = (surf(p, X, Y) for p in (MOAT, YARD, CREST))
    # which side of the masonry wall and of the rock: the yards are south and west of it
    wall = [
        (-13318, 6040),
        (-13306.9, 6057),
        (-13301.6, 6086),
        (-13272.9, 6085),
        (-13256.7, 6119.5),
        (-13240, 6150),
        (-13480, 6200),
        (-13480, 5990),
        (-13352, 5990),
        (-13340, 6010),
    ]
    y_, _ = inside(wall, 1.2, 0)
    z = moat * (1 - y_) + yard * y_
    # The rock: its faces to the moat lean a little, its back goes down to the yard and to the sea
    rk, dr = inside(ROCK, 0.3)
    face = np.clip((dr + 0.2) / 1.9, 0, 1) ** 0.8
    back = np.clip((dr + 6) / 14, 0, 1)
    west = np.clip((-13324 - X) / 10, 0, 1) * np.clip((-Y - 5958) / 16, 0, 1)
    k = face * (1 - west) + west * back * back * (3 - 2 * back)
    rough = 0.32 * n1 + 0.55 * n3
    z = np.maximum(z, z * (1 - k) + (crest + rough * 0.45) * k)
    # The ground of the town, over the moat
    e_, de = inside(EAST, 0.4)
    zb = nd.gaussian_filter(sample(np.load(WORK / 'z_bay.npy'), BAY, 5, X, Y), 8)
    k = np.clip((de + 0.3) / 2.4, 0, 1)
    z = z * (1 - k) + np.maximum(zb, z + 2.2 * np.clip((-Y * -1 + 6075) / 40, 0, 1)) * k
    # Battery, cut in the rock
    b_, db = inside(BATTERY, 0.3, 0.6)
    k = np.clip((db + 3.2) / 3.4, 0, 1)
    # nothing stands between the battery and the sea
    k = np.where((X < -13406) & (db < 0), np.clip((db + 11) / 2, 0, 1), k)
    z = z * (1 - k) + np.minimum(z, 29.4 + 0.10 * n3) * k
    s_, ds = inside(STUMP, 0.3)
    z = z + np.clip((ds + 0.2) / 1.5, 0, 1) ** 0.7 * (2.3 + 0.4 * n3)
    p_, dp = inside(PIT, 0.2, 0)
    z = z - np.clip(dp / 0.4, 0, 1) * 3.8
    # --- Cliffs. The shore of the map, but never nearer than some 20 m to the edge
    sd = shore(BOX, R)
    far = -dt
    sd = np.maximum(sd, 21 + 3.2 * n8 + 1.6 * n3 + 0.5 * n1 - far)
    _, (i, j) = nd.distance_transform_edt(top < 0.5, return_indices=True)
    lip = nd.gaussian_filter(z, 3)[i, j]
    t = np.clip(far / (far + np.clip(sd, 0.01, None)), 0, 1)
    # steep to the west and north; to the south, a slope with trees
    steep = nd.gaussian_filter(((Y > -6112) & (X < -13290) | (X < -13386)).astype('f4'), 24)
    # a high step, then ledges and fallen rock down to the water
    u = np.clip(t + (0.075 * n8 + 0.05 * n3 + 0.02 * n1) * np.clip(t * 5, 0, 1), 0, 1)
    q = np.interp(u, [0, 0.06, 0.22, 0.34, 0.50, 0.62, 0.80, 1], [1, 0.86, 0.60, 0.52, 0.27, 0.20, 0.06, 0.02])
    down = (
        lip * (q * steep + (1 - t) ** 1.1 * (1 - steep)) + (0.9 * n3 + 0.45 * n1) * steep * np.clip(t * 6, 0, 1) + 0.4
    )
    z = z * top + np.where(sd > 0, np.maximum(down, 0.35 * np.clip(sd, 0, 2)), -1.6) * (1 - top)
    z = np.where(sd < 0, -1.6, z)
    # --- The edge of the patch joins the ground around it
    b = np.minimum.reduce([X - BOX[0], BOX[2] - X, Y - BOX[1], BOX[3] - Y])
    z0 = sample(np.load(WORK / 'z_bay.npy'), BAY, 5, X, Y)
    k = np.clip(b / 22, 0, 1)
    k = k * k * (3 - 2 * k)
    z = np.where(sd > 0, z0 * (1 - k) + z * k, z)
    np.save(WORK / 'niebla_z.npy', z.astype('f4'))
    # --- Colour
    gy, gx = np.gradient(nd.gaussian_filter(z, 1.2), R)
    sl = np.hypot(gx, gy)
    c3 = lambda k: np.array(COL[k])[:, None, None]
    mix = lambda A, k, m: A * (1 - m) + (c3(k) if isinstance(k, str) else k) * m
    ss = lambda a, b, v: np.clip((v - a) / (b - a), 0, 1) ** 2 * (3 - 2 * np.clip((v - a) / (b - a), 0, 1))
    A = mix(np.broadcast_to(c3('lawn'), (3, H, W)).astype('f4'), 'dry', ss(-0.6, 1.4, n8 * 0.7 + n3 * 0.45) * 0.75)
    # the lawn of the moat is watered and greener
    A = mix(A, 'lawn', np.clip(1 - y_, 0, 1) * (1 - rk) * 0.7)
    A = mix(A, 'dry', rk * 0.55 * ss(-0.8, 0.8, n3))
    A = mix(A, 'dirt', np.clip(b_ * (0.92 - 0.35 * ss(0.4, 1.3, n3)), 0, 1))
    rock = c3('rock') * (1 + 0.28 * n1 + 0.22 * n3 + 0.2 * n03) + c3('pale') * 0.35 * ss(0.5, 1.6, n3)
    bare = ss(0.75, 1.25, sl + 0.22 * n1 + 0.12 * n3)
    A = mix(A, rock.clip(0.02), bare)
    # patches of bare rock on the back of the ridge, where people have walked
    A = mix(A, 'pale', (ss(0.75, 1.5, n3 + 0.5 * n1) * rk * (1 - bare)) * 0.7)
    # bushes hang from the cliffs
    out = np.clip(far / 2, 0, 1)
    A = mix(
        A,
        'scrub',
        out * ss(-0.1, 0.7, n3 * 0.6 + n8 * 0.5 + 0.9 * (1 - steep) + 0.15 - 0.5 * t) * ss(1.0, 0.72, t) * 0.92,
    )
    A = mix(A, 'scrub', np.clip(e_, 0, 1) * 0.8)
    for l, w, c in FOOT + [(ROAD, 4.6, 'gravel')]:
        g = shapely.LineString([(x, -zz) for x, zz in l]).buffer(w / 2, cap_style='flat')
        A = mix(A, c, cover([g], BOX, R, 3) * (0.9 + 0.06 * n1).clip(0, 1))
    # wet rock by the sea, without grass
    A = mix(A, rock.clip(0.02) * 0.8, ss(8.5, 5.5, z + 0.8 * n3) * (1 - top))
    A = A * (1 - 0.55 * ss(4, 0.4, sd))
    A = A * (1 + 0.05 * n03 + 0.05 * n1)
    w = np.stack([sample(v, BAY, 2.5, X, Y) for v in np.load(WORK / 'g_bay.npy').astype('f4')])
    d0 = sample(np.load(WORK / 'sd_bay.npy'), BAY, 2.5, X, Y)
    sea = np.median(w[:, d0 < -25], axis=1)[:, None, None]
    m = ss(-14, -30, d0)
    w = sea * (1 - m) + w * m
    m = np.clip(0.5 - sd / 0.5, 0, 1)
    A = A * (1 - m) + w * m
    im = pic(A.clip(0.003), sd, 8)
    avif('niebla', im, 78)
    avif('niebla-m', half(im), 72)
    im.convert('RGB').save(WORK / 'niebla.png')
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
        G = dict(x0=BOX[0], z0=-BOX[3], step=s, rows=q.shape[0], cols=q.shape[1], unit=0.03, base=base)
        pack.write(f'niebla{sfx}.bin', dict(ground=G), [pack.grid(q - base, 0.03)])
    pack.manifest()


if __name__ == '__main__':
    main()
