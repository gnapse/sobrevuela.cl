"""The land border and Ruta 5 (data/web/lineas.json), 40 rivers (data/web/rios.json) and the regions and provinces (data/web/divisiones.json), from OpenStreetMap. Needs the finished tiles in data/web/, for the heights.
python chile/lineas.py   downloads into data/raw/ the first time"""

import gzip, json, urllib.parse, urllib.request
from pathlib import Path
import numpy as np
import shapely
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components, dijkstra
from scipy.spatial import cKDTree
from shapely.geometry import LineString, MultiLineString
from shapely.ops import linemerge
from grid import chile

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
# Rivers from north to south: name, where it ends (longitude, latitude), 1 for a name seen from further away, other names of its upper part
RIVERS = [
    ('Lluta', -70.32, -18.42, 1),
    ('Camarones', -70.27, -19.19, 0),
    ('Loa', -70.06, -21.43, 1),
    ('Copiapó', -70.93, -27.32, 1),
    ('Huasco', -71.2, -28.45, 1),
    ('Elqui', -71.27, -29.9, 1),
    ('Limarí', -71.7, -30.73, 1),
    ('Choapa', -71.56, -31.62, 1),
    ('Petorca', -71.41, -32.4, 0),
    ('Aconcagua', -71.51, -32.92, 1),
    ('Maipo', -71.62, -33.62, 1),
    ('Mapocho', -71.02, -33.71, 1),
    ('Cachapoal', -71.435, -34.274, 0),
    ('Tinguiririca', -71.44, -34.27, 0),
    ('Rapel', -71.84, -33.91, 1),
    ('Mataquito', -72.18, -34.98, 1),
    ('Maule', -72.42, -35.32, 1),
    ('Itata', -72.87, -36.38, 1),
    ('Ñuble', -72.473, -36.637, 0),
    ('Biobío', -73.17, -36.81, 1, 'Bío-Bío'),
    ('Laja', -72.731, -37.272, 0),
    ('Imperial', -73.42, -38.79, 1),
    ('Cautín', -72.983, -38.75, 0),
    ('Toltén', -73.23, -39.25, 1),
    ('San Pedro', -72.76, -39.85, 0),
    ('Calle-Calle', -73.24, -39.81, 0, 'Calle Calle'),
    ('Valdivia', -73.38, -39.88, 1),
    ('Bueno', -73.71, -40.25, 1),
    ('Maullín', -73.5, -41.55, 1),
    ('Petrohué', -72.31, -41.38, 0),
    ('Puelo', -72.33, -41.65, 1),
    ('Yelcho', -72.77, -42.95, 1),
    ('Futaleufú', -72.214, -43.412, 0),
    ('Palena', -72.98, -43.75, 1, 'Carrenleufú'),
    ('Cisnes', -72.72, -44.75, 1),
    ('Aysén', -72.78, -45.42, 1),
    ('Simpson', -72.5, -45.41, 0),
    ('Baker', -73.59, -47.8, 1),
    ('Pascua', -73.334, -48.213, 1),
    ('Serrano', -73.088, -51.414, 1),
]
PUCLARO = (
    85773150,
    85773166,
    96561808,
    1459445273,
    1459445274,
)  # the Elqui through its reservoir, without a name in the source

DIVISIONS = 'area["ISO3166-1"="CL"][admin_level=2]->.a;rel(area.a)["boundary"="administrative"]["admin_level"~"^[46]$"];out body;way(r);'
SHORT = {  # names of regions that are too long for the map
    "Región del Libertador General Bernardo O'Higgins": "Región de O'Higgins",
    'Región Metropolitana de Santiago': 'Región Metropolitana',
    'Región de la Araucanía': 'Región de La Araucanía',
    'Región Aysén del General Carlos Ibáñez del Campo': 'Región de Aysén',
    'Región de Magallanes y de la Antártica Chilena': 'Región de Magallanes',
    'Provincia de Bío-Bío': 'Provincia de Biobío',
}


def fetch(name, query, out='tags'):
    f = RAW / f'{name}.json'
    if not f.exists():
        RAW.mkdir(parents=True, exist_ok=True)
        q = urllib.parse.urlencode({'data': f'[out:json][timeout:170];{query}out {out} geom;'}).encode()
        r = urllib.request.Request('https://overpass-api.de/api/interpreter', q, {'User-Agent': 'map-script/1.0'})
        f.write_bytes(urllib.request.urlopen(r, timeout=200).read())
    return json.loads(f.read_text())['elements']


