"""Water: the sea, the Puclaro reservoir as it was in the image, and its level. Writes w_mid.npy (1 sea, 2 lake) and lake.json."""

import json, numpy as np
from scipy import ndimage as nd
from grid import *
from heights import dem

R = 10


def main():
    c = np.load(WORK / 'c_mid.npy').astype('f4')
    z = dem('cop', *MID, R)
    # the sea and the lake hardly shine in the infrared
    dark = (c[3] < 0.075) & (c[3] < c[1] * 1.15)
    out = np.zeros(z.shape, 'u1')
    l, n = nd.label(nd.binary_opening((dark | (z <= 0)) & (z < 6), iterations=1))
    big = np.argmax(np.bincount(l.ravel())[1:]) + 1
    sea = nd.binary_fill_holes(l == big)
    # breaking waves are white: what touches the sea and is at zero in the heights
    sea |= nd.binary_dilation(sea, iterations=6) & (z <= 0.3)
    out[sea] = 1
    x, y = 1500, 8200  # in the middle of the reservoir
    l, n = nd.label(nd.binary_opening(dark, iterations=1))
    i, j = int((MID[3] - y) / R), int((x - MID[0]) / R)
    lake = nd.binary_fill_holes(l == l[i, j])
    out[lake] = 2
    edge = nd.binary_dilation(lake, iterations=2) & ~nd.binary_dilation(lake, iterations=1)
    q = np.percentile(z[edge], [10, 25, 50, 75])
    print(
        'sea',
        sea.mean().round(3),
        'lake km2',
        lake.sum() / 1e4,
        'heights at the shore',
        q,
        'inside',
        np.percentile(z[lake], [5, 50, 95]),
    )
    np.save(WORK / 'w_mid.npy', out)
    (WORK / 'lake.json').write_text(json.dumps(dict(level=float(q[1]))))


if __name__ == '__main__':
    main()
