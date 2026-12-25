"""Edificio Campvs 80 (Inmobiliaria Copahue), at Campo de Deportes and Irarrázaval in Ñuñoa, with "777", the mural by Dasic Fernández
on the west face of its tower. Modelled by hand from photos: a charcoal block of balconies over shopfronts, a roof terrace with a pool
and vent shafts, and behind it the tower that steps down to the south. The plan of the block follows the mapped outline. The tower,
the heights (from counting floors) and the terrace are estimated from photos.

The mural is a picture, data/web/mural.avif, made from photos of the wall (see CREDITS.md). It is not drawn by this script.
This script writes where it hangs, data/web/mural.json, and scene.js draws it."""

import json, numpy as np
from churches import Frame, Wall, A3
from heritage import ccw, lid
from egana import glass
from pack import WEB

CAMPVS = '9a873836-4057-4e0b-9d5b-482ab5daae18'
IDS = {CAMPVS}

OUT = [
    (-93.3, -4103.8),
    (-123.0, -4100.5),
    (-135.1, -4164.8),
    (-135.7, -4169.2),
    (-106.2, -4172.5),
    (-103.2, -4136.1),
    (-96.8, -4136.7),
    (-95.5, -4121.6),
]
NW, SW = np.array(OUT[1]), np.array(OUT[3])
SOUTH = (SW - NW) / np.hypot(*(SW - NW))  # along the west face
EAST = np.array((-SOUTH[1], SOUTH[0]))  # into the building


def at(a, b):
    """a metres south along the west face from its north corner, b metres into the building."""
    return NW + SOUTH * a + EAST * b


H0 = 20.5  # roof of the block
HT = 39.0  # the tower above it
A0, A1, B0, B1 = 14.0, 61.0, 9.0, 23.0  # the tower
# The steps of the tower down to the south: share of its length, share of its height, as on the mural
STEPS = [(0.0, 0.736, 1.0), (0.736, 0.803, 0.84), (0.803, 0.869, 0.77), (0.869, 0.933, 0.625), (0.933, 1.0, 0.56)]

# East, north, radius, height: for the camera and the labels
TOPS = [
    *[(*at(a, 16), 9, H0 + HT + 4) for a in (20, 32, 44)],
    (*at(55, 16), 8, H0 + 31),
    *[(*at(a, 15), 16, H0 + 1) for a in (12, 35, 58)],
]

DARK = A3((0.040, 0.042, 0.047))
FRAME = A3((0.66, 0.66, 0.64))
PIPE = A3((0.55, 0.53, 0.48))
RAIL = A3((0.012, 0.012, 0.014))
GL = A3((0.045, 0.065, 0.085))
DECK = A3((0.30, 0.29, 0.27))


def window(w, c, h, wd=2.2, ht=1.6):
    """Window in a white frame, in two leaves."""
    w.rect(c - wd / 2, c + wd / 2, h, h + ht, 0.05, FRAME)
    for a0, a1 in ((c - wd / 2 + 0.1, c - 0.05), (c + 0.05, c + wd / 2 - 0.1)):
        glass(w, a0, a1, h + 0.1, h + ht - 0.1, 0.09, GL)


def punched(w, a0, a1, h0, h1, bay=4.2, fl=2.8):
    n = max(1, int((a1 - a0) / bay))
    for h in np.arange(h0, h1 - 2.2, fl):
        for k in range(n):
            window(w, a0 + (k + 0.5) * (a1 - a0) / n, h + 0.7)


def balconies(w, a0, a1):
    """Five floors of recessed balconies: a grid of slabs and piers standing out, with sliding doors and a thin rail."""
    n = max(1, int(round((a1 - a0) / 7.6)))
    bay = (a1 - a0) / n
    for k in range(5):
        h = 5.3 + k * 2.85
        for i in range(n):
            c = a0 + i * bay
            for d0, d1 in ((c + 0.6, c + bay / 2 - 0.35), (c + bay / 2 + 0.35, c + bay - 0.6)):
                w.rect(d0, d1, h, h + 2.3, 0.05, FRAME * 0.8)
                glass(w, d0 + 0.08, d1 - 0.08, h, h + 2.22, 0.08, GL)
                glass(w, (d0 + d1) / 2 - 0.04, (d0 + d1) / 2 + 0.04, h, h + 2.22, 0.1, FRAME)
            w.block(c + bay / 2 - 0.12, c + bay / 2 + 0.12, h, h + 2.5, 0.8, DARK)
            w.block(c + 0.3, c + bay - 0.3, h + 1.0, h + 1.07, 0.85, RAIL, 0.79)
            for a in np.arange(c + 0.5, c + bay - 0.4, 0.35):
                w.block(a, a + 0.04, h, h + 1.0, 0.84, RAIL, 0.80)
    for k in range(6):
        h = 5.3 + k * 2.85
        w.block(a0, a1, h - 0.35, h, 0.95, DARK)
    for i in range(n + 1):
        c = a0 + i * bay
        w.block(max(c - 0.3, a0), min(c + 0.3, a1), 4.95, 19.55, 0.96, DARK)


def shops(w, a0, a1):
    """Ground floor: metal shutters between dark piers."""
    n = max(1, int(round((a1 - a0) / 7.6)))
    bay = (a1 - a0) / n
    for i in range(n):
        c = a0 + i * bay
        w.rect(c + 0.45, c + bay - 0.45, 0.1, 4.0, 0.06, A3((0.17, 0.175, 0.18)))
        for h in np.arange(0.4, 4.0, 0.3):
            w.rect(c + 0.45, c + bay - 0.45, h, h + 0.05, 0.08, A3((0.09, 0.095, 0.10)))


