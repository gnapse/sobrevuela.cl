"""Build Punta Arenas from the same geographic sources as the Strait."""

import gzip, json, sys, struct
from pathlib import Path
import duckdb, numpy as np, shapely as sh
from scipy.ndimage import gaussian_filter, map_coordinates
from PIL import Image, ImageDraw

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent / 'estrecho-magallanes'))
from grid import WEB as BASE, utm
from fuentes import BUILDINGS, ways, fetch, exclusions, streets

WEB = HERE / 'data/web'
WEB.mkdir(parents=True, exist_ok=True)
rng = np.random.default_rng(1848)
fetch()
F = list(ways())
streets(F, WEB)


def dump(name, data):
    (WEB / name).write_bytes(gzip.compress(data, 6, mtime=0))


# Unpack the two nested DEM grids. Omit the other high-resolution boxes.
def elevation():
    b = gzip.decompress((BASE / 'terrain.bin').read_bytes())
    n = struct.unpack_from('<I', b)[0]
    header = json.loads(b[4 : 4 + n])
    start = 4 + n
    grids = {}
    for k, g in header.items():
        h, w = g['rows'], g['cols']
        if k in ('mid', 'arenas'):
            v = np.frombuffer(b, np.uint8, 2 * h * w, start).reshape(2, h, w)
            d = v[0].astype('i4') + 256 * v[1].astype('i4')
            y = np.cumsum(np.cumsum((d >> 1) ^ -(d & 1), 0), 1).astype('i2') * g['unit'] + g.get('base', 0)
            grids[k] = (g, y)
        start += 2 * h * w
    for key, x, z, size, step in [('mid', -20000, -86000, 120000, 400), ('arenas', 33500, -33500, 13000, 20)]:
        g, y = grids[key]
        i, j = np.mgrid[0 : size + 1 : step, 0 : size + 1 : step]
        a = map_coordinates(y, [(i + z - g['z0']) / g['step'], (j + x - g['x0']) / g['step']], order=1)
        if key == 'arenas':
            # Suppress roof returns. Keep the tidal edge near sea level.
            a = np.where(a > 0, np.maximum(1, gaussian_filter(a, 1.6) - 2.1), 0)
        dump(key + '.bin', np.rint(a * 10).astype('<i2').tobytes())


elevation()
parks = [sh.Polygon(p).buffer(0) for t, p in F if t.get('leisure') == 'park']
cem = next(sh.Polygon(p) for t, p in F if t.get('name') == 'Cementerio Municipal Sara Braun')
plaza = next(q for q in parks if q.contains(sh.Point(39592, -26250)))
coast = np.concatenate(sorted((p for t, p in F if t.get('natural') == 'coastline'), key=lambda p: -p[0, 1]))
sea = sh.Polygon(np.vstack([coast, [50000, -53000], [50000, 26000]])).buffer(0)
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
    steps=2,
)
roads = [
    (widths[h], sh.LineString(p), t.get('name', ''))
    for t, p in F
    if (h := t.get('highway', '').removesuffix('_link')) in widths
]


