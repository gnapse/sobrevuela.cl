"""The land border and Ruta 5, from OpenStreetMap, in data/web/lineas.json. Needs the finished tiles in data/web/, for the heights.
python chile/lineas.py   downloads into data/raw/ the first time"""

import gzip, json, urllib.parse, urllib.request
from pathlib import Path
import numpy as np
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components, dijkstra
from scipy.spatial import cKDTree
from shapely.geometry import LineString, MultiLineString
from shapely.ops import linemerge

D = Path(__file__).parent / 'data'
RAW, WEB = D / 'raw', D / 'web'
X = json.loads((WEB / 'index.json').read_text())
STEP = 0.7  # km between points at most, so that the lines follow the ground
THIN = 0.0007  # degrees: smaller bends are dropped
# The stretches that both Chile and a neighbour have as their border
BORDER = 'rel(167454);way(r)->.c;(rel(286393);rel(252645);rel(288247););way(r)->.n;way.c.n;'
ROAD = 'area["ISO3166-1"="CL"][admin_level=2]->.a;way(area.a)["highway"~"^(motorway|trunk|primary)$"]["ref"~"(^|;) *5 *(;|$)"];'
FERRY = (-73.42, -41.79), (-73.52, -41.83)  # the channel of Chacao, crossed by boat
# Chile and Argentina have not agreed on the border from Fitz Roy to Murallón (treaty of 1998): no line there
OPEN = -49.79, -49.29


def get(name, query):
    f = RAW / f'{name}.json'
    if not f.exists():
        RAW.mkdir(parents=True, exist_ok=True)
        q = urllib.parse.urlencode({'data': f'[out:json][timeout:90];{query}out tags geom;'}).encode()
        r = urllib.request.Request('https://overpass-api.de/api/interpreter', q, {'User-Agent': 'map-script/1.0'})
        f.write_bytes(urllib.request.urlopen(r, timeout=120).read())
    return [(w['tags'], [(p['lon'], p['lat']) for p in w['geometry']]) for w in json.loads(f.read_text())['elements']]


def km(a, b):
    a, b = np.asarray(a), np.asarray(b)
    d = (a - b) * 111.2
    return np.hypot(d[..., 0] * np.cos(np.radians((a[..., 1] + b[..., 1]) / 2)), d[..., 1])


def border():
    out = []
    for t, g in get('frontera', BORDER):
        # Of the borders on water, only the mouth of the Strait of Magellan and the Beagle Channel
        if t.get('maritime') != 'yes' or max(p[1] for p in g) < -52 and max(p[0] for p in g) < -66.4:
            out += [s for s in zip(g, g[1:]) if not OPEN[0] < (s[0][1] + s[1][1]) / 2 < OPEN[1]]
    m = linemerge(MultiLineString(out))
    return sorted((list(l.coords) for l in getattr(m, 'geoms', [m])), key=lambda c: -c[0][1])


def road():
    """One line from the border with Peru to Quellón: the shortest way along the roads marked 5"""
    ids = {}
    E = []
    for _, g in get('ruta5', ROAD):
        n = [ids.setdefault(p, len(ids)) for p in g]
        E += zip(n, n[1:], km(g[:-1], g[1:]))
    P = np.array(list(ids))
    k = cKDTree(P * [0.8, 1])
    a, b = (int(k.query(np.array(p) * [0.8, 1])[1]) for p in FERRY)
    E.append((a, b, km(P[a], P[b])))
    graph = lambda e: coo_matrix(([x[2] for x in e], ([x[0] for x in e], [x[1] for x in e])), (len(P),) * 2).tocsr()
    # Short links between loose parts, where the number is missing for some metres
    c = connected_components(graph(E), False)[1]
    part = [np.flatnonzero(c == i) for i in range(c.max() + 1)]
    for i, u in enumerate(part):
        for v in part[:i]:
            d, j = cKDTree(P[v] * [0.8, 1]).query(P[u] * [0.8, 1])
            if d.min() < 0.03:
                x, y = u[d.argmin()], v[j[d.argmin()]]
                E.append((x, y, 0.01 + km(P[x], P[y])))
    top, end = int(P[:, 1].argmax()), int(P[:, 1].argmin())
    d, prev = dijkstra(graph(E), False, top, return_predecessors=True)
    assert np.isfinite(d[end]), 'Ruta 5 is broken'
    l = [end]
    while l[-1] != top:
        l.append(int(prev[l[-1]]))
    l = l[::-1]
    j = np.array([km(P[u], P[v]) for u, v in zip(l, l[1:])])
    i = next(i for i, e in enumerate(zip(l, l[1:])) if set(e) == {a, b})
    print('Ruta 5:', round(j.sum()), 'km, longest jumps', np.sort(j)[-4:].round(1))
    return [tuple(P[u]) for u in l[: i + 1]], [tuple(P[u]) for u in l[i : i + 2]], [tuple(P[u]) for u in l[i + 1 :]]


