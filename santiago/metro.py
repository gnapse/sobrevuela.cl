"""Metro and train lines and stations, for the layer the page loads on request: data/web/metro.json. From the public transport timetable (GTFS) of DTPM."""

import zipfile, csv, io, json, os, re, collections, urllib.request
import numpy as np
from pyproj import Transformer
from shapely.geometry import LineString, Point, box
from pack import WEB, manifest

NAME = 'GTFS_20261114_v2.zip'
F = 'data/gtfs/' + NAME  # the current one is at https://www.dtpm.cl/index.php/gtfs-vigente
if not os.path.exists(F):
    os.makedirs('data/gtfs', exist_ok=True)
    urllib.request.urlretrieve('https://www.dtpm.cl/descargas/gtfs/' + NAME, F)
# Names as the signs write them
NAMES = {'Central': 'Estación Central', 'Cristobal Colón': 'Cristóbal Colón', 'Simón Bolivar': 'Simón Bolívar'}
C = (350602, 6301337)
T = Transformer.from_crs(4326, 32719, always_xy=True).transform
AREA = box(-26000, -13000, 14000, 24000)  # x, z
Z = zipfile.ZipFile(F)
R = lambda n: csv.DictReader(io.TextIOWrapper(Z.open(n), 'utf-8-sig'))
xz = lambda lon, lat: (lambda p: (p[0] - C[0], C[1] - p[1]))(T(float(lon), float(lat)))
lines = {r['route_id']: r for r in R('routes.txt') if r['route_type'] != '3'}
trip = {}
shape = {}
for t in R('trips.txt'):
    if t['route_id'] in lines:
        trip[t['trip_id']] = t['route_id']
        shape.setdefault(t['route_id'], t['shape_id'])
pts = collections.defaultdict(list)
want = set(shape.values())
for p in R('shapes.txt'):
    if p['shape_id'] in want:
        pts[p['shape_id']].append((int(p['shape_pt_sequence']), *xz(p['shape_pt_lon'], p['shape_pt_lat'])))
at = collections.defaultdict(set)
for s in R('stop_times.txt'):
    if s['trip_id'] in trip:
        at[s['stop_id']].add(trip[s['trip_id']])
stop = {s['stop_id']: s for s in R('stops.txt') if s['stop_id'] in at or s.get('location_type') == '1'}
st = {}
for k, l in at.items():
    s = stop[k]
    x, z = xz(s['stop_lon'], s['stop_lat'])
    n = re.sub(r'\s*(Dirección .*|\(And[eé]n\s*\d+\))$', '', s['stop_name']).strip()
    n = re.sub('^Estación (?!Central)', '', n)
    n = NAMES.get(n, n)
    if AREA.contains(LineString([(x, z), (x + 0.1, z)])):
        st.setdefault(n, []).append((x, z, l))
out = dict(source=NAME[5:13], lines=[], stations=[])
track = []
order = sorted(lines, key=lambda k: (k[0] != 'L', k))
for k in order:
    l = LineString([p[1:] for p in sorted(pts[shape[k]])]).intersection(AREA)
    l = max(l.geoms, key=lambda a: a.length) if hasattr(l, 'geoms') else l
    track.append(l)
    out['lines'].append(
        [
            lines[k]['route_short_name'],
            lines[k]['route_long_name'],
            lines[k]['route_color'],
            lines[k]['route_text_color'],
            [int(round(v)) for p in l.simplify(1.5).coords for v in p],
        ]
    )
d = 0
for n, v in sorted(st.items()):
    # Two stations can have the same name. Platforms of one station are close together
    while v:
        a = v[0]
        g = [b for b in v if np.hypot(a[0] - b[0], a[1] - b[1]) < 450]
        v = [b for b in v if b not in g]
        on = sorted({order.index(k) for b in g for k in b[2]})
        # The dot goes on the line. Where lines meet, half way between them
        c = Point(*[np.mean([b[i] for b in g]) for i in (0, 1)])
        q = [track[k].interpolate(track[k].project(c)) for k in on]
        d = max(d, *[c.distance(a) for a in q])
        out['stations'].append([n, round(np.mean([a.x for a in q])), round(np.mean([a.y for a in q])), on])
json.dump(out, open(WEB + 'metro.json', 'w'), ensure_ascii=False, separators=(',', ':'))
manifest()
print(
    [(l[0], l[2], len(l[4]) // 2) for l in out['lines']],
    len(out['stations']),
    os.path.getsize(WEB + 'metro.json'),
    'bytes; station moved at most',
    round(d),
    'm',
)
