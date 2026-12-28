"""Compact files for the page, read back by unpack.js. Numbers are stored as differences, split into byte planes, then gzipped."""

import numpy as np, gzip, json, os

WEB = __import__('pathlib').Path(__file__).parent / 'data/web'


def write(name, head, parts):
    """gzip of: header length, JSON header, then the byte streams."""
    os.makedirs(WEB, exist_ok=True)
    h = json.dumps(head, separators=(',', ':')).encode()
    h += b' ' * (-len(h) % 4)
    b = b''.join([np.uint32(len(h)).tobytes(), h, *parts])
    with open(WEB / name, 'wb') as f:
        f.write(gzip.compress(b, 9, mtime=0))
    print(name, round(len(b) / 1e6, 2), 'MB raw', round(os.path.getsize(WEB / name) / 1e6, 2), 'MB gzipped', flush=True)


def manifest():
    """File sizes, for the loading bar."""
    json.dump(
        {
            f: os.path.getsize(WEB / f)
            for f in sorted(os.listdir(WEB))
            if (WEB / f).is_file() and f != 'index.json' and f[0] != '.'
        },
        open(WEB / 'index.json', 'w'),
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
