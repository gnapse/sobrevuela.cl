"""Build the two ground overlays from the same Overpass answer as chile/lineas.py."""

import json
import sys
from pathlib import Path
from urllib.request import urlopen
from shapely import MultiLineString, box, hausdorff_distance, transform
from shapely.geometry import shape
from shapely.ops import linemerge

ROOT = Path(__file__).resolve().parents[1]
OSM = ROOT / 'chile/data/raw/frontera.json'
# Only the eastern sector checked against IGN, well away from the Southern Ice Field.
EAST = (-72.6, -51.85, -71.95, -50.8)
IGN = (
    'https://wms.ign.gob.ar/geoserver/ows?service=WFS&version=1.0.0&request=GetFeature'
    '&typeName=ign:linea_de_limite_FA004&outputFormat=application/json&bbox=-72.6,-51.9,-71.9,-50.8,EPSG:4326'
)


def build(page):
    sys.path.insert(0, str(ROOT / page))
    import grid

    def local(line):
        return transform(line, lambda x, y: grid.utm(x, y), interleaved=False)

    ways = json.loads(OSM.read_text())['elements']
    line = linemerge(
        MultiLineString(
            [[(p['lon'], p['lat']) for p in w['geometry']] for w in ways if w['tags'].get('maritime') != 'yes']
        )
    )
    if page == 'torres-del-paine':
        clip = box(*EAST)
        line = line.intersection(clip)
        source = grid.RAW / 'ign-east.geojson'
        if not source.exists():
            grid.RAW.mkdir(parents=True, exist_ok=True)
            with urlopen(IGN, timeout=60) as r:
                source.write_bytes(r.read())
        ref = next(
            f
            for f in json.loads(source.read_text())['features']
            if f['properties']['fna'] == 'Argentina - Chile Tramo 07'
        )
        official = shape(ref['geometry']).intersection(clip)
        line = local(line)
        # Check both directions at intervals of at most 100 m. The far terrain grid has a 400 m step.
        limit = local(official).segmentize(100)
        gap = hausdorff_distance(line.segmentize(100), limit)
        if not gap < 200:
            raise ValueError(f'Check eastern border against IGN: {gap:.1f} m')
        print(f'IGN maximum sampled separation: {gap:.1f} m')
    else:
        line = local(line.intersection(box(-74, -41, -69, -38))).intersection(box(*grid.FAR).buffer(-1000))
        print(f'Inside MID: {line.intersection(box(*grid.MID)).length / 1000:.1f} km')
    if line.is_empty or (page == 'torres-del-paine' and line.geom_type != 'LineString'):
        raise ValueError('Check border coverage')
    out = []
    # A bend at the edge of the map can leave and re-enter the terrain.
    for part in getattr(line, 'geoms', [line]):
        points = part.simplify(15).segmentize(150)
        out.append([round(v) for x, y in points.coords for v in (x, -y)])
    target = grid.WEB / 'frontera.json'
    target.write_text(json.dumps(out, separators=(',', ':')))
    index = grid.WEB / 'index.json'
    sizes = json.loads(index.read_text())
    sizes[target.name] = target.stat().st_size
    index.write_text(json.dumps(sizes, sort_keys=True))
    print(page, round(line.length / 1000, 1), 'km', sum(map(len, out)) // 2, 'points')


if __name__ == '__main__':
    if sys.argv[1:] not in (['lago-villarrica'], ['torres-del-paine']):
        sys.exit('Usage: python tools/borders.py lago-villarrica|torres-del-paine')
    build(sys.argv[1])