def ground():
    # Overlapping street maps with paths and painted crossings.
    for name, x, z, n, step in [
        ('barrio', 38100, -27900, 8000, 0.375),
        ('plaza', 39200, -26600, 6400, 0.125),
        ('costa', 39600, -26500, 8000, 0.125),
    ]:
        im = Image.new('RGBA', (n, n))
        d = ImageDraw.Draw(im)

        def points(p):
            return list(map(tuple, np.rint((np.array(p) - [x, z]) / step).astype(int)))

        def line(p, c, w):
            d.line(points(p), c, max(1, round(w / step)), joint='curve')

        def poly(p, c):
            d.polygon(points(p), c)

        if name == 'costa':
            # Gravel beach and the landscaped strip between the avenue and the Strait.
            line(coast, '#aea187', 78)
            line(coast, '#877b68', 21)
            poly(
                [
                    [39842, -25958],
                    [39986, -25995],
                    [40112, -26053],
                    [40235, -26105],
                    [40337, -26147],
                    [40550, -26146],
                    [40550, -26108],
                    [40330, -26092],
                    [40250, -26089],
                    [40150, -26060],
                    [40070, -26039],
                    [39990, -25992],
                    [39842, -25950],
                ],
                '#737b50',
            )
            poly(
                [[40306, -26125], [40349, -26145], [40395, -26145], [40436, -26132], [40426, -26101], [40308, -26101]],
                '#a49d91',
            )
            line([[40240, -26071], [40320, -26091], [40450, -26107], [40520, -26112]], '#b7ada0', 5)
            poly(
                [[40303, -26178], [40340, -26196], [40370, -26184], [40393, -26195], [40409, -26169], [40347, -26164]],
                '#958f82',
            )
            poly([[39720, -25839], [39692, -25889], [39756, -25927], [39793, -25869], [39752, -25835]], '#928d83')
        for park in parks + [cem]:
            if park.geom_type == 'Polygon':
                poly(park.exterior.coords, '#657843')
                line(park.exterior.coords, '#b2aa99', 4)
        for t, p in F:
            if t.get('amenity') == 'parking':
                poly(p, '#787675')
            if 'waterway' in t:
                line(p, '#667650', 22)
                line(p, '#364746', 11)
        for cx, cz, w, r in [(39492, -26271, 32, 15), (39611, -26345, 21, 19)]:
            poly(np.array([[-w, -r], [w, -r], [w, r], [-w, r]]) @ [[0.842, 0.54], [-0.54, 0.842]] + [cx, cz], '#657945')
        for w, l, _ in roads:
            if w > 3:
                line(l.coords, '#aca69b', w + 4.8)
        for w, l, _ in roads:
            if w <= 3:
                line(l.coords, '#c4b9a5' if w == 2 else '#a69481', 3.5 if l.intersects(plaza) else w)
            else:
                line(l.coords, '#656565', w)
        for w, l, _ in roads:
            if w < 7 or not l.intersects(sh.box(x, z, x + n * step, z + n * step)):
                continue
            if step > 0.25:
                continue
            for offset in [-w / 2 + 0.38, w / 2 - 0.38]:
                for part in sh.get_parts(l.offset_curve(offset)):
                    line(part.coords, '#b2afa1', 0.14)
            if w >= 9:
                for s in np.arange(4, l.length - 6, 8):
                    line([l.interpolate(s).coords[0], l.interpolate(s + 3.7).coords[0]], '#d4cbb3', 0.19)
            if l.length > 50:
                for s in [6, l.length - 6]:
                    c = np.array(l.interpolate(s).coords[0])
                    a = np.array(l.interpolate(s + 1).coords[0]) - c
                    for i in np.arange(-w * 0.4, w * 0.4, 0.94):
                        j = c + np.array([-a[1], a[0]]) * i
                        line([j - a * 1.45, j + a * 1.45], '#c9c5b8', 0.49)
        if name == 'costa':
            for t, p in F:
                if t.get('highway') == 'cycleway' and (p[:, 1] > -26165).any():
                    line(p, '#d4cbb9', 3.35)
                    line(p, '#a35646', 2.96)
            line([[40303, -26147], [40327, -26152], [40351, -26154], [40389, -26154], [40478, -26151]], '#c9c6b0', 2.8)
            line([[40303, -26147], [40327, -26152], [40351, -26154], [40389, -26154], [40478, -26151]], '#687445', 2.25)
            for x0 in [40319, 40403]:
                for i in range(12):
                    line([[x0, -26164 + i * 1.53], [x0 + 3.2, -26164 + i * 1.53]], '#dfd5c2', 0.57)
        for rad, c in [(12, '#c7bda9'), (10, '#a59a88'), (9, '#c8bdab'), (6, '#968e82')]:
            d.ellipse(points([[39592 - rad, -26250 - rad], [39592 + rad, -26250 + rad]]), c)
        line([[39503, -26264], [39520, -26253]], '#b1aa9a', 4)
        line([[39604, -26339], [39595, -26324]], '#b1aa9a', 3)
        line(coast, '#9b998e', 8)
        poly(np.vstack([coast, [50000, -53000], [50000, 26000]]), '#153753')
        im = im.resize((n // 2, n // 2), Image.Resampling.BOX)
        n //= 2
        im.save(WEB / (name + '.webp'), lossless=True)
        im.resize((n // 2, n // 2), Image.Resampling.BOX).save(WEB / (name + '-m.webp'), lossless=True)


ground()


def buildings():
    q = duckdb.connect()
    q.execute('load spatial')
    rows = q.execute(f"select ST_AsWKB(geometry),height,num_floors from '{BUILDINGS}'").fetchall()
    g = sh.transform(sh.from_wkb([bytes(r[0]) for r in rows]), lambda p: np.column_stack(utm(*p.T)) * [1, -1])
    area = sh.area(g)
    x, z = sh.get_coordinates(sh.centroid(g)).T
    omit = sh.union_all([plaza, cem, sea, sh.box(39052, -26545, 39078, -26524)] + [sh.box(*b) for b in exclusions])
    sh.prepare(omit)
    ok = (area > 11) & ~sh.intersects_xy(omit, x, z)
    for b in exclusions:
        ok &= ~sh.intersects(g, sh.box(*b))
    # Downtown receives the actual outline. Further out use a pitched roof on a fitted rectangle.
    dist = np.hypot(x - 39592, z + 26250)
    tight = (dist < 1560) | (area > 500) | (sh.get_num_interior_rings(g) > 0)
    floors = {}
    for tag, outline in F:
        levels = tag.get('building:levels', '')
        if 'building' in tag and levels.isdigit() and len(outline) >= 4:
            for idx in np.flatnonzero(sh.contains_xy(sh.Polygon(outline), x, z)):
                floors[idx] = int(levels)
    parts = sh.get_parts(g[ok], return_index=True)
    ids = np.flatnonzero(ok)[parts[1]]
    bounds = sh.get_coordinates(sh.oriented_envelope(parts[0])).reshape(-1, 5, 2)[:, :4]
    roofs = np.asarray(Image.open(BASE / 'arenas.avif').convert('RGB'))
    out = bytearray()
    for j, i in enumerate(ids):
        c = bounds[j]
        a, b = c[1] - c[0], c[2] - c[1]
        if a @ a < b @ b:
            a, b = b, a
        w = np.linalg.norm(b)
        if w < 2:
            continue
        actual = rows[i][1] or (floors.get(i) or rows[i][2] or 0) * 3.08
        h = actual or (
            rng.choice([6.6, 8, 10.2, 13.2])
            if area[i] > 200 and dist[i] < 620
            else rng.choice([3, 3.4, 4.8, 6.1])
            if area[i] < 400
            else 7
        )
        if not actual and area[i] > 1250 and dist[i] < 900:
            h = 12

        holes = []
        if tight[i]:
            footprint = parts[0][j].simplify(0.32)
            p = np.asarray(footprint.exterior.coords)[:-1]
            holes = [np.asarray(r.coords)[:-1] for r in footprint.interiors if 4 <= len(r.coords) <= 256]
        else:
            p = (c - c.mean(0)) * min(1, (area[i] / (w * np.linalg.norm(a))) ** 0.5) + c.mean(0)
        if len(p) < 3 or len(p) > 255:
            continue
        r, gc, bl = roofs[round((z[i] + 46000) / 10), round((x[i] - 22000) / 10)].astype(int)
        tone = 1 if r > gc * 1.22 and r > bl * 1.16 else 2 if bl > r * 1.17 else 0
        out.extend(
            struct.pack(
                '<BBBB',
                len(p),
                min(255, round(h * 5)),
                tone + 4 * len(holes),
                round(np.arctan2(a[1], a[0]) % np.pi * 255 / np.pi),
            )
        )
        out.extend(np.rint((p - [35000, -34000]) * 5).astype('<u2').tobytes())
        for hole in holes:
            out.append(len(hole))
            out.extend(np.rint((hole - [35000, -34000]) * 5).astype('<u2').tobytes())
    dump('edificios.bin', out)
    return g[ok]


G = buildings()


# Scatter trees, lamp posts and cars only where the map leaves room.
def props():
    box = sh.box(38100, -27900, 41100, -24900)
    entries = []

    def add(key, p, a, h=1):
        entries.append((key, *np.round(p, 1), round(float(a), 3), round(float(h), 1)))

    paths = [l for w, l, n in roads if l.intersects(cem) and w <= 5]
    pathsArea = sh.union_all(paths).buffer(2.25)
    sh.prepare(cem)
    sh.prepare(pathsArea)
    for l in paths:
        for s in np.arange(2, l.length, 5.9):
            p = np.array(l.interpolate(s).coords[0])
            v = np.array(l.interpolate(s + 1).coords[0]) - p
            for d in [-1, 1]:
                u = p + 2.55 * d * np.array([-v[1], v[0]])
                if sh.contains_xy(cem, *u) and not sh.contains_xy(pathsArea, *u) and rng.random() < 0.68:
                    add('c', u, 0, rng.uniform(4.6, 7.7))
    for x in np.arange(-198, 235, 5):
        for z in np.arange(7, 221, 6):
            p = np.array([40250, -27382]) + [0.464 * x + 0.886 * z, -0.886 * x + 0.464 * z]
            if sh.contains_xy(cem, *p) and not sh.contains_xy(pathsArea, *p) and rng.random() < 0.77:
                add('t', p, -0.482, rng.uniform(0.75, 1.75))
    # Avoid crossroads, buildings and sea.
    street = sh.union_all([l.buffer(w * 0.5) for w, l, n in roads if w > 3 and l.intersects(box)])
    blocks = sh.union_all([plaza.buffer(20), sea, cem, sh.union_all(G[sh.intersects(G, box)])])
    for shape in [street, blocks, box]:
        sh.prepare(shape)
    for w, l, n in roads:
        if w < 7 or l.length < 18 or not l.intersects(box):
            continue
        for s in np.arange(8, l.length - 7, 8):
            p = np.array(l.interpolate(s).coords[0])
            v = np.array(l.interpolate(s + 1).coords[0]) - p
            a = np.arctan2(-v[1], v[0])
            if not sh.contains_xy(box, *p) or sh.contains_xy(plaza.buffer(16), *p):
                continue
            for side in [-1, 1]:
                q = np.array([-v[1], v[0]]) * side
                edge = p + q * (w * 0.5 + 0.8)
                if sh.contains_xy(street, *edge) or sh.contains_xy(blocks, *edge):
                    continue
                if int(s / 8) % 5 == 1 and side > 0:
                    add('l', edge, a)
                elif rng.random() < 0.19:
                    add('a', edge, a, rng.uniform(3.2, 6.4))
                if rng.random() < 0.31:
                    add('v', p + q * (w * 0.5 - 1.28), a + (np.pi if side > 0 else 0))
    for park in parks:
        if park.intersects(plaza) or not park.intersects(box):
            continue
        x, z, u, v = park.bounds
        for p in rng.uniform([x, z], [u, v], (min(3000, round((u - x) * (v - z) / 140)), 2)):
            if sh.contains_xy(park, *p) and not sh.contains_xy(blocks, *p) and not sh.contains_xy(street, *p):
                add('a', p, 0, rng.uniform(5, 11))
    print('props', len(entries))
    dump('entorno.bin', json.dumps(entries, separators=(',', ':')).encode())


props()

(WEB / 'index.json').write_text(
    json.dumps(
        {
            f.name: f.stat().st_size
            for f in sorted(WEB.iterdir())
            if f.is_file() and f.name != 'index.json' and not f.name.startswith('.')
        }
    )
)
