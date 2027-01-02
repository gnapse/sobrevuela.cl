from pathlib import Path
import duckdb
import shapely
from shapely.ops import substring
from andes import raw, overlay
from terreno import download, surface

for lon in (70, 71):
    dem = f'Copernicus_DSM_COG_10_S34_00_W0{lon}_00_DEM'
    download(f'https://copernicus-dem-30m.s3.amazonaws.com/{dem}/{dem}.tif', f'34_00_W0{lon}.tif')
for tile in ['CC', 'CD', 'DC', 'DD']:
    download(
        f'https://sentinel-cogs.s3.us-west-2.amazonaws.com/sentinel-s2-l2a-cogs/19/H/{tile}/2025/3/S2B_19H{tile}_20250313_0_L2A/TCI.tif',
        tile + '.tif',
    )

q = duckdb.connect()
q.execute('INSTALL spatial; LOAD spatial')
water = raw / 'water.parquet'
if not water.exists():
    q.execute("INSTALL httpfs; LOAD httpfs; SET s3_region='us-west-2'")
    q.execute(f"""COPY (SELECT names.primary AS name,class,geometry geom
        FROM read_parquet('s3://overturemaps-us-west-2/release/2026-12-16.0/theme=base/type=water/*')
        WHERE bbox.xmax>-70.72 AND bbox.xmin<-69.95 AND bbox.ymax>-33.9 AND bbox.ymin<-33.03
        AND names.primary IS NOT NULL) TO '{water}'""")


def lines(names):
    # Overture centre lines already run downstream. Keep the main arm at forks.
    for name, b in q.sql(f"""SELECT name,st_aswkb(st_transform(geom,'EPSG:4326','EPSG:32719',always_xy:=true))
        FROM '{water}' WHERE st_geometrytype(geom)='LINESTRING' ORDER BY name,st_length(geom)""").fetchall():
        if name not in names:
            continue
        g = shapely.from_wkb(b)
        if name == 'Río Maipo' and g.length < 70000:
            continue
        if name == 'Río Yeso' and g.coords[0][0] > 405000:
            continue
        if name == 'Estero Dolores':
            if g.coords[0][1] > 6328400:
                continue
            if g.coords[0][1] > 6328300:
                g = substring(g, 150, g.length)
        if name == 'Río Colorado' and g.coords[-1][0] > 375000:
            continue
        g = g.simplify(7).segmentize(24)
        yield [[round(x - 375000), round(6300000 - y)] for x, y in g.coords]


def build(page, left, top, names):
    Path(page, 'data/web').mkdir(exist_ok=True, parents=True)
    info = dict(
        bounds=[left - 375000, 6300000 - top, left + 88000 - 375000, 6300000 - top + 56000], lines=list(lines(names))
    )
    overlay(page, info)
    surface(page, left, top, info)


build(
    'mapocho',
    336000,
    6344000,
    ['Río Mapocho', 'Río San Francisco', 'Río Molina', 'Estero Dolores', 'Estero Yerba Loca'],
)
build('maipo', 342000, 6296000, ['Río Maipo', 'Río Yeso', 'Río Colorado'])
