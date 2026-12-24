"""Cable cars, for the metro layer: data/web/teleferico.json. Cables, towers and stations from OpenStreetMap, opening year from the press."""

import json, os, time, urllib.request as U, urllib.parse as Q
from pyproj import Transformer
from shapely.geometry import LineString, box
from pack import WEB, manifest

CHECKED = '2026-12-23'  # when the year below was last checked
# Cable (OSM way), text in the legend, year it opens to the public (None: open already)
LINES = [
    (1290509258, 'Bicentenario', '2027'),
    (1352261427, 'Pío Nono', None),
    (90045540, 'Parquemet', None),
]
F = 'data/osm/teleferico.json'
if not os.path.exists(F):
    q = f'[out:json][timeout:60];way(id:{",".join(str(l[0]) for l in LINES)});out body;node(w);out;'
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
C = (350602, 6301337)
T = Transformer.from_crs(4326, 32719, always_xy=True).transform
AREA = box(-26000, -13000, 14000, 24000)  # x, z


def xz(p):
    e, n = T(p['lon'], p['lat'])
    return round(e - C[0]), round(C[1] - n)


out = dict(checked=CHECKED, lines=[], stations=[])
for i, (w, name, year) in enumerate(LINES):
    # Each point: x, z, and what stands there: 1 station, 2 tower, 0 a turn in the cable
    p = []
    for n in way[w]['nodes']:
        k = node[n].get('tags', {}).get('aerialway')
        p += [*xz(node[n]), 1 if k == 'station' else 2 if k == 'pylon' else 0]
        if k == 'station':
            out['stations'].append([node[n]['tags']['name'], *xz(node[n]), i])
    assert AREA.contains(LineString(list(zip(p[0::3], p[1::3])))), name
    out['lines'].append([name, year, p])
json.dump(out, open(WEB + 'teleferico.json', 'w'), ensure_ascii=False, separators=(',', ':'))
manifest()
for i, l in enumerate(out['lines']):
    print(l[0], l[1] or 'open', [s[0] for s in out['stations'] if s[3] == i])
print(os.path.getsize(WEB + 'teleferico.json'), 'bytes')
