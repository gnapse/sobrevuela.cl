"""What the map says, in metres of the scene: rows of Overture and shapes of OpenStreetMap, and where the water is."""

import json, duckdb, numpy as np, shapely
from rasterio.features import rasterize
from rasterio.transform import from_origin
from scipy import ndimage as nd
from shapely import from_wkb, transform as sht
from pyproj import Transformer
from grid import *

T = Transformer.from_crs(4326, CRS, always_xy=True).transform


def read(sql):
    q = duckdb.connect()
    q.execute('load spatial')
    r = q.execute(sql).fetchall()
    g = sht(from_wkb([bytes(x[-1]) for x in r]), lambda c: np.column_stack(T(c[:, 0], c[:, 1])) - np.array(C))
    return [x[:-1] for x in r], g


def tab(k):
    return f"'{RAW}/{k}.parquet'"


def elements(name):
    """(tags, shape) of a file of OpenStreetMap: points, lines and areas."""
    o = []
    for e in json.loads((RAW / name).read_text())['elements']:
        t = e.get('tags', {})
        if e['type'] == 'node':
            o.append((t, shapely.Point(*map(float, utm(e['lon'], e['lat'])))))
            continue
        if e['type'] == 'way':
            g = [('outer', e.get('geometry') or [])]
        else:
            g = [(m['role'], m['geometry']) for m in e.get('members', []) if m.get('geometry')]
        L = dict(outer=[], inner=[])
        for r, q in g:
            q = [p for p in q if p]
            if len(q) > 1:
                x, y = utm([p['lon'] for p in q], [p['lat'] for p in q])
                L['inner' if r == 'inner' else 'outer'].append(shapely.LineString(np.column_stack([x, y])))
        A = [
            shapely.unary_union(list(shapely.polygonize([shapely.node(shapely.union_all(l))]).geoms))
            for l in L.values()
            if l
        ]
        if A and not A[0].is_empty:
            o.append((t, A[0].difference(A[1]) if len(A) > 1 else A[0]))
        elif L['outer']:
            o.append((t, shapely.union_all(L['outer'])))
    return o


def forts():
    """The walls of the Spanish forts on the map, and their ruins: [(lines), (areas)] of the bay."""
    L, A = [], []
    for n in ('niebla', 'corral', 'mancera'):
        for t, g in elements(f'osm_{n}.json'):
            if t.get('barrier') in ('retaining_wall', 'wall', 'city_wall') and g.length > 20 and near(g.centroid):
                L.append(shapely.LineString(g.exterior.coords) if g.geom_type == 'Polygon' else g)
            if t.get('historic') == 'ruins' and g.geom_type == 'Polygon':
                A.append(g)
    return L, A


def near(c):
    """Near one of the three forts, not a garden wall in the town."""
    return any(np.hypot(c.x - x, c.y - y) < 170 for x, y in ((-13350, -6090), (-15410, -8080), (-12630, -7990)))


def open_ground():
    """Where the grass of the forts is cut."""
    from corral import FOOT, LAWN
    from niebla import EAST, TOP, poly

    L, A = forts()
    yard = poly(TOP).buffer(1.5).difference(poly(EAST)).intersection(shapely.box(-13450, -6200, -13262, -5900))
    fort = poly(FOOT).buffer(1).union(poly(LAWN))
    return (
        [yard, fort] + [g.buffer(16) for g in L] + [g.buffer(14) for g in A] + [shapely.Point(-13381, -6029).buffer(25)]
    )


def tr(box, r):
    return from_origin(box[0], box[3], r, r)


def cover(G, box, r, k=1):
    """How much of each cell is inside the shapes, drawn k times finer."""
    H, W = round((box[3] - box[1]) / r), round((box[2] - box[0]) / r)
    G = [(g, 1) for g in G if g is not None and not g.is_empty]
    if not G:
        return np.zeros((H, W), 'f4')
    a = rasterize(G, (H * k, W * k), transform=tr(box, r / k), dtype='u1')
    return a.astype('f4') if k == 1 else a.reshape(H, k, W, k).mean((1, 3), dtype='f4')


def water():
    """Open water: the sea and the rivers, with their outlines."""
    _, g = read(
        f"select ST_AsWKB(geom) from {tab('water')} where ST_Area(geom)>0 and class not in ('swimming_pool','bay','strait','cape')"
    )
    g = shapely.make_valid(g)
    return [x for x in g if x.area > 150]


def wetlands():
    r, g = read(f"select ST_AsWKB(geom) from {tab('land')} where class='wetland' and ST_Area(geom)>0")
    return list(shapely.make_valid(g))


def shore(box, r):
    """Metres to the water on a grid, positive on land. Drawn four times finer first, so that the line is smooth."""
    m = 40
    b = box[0] - m * r, box[1] - m * r, box[2] + m * r, box[3] + m * r
    w = cover(water(), b, r, 4)
    # inside the cell that the line crosses, the part of it that is water says how far the line is
    d = nd.distance_transform_edt(w < 0.5) - nd.distance_transform_edt(w >= 0.5)
    d = np.where(d > 0, d - 0.5, d + 0.5)
    near = np.abs(d) < 1.2
    d = np.where(near, 0.5 * d + 0.5 * (0.5 - w) * 1.0, d)
    return (nd.gaussian_filter(d, 0.6) * r)[m:-m, m:-m].astype('f4')


def cells(b, r):
    n = round((b[3] - b[1]) / r), round((b[2] - b[0]) / r)
    return np.meshgrid(b[0] + (np.arange(n[1]) + 0.5) * r, b[3] - (np.arange(n[0]) + 0.5) * r)


def sample(a, b, r, X, Y, order=1):
    return nd.map_coordinates(a, [(b[3] - Y) / r - 0.5, (X - b[0]) / r - 0.5], order=order, mode='nearest')
