"""Footprints of Punta Arenas and the map of its waterfront."""

import json
from urllib.request import Request, urlopen
from urllib.parse import urlencode
from pyproj import Transformer
from PIL import Image, ImageDraw
import duckdb
import shapely
from grid import *
import pack

REL = 's3://overturemaps-us-west-2/release/2026-12-16.0'
BUILDINGS = RAW / 'arenas.parquet'
OSM = RAW / 'arenas.json'


def fetch():
    if not BUILDINGS.exists():
        q = duckdb.connect()
        q.execute(
            "INSTALL httpfs; LOAD httpfs; INSTALL spatial; LOAD spatial; SET s3_region='us-west-2'; SET threads=8; SET enable_progress_bar=false"
        )
        tmp = BUILDINGS.with_suffix('.part')
        q.execute(f"""COPY (SELECT height,num_floors,geometry FROM read_parquet('{REL}/theme=buildings/type=building/*')
          WHERE bbox.xmin > -70.96 AND bbox.xmax < -70.84 AND bbox.ymin > -53.21 AND bbox.ymax < -53.10
          ORDER BY id) TO '{tmp}' (FORMAT parquet)""")
        tmp.rename(BUILDINGS)
    if not OSM.exists():
        query = """[out:json][timeout:90][bbox:-53.21,-70.96,-53.10,-70.84];
        (way[highway];way[man_made=pier];way[waterway=river];way[natural=coastline];way[leisure=park];way[landuse=cemetery];
         way[building](-53.171,-70.912,-53.159,-70.899);way[amenity=parking](-53.171,-70.912,-53.159,-70.899);
         node[natural=tree](-53.164,-70.910,-53.161,-70.906););out geom;"""
        req = Request(
            'https://overpass-api.de/api/interpreter',
            urlencode(dict(data=query)).encode(),
            {'User-Agent': 'flyover-builder/1.0'},
        )
        with urlopen(req, timeout=120) as r:
            data = json.load(r)
        if 'remark' in data or not data['elements']:
            raise ValueError(data.get('remark'))
        OSM.write_text(json.dumps(data))


def ways():
    tr = Transformer.from_crs(4326, CRS, always_xy=True)
    for e in json.loads(OSM.read_text())['elements']:
        if 'geometry' not in e:
            continue
        p = np.array(tr.transform(*np.array([(a['lon'], a['lat']) for a in e['geometry']]).T)).T * [1, -1]
        yield e['tags'], p


def houses(features):
    q = duckdb.connect()
    q.execute('load spatial')
    data = q.execute(f"select ST_AsWKB(geometry),height,num_floors from '{BUILDINGS}'").fetchall()
    g = shapely.from_wkb([bytes(r[0]) for r in data])
    g = shapely.transform(g, lambda p: np.column_stack(utm(*p.T)) * [1, -1])
    a = shapely.area(g)
    ok = a > 14
    corners = shapely.get_coordinates(shapely.oriented_envelope(g[ok])).reshape(-1, 5, 2)[:, :4]
    mid = corners.mean(1)
    u, v = corners[:, 1] - corners[:, 0], corners[:, 2] - corners[:, 1]
    l, w = np.linalg.norm(u, axis=1), np.linalg.norm(v, axis=1)
    direction = np.where((l >= w)[:, None], u, v)
    angle = np.arctan2(direction[:, 1], direction[:, 0]) % np.pi
    # Scale the bounding rectangle to keep the area of an L-shaped building.
    k = np.sqrt(a[ok] / (l * w)).clip(0.52, 1)
    length, width = np.maximum(l, w) * k, np.minimum(l, w) * k
    x, z = mid.T
    centre = np.hypot(x - 39592, z + 26250) < 600
    rng = np.random.default_rng(1848)
    actual = np.array([h or (floors or 0) * 3 for _, h, floors in data])[ok]
    floors = np.where(
        centre & (a[ok] > 180), rng.integers(2, 5, len(x)), np.where(a[ok] > 115, rng.integers(1, 3, len(x)), 1)
    )
    height = np.where(actual > 0, actual, floors * 3 + rng.uniform(0, 0.9, len(x)))
    keep = (width > 2) & (length > 3)
    plaza = next(
        shapely.Polygon(p)
        for t, p in features
        if t.get('name', '').startswith('Plaza de Armas Benjamín') and 'leisure' in t
    )
    keep &= ~shapely.intersects_xy(plaza, x, z)
    for b in exclusions:
        keep &= ~shapely.intersects(g[ok], shapely.box(*b))
    # 1 km tiles. Decimetres within each tile, half turns in 256 steps.
    tile = np.floor(mid / 1000).astype(int) * 1000
    order = np.lexsort(tile.T)
    order = order[keep[order]]
    tiles, counts = np.unique(tile[order][:, ::-1], axis=0, return_counts=True)
    header = [[int(n), int(tx), int(tz)] for (tz, tx), n in zip(tiles, counts)]
    parts = [
        pack.planes(np.rint(arr[order] * scale).clip(0, 256**size - 1), size)
        for arr, scale, size in [
            (x - tile[:, 0], 10, 2),
            (z - tile[:, 1], 10, 2),
            (length, 10, 2),
            (width, 10, 2),
            (angle, 255 / np.pi, 1),
            (height, 5, 1),
        ]
    ]
    print(len(order), 'houses')
    pack.write('ciudad.bin', dict(tiles=header), parts)