tiles = {}


def ground(name, rows, cols):
    """Heights written by pack() in prep.py, in metres"""
    b = np.frombuffer(gzip.decompress((WEB / name).read_bytes()), 'u1').astype('i4')
    v = (b[: rows * cols] | (b[rows * cols :] << 8)).reshape(rows, cols)
    return np.maximum(0, ((v >> 1) ^ -(v & 1)).cumsum(0).cumsum(1) * X['unit'])


def heights(P):
    """From the fine tile under each point, or from the coarse layer where there is none"""
    w = X['wide']
    boxes = [(w['west'], w['south'], w['east'], w['north'], 'wide.bin', w['rows'], w['cols'])] + [
        (a, b, a + X['w'], b + X['h'], f'{-a}_{round(-b * 10)}.bin', X['grid'], X['grid']) for a, b in X['tiles']
    ]
    z = np.zeros(len(P))
    for a, b, c, d, n, rows, cols in boxes:
        k = (P[:, 0] >= a) & (P[:, 0] <= c) & (P[:, 1] >= b) & (P[:, 1] <= d)
        if not k.any():
            continue
        g = tiles[n] = tiles[n] if n in tiles else ground(n, rows, cols)
        x = (P[k, 0] - a) / (c - a) * (cols - 1)
        y = (d - P[k, 1]) / (d - b) * (rows - 1)
        i, j = np.minimum(y.astype(int), rows - 2), np.minimum(x.astype(int), cols - 2)
        u, v = x - j, y - i
        z[k] = (g[i, j] * (1 - u) + g[i, j + 1] * u) * (1 - v) + (g[i + 1, j] * (1 - u) + g[i + 1, j + 1] * u) * v
    return z


def pack(line):
    """Differences of longitude, latitude (1e-4 degrees) and height (5 m), in one list"""
    c = np.array(LineString(line).simplify(THIN).coords)
    n = np.maximum(1, np.ceil(km(c[:-1], c[1:]) / STEP)).astype(int)
    P = np.vstack([a + (b - a) * np.arange(m)[:, None] / m for a, b, m in zip(c, c[1:], n)] + [c[-1:]])
    q = np.round(np.column_stack([P * 1e4, heights(P) / 5])).astype(int)
    return np.diff(q, axis=0, prepend=np.zeros((1, 3), int)).ravel().tolist()


if __name__ == '__main__':
    b = border()
    for p, q in zip(b, b[1:]):
        print(
            'border part',
            np.round(p[0], 2),
            np.round(p[-1], 2),
            len(p),
            'gap',
            round(min(km(p[-1], q[0]), km(p[0], q[-1])), 1),
        )
    n, f, s = road()
    o = dict(frontera=[pack(l) for l in b if len(l) > 1], ruta5=[pack(n), pack(s)], ferry=[pack(f)])
    (WEB / 'lineas.json').write_text(json.dumps(o, separators=(',', ':')))
    print(
        {k: sum(len(l) for l in v) // 3 for k, v in o.items()}, 'points,', (WEB / 'lineas.json').stat().st_size, 'bytes'
    )
