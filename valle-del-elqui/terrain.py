"""Heights. Copernicus of 30 m, without the houses in the towns, with the dam of Puclaro and the levelled summits by hand. Writes z_NAME.npy to data/work, cells of the size in STEP."""

import json, numpy as np
from scipy import ndimage as nd
from grid import *
from heights import dem

STEP = dict(mid=30, puclaro=5, pachon=5, tololo=5, vicuna=10, pisco=10, mamalluca=10, costa=10)
M = 20  # extra cells around each box
BOX = dict(mid=MID, **NEAR)
# Levelled ground: x, y, radius east, radius north, height (None: the mean of what is there), and how wide the slope around is
FLAT = dict(
    pachon=[
        (11676, -19190, 27, 27, 2647, 14),
        (11712, -19236, 20, 20, 2639, 14),
        (11835, -19185, 24, 20, None, 12),
        (12906, -18733, 36, 34, None, 16),
        (13192, -18406, 18, 18, None, 14),
    ],
    tololo=[(6071, -10908, 68, 92, 2207, 22), (6160, -10738, 34, 22, None, 14), (6218, -10708, 18, 12, None, 10)],
)
CREST, TOE = 515.0, 433.0
DAM = (475, 8714, 475, 8126)  # the middle of the crest, from north to south


def cells(k):
    b, r = BOX[k], STEP[k]
    m = M * r
    b = b[0] - m, b[1] - m, b[2] + m, b[3] + m
    n = round((b[3] - b[1]) / r), round((b[2] - b[0]) / r)
    X, Y = np.meshgrid(b[0] + (np.arange(n[1]) + 0.5) * r, b[3] - (np.arange(n[0]) + 0.5) * r)
    return b, r, X, Y


def sample(a, b, r, X, Y, order=1):
    return nd.map_coordinates(a, [(b[3] - Y) / r - 0.5, (X - b[0]) / r - 0.5], order=order, mode='nearest')


def make(k):
    b, r, X, Y = cells(k)
    z = dem('cop', *b, r)
    w = np.load(WORK / 'w_mid.npy')
    sea = sample((w == 1).astype('f4'), MID, 10, X, Y) > 0.5
    lake = sample(nd.gaussian_filter((w == 2).astype('f4'), 0.8), MID, 10, X, Y) > 0.5
    level = json.loads((WORK / 'lake.json').read_text())['level']
    if k in ('costa', 'vicuna', 'pisco'):
        o = np.load(RAW / f'ob/{k}.npy').astype('f4')
        o = nd.gaussian_filter(np.minimum(o[0], 12) * (o[1] > 0.3), 7)  # what the radar of 30 m sees of the houses
        q = NEAR[k]
        inside = (X > q[0]) & (X < q[2]) & (Y > q[1]) & (Y < q[3])
        z = z - 0.7 * sample(o, q, 2, X, Y) * inside
        z = nd.gaussian_filter(z, 18 / r)
    if k == 'puclaro':
        # the dam: 1 to 1.5 on the side of the water, 1 to 1.6 on the other
        d = X - DAM[0]
        n = nd.gaussian_filter1d(z, 4, axis=0)
        body = np.where(d > 0, CREST - (d - 5).clip(0) / 1.5, CREST - (-d - 5).clip(0) / 1.6)
        on = (Y < DAM[1] + 25) & (Y > DAM[3] - 25)
        # the old model has a soft dam: under the new one goes the bottom of the valley, or the hill at both ends
        low = np.where(
            (d > -175) & (d < 40) & on, np.minimum(z, np.maximum(body - 3, np.where(z > CREST + 4, z, 0))), z
        )
        # little by little towards the hills, so that no cliff shows at the ends
        low = z + (low - z) * np.clip(np.minimum(DAM[1] + 10 - Y, Y - DAM[3] + 10) / 70, 0, 1)
        z = np.where(on, np.maximum(low, np.where(body > TOE, body, 0)), z)
    for x, y, a, c, h, s in FLAT.get(k, []):
        d = np.hypot((X - x) / a, (Y - y) / c)
        h = z[d < 0.9].mean() if h is None else h
        t = np.clip((d - 1) * min(a, c) / s, 0, 1)
        t = t * t * (3 - 2 * t)
        z = h * (1 - t) + z * t
        print(k, 'level', round(float(h), 1))
    z = np.where(sea, 0, np.maximum(z, 1.6 if k in ('costa', 'mid') else z))
    near = nd.binary_dilation(lake, iterations=max(2, round(90 / r)))
    z = np.where(lake, level, np.where(near & ~(X < DAM[0]) & (Y > 3000), np.maximum(z, level + 1), z))
    np.save(WORK / f'z_{k}.npy', z.astype('f4'))
    print(k, z.shape, z.min().round(1), z.max().round(1), flush=True)


if __name__ == '__main__':
    import sys

    for k in sys.argv[1:] or STEP:
        make(k)
