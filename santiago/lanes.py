"""The paint on the streets, from OpenStreetMap: lane lines, crossings and stop lines, in squares of 1 km that the page loads near the camera: data/web/lanes/<i>_<j>.bin
Mapped: number of lanes, one-way streets, crossings, traffic lights, stop and give-way signs. Estimated: the width of a lane, the lanes of streets without that number, and the exact place of the paint."""

import glob, gzip, json, os, shutil
from collections import defaultdict
from concurrent.futures import ProcessPoolExecutor
from functools import lru_cache
import numpy as np, shapely as sh
from pyproj import Transformer
from shapely.geometry import LineString, Point
from shapely.ops import substring

C = np.array([350602, 6301337])
X0, X1, Y0, Y1 = -13500, 10500, -14000, 6500
TILE = 1000
LANE = 3.2
# Class: lanes if the map does not say (one way, both ways), pavement beside it, painted lines
CLASS = {
    'motorway': (3, 6, 0, 1),
    'trunk': (3, 4, 0, 1),
    'primary': (3, 4, 1, 1),
    'secondary': (2, 2, 1, 1),
    'tertiary': (2, 2, 1, 1),
    'busway': (1, 2, 1, 1),
    'unclassified': (2, 2, 1, 0),
    'residential': (2, 2, 1, 0),
    'living_street': (1, 1, 1, 0),
    'service': (1, 1, 0, 0),
    'road': (1, 1, 0, 0),
}
SOLID, DASH, ZEBRA = 0, 1, 2


def num(v, d):
    try:
        return max(1, min(8, int(float(v))))
    except (TypeError, ValueError):
        return d


class Way:
    __slots__ = ('g', 'half', 'id', 'kind', 'lanes', 'nodes', 'one', 'p', 'walk')

    def __init__(s, i, t, p, nodes):
        h = t['highway'].replace('_link', '')
        a, b, walk, _ = CLASS[h]
        s.id, s.kind, s.p, s.nodes = i, h, p, nodes
        s.one = t.get('oneway') in ('yes', '1', '-1') or t.get('junction') == 'roundabout' or h == 'motorway'
        if t.get('oneway') == '-1':
            s.p, s.nodes = p[::-1], nodes[::-1]
        s.lanes = num(t.get('lanes'), 1 if '_link' in t['highway'] else a if s.one else b)
        w = s.lanes * LANE + 0.6
        if h in ('residential', 'unclassified'):
            w = max(w, 6.6)
        elif h == 'living_street':
            w = max(w, 5.4)
        elif h == 'service':
            w = 3 if t.get('service') == 'driveway' else 4.4
        s.half, s.walk = w / 2, walk
        s.g = LineString(s.p)


@lru_cache(1)
def load():
    """Streets, and the nodes with a sign or a crossing."""
    T = Transformer.from_crs(4326, 32719, always_xy=True).transform
    W, N = {}, {}
    for f in sorted(glob.glob('data/osm/streets/*.json')):
        with open(f) as o:
            for e in json.load(o)['elements']:
                t = e.get('tags', {})
                if e['type'] == 'node':
                    N[e['id']] = t
                    continue
                h = t.get('highway', '')
                if e['id'] in W or h.replace('_link', '') not in CLASS or t.get('area') == 'yes':
                    continue
                if (
                    t.get('tunnel') not in (None, 'no')
                    or t.get('covered') == 'yes'
                    or num(t.get('layer', 0), 1) < 0
                    or str(t.get('layer', '0')).startswith('-')
                ):
                    continue
                p = np.array([(q['lon'], q['lat']) for q in e['geometry']])
                p = np.column_stack(T(p[:, 0], p[:, 1])) - C
                k = np.r_[True, np.hypot(*np.diff(p, axis=0).T) > 0.05]
                if k.sum() > 1:
                    W[e['id']] = Way(e['id'], t, p[k], np.array(e['nodes'])[k])
    return W, N


def heading(w, k):
    """Directions in which a street leaves its k-th node."""
    r = []
    for j in (k - 1, k + 1):
        if 0 <= j < len(w.p):
            d = w.p[j] - w.p[k]
            r.append(d / (np.hypot(*d) + 1e-9))
    return r