# Cathedral, palace and the pavilion in the square are built by hand.
exclusions = [(39473, -26284, 39505, -26265), (39596, -26368, 39620, -26337), (39567, -26222, 39575, -26215)]


# Rectangles in the x,z plane. Blue marks the water. Elsewhere alpha gives
# the coverage of roads and gardens against the satellite image.
def streets(features, name, origin, size, step):
    if name == 'centro':
        step /= 2
    im = Image.new('RGBA', tuple(int(x / step) for x in size))
    draw = ImageDraw.Draw(im)

    def pixels(p):
        return list(map(tuple, np.round((p - origin) / step).astype(int)))

    def line(p, w, c):
        draw.line(pixels(p), c, max(1, round(w / step)), joint='curve')

    def disk(x, z, r, c):
        a, b = pixels(np.array([[x - r, z - r], [x + r, z + r]]))
        draw.ellipse([a, b], c)

    for t, p in features:
        if t.get('leisure') == 'park' or 'landuse' in t:
            draw.polygon(pixels(p), '#566842')
            line(p, 5, '#afa79b')
        if 'waterway' in t:
            line(p, 23, '#667451')
            line(p, 10, '#3a5355')
        if t.get('amenity') == 'parking':
            draw.polygon(pixels(p), '#7a7976')

    # Lawns around the cathedral and the winter garden.
    def lawn(x, z, w, d):
        r = np.array([[0.842, 0.54], [-0.54, 0.842]])
        p = np.array([[-w, -d], [w, -d], [w, d], [-w, d]]) @ r + [x, z]
        draw.polygon(pixels(p), '#606c42')

    lawn(39492, -26271, 32, 15)
    lawn(39611, -26345, 21, 19)
    line(np.array([[39504, -26263], [39520, -26253]]), 4, '#ac9e91')
    line(np.array([[39604, -26339], [39595, -26324]]), 3, '#ac9e91')
    widths = dict(
        primary=11,
        secondary=10,
        tertiary=9,
        residential=7,
        unclassified=7,
        service=4,
        living_street=5,
        track=3,
        footway=2,
        cycleway=2,
        pedestrian=5,
    )
    for sidewalk in [True, False]:
        for t, p in features:
            kind = t.get('highway', '').removesuffix('_link')
            if kind not in widths:
                continue
            w = widths[kind]
            if w <= 3:
                if not sidewalk and step < 1:
                    line(p, 3.4 if np.linalg.norm(p.mean(0) - [39592, -26250]) < 64 else 2, '#bcb6a8')
                continue
            line(p, w + 4 if sidewalk else w, '#a8a295' if sidewalk else '#666769')
            if not sidewalk and w >= 9 and step < 1:
                line(p, 0.22, '#beb8a3')
    disk(39592, -26250, 12, '#bcb6a8')
    disk(39592, -26250, 6, '#918a7d')
    coast = sorted((p for t, p in features if t.get('natural') == 'coastline'), key=lambda p: -p[0, 1])
    shore = np.concatenate(coast)
    line(shore, 10, '#a39c8b')
    draw.polygon(pixels(np.vstack([shore, [50000, -53000], [50000, 26000]])), '#163451')
    if name == 'centro':
        im = im.resize(tuple(n // 2 for n in im.size), Image.Resampling.BOX)
    im.save(WEB / (name + '.webp'), lossless=True, method=4)
    im.resize(
        tuple(n // 2 for n in im.size), Image.Resampling.BOX if name == 'centro' else Image.Resampling.NEAREST
    ).save(WEB / (name + '-m.webp'), lossless=True)


if __name__ == '__main__':
    fetch()
    features = list(ways())
    streets(features, 'calles', [35500, -33000], [8000, 12000], 2.5)
    streets(features, 'centro', [38900, -26700], [1500, 1500], 0.5)
    houses(features)
    pack.manifest()
