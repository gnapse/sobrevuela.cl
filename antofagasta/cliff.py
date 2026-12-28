"""The edge of the cliff north of the city, read in the grey image of 2 m: at that hour the sun came from the east and the wall was in the shade, a dark band between the plateau and the beach. Writes data/work/cliff.npy: x, y of the edge every 3 m from north to south, its height, and the unit vector that points inland."""

from shapes import *
from scipy.ndimage import median_filter, gaussian_filter1d

STEP = 3


def pan():
    """The grey image, over Sentinel-2: 8 m to the east and 5 to the north of where its file says (reg.py)."""
    P = [np.load(RAW / f'cbers/part/sur_0_{i}.npy') for i in range(10)]
    a = np.concatenate(P).astype('f4')
    return lambda x, y, k=1: nd.map_coordinates(
        a, [(7404000 - (y - 5 + C[1])) / 2 - 0.5, (x - 8 + C[0] - 334000) / 2 - 0.5], order=k
    )


LIP = 4.5  # metres that the ground falls toward the edge, in the last 20


def soft(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


class Wall:
    """The edge as a line: how far inland a point is, and how high the plateau is there."""

    def __init__(s):
        from scipy.spatial import cKDTree

        s.c = np.load(WORK / 'cliff.npy')
        a = np.arange(0, len(s.c) - 1, 0.25)
        i = a.astype(int)
        s.d = s.c[i] + (s.c[i + 1] - s.c[i]) * (a - i)[:, None]
        s.t = cKDTree(s.d[:, :2])
        # nothing at the south end, where the cliff dies out
        n = len(s.d)
        s.w = soft(n, n - 200, np.arange(n))

    def __call__(s, x, y):
        """Metres inland (negative toward the sea), height of the plateau, and how much of a cliff there is."""
        r, i = s.t.query(np.column_stack([np.ravel(x), np.ravel(y)]), distance_upper_bound=400)
        ok = np.isfinite(r)
        i = np.where(ok, i, 0)
        q = s.d[i]
        g = np.where((np.ravel(x) - q[:, 0]) * q[:, 3] + (np.ravel(y) - q[:, 1]) * q[:, 4] > 0, 1, -1)
        f = lambda v: v.reshape(np.shape(x))
        return f(np.where(ok, r * g, 999)), f(q[:, 2]), f(np.where(ok, s.w[i], 0))


def main(show=False):
    P = pan()
    L = next(g for t, g in elements('osm_portada.json') if t.get('natural') == 'cliff' and g.length > 1000)
    L = shapely.LineString(np.asarray(L.simplify(4).coords))
    s = np.arange(0, L.length, STEP)
    p = np.array([L.interpolate(v).coords[0] for v in s])
    # soft directions, so that the rays do not cross at the corners
    q = np.column_stack([gaussian_filter1d(p[:, i], 6) for i in (0, 1)])
    d = np.gradient(q, axis=0)
    d /= np.hypot(*d.T)[:, None]
    n = np.column_stack([-d[:, 1], d[:, 0]])  # inland
    o = np.arange(24, -56, -1.0)  # metres inland of the line of the map
    X, Y = p[:, :1] + n[:, :1] * o, p[:, 1:] + n[:, 1:] * o
    v = nd.gaussian_filter1d(P(X, Y), 1, axis=1)
    land = np.median(P(p[:, :1] + n[:, :1] * np.arange(30, 60, 3), p[:, 1:] + n[:, 1:] * np.arange(30, 60, 3)), 1)
    dark = v < 0.62 * land[:, None]
    e, w = np.full(len(s), np.nan), np.full(len(s), np.nan)
    for i in range(len(s)):
        # the first dark stretch of 6 m or more, from the land to the sea
        r = 0
        for j in range(len(o)):
            r = r + 1 if dark[i, j] else 0
            if r == 6:
                e[i] = o[j - 5]
                k = j
                while k < len(o) and dark[i, k]:
                    k += 1
                w[i] = e[i] - o[min(k, len(o) - 1)]
                break
    print(
        'found',
        np.isfinite(e).mean().round(2),
        'offset',
        np.nanpercentile(e, [5, 50, 95]),
        'dark band',
        np.nanpercentile(w, [5, 50, 95]),
    )
    ok = np.isfinite(e)
    e = np.interp(s, s[ok], e[ok])
    m = median_filter(e, 9)
    e = np.where(np.abs(e - m) > 5, m, e)
    e = gaussian_filter1d(e, 0.8)
    x, y = (p + n * e[:, None]).T
    # the height of the plateau 45 m inland, where the heights of 30 m do not mix it with the beach
    z = np.median(
        [sample(np.load(WORK / 'z_mid.npy'), MID, 32, x + n[:, 0] * k, y + n[:, 1] * k) for k in (40, 55, 70)], 0
    )
    z = gaussian_filter1d(median_filter(z, 25), 8)
    out = np.column_stack([x, y, z, n])
    k = (x > CITY[0] - 200) & (y < CITY[3] + 200)
    np.save(WORK / 'cliff.npy', out[k])
    print(k.sum(), 'points, height', np.percentile(z[k], [0, 50, 100]).round(1))
    if show:
        from PIL import Image, ImageDraw

        b = (-3800, 15150, -2600, 16700)
        gx, gy = cells(b, 1)
        im = Image.fromarray((np.clip((P(gx, gy) - 60) / 650, 0, 1) ** 0.6 * 255).astype('u1')).convert('RGB')
        D = ImageDraw.Draw(im)
        D.line([(a - b[0], b[3] - c) for a, c in zip(x, y)], fill=(255, 60, 0))
        im.save(HERE / 'data/ref/edge.png')


if __name__ == '__main__':
    import sys

    main('show' in sys.argv)
