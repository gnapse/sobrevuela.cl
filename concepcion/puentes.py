"""Bridges of OpenStreetMap (through roads.py), the two railway bridges, piers, breakwaters and the tanks of the refinery and the ports, for puentes.js: writes puentes.mjs. x is east, z is south, in metres.

A bridge comes in pieces. An end that touches another piece is up in the air (1); the others lie on the ground (0)."""

import json
from shapes import *

FOOT = ('footway', 'cycleway', 'path', 'steps')


def things():
    r, G = read(
        f"select class,ST_AsWKB(geom) from {tab('infra')} where class in ('storage_tank','silo','pier','breakwater')"
    )
    tanks, decks, walls, lines = [], [], [], []
    for (c,), g in zip(r, G):
        x, y = g.centroid.x, g.centroid.y
        if not (MID[0] < x < MID[2] and MID[1] < y < MID[3]):
            continue
        if g.geom_type == 'Polygon' and c in ('storage_tank', 'silo'):
            if g.area > 40:
                tanks.append([round(x, 1), round(-y, 1), round((g.area / np.pi) ** 0.5, 1), int(c == 'silo')])
        elif g.geom_type == 'Polygon' and g.area > 60:
            q = np.array(shapely.geometry.polygon.orient(g.simplify(0.5)).exterior.coords)[:-1]
            (decks if c == 'pier' else walls).append([[round(a, 1), round(-b, 1)] for a, b in q])
        elif g.geom_type == 'LineString' and g.length > 25:
            q = np.array(g.simplify(0.5).coords)
            lines.append([int(c == 'pier'), [[round(a, 1), round(-b, 1)] for a, b in q]])
    print(len(tanks), 'tanks', len(decks), 'piers', len(walls), 'breakwaters', len(lines), 'lines')
    return ''.join(
        f'export const {k} = {json.dumps(v)};\n'
        for k, v in dict(TANKS=tanks, DECKS=decks, WALLS=walls, LINES=lines).items()
    )


def main():
    B = [b for b in json.loads((WORK / 'bridges.json').read_text())]
    ends = np.array([e for b in B for e in (b['line'][0], b['line'][-1])])
    out = []
    for i, b in enumerate(B):
        p = np.array(b['line'])
        l = np.hypot(*np.diff(p, axis=0).T).sum()
        c = p.mean(0)
        if not (CITY[0] < c[0] < CITY[2] and CITY[1] < c[1] < CITY[3]) or l < (30 if b['kind'] in FOOT else 16):
            continue
        g = shapely.LineString(p).simplify(0.4)
        q = np.array(g.coords)
        up = [int((np.hypot(*(ends - q[j]).T) < 2).sum() > 1) for j in (0, -1)]
        out.append(
            dict(
                n=b['name'] or '',
                k='foot' if b['kind'] in FOOT else 'road',
                w=b['w'],
                up=up,
                p=[[round(x, 1), round(-y, 1)] for x, y in q],
            )
        )
    for t, g in elements('osm_puentes.json'):
        if t.get('railway') and 'Biob' in t.get('name', '').replace('Bío-B', 'Biob') and g.length > 1000 or t.get('railway') == 'disused' and g.length > 1000:
            q = np.array(g.simplify(0.4).coords)
            k = 'old' if t['railway'] == 'disused' else 'rail'
            out.append(dict(n=t['name'], k=k, w=5, up=[0, 0], p=[[round(x, 1), round(-y, 1)] for x, y in q]))
    (HERE / 'puentes.mjs').write_text(
        '// Written by puentes.py from OpenStreetMap: name, kind, width, whether each end is in the air, line (x, z in metres)\nexport const BRIDGES = [\n'
        + ''.join(f'  {json.dumps(b, ensure_ascii=False)},\n' for b in out)
        + '];\n'
        + things()
    )
    print(len(out), 'bridges', sum(b['k'] == 'foot' for b in out), 'on foot')


if __name__ == '__main__':
    main()