def block(m, f, z):
    P = ccw(OUT)
    for p, q in zip(P, np.roll(P, -1, 0)):
        w = Wall(f, p, q, world=True)
        L = w.L
        w.rect(0, L, -3, H0, 0, DARK)
        if L < 4:
            continue
        west, north = w.n @ EAST < -0.8, w.n @ SOUTH < -0.8 and L > 15
        if west:
            # White windows at both ends of the front, balconies between them
            shops(w, 0, L)
            balconies(w, 5.5, L - 5.5)
            for h in 5.6 + 2.85 * np.arange(5):
                window(w, 2.8, h, 4.2)
                window(w, L - 2.8, h, 4.2)
        elif north:
            shops(w, 0, L)
            balconies(w, 0.5, L - 6.0)
            for h in 5.6 + 2.85 * np.arange(5):
                window(w, L - 3.0, h, 4.4)
        else:
            punched(w, 0.5, L - 0.5, 4.6, H0 - 0.5, fl=2.85)
        w.block(0, L, H0 - 0.4, H0 + 0.25, 0.2, DARK)
        w.block(0, L, H0 + 1.15, H0 + 1.22, 0.0, RAIL, -0.08)
        for a in np.arange(0.2, L, 1.6):
            w.block(a, a + 0.05, H0, H0 + 1.15, 0.0, RAIL, -0.05)
    lid(m, [P], z + H0, DECK)


def terrace(m, f, z):
    f.box(2.0, 11.0, 2.0, 7.5, H0, H0 + 0.5, A3((0.65, 0.65, 0.62)), A3((0.10, 0.34, 0.40)))
    for a in np.arange(A0 + 1.5, A1 - 4.0, 3.9):  # the vent shafts in a row before the mural
        f.box(a, a + 1.1, B0 - 1.9, B0 - 0.8, H0, H0 + 3.2, PIPE)
        f.box(a - 0.05, a + 1.15, B0 - 1.95, B0 - 0.75, H0 + 3.2, H0 + 3.5, A3((0.16, 0.16, 0.17)))
    for a in (24.0, 33.0, 42.0):  # sails over the tables
        for x, y in ((a, 1.6), (a + 7, 1.6), (a + 3.5, 5.4)):
            f.box(x - 0.06, x + 0.06, y - 0.06, y + 0.06, H0, H0 + 2.6, RAIL)
        f.quad([(a, 1.6, H0 + 2.6), (a + 7, 1.6, H0 + 2.6), (a + 3.5, 5.4, H0 + 2.8), (a + 3.5, 5.4, H0 + 2.8)], PIPE)
        f.box(a + 2.0, a + 5.0, 2.6, 3.6, H0, H0 + 0.8, A3((0.06, 0.05, 0.045)))


def tower(m, f, z):
    for k, (s0, s1, share) in enumerate(STEPS):
        a0, a1 = A0 + s0 * (A1 - A0), A0 + s1 * (A1 - A0)
        top = H0 + HT * share
        corners = [at(a0, B0), at(a1, B0), at(a1, B1), at(a0, B1)]
        for p, q in zip(ccw(corners), np.roll(ccw(corners), -1, 0)):
            w = Wall(f, p, q, world=True)
            w.rect(0, w.L, H0, top, 0, DARK)
            w.block(0, w.L, top, top + 0.5, 0.05, DARK, -0.25)
            side = w.n @ SOUTH
            if w.n @ EAST > 0.8:  # the back
                punched(w, 0.3, w.L - 0.3, H0, top, bay=3.6)
            elif side < -0.8 and k == 0 or side > 0.8:  # the north end, and the south face of each step
                below = H0 if k == len(STEPS) - 1 or side < 0 else H0 + HT * STEPS[k + 1][2]
                punched(w, 0.8, w.L - 0.8, below, top, bay=4.4)
        lid(m, [ccw(corners)], z + top, DECK * 0.8)
    # The plant room and the penthouse over the roof
    f.box(A0 + 5, A0 + 30, B0 + 2.5, B1 - 1.5, H0 + HT, H0 + HT + 3.4, A3((0.11, 0.09, 0.075)))
    f.box(A0 + 20, A0 + 31, B0 + 2.0, B1 - 1.0, H0 + HT + 3.4, H0 + HT + 3.7, RAIL * 4)


def mural(z):
    """Where the picture hangs: a strip per step, just outside the west face of the tower."""
    pos, uv, idx = [], [], []
    for s0, s1, share in STEPS:
        n = len(pos)
        for s, h in ((s0, 0.0), (s1, 0.0), (s1, share), (s0, share)):
            e, north = at(A0 + s * (A1 - A0), B0 - 0.12)
            pos.append([round(float(e), 2), round(float(z + H0 + HT * h), 2), round(float(-north), 2)])
            uv.append([s, h])
        idx += [n, n + 1, n + 2, n, n + 2, n + 3]
    out = (float(-EAST[0]), 0.0, float(EAST[1]))  # the normal, towards the street
    json.dump(dict(pos=pos, uv=uv, idx=idx, normal=out), open(WEB + 'mural.json', 'w'), separators=(',', ':'))


def build(m, zat):
    z = zat(*at(35, 0)) + 0.2
    f = Frame(m, z, tuple(NW), tuple(EAST))
    block(m, f, z)
    terrace(m, f, z)
    tower(m, f, z)
    mural(z)
