"""Metro lines that are not open yet, for the switch in the metro layer: data/web/metro_future.json. Tracks and stations from OpenStreetMap, opening years from the press. Run it after metro.py."""

import json, os, re, time, unicodedata, urllib.request as U, urllib.parse as Q
import numpy as np
from pyproj import Transformer
from shapely.geometry import LineString, Point, box
from pack import WEB, manifest

CHECKED = '2026-12-22'  # when the years below were last checked
# Line, text in the legend, years, colour, text colour, one track of each section (OSM way)
LINES = [
    ('7', 'Línea 7', '2029', '7F868C', 'FFFFFF', [1300644592, 1300644594]),
    ('8', 'Línea 8', '2032–2033', 'FF6414', '000000', [1393386779, 1300649042, 1300649043]),
    ('9', 'Línea 9', '2030–2033', 'EE7FA9', '000000', [1393162715, 1300649044, 1393162711, 1300649046]),
    ('6', 'a Lo Errázuriz', '2027', '8E3A80', 'FFFFFF', [1408706007]),
    ('6', 'a Isidora Goyenechea', None, '8E3A80', 'FFFFFF', [1300641303]),
]
# Lines 8 and 9 open in sections. The other stations take the year of their line
YEAR = {
    1: {2033: ['Los Leones', 'Eliodoro Yáñez', 'Campus Oriente'], 2032: None},
    2: {
        2032: ['Puente Cal y Canto', 'Santa Lucía', 'Matta', 'Ñuble Poniente'],
        2033: ['El Castillo', 'Eyzaguirre', 'Bajos de Mena', 'Ejército Libertador', 'Plaza de Puente Alto'],
        2030: None,
    },
}
NAMES = {'Isidora Goyanechea': 'Isidora Goyenechea'}
REL = {17824838: 1, 17824839: 2}
ENDS = {12945818280: 3, 12046956053: 4}
F = 'data/osm/metro_future.json'
if not os.path.exists(F):
    q = f'[out:json][timeout:60];way(id:{",".join(str(w) for l in LINES for w in l[5])});out geom;relation(id:{",".join(map(str, REL))});out body;node(r);out;node["construction:railway"="stop"]["network"="Línea 7"](-33.7,-70.9,-33.3,-70.45);out;node(id:{",".join(map(str, ENDS))});out;'
    for i in range(9):  # the servers fail often
        try:
            d = json.load(
                U.urlopen(
                    U.Request(
                        'https://'
                        + ('overpass-api.de', 'overpass.kumi.systems', 'overpass.private.coffee')[i % 3]
                        + '/api/interpreter',
                        data=Q.urlencode({'data': q}).encode(),
                        headers={'User-Agent': 'map-data-check/1.0'},
                    ),
                    timeout=70,
                )
            )
            break
        except Exception as e:
            print(i, e)
            time.sleep(5)
    else:
        raise SystemExit('Overpass does not answer')
    os.makedirs('data/osm', exist_ok=True)
    json.dump(d, open(F, 'w'))
E = json.load(open(F))['elements']
way = {e['id']: e for e in E if e['type'] == 'way'}
node = {e['id']: e for e in E if e['type'] == 'node'}
rel = {e['id']: e for e in E if e['type'] == 'relation'}
C = (350602, 6301337)
T = Transformer.from_crs(4326, 32719, always_xy=True).transform
AREA = box(-26000, -13000, 14000, 24000)  # x, z


def xz(p):
    e, n = T(p['lon'], p['lat'])
    return e - C[0], C[1] - n


track = []
out = dict(checked=CHECKED, lines=[], stations=[])
for k, name, years, c, t, ways in LINES:
    # Put the sections one after another. Some start on the other track, a few metres away
    p = [xz(q) for q in way[ways[0]]['geometry']]
    for w in ways[1:]:
        b = [xz(q) for q in way[w]['geometry']]
        gap = lambda u, v: np.hypot(u[0] - v[0], u[1] - v[1])
        if min(gap(p[0], b[0]), gap(p[0], b[-1])) < min(gap(p[-1], b[0]), gap(p[-1], b[-1])):
            p.reverse()
        if gap(p[-1], b[-1]) < gap(p[-1], b[0]):
            b.reverse()
        assert gap(p[-1], b[0]) < 30, (name, w, gap(p[-1], b[0]))
        p += b[int(gap(p[-1], b[0]) < 1) :]
    l = LineString(p)
    assert AREA.contains(l), name
    track.append(l)
    out['lines'].append([k, name, years, c, t, [int(round(v)) for p in l.simplify(1.5).coords for v in p]])
stops = (
    [(i, n) for r, i in REL.items() for n in [node[m['ref']] for m in rel[r]['members'] if m['type'] == 'node']]
    + [(0, n) for n in node.values() if n['tags'].get('network') == 'Línea 7' and 'ref' in n['tags']]
    + [(i, node[n]) for n, i in ENDS.items()]
)
plain = lambda s: re.sub('[^a-z]', '', unicodedata.normalize('NFD', s.lower()))
old = json.load(open(WEB + 'metro.json'))['stations']
st = []
for i, n in stops:
    name = n['tags']['name']
    name = NAMES.get(name, name)
    p = Point(xz(n))
    q = track[i].interpolate(track[i].project(p))
    assert p.distance(q) < 60, (name, p.distance(q))
    years = LINES[i][2]
    year = next((y for y, l in YEAR.get(i, {}).items() if l is None or name in l), int(years[:4]) if years else None)
    # A station that is open already keeps the name it has there: the page puts both under one label
    near = [s for s in old if plain(s[0]) == plain(name) and np.hypot(s[1] - q.x, s[2] - q.y) < 700]
    name = near[0][0] if near else name
    s = next((s for s in st if s[0] == name and np.hypot(s[1][0].x - q.x, s[1][0].y - q.y) < 450), None)
    if not s:
        st.append([name, [q], [i], year, bool(near)])
    elif i not in s[2]:
        s[1].append(q)
        s[2].append(i)
        # A single label covers all the lines. Do not imply a date for an undated extension.
        s[3] = min(s[3], year) if s[3] and year else None
for name, q, on, year, near in st:
    out['stations'].append([name, round(np.mean([a.x for a in q])), round(np.mean([a.y for a in q])), on, year])
json.dump(out, open(WEB + 'metro_future.json', 'w'), ensure_ascii=False, separators=(',', ':'))
manifest()
for i, l in enumerate(LINES):
    print(l[1], round(track[i].length / 1000, 1), 'km', [(s[0] + ('*' if s[4] else ''), s[3]) for s in st if i in s[2]])
print(os.path.getsize(WEB + 'metro_future.json'), 'bytes; * = open already')
