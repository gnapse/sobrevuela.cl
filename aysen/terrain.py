"""Water and heights of the landscape. Writes to data/work: w_mid.npy (how much of each cell of 10 m is water), wood.npy (forest, 0 to 1), z_mid.npy (30 m) and z_point.npy (1 m).

Copernicus sees the top of the trees: the forest is lowered, because the page plants its own."""

import json, numpy as np, shapely
from scipy import ndimage as nd
from rasterio.features import rasterize
from rasterio.transform import from_origin
from grid import *
from heights import dem

R = 10
POINT = (-13800, -240, -13200, 360)
STEP = dict(mid=30, point=1)
BOX = dict(mid=MID, point=POINT)
CANOPY = 9  # metres that the forest adds to the heights


def outlines():
    """Polygons of the water of OpenStreetMap, in metres of the scene."""
    P = []
    for e in json.loads((RAW / 'osm_water.json').read_text())['elements']:
        if e['type'] == 'way':
            g = [('outer', e['geometry'])]
        else:
            g = [(m['role'], m['geometry']) for m in e['members'] if m.get('geometry')]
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
        if A:
            P.append((e.get('tags', {}), A[0].difference(A[1]) if len(A) > 1 else A[0]))
    return P


def part(G, box, r, k=2):
    """How much of each cell is inside the shapes: drawn k times finer."""
    H, W = round((box[3] - box[1]) / r), round((box[2] - box[0]) / r)
    a = rasterize(
        [(g, 1) for g in G if not g.is_empty],
        (H * k, W * k),
        transform=from_origin(box[0], box[3], r / k, r / k),
        dtype='u1',
    )
    return a.reshape(H, k, W, k).mean((1, 3), dtype='f4')


def sample(a, b, r, X, Y, order=1):
    return nd.map_coordinates(a, [(b[3] - Y) / r - 0.5, (X - b[0]) / r - 0.5], order=order, mode='nearest')


def cells(b, r):
    n = round((b[3] - b[1]) / r), round((b[2] - b[0]) / r)
    return np.meshgrid(b[0] + (np.arange(n[1]) + 0.5) * r, b[3] - (np.arange(n[0]) + 0.5) * r)


def main():
    c = np.load(WORK / 'c_mid.npy').astype('f4')
    P = outlines()
    lake = max((g for t, g in P), key=lambda g: g.area)
    # The three islands have separate meshes. Restore water beneath them.
    lake = lake.union(shapely.box(-13575, 4, -13460, 41)).union(shapely.box(-13510, 15, -13455, 54))
    P = [(t, lake if g.area > 1e9 else g) for t, g in P]
    w = part([g for _, g in P], MID, R)
    np.save(WORK / 'w_mid.npy', w.astype('f2'))
    v = (c[3] - c[0]) / (c[3] + c[0] + 1e-3)
    f = np.clip((v - 0.80) / 0.06, 0, 1) * np.clip((0.046 - c[1]) / 0.010, 0, 1) * (w < 0.3)
    f = nd.gaussian_filter(f, 0.7)
    np.save(WORK / 'wood.npy', f.astype('f2'))
    print('water', w.mean().round(3), 'forest', (f > 0.5).mean().round(3))
    for k, r in STEP.items():
        b = BOX[k]
        m = 20 * r
        b = b[0] - m, b[1] - m, b[2] + m, b[3] + m
        X, Y = cells(b, r)
        z = dem('cop', *b, r)
        low = sample(nd.gaussian_filter(f, 2.5), MID, 10, X, Y)
        z = z - CANOPY * low
        if k == 'point':
            q = part([lake], b, r)
            # The steep lip of the point where the glacier cut the marble.
            d = nd.distance_transform_edt(q < 0.5)
            cliff = 4 + 6 * np.sin((X + 13520) / 43) ** 2 + np.sin(X / 3 + Y / 5) * 0.6
            z = (
                206
                + np.minimum(1, d / 4) * (cliff + 0.5 * d) * np.clip(1 - d / 85, 0, 1)
                + np.maximum(0, z - 206) * np.clip(d / 85, 0, 1)
            )
            z = np.where(q > 0.5, 206, z)
            np.save(WORK / 'point_water.npy', q[20:-20, 20:-20])
        else:
            for t, g in P:
                if g.area < 3e6 or not g.intersects(shapely.box(*b)) or t.get("water") == "river":
                    continue
                q = part([g], b, r)
                if not (q > 0.9).any():
                    continue
                level = float(np.median(z[q > 0.9]))
                if g.area > 1e9:
                    level = 206
                near = nd.binary_dilation(q > 0.3, iterations=2)
                z = np.where(q > 0.40, level, np.where(near, np.maximum(z, level + 1), z))
                print(t.get("name"), round(level, 1))
        np.save(WORK / f'z_{k}.npy', z.astype('f4'))
        print(k, z.shape, z.min().round(1), z.max().round(1), flush=True)


if __name__ == '__main__':
    main()
