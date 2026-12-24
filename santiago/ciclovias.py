"""Cycle lanes and the Bike Santiago stations, for the switch in the Vista menu: data/web/ciclovias.json.
The cycle lanes come from the OpenStreetMap squares of fetch_streets.py."""

import glob, json, os, urllib.parse as Q, urllib.request as U
import numpy as np, shapely as sh
from pyproj import Transformer
from shapely.geometry import LineString, box
from shapely.ops import linemerge
from lanes import C, X0, X1, Y0, Y1
from pack import WEB, manifest

T = Transformer.from_crs(4326, 32719, always_xy=True).transform
AREA = box(X0, Y0, X1, Y1)
STATIONS = 'data/osm/bikesantiago.json'


def sides(t):
    """What the map says about each side of a street, looking along it: lane, track or nothing."""
    a = t.get('cycleway:both') or t.get('cycleway')
    one = t.get('oneway') == 'yes'
    r = {'right': t.get('cycleway:right', a), 'left': t.get('cycleway:left', None if one else a)}
    # opposite_lane and opposite_track: older tags, for a lane against the traffic
    r = {k: (v or '').removeprefix('opposite_') for k, v in r.items()}
    return {k: v for k, v in r.items() if v in ('lane', 'track')}


def load():
    """Cycle lanes of their own, and streets with cycle lanes."""
    own, street = {}, {}
    for f in sorted(glob.glob('data/osm/streets/*.json')):
        with open(f) as o:
            for e in json.load(o)['elements']:
                t = e.get('tags', {})
                if e['type'] != 'way' or len(e.get('geometry', [])) < 2 or t.get('access') == 'no':
                    continue
                # Mountain bike trails are not cycle lanes
                trail = 'mtb:scale:imba' in t or t.get('name', '').startswith('Sendero')
                p = np.array([(q['lon'], q['lat']) for q in e['geometry']])
                g = LineString(np.column_stack(T(p[:, 0], p[:, 1])) - C)
                if t['highway'] == 'cycleway':
                    if not trail:
                        own[e['id']] = g, t
                elif sides(t):
                    street[e['id']] = g, t
    return own, street


def layer(own, street):
    """Lines for the switch: 0 apart from the cars, 1 only painted."""
    out = []
    for k, l in (
        (0, [g for g, _ in own.values()] + [g for g, t in street.values() if 'track' in sides(t).values()]),
        (1, [g for g, t in street.values() if 'track' not in sides(t).values()]),
    ):
        u = sh.union_all(l).intersection(AREA)
        m = linemerge(u) if u.geom_type != 'LineString' else u
        print(('apart', 'painted')[k], round(u.length / 1000, 1), 'km')
        for g in getattr(m, 'geoms', [m]):
            if g.length >= 15:
                out.append([k, *(int(round(v)) for x, y in g.simplify(1.5).coords for v in (x, -y))])
    return out


def stations():
    """x, z, latitude, longitude, from OpenStreetMap, which has a licence. The feed of Bike Santiago states none, so nothing from it is saved: the page asks it for names and numbers."""
    if not os.path.exists(STATIONS):
        q = '[out:json][timeout:60];nwr["amenity"="bicycle_rental"](-33.56,-70.80,-33.30,-70.45);out center;'
        r = U.Request(
            'https://overpass.private.coffee/api/interpreter',
            data=Q.urlencode({'data': q}).encode(),
            headers={'User-Agent': 'map-data-check/1.0'},
        )
        with U.urlopen(r, timeout=80) as u:
            d = json.load(u)
        with open(STATIONS, 'w') as o:
            json.dump(d, o)
    r = []
    with open(STATIONS) as o:
        for e in json.load(o)['elements']:
            if not any('santiago' in e['tags'].get(k, '').lower() for k in ('brand', 'network', 'operator', 'name')):
                continue
            q = e.get('center', e)
            x, y = np.array(T(q['lon'], q['lat'])) - C
            if sh.contains_xy(AREA, x, y):
                r.append([round(x), round(-y), round(q['lat'], 5), round(q['lon'], 5)])
    return r


def main():
    own, street = load()
    L, S = layer(own, street), stations()
    with open(WEB + 'ciclovias.json', 'w') as f:
        json.dump({'lines': L, 'stations': S}, f, separators=(',', ':'), ensure_ascii=False)
    manifest()
    print(len(L), 'lines', len(S), 'stations', os.path.getsize(WEB + 'ciclovias.json'), 'bytes')


if __name__ == '__main__':
    main()
