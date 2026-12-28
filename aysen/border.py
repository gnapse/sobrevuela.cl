"""The Chile–Argentina boundary in metres, for estrecho-magallanes/frontera.js."""

import json

import shapely

from fetch import ask
from grid import FAR, RAW, WEB, utm
from pack import manifest


def main():
    RAW.mkdir(parents=True, exist_ok=True)
    ask('border.json', 'way(-48.2,-73,-45.1,-69.9)[boundary=administrative][admin_level=2]')
    ways = json.loads((RAW / 'border.json').read_text())['elements']
    lines = []
    for way in ways:
        x, y = utm([p['lon'] for p in way['geometry']], [p['lat'] for p in way['geometry']])
        lines.append(shapely.linestrings(x, -y))
    bounds = shapely.box(FAR[0], -FAR[3], FAR[2], -FAR[1]).buffer(-1000)
    border = shapely.line_merge(shapely.MultiLineString(lines)).intersection(bounds)
    # Keep the river bends and sample the terrain even on long straight sections.
    paths = []
    for part in shapely.get_parts(border):
        line = part.simplify(8).segmentize(100)
        paths.append([round(v) for point in line.coords for v in point])
    WEB.mkdir(parents=True, exist_ok=True)
    (WEB / 'frontera.json').write_text(json.dumps(paths, separators=(',', ':')))
    manifest()
    print(len(paths), 'lines,', round(border.length / 1000), 'km')


if __name__ == '__main__':
    main()