def paint(ids):
    """Strips of paint: x0, y0, x1, y1, width, kind, start of the dashes."""
    W, N = load()
    at = graph()
    R = []

    def line(g, w, kind=SOLID):
        for q in getattr(g, 'geoms', [g]):
            if q.geom_type != 'LineString' or q.length < 1:
                continue
            c = np.asarray(q.coords)
            s = 0
            for a, b in zip(c, c[1:]):
                R.append((*a, *b, w, kind, s % 8))
                s += np.hypot(*(b - a))

    def side(g, o):
        return (
            g
            if abs(o) < 0.01
            else g.parallel_offset(abs(o), 'left' if o > 0 else 'right', join_style='mitre', mitre_limit=2)
        )

    for i in ids:
        w = W[i]
        big = CLASS[w.kind][3]
        g = w.g
        # Where another street crosses or joins, there is no paint
        cut, seen = [], {i}
        for k, n in enumerate(w.nodes):
            mine = None
            for j, m in at.get(n, ()):
                o = W[j]
                if j in seen or o.kind in ('service', 'living_street') and big:
                    continue
                mine = mine or heading(w, k)
                th = heading(o, m)
                turn = max(min(1 - abs(a @ b) for b in mine) for a in th)  # 0 if it goes on straight
                if turn > 0.1:
                    cut.append(o.g.buffer(o.half + 0.6, cap_style='flat'))
                    cut.append(Point(w.p[k]).buffer(o.half + 0.6))
                    seen.add(j)
                elif (o.lanes, o.id) > (w.lanes, w.id) and turn > 0.0005:  # side by side: the wider one keeps its lines
                    cut.append(o.g.buffer(o.half, cap_style='flat'))
        # Crossings and signs on this street
        for k, n in enumerate(w.nodes):
            t = N.get(n)
            if not t or w.kind in ('service', 'living_street', 'motorway'):
                continue
            h, x = t.get('highway'), t.get('crossing')
            s = g.project(Point(w.p[k]))
            if h == 'crossing' and x != 'unmarked':
                a, b = (
                    np.array(g.interpolate(max(s - 1, 0)).coords[0]),
                    np.array(g.interpolate(min(s + 1, g.length)).coords[0]),
                )
                d = (b - a) / (np.hypot(*(b - a)) + 1e-9)
                e = np.array([-d[1], d[0]])
                c = w.p[k]
                r = w.half - 0.35
                if (
                    x == 'traffic_signals' or t.get('crossing:signals') == 'yes'
                ):  # two lines, and the stop line before them
                    for v in (-1.7, 1.7):
                        R.append((*(c - e * r + d * v), *(c + e * r + d * v), 0.3, SOLID, 0))
                    stop(R, w, c, d, e, r, 3.4)
                else:
                    R.append((*(c - e * r), *(c + e * r), 3.0, ZEBRA, 0))
                    stop(R, w, c, d, e, r, 3.0)
                cut.append(Point(c).buffer(4.2))
            elif h in ('stop', 'give_way') and 0 < k < len(w.p) - 1:
                a, b = (
                    np.array(g.interpolate(max(s - 1, 0)).coords[0]),
                    np.array(g.interpolate(min(s + 1, g.length)).coords[0]),
                )
                d = (b - a) / (np.hypot(*(b - a)) + 1e-9)
                e = np.array([-d[1], d[0]])
                r = w.half - 0.35
                back = t.get('direction') == 'backward' or (not t.get('direction') and s < g.length / 2)
                if w.one:
                    R.append((*(w.p[k] - e * r), *(w.p[k] + e * r), 0.4, SOLID, 0))
                else:  # drivers keep to the right
                    v = 1 if back else -1
                    R.append((*(w.p[k] + e * v * 0.2), *(w.p[k] + e * v * r), 0.4, SOLID, 0))
        if not big or (w.lanes < 2 and w.one) or g.length < 4:
            continue
        keep = lambda q: q.difference(sh.union_all(cut)) if cut else q
        n, sm = w.lanes, g.simplify(0.15)
        for k in range(1, n):
            o = (k - n / 2) * LANE
            if not w.one and k == n // 2:
                if n >= 4:  # both ways: a double line in the middle
                    for v in (-0.16, 0.16):
                        line(keep(side(sm, o + v)), 0.13)
                else:
                    line(keep(side(sm, o)), 0.15, DASH if w.kind == 'tertiary' else SOLID)
            else:
                line(keep(side(sm, o)), 0.15, DASH)
        if w.kind in ('motorway', 'trunk'):
            for v in (-1, 1):
                line(keep(side(sm, v * (w.half - 0.45))), 0.18)
    return np.array(R, 'f8').reshape(-1, 7)


