"""Compact files for the page, read back by unpack.js. Numbers are stored as differences, split into byte planes, then gzipped."""

import numpy as np, gzip, json, os

WEB = 'data/web/'


def write(name, head, parts):
    """gzip of: header length, JSON header, then the byte streams."""
    os.makedirs(WEB, exist_ok=True)
    h = json.dumps(head, separators=(',', ':')).encode()
    h += b' ' * (-len(h) % 4)
    b = b''.join([np.uint32(len(h)).tobytes(), h, *parts])
    with open(WEB + name, 'wb') as f:
        f.write(gzip.compress(b, 9, mtime=0))
    print(name, round(len(b) / 1e6, 2), 'MB raw', round(os.path.getsize(WEB + name) / 1e6, 2), 'MB gzipped', flush=True)


def manifest():
    """File sizes, for the loading bar."""
    json.dump(
        {
            f: os.path.getsize(WEB + f)
            for f in sorted(os.listdir(WEB))
            if f != 'index.json' and f[0] != '.' and os.path.isfile(WEB + f)
        },
        open(WEB + 'index.json', 'w'),
    )


def planes(a, n):
    return np.asarray(a).astype('<u4').view('u1').reshape(-1, 4)[:, :n].T.tobytes()


def zig(d, bits=32):
    d = np.asarray(d).astype('i8')
    if bits == 16:
        d = (d + 32768) % 65536 - 32768
    return ((d << 1) ^ (d >> 63)).astype('u4')


def diff(a, n):
    return planes(zig(np.diff(np.asarray(a).astype('i8'), prepend=0), 16 if n == 2 else 32), n)


def grid(z, step, n=2):
    """Height grid: each value minus its prediction from the left and upper neighbours."""
    q = np.round(z / step).astype('i8')
    p = np.zeros_like(q)
    p[:, 1:] += q[:, :-1]
    p[1:] += q[:-1]
    p[1:, 1:] -= q[:-1, :-1]
    return planes(zig(q - p, 16), n)


def morton(x, y):
    r = np.zeros(len(x), 'i8')
    for b in range(12):
        r |= ((x >> b) & 1).astype('i8') << (2 * b) | ((y >> b) & 1).astype('i8') << (2 * b + 1)
    return r


def images(*names):
    """The small copies for the first stage of the page."""
    import stages

    stages.images(*names)


def ground():
    from concurrent.futures import ThreadPoolExecutor
    from PIL import Image

    Image.MAX_IMAGE_PIXELS = None
    t = json.load(open('data/scene/terrain.json'))
    Z = {k: np.fromfile(f'data/scene/{k}_z.bin', '<f4').reshape(t[k]['rows'], t[k]['cols']) for k in t}
    st = dict(near=0.1, far=0.5)
    write('terrain.bin', {k: dict(t[k], unit=st[k]) for k in t}, [grid(Z[k], st[k]) for k in t])

    def img(a):
        src, ch, q = a
        im = Image.open(f'data/scene/{src}.png').convert('RGB')
        out = src
        if ch is not None:
            im = im.getchannel(ch)
            out = src + 'en'[ch]  # normals: east and north, the page works out the third
        im.save(f'{WEB}{out}.avif', quality=q, speed=4, subsampling='4:4:4')
        return out, os.path.getsize(f'{WEB}{out}.avif')

    with ThreadPoolExecutor(4) as e:
        print(
            *e.map(
                img,
                [
                    ('near', None, 80),
                    ('far', None, 80),
                    ('near_n', 0, 88),
                    ('near_n', 1, 88),
                    ('far_n', 0, 88),
                    ('far_n', 1, 88),
                ],
            )
        )
    city()
    trees()
    phones()
    images('near', 'near_ne', 'near_nn', 'far', 'far_ne', 'far_nn')


def trees():
    t = np.fromfile('data/scene/trees.bin', '<f4').reshape(-1, 4)
    c = json.load(open('data/scene/city.json'))
    T = []
    P = [[], [], []]
    for a, n in c['trees']:
        s = t[a : a + n]
        x0, z0 = np.floor(s[:, 0].min()), np.floor(s[:, 2].min())
        x = np.round((s[:, 0] - x0) * 4).astype(int)
        z = np.round((s[:, 2] - z0) * 4).astype(int)
        o = np.argsort(morton(x // 4, z // 4), kind='stable')
        T.append([n, int(x0), int(z0)])
        P[0].append(x[o])
        P[1].append(z[o])
        P[2].append(np.round((s[o, 3] - 3) * 5))
    write(
        'trees.bin',
        dict(city=c['city'], tiles=T),
        [diff(np.concatenate(P[0]), 2), diff(np.concatenate(P[1]), 2), planes(np.concatenate(P[2]), 1)],
    )


def city():
    """The ground of the city without streets, at 3 m (4.8 m on phones), and the distances to the streets, at 2 m (4 m on phones)."""
    from concurrent.futures import ThreadPoolExecutor
    from PIL import Image

    Image.MAX_IMAGE_PIXELS = None

    def img(a):
        src, out, size, q = a
        im = Image.open(f'data/scene/{src}.png').convert('RGB')
        if size:
            im = im.resize(size, Image.LANCZOS)
        im.save(f'{WEB}{out}.avif', quality=q, speed=5, subsampling='4:4:4')
        return out, im.size, os.path.getsize(f'{WEB}{out}.avif')

    with ThreadPoolExecutor(4) as e:
        print(
            *e.map(
                img,
                [
                    ('city', 'city', (8000, 6833), 70),
                    ('city', 'city-m', (5000, 4271), 70),
                    ('roads', 'roads', None, 60),
                    ('roads-m', 'roads-m', None, 70),
                ],
            )
        )
    images('city', 'roads')


def phones():
    """Half-size copies of the ground images for phones, which have less graphics memory: name-m.avif"""
    from concurrent.futures import ThreadPoolExecutor
    from PIL import Image

    Image.MAX_IMAGE_PIXELS = None

    def img(a):
        src, ch, q = a
        im = Image.open(f'data/scene/{src}.png').convert('RGB')
        out = src
        if ch is not None:
            im = im.getchannel(ch)
            out = src + 'en'[ch]
        im = im.resize((im.width // 2, im.height // 2), Image.LANCZOS)
        im.save(f'{WEB}{out}-m.avif', quality=q, speed=4, subsampling='4:4:4')
        return out + '-m', im.size, os.path.getsize(f'{WEB}{out}-m.avif')

    with ThreadPoolExecutor(4) as e:
        print(
            *e.map(
                img,
                [
                    ('near', None, 80),
                    ('far', None, 80),
                    ('near_n', 0, 88),
                    ('near_n', 1, 88),
                    ('far_n', 0, 88),
                    ('far_n', 1, 88),
                ],
            )
        )
    manifest()


if __name__ == '__main__':
    ground()
