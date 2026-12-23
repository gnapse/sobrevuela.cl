"""Download map data into data/. Skips what is already there. Run from the project root."""

import duckdb, json, os, urllib.request, rasterio
from concurrent.futures import ThreadPoolExecutor

REL = 's3://overturemaps-us-west-2/release/2026-12-16.0'
BB = 'bbox.xmin>-70.80 AND bbox.xmax<-70.47 AND bbox.ymin>-33.60 AND bbox.ymax<-33.33'
CROSS = 'bbox.xmax>-70.80 AND bbox.xmin<-70.47 AND bbox.ymax>-33.60 AND bbox.ymin<-33.33'
OV = {
    'b': f"SELECT id,names.primary AS name,height,num_floors,min_height,has_parts,roof_shape,roof_height,roof_direction,facade_color,facade_material,class,subtype,[x.dataset for x in sources] src,geometry geom FROM read_parquet('{REL}/theme=buildings/type=building/*') WHERE {BB}",
    'p': f"SELECT id,building_id,names.primary AS name,height,num_floors,min_height,min_floor,roof_shape,roof_height,roof_direction,facade_color,facade_material,geometry geom FROM read_parquet('{REL}/theme=buildings/type=building_part/*') WHERE {BB}",
    'roads': f"SELECT id,class,subclass,to_json(road_flags)::varchar flags,geometry geom FROM read_parquet('{REL}/theme=transportation/type=segment/*') WHERE subtype='road' AND {CROSS}",
    'streets': f"SELECT id,class,names.primary AS name,to_json(road_flags)::varchar flags,geometry geom FROM read_parquet('{REL}/theme=transportation/type=segment/*') WHERE subtype='road' AND names.primary IS NOT NULL AND {CROSS}",
    'park': f"SELECT id,names.primary AS name,class,geometry geom FROM read_parquet('{REL}/theme=base/type=land_use/*') WHERE names.primary IN ('Parque Padre Hurtado','Club Hípico de Santiago') AND class IN ('park','stadium') AND {CROSS}",
    'water': f"SELECT id,names.primary AS name,class,subtype,geometry geom FROM read_parquet('{REL}/theme=base/type=water/*') WHERE {CROSS}",
}


def overture(k):
    f = f'data/overture/{k}.parquet'
    if os.path.exists(f):
        return
    q = duckdb.connect()
    q.execute(
        "INSTALL httpfs;LOAD httpfs;INSTALL spatial;LOAD spatial;SET s3_region='us-west-2';SET enable_progress_bar=false"
    )
    q.execute(f"COPY ({OV[k]} ORDER BY id) TO '{f}'")
    print(k, q.execute(f"select count(*) from '{f}'").fetchone()[0], flush=True)


def dem(a):
    n = f'Copernicus_DSM_COG_10_S{a[0]}_00_W{a[1]}_00_DEM'
    f = f'data/dem/{n}.tif'
    if not os.path.exists(f):
        urllib.request.urlretrieve(f'https://copernicus-dem-30m.s3.amazonaws.com/{n}/{n}.tif', f)


def ob_index():
    if os.path.exists('data/ob/idx.json'):
        return
    u = 'https://storage.googleapis.com/storage/v1/b/open-buildings-temporal-data/o?prefix=v1/geotiffs/9662c_2023_06_30/&maxResults=1000&fields=items(name,size)'

    def g(x):
        with (
            rasterio.Env(GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR'),
            rasterio.open('https://storage.googleapis.com/open-buildings-temporal-data/' + x['name']) as s,
        ):
            return x['name'], x['size'], s.crs.to_epsg(), tuple(s.bounds)

    with ThreadPoolExecutor(16) as e:
        json.dump(
            list(e.map(g, [x for x in json.load(urllib.request.urlopen(u))['items'] if x['name'].endswith('.tif')])),
            open('data/ob/idx.json', 'w'),
        )


if __name__ == '__main__':
    for d in ('overture', 'dem', 'ob', 's2', 'scene'):
        os.makedirs('data/' + d, exist_ok=True)
    with ThreadPoolExecutor(6) as e:
        j = (
            [e.submit(overture, k) for k in OV]
            + [e.submit(dem, (a, b)) for a in (33, 34) for b in ('070', '071', '072')]
            + [e.submit(ob_index)]
        )
        for x in j:
            x.result()
