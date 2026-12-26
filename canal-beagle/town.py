"""The buildings of Puerto Williams and Puerto Toro (data/web/town.json), from OpenStreetMap: for each one the smallest rectangle around its outline.

Numbers: x, z of the middle in decimetres, length and width in decimetres, direction in degrees, height in decimetres. The heights are a guess from the size: OpenStreetMap has none."""

import json
from shapely.geometry import Polygon
from grid import *

HOTEL = 1578844080


def main():
    line = json.loads((WEB / 'frontera.json').read_text())
    P = np.array(max(line, key=len)).reshape(-1, 2)
    out = []
    for e in json.loads((RAW / 'osm_town.json').read_text())['elements']:
        if 'building' not in e['tags'] or e['id'] == HOTEL or len(e['geometry']) < 4:
            continue
        x, y = utm([p['lon'] for p in e['geometry']], [p['lat'] for p in e['geometry']])
        p = Polygon(np.stack([x, -y], 1)).buffer(0)
        if p.area < 8:
            continue
        # only south of the border
        near = P[np.argsort(np.hypot(P[:, 0] - x.mean(), P[:, 1] + y.mean()))[:2]]
        if -y.mean() < near[:, 1].mean():
            continue
        c = np.array(p.minimum_rotated_rectangle.exterior.coords)
        a, b = c[1] - c[0], c[2] - c[1]
        if np.hypot(*a) < np.hypot(*b):
            a, b = b, a
        l, w = np.hypot(*a), np.hypot(*b)
        # an L or a U: a little narrower, so that the roof keeps its area
        w *= max(0.6, p.area / (l * w))
        h = 2.8 if p.area < 40 else 3.4 if p.area < 260 else 5 if p.area < 700 else 6.5
        m = p.centroid
        out += [
            round(v) for v in (m.x * 10, m.y * 10, l * 10, w * 10, np.degrees(np.arctan2(a[1], a[0])) % 180, h * 10)
        ]
    (WEB / 'town.json').write_text(json.dumps(out, separators=(',', ':')))
    print(len(out) // 6, 'buildings')


if __name__ == '__main__':
    main()
