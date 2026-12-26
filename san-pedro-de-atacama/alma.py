"""The antennas of ALMA on the plateau, where they stood on 27 October 2025: bright points with a shadow to the south-west in the image of 2 m. They change places from time to time. Writes data/web/alma.json: x, z, diameter in metres, for each one.

The image does not tell the size: those that stand less than 70 m from two others are taken as the ones of 7 m of the compact array."""

import json, numpy as np
from scipy import ndimage as nd
from grid import *


def find():
    b, r, k = PLACES['alma']
    a = np.load(RAW / f'cbers/{k}_{b[0]}_{b[1]}_{r}.npy').astype('f4')
    m = np.kron(nd.median_filter(a[::2, ::2], 25), np.ones((2, 2), 'f4'))
    q = nd.gaussian_filter(a / m, 0.6)
    top = (q == nd.maximum_filter(q, 5)) & (q > 1.65)
    low = np.min([nd.shift(q, (-d * 0.4, d * 0.92), order=1) for d in (2, 3, 4)], 0)
    y, x = np.nonzero(top & (low < 0.72) & (low > 0.4))
    return np.c_[b[0] + (x + 0.5) * r, -(b[3] - (y + 0.5) * r)]


if __name__ == '__main__':
    p = find()
    d = np.sort(np.hypot(*(p[:, None] - p[None]).transpose(2, 0, 1)), 1)
    size = np.where(d[:, 2] < 70, 7, 12)
    print(len(p), 'antennas,', (size == 7).sum(), 'of 7 m')
    (WEB / 'alma.json').write_text(json.dumps([round(float(v)) for l in np.c_[p, size] for v in l]))
