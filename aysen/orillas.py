"""Two-metre masks for streets and shorelines, and mapped pier plans."""

import json
from PIL import Image
from terrain import *
import pack

TOWNS = [(-17040, -4100), (56000, -10600), (4680, -10280), (-27475, 20306), (-9500, -7350), (-19965, 20451)]


def lines(file):
    for e in json.loads((RAW / file).read_text())['elements']:
        if not e.get('geometry'):
            continue
        x, y = utm(*zip(*[(p['lon'], p['lat']) for p in e['geometry']]))
        yield e.get('tags', {}), shapely.LineString(np.column_stack([x, y]))


def main():
    roads = [
        g.buffer(dict(trunk=4, primary=4, service=2, secondary=4).get(t['highway'], 3))
        for t, g in lines('towns.json')
        if 'highway' in t and 'bridge' not in t
    ]
    P = outlines()
    img = Image.new('RGB', (3072, 2048))
    for k, (x, z) in enumerate(TOWNS):
        b = x - 1024, -z - 1024, x + 1024, -z + 1024
        rect = shapely.box(*b)
        w = part([g for t, g in P if g.intersects(rect)], b, 2)
        r = part([g for g in roads if g.intersects(rect)], b, 2)
        d = nd.distance_transform_edt(w < 0.5)
        img.paste(
            Image.fromarray((np.stack([r, w, np.clip(d / 6, 0, 1)], 2) * 255).astype('u1')),
            ((k % 3) * 1024, (k // 3) * 1024),
        )
    img.save(WEB / 'banks.png')
    piers = []
    for t, g in lines('sites.json'):
        if t.get('man_made') != 'pier' or g.length < 9:
            continue
        if not any(g.distance(shapely.Point(x, -z)) < 1400 for x, z in TOWNS):
            continue
        piers.append(np.round(np.array(g.coords) * [1, -1], 1).tolist())
    (HERE / 'muelles.mjs').write_text('export const PIERS=' + json.dumps(piers) + ';\n')
    pack.manifest()


if __name__ == '__main__':
    main()
