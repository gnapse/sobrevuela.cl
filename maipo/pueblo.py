"""Generate the town plan, crowns and shadowed ground image for San José."""

from collections import defaultdict
import gzip
import json
from pathlib import Path
import sys
import duckdb
import numpy as np
import shapely as sh
from PIL import Image, ImageDraw, ImageFilter
import rasterio
from rasterio.windows import from_bounds

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'tools'))
from terreno import sizes # noqa: E402
from rios_osm import ways  # noqa: E402
from andes import raw, xy  # noqa: E402

out = Path('maipo/data/web')
q = duckdb.connect()
q.execute('INSTALL spatial;LOAD spatial')
houses = raw / 'houses.parquet'
if not houses.exists():
    q.execute("INSTALL httpfs; LOAD httpfs; SET s3_region='us-west-2'")
    q.execute(
        f"""COPY (select names.primary as name,height,num_floors,roof_shape,class,geometry geom from read_parquet('s3://overturemaps-us-west-2/release/2026-12-16.0/theme=buildings/type=building/*') where bbox.xmax>-70.37 and bbox.xmin<-70.34 and bbox.ymax>-33.657 and bbox.ymin<-33.615) to '{houses}'"""
    )

rng = np.random.default_rng(273)
left, top = -1280, 20960
width, height = 1600, 3200


def px(x, z):
    return round(x - left), round(z - top)


with rasterio.open(raw / 'CC.tif') as src:
    a = src.read(
        window=from_bounds(375000 + left, 6300000 - top - height, 375000 + left + width, 6300000 - top, src.transform)
    )
im = Image.fromarray(a.transpose(1, 2, 0)).resize((width, height), Image.Resampling.BICUBIC)
# Soften baked-in roofs on the ground below the model.
rgb = np.array(im, dtype='f4')
fade = np.clip((rgb.max(2) - 116) / 85, 0, 0.9)[..., None]
im = Image.fromarray((rgb * (1 - fade) + np.array([143, 127, 104]) * fade).astype('u1'))
cover = Image.new('L', im.size)
block = ImageDraw.Draw(cover)
shade = Image.new('L', im.size)
shadow = ImageDraw.Draw(shade)
draw = ImageDraw.Draw(im)
for w in ways:
    t = w['tags']
    p = [px(*xy(v)) for v in w['geometry']]
    if w['id'] == 41265517:
        draw.polygon(p, '#64693c')
        for i in [1, 3, 5, 7]:
            draw.line([p[i], px(-465, 23103)], '#c2aa87', 3)
        draw.ellipse([px(-472, 23096), px(-458, 23110)], fill='#baa786')
    if t.get('highway') in (
        'primary',
        'secondary',
        'tertiary',
        'residential',
        'unclassified',
        'service',
        'living_street',
    ):
        size = 9 if 'ref' in t else 5 if t['highway'] != 'service' else 3
        block.line(p, 255, size + 6)
        draw.line(p, '#b7a690', size + 3)
        draw.line(p, '#787571', size)
        if 'ref' in t:
            draw.line(p, '#c9b689', 1)
tiles = defaultdict(list)
walls = ['d9bf98', 'c29d76', 'd1c6b2', 'd7c8ac', 'bc8670', 'afaba0', 'd8ceb9']
roofs = ['8d8c89', '854537', '975640', '67625a', 'b7b1a0', '767e83', '9a7861', '605d59', '787473']
for name, h, floors, b in q.sql(
    f"""select name,height,num_floors,st_aswkb(st_transform(geom,'EPSG:4326','EPSG:32719',always_xy:=true)) from '{houses}' order by st_xmin(geom),st_ymin(geom)"""
).fetchall():
    g = sh.from_wkb(b).simplify(0.3)
    if not 22 < g.area < 7000:
        continue
    x, z = g.centroid.x - 375000, 6300000 - g.centroid.y
    if not left + 10 < x < left + width - 10 or not top + 10 < z < top + height - 10:
        continue
    v = sh.get_coordinates(sh.orient_polygons(g).exterior)[:-1] * [1, -1] + [-375000, 6300000]
    if not 3 <= len(v) <= 64:
        continue
    seed = int(rng.integers(256))
    level = h or 3.1 * (floors or (2 if g.area > 165 and seed % 3 == 0 else 1)) + 0.2
    if name == 'Ex Sanatorio Laennec':
        level = 7
    block.polygon([px(*p) for p in v], 255)
    shadow.polygon([px(a - level * 0.65, b + level * 0.46) for a, b in v], 92)
    if name == 'Iglesia San José de Maipo':
        continue
    roof = 0
    if len(v) == 4 and g.area / g.minimum_rotated_rectangle.area > 0.88:
        if np.linalg.norm(v[1] - v[0]) < np.linalg.norm(v[2] - v[1]):
            v = np.roll(v, -1, axis=0)
        roof = 1 if seed % 4 else 2
    ox, oz = int(v[:, 0].min() // 400) * 400, int(v[:, 1].min() // 400) * 400
    rgb = bytes.fromhex(walls[seed % len(walls)] + roofs[(seed // 3) % len(roofs)])
    tiles[ox, oz].append(
        ([len(v), 0, 0, round(level * 20), 1 + 4 * roof, *rgb, seed], np.rint((v - [ox, oz]) * 20).astype(int))
    )


def pack(values, n, delta=False):
    a = np.array(values, dtype='i8')
    if delta:
        d = (np.diff(a, prepend=0) + 32768) % 65536 - 32768
        a = (d << 1) ^ (d >> 63)
    return a.astype('<u4').view('u1').reshape(-1, 4)[:, :n].T.tobytes()


head = []
rows = []
verts = []
for (ox, oz), items in tiles.items():
    head.append([len(items), sum(len(p) for _, p in items), ox, oz, 700])
    for row, v in items:
        rows.append(row)
        verts.extend(v)
header = json.dumps(dict(tiles=head)).encode()
header += b' ' * (-len(header) % 4)
parts = [np.uint32(len(header)).tobytes(), header]
for i, col in enumerate(zip(*rows)):
    parts.append(pack(col, 2 if i in (1, 2, 3) else 1, i == 1))
for col in zip(*verts):
    parts.append(pack(col, 2, True))
(out / 'buildings.bin').write_bytes(gzip.compress(b''.join(parts), mtime=0))

# Candidate trees on green pixels, excluding mapped streets and roofs.
rgb = np.asarray(im, dtype='f4')
r, g, b = rgb.transpose(2, 0, 1)
green = (g > r * 0.91) & (g > b * 1.12) & (g < 125)
available = green & (np.asarray(cover.filter(ImageFilter.MaxFilter(7))) == 0)
trees = []
for z in range(8, height - 8, 7):
    for x in range(8, width - 8, 7):
        i, j = (int(v) for v in rng.integers(-3, 4, 2))
        u, v = x + i, z + j
        if not available[v, u] or rng.random() > 0.62:
            continue
        h = int(rng.integers(5, 14))
        trees.append([u + left, v + top, h])
        shadow.ellipse([u - h * 0.68, v - h * 0.1, u + h * 0.1, v + h * 0.6], 85)
rgb *= 1 - np.asarray(shade.filter(ImageFilter.GaussianBlur(1.25)))[:, :, None] / 255
rgb += rng.normal(0, 4, (height, width, 1))
Image.fromarray(np.clip(rgb, 0, 255).astype('u1')).save(out / 'pueblo.webp', quality=86)
(out / 'trees.json').write_text(json.dumps(trees, separators=(',', ':')))
print(len(rows), 'buildings', len(trees), 'trees')

sizes(out)