def points(way):
    return [(p['lon'], p['lat']) for p in way['geometry']]


def get(name, query):
    return [(w['tags'], points(w)) for w in fetch(name, query)]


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


def web(ways):
    """The points of the ways, and the links between them: from, to, km"""
    ids, E = {}, []
    for g in ways:
        n = [ids.setdefault(p, len(ids)) for p in g]
        E += zip(n, n[1:], km(g[:-1], g[1:]))
    return np.array(list(ids)), E


def graph(P, E):
    return coo_matrix(([x[2] for x in E], ([x[0] for x in E], [x[1] for x in E])), (len(P),) * 2).tocsr()


def join(P, E, most):
    """Adds links between loose parts, up to a number of degrees"""
    c = connected_components(graph(P, E), False)[1]
    part = [np.flatnonzero(c == i) for i in range(c.max() + 1)]
    for i, u in enumerate(part):
        for v in part[:i]:
            d, j = cKDTree(P[v] * [0.8, 1]).query(P[u] * [0.8, 1])
            if d.min() < most:
                x, y = u[d.argmin()], v[j[d.argmin()]]
                E.append((x, y, 0.01 + km(P[x], P[y])))


def trace(prev, a, b):
    """The points from a to b"""
    l = [b]
    while l[-1] != a:
        l.append(int(prev[l[-1]]))
    return l[::-1]


def road():
    """One line from the border with Peru to Quellón: the shortest way along the roads marked 5"""
    P, E = web(g for _, g in get('ruta5', ROAD))
    k = cKDTree(P * [0.8, 1])
    a, b = (int(k.query(np.array(p) * [0.8, 1])[1]) for p in FERRY)
    E.append((a, b, km(P[a], P[b])))
    join(P, E, 0.03)  # the number is missing for some metres
    top, end = int(P[:, 1].argmax()), int(P[:, 1].argmin())
    d, prev = dijkstra(graph(P, E), False, top, return_predecessors=True)
    assert np.isfinite(d[end]), 'Ruta 5 is broken'
    l = trace(prev, top, end)
    j = np.array([km(P[u], P[v]) for u, v in zip(l, l[1:])])
    i = next(i for i, e in enumerate(zip(l, l[1:])) if set(e) == {a, b})
    print('Ruta 5:', round(j.sum()), 'km, longest jumps', np.sort(j)[-4:].round(1))
    return [tuple(P[u]) for u in l[: i + 1]], [tuple(P[u]) for u in l[i : i + 2]], [tuple(P[u]) for u in l[i + 1 :]]


def rivers():
    """One line for each river, from its end up to the furthest point that has its name. Side arms are left out"""
    names = {n: r[0] for r in RIVERS for n in (r[0], *r[4:])}
    ways = {}
    q = f'way(-56,-76,-17.4,-66.4)["waterway"]["name"~"^Río ({"|".join(names)})$"];'
    q = f'({q}way(id:{",".join(map(str, PUCLARO))}););'
    for t, g in get('rios', q):
        ways.setdefault(names[t.get('name', 'Río Elqui')[4:]], []).append(g)
    out = []
    for name, lon, lat, big, *_ in RIVERS:
        P, E = web(ways[name])
        d = km(P, (lon, lat))
        a = int(np.where(np.bincount([i for e in E for i in e[:2]]) == 1, d, np.inf).argmin())
        join(P, E, 0.07)  # dams and small lakes
        d, prev = dijkstra(graph(P, E), False, a, return_predecessors=True)
        d[~np.isfinite(d)] = -1
        l = P[trace(prev, a, int(d.argmax()))]
        j = km(l[:-1], l[1:])
        print(f'{name}: {j.sum():.0f} km, end off by {km(l[0], (lon, lat)):.1f} km, longest jump {j.max():.1f} km')
        out.append(dict(name=f'Río {name}', big=big, line=pack(l)))
    return out


