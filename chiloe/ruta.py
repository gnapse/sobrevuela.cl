"""Ruta 5 in Chiloé, from OpenStreetMap: lines of x and z in metres, for the layer of the menu «Vista». Writes data/web/ruta5.json.

ruta.py: uses the raw data of the Chile map (chile/data/raw/ruta5.json, from chile/lineas.py). Without it, downloads this part to data/raw/ruta5.json. The line of the Chile map itself is simplified: up close it would leave the street."""

import json, urllib.parse, urllib.request
from shapely import line_merge, union_all
from shapely.geometry import LineString, Point
from shapely.ops import nearest_points
from grid import *
import pack

ASK = """[out:json][timeout:90];
way[highway~"^(motorway|trunk|primary)(_link)?$"][ref~"(^|;)5(;|$)"](-43.4,-74.4,-41.78,-73.3);out geom tags;"""
f = HERE.parent / 'chile/data/raw/ruta5.json'
if not f.exists():
    f = RAW / 'ruta5.json'
if not f.exists():
    r = urllib.request.Request(
        'https://overpass-api.de/api/interpreter',
        urllib.parse.urlencode({'data': ASK}).encode(),
        {'User-Agent': 'sobrevuela-research/1.0'},
    )
    f.write_bytes(urllib.request.urlopen(r, timeout=120).read())
L = []
for e in json.loads(f.read_text())['elements']:
    P = [p for p in e['geometry'] if -43.4 < p['lat'] < -41.78 and -74.4 < p['lon'] < -73.3]
    if len(P) < 2:
        continue
    x, y = utm([p['lon'] for p in P], [p['lat'] for p in P])
    L.append(LineString(np.column_stack([x, -y])))
# North of the channel of Chacao it is the mainland: not in this layer
L = [l for l in L if l.bounds[3] > -74000]
u = line_merge(union_all(L))
u = list(getattr(u, 'geoms', [u]))
# A few metres of some crossroads do not have the number of the route: join the loose ends
for i, l in enumerate(list(u)):
    rest = union_all(u[:i] + u[i + 1 : len(u)])
    for p in (Point(l.coords[0]), Point(l.coords[-1])):
        if 0.5 < p.distance(rest) < 25:
            u.append(LineString([p, nearest_points(p, rest)[1]]))
            print('joined', round(p.x), round(p.y), round(p.distance(rest)), 'm')
u = [l.simplify(1.5) for l in u]
out = [[int(round(v)) for p in l.coords for v in p] for l in u]
(WEB / 'ruta5.json').write_text(json.dumps(out, separators=(',', ':')))
pack.manifest()
print(len(out), 'lines', sum(len(l) for l in out) // 2, 'points', round(sum(l.length for l in u) / 1000), 'km')
