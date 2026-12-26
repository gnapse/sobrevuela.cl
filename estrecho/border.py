"""The border of Chile and Argentina (data/web/frontera.json).

Lines: [x, z, x, z, ...] in metres. The page takes the heights from the terrain."""

import json, urllib.parse, urllib.request
import numpy as np
from shapely import box
from shapely.geometry import LineString, MultiLineString, shape
from shapely.ops import linemerge
from grid import *

Q = '[out:json][timeout:120];way(-55.2,-74,-49.5,-65.5)[boundary=administrative][admin_level=2];out tags geom;'


def main():
    f = RAW / 'border.json'
    if not f.exists():
        r = urllib.request.Request(
            'https://overpass-api.de/api/interpreter',
            urllib.parse.urlencode(dict(data=Q)).encode(),
            {'User-Agent': 'flyover-builder/1.0'},
        )
        for _ in range(5):
            try:
                f.write_bytes(urllib.request.urlopen(r, timeout=150).read())
                break
            except Exception as e:
                print(e)
    W = []
    for e in json.loads(f.read_text())['elements']:
        # at sea, only the lines with a treaty as their source: the rest is the limit of 12 miles
        if e['tags'].get('maritime') == 'yes' and 'source' not in e['tags']:
            continue
        x, y = utm([p['lon'] for p in e['geometry']], [p['lat'] for p in e['geometry']])
        W.append(LineString(np.stack([x, -y], 1)))
    b = (FAR[0] + 1000, -FAR[3] + 1000, FAR[2] - 1000, -FAR[1] - 1000)
    m = linemerge(MultiLineString(W)).intersection(box(*b))
    out = []
    for l in getattr(m, 'geoms', [m]):
        l = l.simplify(15)
        n = max(2, int(l.length / 150))
        P = [l.interpolate(t, normalized=True) for t in np.linspace(0, 1, n)]
        out.append([round(v) for p in P for v in (p.x, p.y)])
    (WEB / 'frontera.json').write_text(json.dumps(out, separators=(',', ':')))
    print(len(out), 'lines', round(sum(len(l) for l in out) / 2 * 0.15), 'km')


if __name__ == '__main__':
    main()
