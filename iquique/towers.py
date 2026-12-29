from pathlib import Path
import duckdb
from mapbox_earcut import triangulate_float64
from PIL import Image, ImageDraw
from scipy.ndimage import maximum_filter
from cells import CITY
import json, shapely, pyproj, numpy as np

raw = Path("data/raw/buildings.json")
raw.parent.mkdir(parents=True, exist_ok=True)


if not raw.exists():
    q = duckdb.connect()
    q.execute("INSTALL httpfs; LOAD httpfs; INSTALL spatial; LOAD spatial;SET s3_region='us-west-2';SET threads=6")
    q.execute(
        """COPY (SELECT height,num_floors,ST_AsGeoJSON(geometry) geom FROM read_parquet('s3://overturemaps-us-west-2/release/2026-12-16.0/theme=buildings/type=building/*') WHERE bbox.xmax>-70.18 AND bbox.xmin<-70.06 AND bbox.ymax>-20.32 AND bbox.ymin<-20.18) TO 'data/raw/buildings.json' (FORMAT JSON)"""
    )
rows = [json.loads(line) for line in raw.open()]
project = pyproj.Transformer.from_crs(4326, 32719, always_xy=True)
footprints = shapely.transform(
    shapely.from_geojson([json.dumps(j['geom']) for j in rows]), project.transform, interleaved=False
)


# Keep the outline of each roof. Earth coordinates are stored as fifths of a metre east and quarters south
# relative to (4000, 2500) so the area fits into signed shorts.
heights, presence = np.load('data/raw/ob/south.npy')
height = maximum_filter(np.where(presence > 0.35, heights, 0), size=3)
centers = shapely.centroid(footprints)
xx = shapely.get_x(centers) - 380000
zz = 7762000 - shapely.get_y(centers)
areas = shapely.area(footprints)
shadow = Image.new('L', (2350, 4900))
draw = ImageDraw.Draw(shadow)
pampa = Image.new('L', (2500, 4000))
plateau = ImageDraw.Draw(pampa)
out = []
lite = []
buildings = shapely.simplify(footprints, 0.65)
for i, (poly, x, z, area) in enumerate(zip(buildings, xx, zz, areas)):
    if poly.geom_type != 'Polygon' or area < 22 or area > 24000 or abs(z - 2500) > 7500 or abs(x - 3800) > 5600:
        continue
    if (
        # Gavina, Mallplaza and court outlines misclassified as roofs.
        (-477 < x < -404 and -1471 < z < -1435)
        or (abs(x - 622) < 6 and abs(z + 328) < 6)
        or (438 < x < 519 and -602 < z < -533 and area > 400)
        or (358 < x < 370 and -551 < z < -512)
        or (abs(x - 1132) < 3 and abs(z + 3350) < 3)
        or (abs(x - 1011) < 3 and abs(z + 3340) < 3)
        or (abs(x - 1104) < 3 and abs(z + 3260) < 3)
        or (abs(x - 4821) < 10 and abs(z - 3466) < 10)
        or (abs(x - 1644) < 60 and abs(z - 709) < 15 and area > 1400)
        or (abs(x - 5615) < 5 and abs(z - 3966) < 5)
        or (abs(x - 5427) < 5 and abs(z - 6540) < 5)
        or (abs(x - 5394) < 5 and abs(z - 6498) < 5)
        or (-437 < x < -348 and -2454 < z < -2354)
        or (-417 < x < -370 and -2354 <= z < -2287)
        or (-156 < x < -95 and -2671 < z < -2641)
        or (-324 < x < -300 and -2966 < z < -2900)
    ):
        continue
    coords = np.asarray(poly.exterior.coords)[:-1]
    a = (coords - [380000, 7762000]) * [1, -1]
    if len(a) < 3 or len(a) > 150 or abs((a - [4000, 2500]) * [5, 4]).max() > 32767:
        continue
    # Clear mapped street frontages and the two berths for the detailed models.
    if -2350 < z < -1470 and -425 < x < -280:
        axis = -351 - 0.009 * (z + 2163)
        if -2344 < z < -1474 and a[:, 0].min() < axis + 17 and a[:, 0].max() > axis - 17:
            continue
        if -1976 < z < -1940 and -350 < x < -305:
            continue
    if z < -3310 and x < -650:
        continue
    item = rows[i]
    h = item['height'] or (item['num_floors'] or 0) * 3
    if not h:
        # Scene z increases southwards, as does the raster row.
        j, l = round((CITY[3] + z) / 2), round((x - CITY[0]) / 2)
        h = float(height[j, l]) if 0 <= j < len(height) and 0 <= l < height.shape[1] else 0
        if h < 2.8:
            h = 3.3 if area < 100 else 5.5 if area < 400 else 7
        # Large free-zone sheds otherwise get residential balconies from noisy height estimates.
        if 650 < x < 2550 and z < -3100 and area > 500:
            h = min(h, 15)
        if h > 18 and area < 130:
            h = 9
    h = min(120, h)
    ids = triangulate_float64(a, np.array([len(a)], 'uint32'))
    if not len(ids):
        continue
    row = [len(a), len(ids), round(h * 10), *np.rint((a - [4000, 2500]) * [5, 4]).astype(int).flatten(), *ids.tolist()]
    out.extend(row)
    if (4600 < x < 5750 and 3100 < z < 4200) or h >= 8 or area >= 190 or (-700 < x < 100 and -3100 < z < -2040):
        lite.extend(row)
    if -1900 < x < 2800 and -4700 < z < 5100:
        p = (a + [1900, 4700]) / 2
        painter = draw
    elif 3400 < x < 8400 and 0 < z < 8000:
        p = (a - [3400, 0]) / 2
        painter = plateau
    else:
        continue
    q = p + [-h * 0.51, h * 0.39]
    painter.polygon(list(map(tuple, q)), fill=90)
    for j in range(len(p)):
        painter.polygon(list(map(tuple, [p[j - 1], p[j], q[j], q[j - 1]])), fill=90)
pampa.save('data/raw/pampa.png')
shadow.save('data/raw/shadow.png')
for name, data in [('city', out), ('town', lite)]:
    np.array(data, '<i2').tofile('data/web/' + name + '.bin')
