"""Outline of Parque Intercomunal (Parque Padre Hurtado in the map data), in metres east and north of Costanera Center."""
import duckdb,numpy as np
from shapely import from_wkb,transform
from pyproj import Transformer
T=Transformer.from_crs(4326,32719,always_xy=True).transform
def park():
  q=duckdb.connect();q.execute('load spatial');g=q.execute("select ST_AsWKB(geom) from 'data/overture/park.parquet' order by ST_Area(geom) desc limit 1").fetchone()[0]
  return transform(from_wkb(bytes(g)),lambda c:np.column_stack(T(c[:,0],c[:,1]))-np.array((350602,6301337)))
