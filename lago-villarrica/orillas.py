"""Piers, bridges and ski lifts of OpenStreetMap, and people's parasols on the long beach, for orillas.js: writes orillas.mjs. x is east, z is south, in metres."""

import json
from shapes import *


def ring(g, t=0.3):
    return [[round(x, 1), round(-y, 1)] for x, y in np.array(g.simplify(t).coords)[:, :2]]


def main():
    decks, lines, seen = [], [], set()
    for n in ('osm_villa', 'osm_pucon'):
        for t, g in elements(n + '.json'):
            if t.get('man_made') != 'pier' or (key := (round(g.centroid.x), round(g.centroid.y))) in seen:
                continue
            seen.add(key)
            if g.geom_type == 'Polygon' and g.area > 30:
                p = shapely.geometry.polygon.orient(g).exterior
                decks.append(ring(p)[:-1])
            elif g.geom_type == 'LineString' and g.length > 7:
                lines.append(ring(g))
    big = ('trunk', 'primary', 'secondary', 'tertiary')
    B = []
    for b in json.loads((WORK / 'bridges.json').read_text()):
        p = np.array(b['line'])
        l = np.hypot(*np.diff(p, axis=0).T).sum()
        x, y = p.mean(0)
        town = any(q[0] < x < q[2] and q[1] < y < q[3] for q in TOWNS.values())
        if not (MID[0] < x < MID[2] and MID[1] < y < MID[3]) or l < 8 or not (town or (l > 24 and b['kind'] in big)):
            continue
        e = shapely.LineString(p).simplify(0.4)
        B.append(dict(name=b['name'], w=b['w'], line=ring(e)))
        if town or l > 45:
            print(b['name'], b['kind'], round(l), 'm', (round(x), round(y)))
    lifts = [
        ring(g, 1)
        for t, g in elements('osm_cono.json')
        if t.get('aerialway') in ('chair_lift', 'platter', 't-bar', 'mixed_lift') and g.geom_type == 'LineString'
    ]
    # Parasols: made up, in groups, on the dry part of Playa Grande
    rg = np.random.default_rng(4)
    beach = next(g for t, g in elements('osm_pucon.json') if t.get('name') == 'Playa Grande')
    shapely.prepare(wet := shapely.union_all(water()))
    P = []
    x0, y0, x1, y1 = beach.bounds
    while len(P) < 260:
        x, y = rg.uniform(x0, x1), rg.uniform(y0, y1)
        q = shapely.Point(x, y)
        d = wet.distance(q) if beach.contains(q) else 0
        # fewer to the north, far from the town
        if (
            9 < d < 34
            and rg.random() < 1.1 - (y - y0) / (y1 - y0)
            and all((x - a) ** 2 + (y - b) ** 2 > 12 for a, b in P)
        ):
            P.append((x, y))
    P = [[round(x, 1), round(-y, 1)] for x, y in P]
    out = [
        '// Written by orillas.py from OpenStreetMap: decks and lines of the piers, bridges and ski lifts. The parasols are made up. x, z in metres'
    ]
    for k, v in dict(DECKS=decks, WALKS=lines, BRIDGES=B, LIFTS=lifts, SHADES=P).items():
        out.append(f'export const {k} = {json.dumps(v, ensure_ascii=False)};')
    (HERE / 'orillas.mjs').write_text('\n'.join(out) + '\n')
    print(len(decks), 'decks', len(lines), 'walks', len(B), 'bridges', len(lifts), 'lifts')


if __name__ == '__main__':
    main()
