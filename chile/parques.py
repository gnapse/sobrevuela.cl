"""The national parks (data/web/parques.json, with one picture of distances per map in parques*.webp) and the Ruta de los Parques, from OpenStreetMap. Needs the finished tiles in data/web/, for the heights.
python chile/parques.py   downloads into data/raw/ the first time. The names and facts of the cards are in parques.mjs"""

import json
import numpy as np
import shapely
from PIL import Image
from pyproj import Geod, Transformer
from scipy.sparse.csgraph import dijkstra
from scipy.spatial import cKDTree
from shapely.geometry import LineString, MultiPolygon, Polygon
from lineas import WEB, X, fetch, graph, join, km, pack, points, spots, trace, web

# Each park and its relation in OpenStreetMap, from north to south
PARKS = {
    'lauca': 4740979,
    'isluga': 5401391,
    'huasco': 4782788,
    'morromoreno': 4743577,
    'llullaillaco': 4741406,
    'pandeazucar': 2598208,
    'trescruces': 5478505,
    'desiertoflorido': 15997490,
    'llanosdechalle': 5482670,
    'frayjorge': 5472290,
    'lacampana': 10596977,
    'glaciares': 16255891,
    'juanfernandez': 17504682,
    'rioclarillo': 4772866,
    'cocalan': 4744461,
    'radal': 10597152,
    'nonguen': 4770312,
    'laja': 4767487,
    'nahuelbuta': 10599406,
    'tolhuaca': 4748403,
    'conguillio': 18454200,
    'huerquehue': 6751459,
    'villarrica': 6751346,
    'alercecostero': 4741376,
    'puyehue': 4741077,
    'perezrosales': 2625616,
    'alerceandino': 18458877,
    'hornopiren': 14152413,
    'chiloe': 4761672,
    'pumalin': 14151682,
    'corcovado': 4741383,
    'melimoyu': 14123018,
    'queulat': 14568264,
    'magdalena': 4743515,
    'guamblin': 5145272,
    'cerrocastillo': 4807841,
    'sanrafael': 4647128,
    'patagonia': 4776073,
    'ohiggins': 5449250,
    'paine': 2622290,
    'kawesqar': 5446634,
    'paliaike': 7134778,
    'agostini': 4822228,
    'yendegaia': 6154329,
    'hornos': 1546868423,  # a way, not a relation
}
SMALL = 0.5  # km2: smaller islets and holes have no line
# The Ruta de los Parques by land and boat: Ruta 7 from Puerto Montt, Ruta 9 from Puerto Natales, and the regular boats between them and on to Puerto Williams
ROADS = [
    'way(-48.6,-74,-41.4,-71.5)["highway"~"^(trunk|primary|secondary|tertiary|unclassified)$"]["ref"~"(^|;) *(CH-)?7 *(;|$)"];',
    'way(-53.3,-72.7,-51.6,-70.4)["highway"~"^(motorway|trunk|primary|secondary|tertiary)$"];',
]
BOATS = (
    320314041,  # Caleta La Arena to Caleta Puelche
    227582639,  # Hornopirén to Leptepú
    117813405,  # Fiordo Largo to Caleta Gonzalo
    1124646452,  # Puerto Yungay to Tortel, Puerto Edén and Puerto Natales, in three parts
    446753958,
    446746685,
    291438981,  # Punta Arenas to Puerto Williams
)
ENDS = (-72.939, -41.472), (-67.5966, -54.9321)
# Where its name may stand
SIGNS = [
    (-72.62, -42.9),
    (-72.45, -44.9),
    (-72.75, -46.9),
    (-74.4, -48.9),
    (-73.7, -51.6),
    (-71.0, -52.4),
    (-70.9, -54.4),
]
# Distances to the edge of the nearest park, one byte per pixel: 0 is OUT km outside, 255 is IN km inside
OUT, IN = 2, 14
MAIN = (-75.9, -56.2, -66.7, -17.9), 0.0085, 0.0056  # west, south, east, north, and the size of a pixel in degrees
GEOD = Geod(ellps='WGS84')


def hectares(g):
    return sum(abs(GEOD.geometry_area_perimeter(shapely.geometry.polygon.orient(p))[0]) for p in parts(g)) / 1e4


def parts(g):
    return [p for p in getattr(g, 'geoms', [g]) if p.geom_type == 'Polygon']


def area(e):
    if e['type'] == 'way':
        return Polygon(points(e))
    ring = lambda inner: shapely.union_all(
        parts(
            shapely.polygonize(
                [LineString(points(m)) for m in e['members'] if m['type'] == 'way' and (m['role'] == 'inner') == inner]
            )
        )
    )
    return ring(False).difference(ring(True))


def tidy(g):
    """Without the smallest islets and holes"""
    big = lambda ring: hectares(Polygon(ring)) > SMALL * 100
    return MultiPolygon([Polygon(p.exterior, [h for h in p.interiors if big(h)]) for p in parts(g) if big(p.exterior)])


