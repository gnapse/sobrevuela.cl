"""The separate carriageways up the coastal escarpment, north to south."""

import json
from pathlib import Path
from urllib.parse import urlencode
from urllib.request import Request, urlopen

import pyproj

ids = [32718174, 110782289, 187298844, 348681663]
raw = Path('data/raw/route.json')
if not raw.exists():
    query = f'[out:json];way(id:{",".join(map(str, ids))});out geom;'
    url = 'https://overpass-api.de/api/interpreter?' + urlencode({'data': query})
    with urlopen(
        Request(url, headers={'User-Agent': 'Sobrevuela.cl Iquique geographic research'}), timeout=90
    ) as response:
        raw.write_bytes(response.read())

tr = pyproj.Transformer.from_crs(4326, 32719, always_xy=True)
ways = {}
for way in json.loads(raw.read_text())['elements']:
    if way['id'] not in ids:
        continue
    points = [tr.transform(pt['lon'], pt['lat']) for pt in way['geometry']]
    ways[way['id']] = [[round(x - 380000, 1), round(7762000 - y, 1)] for x, y in points]

a, b, c, d = (ways[i] for i in ids)
assert a[-1] == b[0] and b[-1] == c[0]
Path('data/web/route.json').write_text(json.dumps([a[:-1] + b[:-1] + c, d[::-1]], separators=(',', ':')))
