"""Footprints of Punta Arenas and the map of its waterfront."""

import json
from urllib.request import Request, urlopen
from urllib.parse import urlencode
from pyproj import Transformer
from PIL import Image, ImageDraw
import duckdb
import numpy as np
from grid import RAW, CRS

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


# Cathedral, palace and the pavilion in the square are built by hand.
exclusions = [(39473, -26284, 39505, -26265), (39596, -26368, 39620, -26337), (39567, -26222, 39575, -26215)]


# Rectangles in the x,z plane. Blue marks the water. Elsewhere alpha gives
# the coverage of roads and gardens against the satellite image.
def streets(features, web):
    origin, size, step = [35500, -33000], [8000, 12000], 2.5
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
                continue
            line(p, w + 4 if sidewalk else w, '#a8a295' if sidewalk else '#666769')
    disk(39592, -26250, 12, '#bcb6a8')
    disk(39592, -26250, 6, '#918a7d')
    coast = sorted((p for t, p in features if t.get('natural') == 'coastline'), key=lambda p: -p[0, 1])
    shore = np.concatenate(coast)
    line(shore, 10, '#a39c8b')
    draw.polygon(pixels(np.vstack([shore, [50000, -53000], [50000, 26000]])), '#163451')
    im.save(web / 'calles.webp', lossless=True, method=4)
    im.resize(tuple(n // 2 for n in im.size), Image.Resampling.NEAREST).save(web / 'calles-m.webp', lossless=True)