def stop(R, w, c, d, e, r, gap):
    for v in (1,) if w.one else (1, -1):  # v: the way the cars go, along the street or against it
        a = c - d * v * gap
        R.append((*(a - e * v * r), *(a + e * (r * v if w.one else -0.2 * v)), 0.4, SOLID, 0))


@lru_cache(1)
def graph():
    at = defaultdict(list)
    for i, w in load()[0].items():
        for k, n in enumerate(w.nodes):
            at[n].append((i, k))
    return {n: v for n, v in at.items() if len(v) > 1}


def main():
    W, _ = load()
    graph()
    ids = sorted(W, key=lambda i: (W[i].p[0][0] // 2000, W[i].p[0][1]))
    parts = [ids[k : k + 1500] for k in range(0, len(ids), 1500)]
    with ProcessPoolExecutor(8) as x:
        R = np.concatenate(list(x.map(paint, parts)))
    # No strip is longer than 250 m, so that a square never needs its neighbours' paint
    n = np.maximum(1, np.ceil(np.hypot(R[:, 2] - R[:, 0], R[:, 3] - R[:, 1]) / 250)).astype(int)
    k = np.concatenate([np.arange(a) for a in n])
    R, n = np.repeat(R, n, 0), np.repeat(n, n)
    a, b, L = R[:, :2].copy(), R[:, 2:4].copy(), np.hypot(R[:, 2] - R[:, 0], R[:, 3] - R[:, 1])
    R[:, :2], R[:, 2:4] = a + (b - a) * (k / n)[:, None], a + (b - a) * ((k + 1) / n)[:, None]
    R[:, 6] = (R[:, 6] + L * k / n) % 8
    c = (R[:, :2] + R[:, 2:4]) / 2
    i, j = ((c[:, 0] - X0) // TILE).astype(int), ((Y1 - c[:, 1]) // TILE).astype(int)
    ok = (i >= 0) & (j >= 0) & (c[:, 0] < X1) & (c[:, 1] > Y0)
    D = 'data/web/lanes/'
    shutil.rmtree(D, ignore_errors=True)
    os.makedirs(D)
    size, have = 0, []
    for t in np.unique((i * 100 + j)[ok]):
        q = R[ok & (i * 100 + j == t)]
        u, v = divmod(int(t), 100)
        x, y = X0 + u * TILE - 500, Y1 - v * TILE + 500  # corner, with half a square to spare; 4 cm steps
        z = np.column_stack([q[:, 0] - x, y - q[:, 1], q[:, 2] - x, y - q[:, 3]]) * 25
        b = np.uint32(len(q)).tobytes() + np.round(z).clip(0, 65535).astype('<u2').T.tobytes()
        b += (
            np.column_stack([np.round(q[:, 4] * 50), q[:, 5], np.round(q[:, 6] * 30)])
            .clip(0, 255)
            .astype('u1')
            .T.tobytes()
        )
        b = gzip.compress(b, 9, mtime=0)
        size += len(b)
        have.append([u, v])
        with open(f'{D}{u}_{v}.bin', 'wb') as f:
            f.write(b)
    with open('data/web/lanes.json', 'w') as f:
        json.dump({'x': X0, 'z': -Y1, 'size': TILE, 'tiles': have}, f, separators=(',', ':'))
    from pack import manifest

    manifest()
    print(len(W), 'streets', len(R), 'strips', len(have), 'squares', round(size / 1e6, 2), 'MB')


if __name__ == '__main__':
    main()
