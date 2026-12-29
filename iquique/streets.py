from pathlib import Path
import duckdb
import shapely
import json, pyproj, numpy as np
from PIL import Image, ImageFilter
from scipy.ndimage import gaussian_filter, shift
from scipy.signal import fftconvolve

raw = Path('data/raw/roads.json')
if not raw.exists():
    q = duckdb.connect()
    q.execute("INSTALL httpfs; LOAD httpfs; INSTALL spatial; LOAD spatial;SET s3_region='us-west-2';SET threads=6")
    q.execute(
        """COPY (SELECT class, ST_AsGeoJSON(geometry) geom FROM read_parquet('s3://overturemaps-us-west-2/release/2026-12-16.0/theme=transportation/type=segment/*') WHERE subtype='road' AND bbox.xmax>-70.18 AND bbox.xmin<-70.06 AND bbox.ymax>-20.32 AND bbox.ymin<-20.18) TO 'data/raw/roads.json' (FORMAT JSON)"""
    )


# Same 2 m grid as the WPM crop. Match high-frequency detail to the
# Sentinel mosaic, ignoring the ocean and the pale desert.
def detail(a):
    return gaussian_filter(a, 2) - gaussian_filter(a, 10)


# As in Antofagasta and Valparaíso, store distance to the road edge in metres.
# A single channel suffices because here the curb follows the asphalt.
widths = dict(
    motorway=9,
    trunk=9,
    primary=11,
    secondary=9.5,
    tertiary=8,
    residential=7,
    unclassified=6,
    living_street=5,
    service=4,
    unknown=4.5,
)
tr = pyproj.Transformer.from_crs(4326, 32719, always_xy=True)
route = shapely.MultiLineString(json.loads(Path('data/web/route.json').read_text()))
markings = []
distance = np.full((7800, 5400), 6, 'f4')
for row in map(json.loads, raw.open()):
    width = widths.get(row['class'])
    if not width:
        continue
    pts = [(x - 378200, 7767400 - y) for x, y in (tr.transform(*p) for p in row['geom']['coordinates'])]
    if row['class'] in ('primary', 'secondary', 'trunk'):
        line = shapely.LineString(pts)
        for t in np.arange(9, line.length - 9, 12):
            p, q = line.interpolate(t - 2), line.interpolate(t + 2)
            markings.append([p.x - 1800, p.y - 5400, q.x - 1800, q.y - 5400])
    for (x, z), (u, v) in zip(pts, pts[1:]):
        if row['class'] == 'motorway':
            # Avoid drawing the same road a second time below the retaining wall.
            mid = shapely.Point((x + u) / 2 - 1800, (z + v) / 2 - 5400)
            if -1150 < mid.y < 4670 and route.distance(mid) < 2:
                continue
        j = max(0, int((min(x, u) - 12) / 2))
        i = max(0, int((min(z, v) - 12) / 2))
        tile = distance[i : int((max(z, v) + 12) / 2) + 1, j : int((max(x, u) + 12) / 2) + 1]
        if not tile.size or max(x, u) < -12 or max(z, v) < -12:
            continue
        a = 2 * (np.arange(tile.shape[1], dtype='f4') + j) + 1 - x
        b = 2 * (np.arange(tile.shape[0], dtype='f4')[:, None] + i) + 1 - z
        dx, dz = u - x, v - z
        t = np.clip((a * dx + b * dz) / (dx * dx + dz * dz + 1e-8), 0, 1)
        np.minimum(tile, np.hypot(a - dx * t, b - dz * t) - width * 0.5, out=tile)
np.asarray(markings, '<f4').tofile('data/web/markings.bin')
# Quantise to 12.5 cm. The shader interpolates before it draws the curb.
Image.fromarray(np.rint(distance * 8 + 48).astype('uint8')).save('data/web/roads.png')
del distance, tile


def inset(name, crop, region, shadow):
    left, top, right, bottom = crop
    size = ((right - left) * 5, (bottom - top) * 5)
    city = Image.open('data/web/ground.webp').crop(crop).resize(size, Image.Resampling.BICUBIC)
    rgb = np.asarray(city, dtype='f4').copy()
    pan = np.load(f'data/raw/cbers/{name}.npz')['a'].astype('f4')
    grey = rgb.mean(axis=-1)
    a = detail(pan)[region]
    b = detail(grey)[region]
    corr = fftconvolve(b, a[::-1, ::-1], mode='same')
    dz, dx = np.array(np.unravel_index(corr.argmax(), corr.shape)) - np.array(a.shape) // 2
    print('CBERS translation (pixels)', dx, dz)
    assert abs(dx) < 40 and abs(dz) < 40
    pan = shift(pan, [dz, dx], order=1, mode='nearest')
    high = pan - gaussian_filter(pan, 4)
    rgb += high.clip(-120, 120)[:, :, None] * 0.46
    shade = np.asarray(Image.open(f'data/raw/{shadow}.png').filter(ImageFilter.GaussianBlur(0.85)), dtype='f4')
    rgb *= 1 - shade[:, :, None] / 310
    return rgb


pampa = inset('pampa', (1340, 1800, 1840, 2600), np.s_[1000:2700, 400:1900], 'pampa')
plateau = Image.fromarray(pampa.clip(0, 255).astype('uint8'))
plateau.save('data/web/pampa.webp', quality=93)
plateau.resize((1250, 2000), Image.Resampling.LANCZOS).save('data/web/pampa-lite.webp', quality=90)
del pampa, plateau
rgb = inset('city', (810, 1330, 1280, 2310), np.s_[1100:2600, 800:1650], 'shadow')
# Remove the photographic hulls and crane shadows under the modelled berths.
# Work in metres along and across the western quay.
z, x = np.ogrid[-4699:-3200:2, -1899:-500:2]
u = 0.472 * (x + 1140) - 0.882 * (z + 3398)
v = 0.882 * (x + 1140) + 0.472 * (z + 3398)
fade = np.clip(np.minimum.reduce([u / 32, (745 - u) / 130, (v + 132) / 90, (344 - v) / 58]), 0, 1)
water = rgb[: len(z), : x.shape[1]]
wave = gaussian_filter(np.random.default_rng(234).normal(size=u.shape), (1.3, 3.1))
t = np.exp(-np.maximum(0, np.minimum(abs(v), abs(v - 148) + np.maximum(0, u - 337))) / 35)
t *= np.clip((580 - u) / 60, 0, 1)
for i, (base, lift) in enumerate([(13, 10), (91, 54), (121, 50)]):
    water[:, :, i] += (base + lift * t + wave * 18 - water[:, :, i]) * fade
im = Image.fromarray(rgb.clip(0, 255).astype('uint8'))
im.resize((1960, 4088), Image.Resampling.LANCZOS).save('data/web/coast.webp', quality=93)
im.resize((980, 2044)).save('data/web/shore.webp', quality=90)

web = Path('data/web')
sizes = {
    f.name: f.stat().st_size
    for f in sorted(web.iterdir())
    if f.is_file() and f.name != 'index.json' and not f.name.startswith('.')
}
(web / 'index.json').write_text(json.dumps(sizes) + '\n')
