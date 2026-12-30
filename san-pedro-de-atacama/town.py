"""Build the optional oasis layers from OpenStreetMap, Overture and the web colour image."""

from collections import defaultdict
import gzip
import json

import duckdb
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
import shapely as sh

import pack
from fetch import overpass
from grid import RAW, SALT, WEB, utm

AREA = '(-22.96,-68.228,-22.879,-68.18)'
# West, north, width, depth (metres). Overlap the road masks to blend across the edge of town.
TOWN = 5024, -3648, 2048, 3584
AYLLUS = 3744, -384, 3328, 4224
X, Z = AYLLUS[0], TOWN[1]
WIDTH, HEIGHT = AYLLUS[2], AYLLUS[1] + AYLLUS[3] - Z
# The separate settlement beyond the open ground to the southeast is outside the oasis we model.
EAST_GAP, SOUTH_GAP = 6100, 1500
CHURCH, PLAZA, ATRIUM = 131492330, 30660691, 154980876
ROAD_WIDTH = dict(footway=2, path=1, steps=1, track=3, service=4, trunk=9, secondary=7, tertiary=6)


def features():
    q = [f'way{AREA}[{key}]' for key in ('building', 'highway', 'barrier=wall', 'leisure=park', 'natural=water')]
    q.insert(3, f'nwr{AREA}[natural=tree]')
    overpass('ayllus.json', '[out:json][timeout:120];(' + ';'.join(q) + ';);out tags geom;')
    data = json.loads((RAW / 'ayllus.json').read_text())
    assert not data.get('remark'), data.get('remark')
    # The clinic and Vilacoyo use building relations. The base mesh takes a single closed outer ring.
    overpass('ayllus-courtyards.json', f'[out:json][timeout:120];rel{AREA}[building];way(r:"outer");out body geom;')
    courtyards = json.loads((RAW / 'ayllus-courtyards.json').read_text())
    assert not courtyards.get('remark'), courtyards.get('remark')
    mapped = {e['id'] for e in data['elements'] if e['type'] == 'way'}
    for outer in courtyards['elements']:
        if outer['id'] not in mapped and outer['nodes'][0] == outer['nodes'][-1]:
            outer['tags'] = {'building': 'yes'}
            data['elements'].append(outer)
    for item in data['elements']:
        points = item.get('geometry', [item])
        x, y = utm([p['lon'] for p in points], [p['lat'] for p in points])
        yield item['id'], item['tags'], np.column_stack((x, -y))


def infill(lots, bounds, roads, exclude):
    """Keep Overture's additional footprints off mapped streets, monuments and buildings."""
    path = RAW / 'ayllus.parquet'
    db = duckdb.connect()
    if not path.exists():
        db.execute("INSTALL httpfs; LOAD httpfs; INSTALL spatial; LOAD spatial; SET s3_region='us-west-2'")
        source = 's3://overturemaps-us-west-2/release/2026-12-16.0/theme=buildings/type=building/*'
        tmp = path.with_suffix('.part')
        db.execute(f"""COPY (SELECT id, ST_AsWKB(geometry) geom, sources[1].dataset dataset
            FROM read_parquet('{source}') WHERE bbox.xmin>-68.228 AND bbox.xmax<-68.18
            AND bbox.ymin>-22.96 AND bbox.ymax<-22.879) TO '{tmp}' (FORMAT parquet)""")
        tmp.rename(path)
    rows = db.execute(
        "SELECT id, geom FROM read_parquet(?) WHERE dataset='Google Open Buildings' ORDER BY id", [str(path)]
    ).fetchall()
    shapes = sh.from_wkb([r[1] for r in rows])
    x, y = utm(*sh.get_coordinates(shapes).T)
    shapes = sh.set_coordinates(shapes, np.column_stack((x, -y)))
    mapped = sh.STRtree([p for p, _, _ in lots])
    for (key, _), poly in zip(rows, shapes):
        if poly.geom_type != 'Polygon' or poly.area < 16 or not bounds.contains(poly) or not poly.is_valid:
            continue
        if len(mapped.query(poly, predicate='intersects')):
            continue
        pts = np.asarray(poly.exterior.coords)
        line = [tuple(p) for p in (pts - [X, Z]).round().astype(int)]
        if any(0 <= u < WIDTH and 0 <= v < HEIGHT and roads.getpixel((u, v)) for u, v in line):
            continue
        lots.append((poly, int(key[:8], 16), 0))
        exclude.polygon(line, 1)
        exclude.line(line, 1, 5)