def rings(g):
    return [list(r.coords) for p in parts(g) for r in (p.exterior, *p.interiors)]


def picture(name, box, dx, dy, areas):
    w, s, e, n = box
    cols, rows = round((e - w) / dx), round((n - s) / dy)
    # Distances in kilometres on a map with the right scale along the country
    to = Transformer.from_crs('EPSG:4326', f'+proj=tmerc +lon_0={(w + e) / 2} +ellps=WGS84 +units=km', always_xy=True)
    flat = [
        shapely.segmentize(
            shapely.transform(shapely.segmentize(a, 0.02), lambda p: np.column_stack(to.transform(*p.T))), 2
        )
        for a in areas
        if a.intersects(shapely.box(*box))
    ]
    # Every edge counts, also those between two parks
    q = [(np.array(r), i) for i, a in enumerate(flat) for r in rings(a)]
    edges = shapely.linestrings(np.concatenate([np.stack([r[:-1], r[1:]], 1) for r, _ in q]))
    tree = shapely.STRtree(edges)
    lon, lat = np.meshgrid(w + (np.arange(cols) + 0.5) * (e - w) / cols, n - (np.arange(rows) + 0.5) * (n - s) / rows)
    p = shapely.points(np.column_stack(to.transform(lon.ravel(), lat.ravel())))
    inside = np.zeros(len(p), bool)
    for a in flat:
        shapely.prepare(a)
        inside |= shapely.contains(a, p)
    d = np.full(len(p), float(IN))
    i, dist = tree.query_nearest(p, max_distance=IN, return_distance=True, all_matches=False)
    d[i[0]] = dist
    d = np.where(inside, d, -d)
    v = np.round((np.clip(d, -OUT, IN) + OUT) / (OUT + IN) * 255).astype('u1').reshape(rows, cols)
    f = WEB / f'{name}.webp'
    Image.fromarray(v).convert('RGB').save(f, lossless=True, quality=100, method=6)
    print(f.name, cols, 'x', rows, f.stat().st_size, 'bytes')
    return dict(name=name, box=[w, s, round(e - w, 4), round(n - s, 4)])


def route():
    """One line from Puerto Montt to Puerto Williams: the shortest way along the roads and boats"""
    boats = fetch('parques_barcos', f'way(id:{",".join(map(str, BOATS))});')
    land = [e for i, q in enumerate(ROADS) for e in fetch(f'parques_ruta{i}', q)]
    P, E = web(points(e) for e in land + boats)
    sea = {frozenset(x) for e in boats for x in zip(points(e), points(e)[1:])}
    join(P, E, 0.02)
    k = cKDTree(P * [0.6, 1])
    a, b = (int(k.query(np.array(p) * [0.6, 1])[1]) for p in ENDS)
    d, prev = dijkstra(graph(P, E), False, a, return_predecessors=True)
    assert np.isfinite(d[b]), 'The route is broken'
    l = [tuple(P[i]) for i in trace(prev, a, b)]
    out, total = {True: [], False: []}, {True: 0, False: 0}
    was = None
    for p, q in zip(l, l[1:]):
        boat, c = frozenset((p, q)) in sea, float(km(p, q))
        if c > 5 and not boat:
            print('  jump of', round(c, 1), 'km at', np.round(p, 2))
        if boat != was:
            out[boat].append([p])
        out[boat][-1].append(q)
        total[boat] += c
        was = boat
    print('route:', {('boat' if k else 'road'): round(v) for k, v in total.items()}, 'km', round(sum(total.values())))
    t = cKDTree(np.array(l) * [0.6, 1])
    at = [l[t.query(np.array(p) * [0.6, 1])[1]] for p in SIGNS]
    return dict(road=[pack(x) for x in out[False]], boat=[pack(x) for x in out[True]], spots=np.round(at, 3).tolist())


if __name__ == '__main__':
    ids = ','.join(str(i) for k, i in PARKS.items() if k != 'hornos')
    E = {e['id']: e for e in fetch('parques', f'(rel(id:{ids});way(id:{PARKS["hornos"]}););', 'body')}
    A = {k: tidy(area(E[i])) for k, i in PARKS.items()}
    out = []
    for k, a in A.items():
        lines = [pack(r) for r in rings(a)]
        out.append(dict(id=k, lines=lines, spots=spots(a, 6, 0.35)))
        print(k, round(hectares(a)), 'ha,', len(lines), 'lines,', sum(map(len, lines)) // 3, 'points')
    maps = [picture('parques', *MAIN, A.values())]
    for i in X['islands']:
        b = (i['a'], i['b'], i['a'] + i['w'], i['b'] + i['h'])
        maps.append(picture('parques_' + i['name'], b, 0.3 / 512, 0.25 / 512, [A['juanfernandez']]))
    f = WEB / 'parques.json'
    o = dict(range=[OUT, IN], maps=maps, parks=out, route=route())
    f.write_text(json.dumps(o, separators=(',', ':')))
    print(f.stat().st_size, 'bytes of parks and route')
