"""How far every point is from the edge of the nearest street, as in valparaiso/roads.py, over CITY at 2.5 m. Red: roadway. Green: pavement, or the edge of steps and paths. Negative inside.

Also the bridges, one by one: data/work/bridges.json. Their streets are not painted on the ground: the page builds them."""

import json
from concurrent.futures import ProcessPoolExecutor
import shapely
from shapely.ops import substring
from shapes import *
from grid import utm

RES = 2.5
LOW, SPAN = -6, 14
WD = dict(
    motorway=15,
    trunk=14,
    primary=12,
    secondary=9.5,
    tertiary=7.5,
    residential=7,
    unclassified=6,
    living_street=5,
    unknown=4.5,
    service=4,
)
NARROW = dict(steps=2.0, pedestrian=4.0, footway=1.8, cycleway=2.4, path=1.0, track=2.2)


def lines():
    """(class, name, line, is it a bridge) for every piece of street."""
    rows, G = read(f"select class,name,flags,ST_AsWKB(geom) from {tab('roads')} where subtype='road'")
    for (c, n, f), g in zip(rows, G):
        cut = []
        for x in json.loads(f) if f else []:
            v = x['values']
            if 'is_tunnel' in v:
                cut.append((x['between'] or [0, 1], None))
            if 'is_bridge' in v:
                cut.append((x['between'] or [0, 1], True))
        at = 0
        for (a, b), k in sorted(cut, key=lambda q: q[0][0]):
            if a > at + 1e-6:
                yield c, n, substring(g, at, a, True), False
            if k:
                yield c, n, substring(g, a, b, True), True
            at = b
        if at < 1 - 1e-6:
            yield c, n, substring(g, at, 1, True) if at else g, False


def half(c):
    if c in WD:
        return WD[c] / 2, WD[c] / 2 + (1.8 if c not in ('motorway', 'trunk', 'service', 'unknown') else 0.4)
    return 0, NARROW.get(c, 1.4) / 2


def rails():
    """The railway on the ground, without its bridges and tunnels."""
    _, G = read(f"select class,ST_AsWKB(geom) from {tab('roads')} where subtype='rail'")
    T = []
    for e in json.loads((RAW / 'osm_puentes.json').read_text())['elements']:
        t = e.get('tags', {})
        if t.get('railway') and (t.get('tunnel') or t.get('bridge')) and len(e.get('geometry', [])) > 1:
            T.append(shapely.linestrings(np.column_stack(utm(*np.array([[q['lon'], q['lat']] for q in e['geometry']]).T))))
    cut = shapely.buffer(shapely.union_all(T), 9, cap_style='flat')
    for g in shapely.difference(G, cut):
        for q in getattr(g, 'geoms', [g]):
            if q.length > 4:
                yield q


def segments():
    S, B = [], []
    # a bed of stones, 5 m wide for each track, painted like the pavements
    for g in rails():
        a = np.asarray(g.segmentize(60).coords)[:, :2]
        S.append(np.column_stack([a[:-1], a[1:], np.full((len(a) - 1, 2), (0, 2.5))]))
    print(len(S), 'pieces of railway')
    for c, n, g, b in lines():
        if g.length < 0.5:
            continue
        w = half(c)
        # short ones are culverts: the street goes on as if nothing were there
        if b and g.length > 15:
            B.append(dict(kind=c, name=n, w=w[1] * 2, line=np.round(np.asarray(g.coords)[:, :2], 1).tolist()))
            continue
        a = np.asarray(g.segmentize(60).coords)[:, :2]
        S.append(np.column_stack([a[:-1], a[1:], np.full((len(a) - 1, 2), w)]))
    return np.concatenate(S), B


def strip(a):
    S, r0, r1, (X0, Y0, X1, Y1) = a
    n = round((X1 - X0) / RES)
    m = LOW + SPAN
    D = np.full((2, r1 - r0, n), m, 'f4')
    for x0, y0, x1, y1, h, k in S:
        r = max(h, k) + m
        i0, i1 = max(int((Y1 - max(y0, y1) - r) / RES), r0), min(int((Y1 - min(y0, y1) + r) / RES) + 1, r1)
        j0, j1 = max(int((min(x0, x1) - r - X0) / RES), 0), min(int((max(x0, x1) + r - X0) / RES) + 1, n)
        if i0 >= i1 or j0 >= j1:
            continue
        x = X0 + (np.arange(j0, j1, dtype='f4') + 0.5) * RES - x0
        y = (Y1 - (np.arange(i0, i1, dtype='f4') + 0.5) * RES - y0)[:, None]
        dx, dy = x1 - x0, y1 - y0
        t = np.clip((x * dx + y * dy) / (dx * dx + dy * dy + 1e-9), 0, 1)
        d = np.hypot(x - t * dx, y - t * dy)
        for c, w in enumerate((h, k)):
            if w:
                v = D[c, i0 - r0 : i1 - r0, j0:j1]
                np.minimum(v, d - w, out=v)
    return D


if __name__ == '__main__':
    S, B = segments()
    (WORK / 'bridges.json').write_text(json.dumps(B))
    for k, box in dict(city=CITY).items():
        H = round((box[3] - box[1]) / RES)
        e = np.linspace(0, H, 49).astype(int)
        lo, hi = np.minimum(S[:, 1], S[:, 3]) - 20, np.maximum(S[:, 1], S[:, 3]) + 20
        J = [(S[(hi > box[3] - b * RES) & (lo < box[3] - a * RES)], a, b, box) for a, b in zip(e, e[1:])]
        with ProcessPoolExecutor(6) as x:
            D = np.concatenate(list(x.map(strip, J)), axis=1)
        b = np.round((np.clip(D, LOW, LOW + SPAN) - LOW) / SPAN * 255).astype('u1')
        np.save(WORK / f'roads_{k}.npy', b)
        print(k, b.shape)
    print(len(S), 'segments', len(B), 'bridges')