def buildings(outlines):
    # Leave base offsets at zero. cityBlocks fits them to the active terrain grid.
    tiles = defaultdict(list)
    plaster = [(183, 137, 99), (198, 156, 118), (166, 125, 98), (215, 184, 147), (185, 144, 115), (220, 202, 173)]
    roofs = [(161, 124, 97), (147, 117, 95), (172, 141, 111), (145, 130, 116), (161, 154, 142), (129, 108, 89)]
    for poly, seed, wall in outlines:
        poly = sh.orient_polygons(sh.set_precision(poly, 0.05), exterior_cw=True)
        if poly.is_empty or poly.geom_type != 'Polygon':
            continue
        p = np.array(poly.exterior.coords[:-1])
        assert 3 <= len(p) < 256
        x, z = p.mean(0)
        # A shallow single pitch needs four right angles and the long side first.
        kind = int(not wall)
        if not wall and len(p) == 4 and seed % 16 < 5:
            sides = np.roll(p, -1, axis=0) - p
            lengths = np.linalg.norm(sides, axis=1)
            if (
                3 < lengths.min() < 8
                and np.linalg.norm(sides[0] + sides[2]) < 0.2
                and abs(sides[0] @ sides[1]) < 0.02 * poly.area
            ):
                p = np.roll(p, -lengths.argmax(), axis=0)
                kind |= 3 << 2
        h = round(wall * 20) if wall else 59 + seed % 15
        color = plaster[seed % len(plaster)]
        top = color if wall else roofs[(seed // 7) % len(roofs)]
        tile = int(x // 400) * 400, int(z // 400) * 400
        tiles[tile].append(([len(p), 0, 0, h, kind, *color, *top, seed % 256], p))
    index, values, coords = [], [], []
    for key in sorted(tiles):
        rows, points = zip(*tiles[key])
        origin = np.floor(np.vstack(points).min(0)).astype(int).tolist()
        xy = np.rint((np.vstack(points) - origin) * 20)
        index.append([len(rows), len(xy), *origin, 2300])
        values.extend(rows)
        coords.extend(xy)
    n, y, depth, h, *attributes = np.array(values).T
    parts = [pack.planes(n, 1), pack.diff(y, 2), pack.planes(depth, 2), pack.planes(h, 2)]
    parts.extend(pack.planes(a, 1) for a in attributes)
    parts.extend(pack.diff(v, 2) for v in np.array(coords).T)
    pack.write('buildings.bin', dict(tiles=index), parts)
    print(np.count_nonzero(attributes[0]), 'buildings,', np.count_nonzero(attributes[0] == 0), 'wall sections')


def gardens(trees, mask):
    # Keep the original planting pattern in town. Plant the overlapping strip only once.
    photo = Image.open(WEB / 'near.avif')
    blocked = np.asarray(mask)
    for region, seed in [(TOWN, 191), (AYLLUS, 192)]:
        west, north, width, depth = region
        i, j = (west - SALT[0]) // 2, (north + SALT[3]) // 2
        crop = photo.crop((i, j, i + width // 2, j + depth // 2))
        rng = np.random.default_rng(seed)
        v, u = np.mgrid[0 : depth - 6 : 7, 0 : width - 6 : 7].reshape(2, -1)
        v, u = v + rng.integers(0, 7, v.size), u + rng.integers(0, 7, u.size)
        x, z = u + west, v + north
        a = v // 2, u // 2
        r, g, b = np.asarray(crop)[a].astype(int).T
        keep = (g - r > -7) & (g - b > 10) & (r < 124) & (x < SALT[2]) & ~blocked[z - Z, x - X]
        if region == AYLLUS:
            # A canopy casts a local shadow. Leave uniformly green irrigated plots open.
            bright = np.asarray(crop.getchannel('R').filter(ImageFilter.MaxFilter(5)))[a]
            keep &= (x < EAST_GAP) | (z < SOUTH_GAP)
            keep &= (bright - r > 12) & ((x < TOWN[0]) | (z >= TOWN[1] + TOWN[3]))
        for px, pz in zip(x[keep], z[keep]):
            trees.append((px, pz, rng.uniform(3.5, 8.8)))
    tiles = defaultdict(list)
    for x, z, h in trees:
        ox, oz = int(x // 400) * 400, int(z // 400) * 400
        tiles[ox, oz].append((round(20 * (x - ox)), round(20 * (z - oz)), round(h * 6)))
    index = [[len(points), *key] for key, points in tiles.items()]
    x, z, h = np.vstack(list(tiles.values())).T
    pack.write('trees.bin', dict(tiles=index), [pack.diff(x, 2), pack.diff(z, 2), pack.planes(h, 1), bytes(len(h))])
    print(len(h), 'trees')


def wall_segments(key, points):
    # Two approximate entrances on the plaza side of the church enclosure.
    for a, b in zip(points, points[1:]):
        if key == ATRIUM and min(a[0], b[0]) > 5994:
            for z in (-1136, -1091):
                if min(a[1], b[1]) < z < max(a[1], b[1]):
                    direction = (b - a) / np.linalg.norm(b - a)
                    center = a + (b - a) * ((z - a[1]) / (b[1] - a[1]))
                    yield a, center - 1.6 * direction
                    a = center + 1.6 * direction
        yield a, b


def main():
    roads = Image.new('L', (WIDTH, HEIGHT))
    mask = Image.new('1', roads.size)
    draw, exclude = ImageDraw.Draw(roads), ImageDraw.Draw(mask)
    lots, trees = [], []
    bounds = sh.box(TOWN[0], Z, SALT[2], TOWN[1] + TOWN[3]) | sh.box(X, AYLLUS[1], SALT[2], Z + HEIGHT)
    bounds -= sh.box(EAST_GAP, SOUTH_GAP, SALT[2], Z + HEIGHT)
    for key, tags, points in features():
        line = [tuple(p) for p in (points - [X, Z]).round().astype(int)]
        if tags.get('natural') == 'tree' and bounds.contains(sh.Point(points[0])):
            trees.append((*points[0], 6.5 + key % 4))
        elif tags.get('natural') == 'water':
            exclude.polygon(line, 1)
        elif 'highway' in tags:
            width = ROAD_WIDTH.get(tags['highway'], 5)
            draw.line(line, 255, width)
            exclude.line(line, 1, width + 4)
        elif key in (PLAZA, ATRIUM):
            draw.polygon(line, 170)
            exclude.polygon(line, 1)
        if 'building' in tags and len(points) >= 4:
            poly = sh.Polygon(points).buffer(0).simplify(0.22)
            if key == CHURCH or not bounds.contains(poly) or poly.area < 10 or poly.geom_type != 'Polygon':
                continue
            lots.append((poly, key, 0))
            exclude.polygon(line, 1)
            exclude.line(line, 1, 5)
        if tags.get('barrier') == 'wall':
            h = float(tags.get('height', 1.8))
            for a, b in wall_segments(key, points):
                length = np.linalg.norm(b - a)
                if length < 0.4:
                    continue
                # Short stretches follow the slope.
                p = np.linspace(a, b, 1 + int(np.ceil(length / 12)))
                for start, end in zip(p, p[1:]):
                    wall = sh.LineString([start, end]).buffer(0.24, cap_style='flat')
                    if bounds.contains(wall):
                        lots.append((wall, key, h))
    infill(lots, bounds, roads, exclude)
    buildings(lots)
    gardens(trees, mask)
    # Two resolutions in one request. The rural network uses half the linear resolution.
    for suffix, step in [('', 1), ('-m', 2)]:
        masks = []
        for (west, north, width, depth), scale in [(TOWN, step), (AYLLUS, 2 * step)]:
            i, j = west - X, north - Z
            crop = roads.crop((i, j, i + width, j + depth))
            masks.append(crop.resize((width // scale, depth // scale), Image.Resampling.BOX).tobytes())
        (WEB / f'streets{suffix}.bin').write_bytes(gzip.compress(b''.join(masks), 9, mtime=0))
    pack.manifest()


if __name__ == '__main__':
    main()
