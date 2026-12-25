"""The first and second stage of the page on a computer, made from the finished files in data/web/. pack.py and prep_buildings.py call it.
First stage: the big buildings (buildings-1.bin) and small ground images (*-s.avif). Second stage, loaded with the city already on screen:
the other buildings, one file per map tile (rest/), and the full images. Phones load the same first stage, and then rest-m/ and *-m.avif."""

import gzip, json, os, shutil
import numpy as np
from pack import WEB, write, planes, diff, manifest

# How many times smaller each image is in the first stage
SMALL = dict(near=3, near_ne=3, near_nn=3, far=2, far_ne=2, far_nn=2, city=3, roads=4)


def read(name):
    b = gzip.open(WEB + name).read()
    n = int.from_bytes(b[:4], 'little')
    return json.loads(b[4 : 4 + n]), np.frombuffer(b, 'u1', offset=4 + n)


def buildings(high=9, wide=250):
    """Buildings from 9 m high or 250 m² go first."""
    head, b = read('buildings.bin')
    T = np.array(head['tiles'])
    nb, nr, npt = T[:, :3].sum(0)
    p = 0

    def raw(n, k):
        nonlocal p
        a = b[p : p + n * k].reshape(k, n).astype('i8')
        p += n * k
        return sum(a[i] << 8 * i for i in range(k))

    def undiff(n):
        v = raw(n, 2)
        return np.cumsum((v >> 1) ^ -(v & 1)) % 65536

    N, z, h, m = raw(nb, 2), undiff(nb), raw(nb, 2), raw(nb, 2)
    small = [raw(nb, 1) for _ in range(5)]
    ring, X, Z = raw(nr, 2), undiff(npt), undiff(npt)
    assert p == len(b)
    # First ring of each building, first point of each ring
    r0 = np.cumsum(N) - N
    p0 = np.cumsum(ring) - ring
    nxt = np.arange(npt) + 1
    nxt[p0 + ring - 1] = p0
    area = np.abs(np.add.reduceat(X * Z[nxt] - X[nxt] * Z, p0))[r0] / 800
    tile = np.repeat(np.arange(len(T)), T[:, 0])
    of_ring = np.repeat(np.arange(nb), N)
    of_point = np.repeat(of_ring, ring)

    def save(name, pick, **more):
        r, q = pick[of_ring], pick[of_point]
        tiles = []
        for t in np.unique(tile[pick]):
            k = pick & (tile == t)
            tiles.append([int(k.sum()), int(N[k].sum()), int((k[of_point]).sum()), *map(int, T[t, 3:])])
        write(
            name,
            dict(tiles=tiles, **more),
            [
                planes(N[pick], 2),
                diff(z[pick], 2),
                planes(h[pick], 2),
                planes(m[pick], 2),
                *[planes(a[pick], 1) for a in small],
                planes(ring[r], 2),
                diff(X[q], 2),
                diff(Z[q], 2),
            ],
        )

    first = (h / 20 >= high) | (area >= wide)
    # Phones leave out the small buildings far from Costanera: the same rule as cut in scene.js and build.worker.js
    f = p0[r0]
    away = np.hypot(T[tile, 3] + X[f] / 20, T[tile, 4] + Z[f] / 20)
    phone = ~((area < 150) & (away > 4000))

    def split(folder, pick):
        shutil.rmtree(WEB + folder, ignore_errors=True)
        os.makedirs(WEB + folder)
        out = []
        for t in np.unique(tile[pick]):
            k = pick & (tile == t)
            q = k[of_point]
            save(f'{folder}/{t}.bin', k)
            # Number, and centre in metres from Costanera
            out.append([int(t), round(T[t, 3] + X[q].mean() / 20), round(T[t, 4] + Z[q].mean() / 20)])
        return out

    save('buildings-1.bin', first, rest=split('rest', ~first), rest_m=split('rest-m', ~first & phone))
    manifest()


def images(*names):
    from concurrent.futures import ThreadPoolExecutor
    from PIL import Image

    Image.MAX_IMAGE_PIXELS = None

    def img(a):
        n, k = a
        im = Image.open(f'{WEB}{n}.avif')
        im = im.resize((im.width // k, im.height // k), Image.LANCZOS)
        im.save(f'{WEB}{n}-s.avif', quality=70, speed=4, subsampling='4:4:4')
        return n + '-s', im.size, os.path.getsize(f'{WEB}{n}-s.avif')

    with ThreadPoolExecutor(4) as e:
        print(*e.map(img, [(n, SMALL[n]) for n in names or SMALL]))
    manifest()


if __name__ == '__main__':
    buildings()
    images()