def spots(area, most, apart):
    """Where a name may stand: the middle of an area, then points far from each other and from its edges, at least some degrees apart"""
    area = max(getattr(area, 'geoms', [area]), key=lambda g: g.area)
    k = np.array([np.cos(np.radians(area.centroid.y)), 1])
    area = shapely.transform(area, lambda p: p * k)
    c = shapely.maximum_inscribed_circle(area, 0.01)
    out = [np.array(c.coords[0])]
    a, b, x, y = area.bounds
    P = np.stack(np.meshgrid(np.arange(a, x, 0.04), np.arange(b, y, 0.04)), -1).reshape(-1, 2)
    g = shapely.points(P)
    P = P[shapely.contains(area, g) & (shapely.distance(area.boundary, g) > 0.35 * c.length)]
    while len(P) and len(out) < most:
        d = np.min([np.hypot(*(P - o).T) for o in out], 0)
        if d.max() < apart:
            break
        out.append(P[d.argmax()])
    return [np.round(o / k, 2).tolist() for o in out]


def divisions():
    """The lines between regions, those between provinces of the same region, and the names of both. The outer edge is left out: it is the coast or the border"""
    E = fetch('divisiones', DIVISIONS)
    ways = {w['id']: points(w) for w in E if w['type'] == 'way'}
    land = chile()
    near = land.buffer(0.35).buffer(-0.27)  # the lines go on far into the sea. Channels between islands count as land
    owners, names = {'4': {}, '6': {}}, {'4': [], '6': []}
    for r in E:
        # The search also finds Santa Cruz, in Argentina
        if r['type'] != 'relation' or r['tags']['name'] == 'Santa Cruz':
            continue
        t, level = r['tags']['name'], r['tags']['admin_level']
        ids = [m['ref'] for m in r['members'] if m['type'] == 'way' and m['role'] in ('outer', 'inner')]
        for i in ids:
            owners[level][i] = owners[level].get(i, 0) + 1
        area = shapely.union_all(shapely.get_parts(shapely.polygonize([LineString(ways[i]) for i in ids])))
        area = area.intersection(land)
        if area.is_empty:
            print('outside the flight:', t)
            continue
        most, apart = (8, 0.7) if level == '4' else (3, 0.5)
        names[level].append(dict(name=SHORT.get(t, t), spots=spots(area, most, apart)))
    shared = {l: {i for i, n in o.items() if n > 1} for l, o in owners.items()}
    shared['6'] -= shared['4']
    out = {}
    for level, key in ('4', 'regiones'), ('6', 'provincias'):
        m = linemerge(shapely.union_all([LineString(ways[i]) for i in sorted(shared[level])]).intersection(near))
        lines = [l for l in getattr(m, 'geoms', [m]) if l.length > 0.005]
        names[level].sort(key=lambda n: -n['spots'][0][1])
        out[key] = dict(lines=[pack(l) for l in lines], names=names[level])
        print(key, len(names[level]), 'names,', len(lines), 'lines,', sum(map(len, out[key]['lines'])) // 3, 'points')
    return out


tiles = {}


def ground(name, rows, cols, unit=X['unit']):
    """Heights written by pack() in prep.py, in metres"""
    b = np.frombuffer(gzip.decompress((WEB / name).read_bytes()), 'u1').astype('i4')
    v = (b[: rows * cols] | (b[rows * cols :] << 8)).reshape(rows, cols)
    return np.maximum(0, ((v >> 1) ^ -(v & 1)).cumsum(0).cumsum(1) * unit)


def heights(P):
    """From the fine tile under each point, or from the coarse layer where there is none"""
    w = X['wide']
    boxes = [(w['west'], w['south'], w['east'], w['north'], 'wide.bin', w['rows'], w['cols'])] + [
        (a, b, a + X['w'], b + X['h'], f'{-a}_{round(-b * 10)}.bin', X['grid'], X['grid']) for a, b in X['tiles']
    ]
    for i in X.get('islands', []):
        boxes.append(
            (i['a'], i['b'], i['a'] + i['w'], i['b'] + i['h'], i['name'] + '.bin', i['grid'], i['grid'], i['unit'])
        )
    z = np.zeros(len(P))
    for a, b, c, d, n, rows, cols, *unit in boxes:
        k = (P[:, 0] >= a) & (P[:, 0] <= c) & (P[:, 1] >= b) & (P[:, 1] <= d)
        if not k.any():
            continue
        g = tiles[n] = tiles[n] if n in tiles else ground(n, rows, cols, *unit)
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
    f = WEB / 'rios.json'
    f.write_text(json.dumps(rivers(), separators=(',', ':'), ensure_ascii=False))
    print(f.stat().st_size, 'bytes of rivers')
    f = WEB / 'divisiones.json'
    f.write_text(json.dumps(divisions(), separators=(',', ':'), ensure_ascii=False))
    print(f.stat().st_size, 'bytes of regions and provinces')
