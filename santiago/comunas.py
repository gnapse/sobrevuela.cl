"""Borders between the districts (comunas), for the borders button: data/web/comunas.json. From OpenStreetMap. Each border is one line, also where two districts share it."""

import json, os, time, urllib.request as U, urllib.parse as Q
from pyproj import Transformer
from shapely.geometry import LineString, box
from pack import WEB, manifest

F = 'data/osm/comunas.json'
if not os.path.exists(F):
    q = '[out:json][timeout:90];rel["boundary"="administrative"]["admin_level"="8"](-33.75,-70.95,-33.25,-70.4);way(r:"outer");out geom;'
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
                    timeout=100,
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
C = (350602, 6301337)
T = Transformer.from_crs(4326, 32719, always_xy=True).transform
AREA = box(-26000, -13000, 14000, 24000)  # x, z


def xz(p):
    e, n = T(p['lon'], p['lat'])
    return e - C[0], C[1] - n


out = []
for w in json.load(open(F))['elements']:
    if w['type'] != 'way':
        continue
    l = LineString([xz(p) for p in w['geometry']]).intersection(AREA)
    for g in getattr(l, 'geoms', [l]):
        if g.is_empty or g.length < 50:
            continue
        out.append([int(round(v)) for p in g.simplify(4).coords for v in p])
json.dump({'lines': out}, open(WEB + 'comunas.json', 'w'), separators=(',', ':'))
manifest()
print(
    len(out), 'lines,', round(sum(len(a) for a in out) / 2), 'points,', os.path.getsize(WEB + 'comunas.json'), 'bytes'
)
