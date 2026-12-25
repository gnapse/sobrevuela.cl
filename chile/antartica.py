"""The north of the Antarctic Peninsula and the South Shetland Islands: a coarse layer and fine tiles, like the mainland. Run after prep.py
python chile/antartica.py get    download and combine the images (about 10 minutes, continues where it stopped)
python chile/antartica.py        make the files the page loads
The images are the median of clear summer scenes of Sentinel-2, 2017 to 2026, because the source of the mainland ends at 60 degrees south"""

import collections, itertools, json, os, sys, time, urllib.request, warnings
from concurrent.futures import ThreadPoolExecutor
import numpy as np

os.environ.update(
    GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR',
    GDAL_HTTP_TIMEOUT='40',
    GDAL_HTTP_MAX_RETRY='4',
    GDAL_HTTP_RETRY_DELAY='1',
)
import rasterio
from rasterio.transform import from_bounds
from rasterio.warp import reproject, transform_bounds, Resampling
from rasterio.windows import Window, from_bounds as window
from prep import *

COARSE = (-74, -69, -54, -60.5)  # west, south, east, north
CW, CH = 2000, 1700  # its pixels
AW, AH = 2, 1  # size of a fine tile in degrees: about 50 m per pixel
AREA = (-66, -65, -54, -61)  # where there are fine tiles
SHARP = (-60, -63)  # south-west corner of the tile with the bases Frei, Escudero and Prat, at twice the detail
STAC = 'https://earth-search.aws.element84.com/v1/search'
DEM = 'https://copernicus-dem-{r}m.s3.amazonaws.com/Copernicus_DSM_COG_{s}_S{a:02d}_00_W{o:03d}_00_DEM/Copernicus_DSM_COG_{s}_S{a:02d}_00_W{o:03d}_00_DEM.tif'
BANDS = ('red', 'green', 'blue', 'scl')
IO = ThreadPoolExecutor(32)


def corners():
    w, s, e, n = AREA
    return [(o, a) for a in range(s, n, AH) for o in range(w, e, AW)]


def ask(y):
    out = []
    body = dict(
        collections=['sentinel-2-l2a'],
        bbox=COARSE,
        datetime=f'{y}-12-10T00:00:00Z/{y + 1}-03-25T00:00:00Z',
        query={'eo:cloud_cover': {'lt': 20}},
        limit=80,
    )
    while body:
        for i in range(5):
            try:
                r = urllib.request.Request(STAC, json.dumps(body).encode(), {'Content-Type': 'application/json'})
                j = json.load(urllib.request.urlopen(r, timeout=60))
                break
            except OSError:
                if i == 4:
                    raise
                time.sleep(2)
        for f in j['features']:
            p = f['properties']
            if not all(f['assets'][b]['href'].startswith('https') for b in BANDS):
                continue  # a few old scenes are in a store that asks for an account
            out.append(
                dict(
                    cell=p['grid:code'],
                    day=p['datetime'][:10],
                    score=0.7 * p.get('s2:nodata_pixel_percentage', 0) + 3 * p['eo:cloud_cover'],
                    box=f['bbox'],
                    url={b: f['assets'][b]['href'] for b in BANDS},
                )
            )
        body = next((l['body'] for l in j['links'] if l['rel'] == 'next'), None)
    return out


def scenes():
    """The six clearest days of each cell of the satellite's grid"""
    f = RAW / 'antartica_scenes.json'
    if not f.exists():
        g = collections.defaultdict(dict)
        for s in sorted((s for r in IO.map(ask, range(2017, 2026)) for s in r), key=lambda s: s['score']):
            if len(g[s['cell']]) < 6:
                g[s['cell']].setdefault(s['day'], s)
        f.write_text(json.dumps([s for d in g.values() for s in d.values()]))
    return json.loads(f.read_text())


def band(url, box, W, H, m):
    """One band of a scene on the grid of the box. m: metres per pixel to read, which uses the small copies inside the file"""
    for i in range(4):
        try:
            with rasterio.open(url) as d:
                w = window(*transform_bounds('EPSG:4326', d.crs, *box, densify_pts=21), d.transform)
                x0, y0 = max(0, int(w.col_off)), max(0, int(w.row_off))
                x1 = min(d.width, int(w.col_off + w.width) + 1)
                y1 = min(d.height, int(w.row_off + w.height) + 1)
                if x1 <= x0 or y1 <= y0:
                    return None
                k = max(1, m / d.res[0])
                w = Window(x0, y0, x1 - x0, y1 - y0)
                shape = (max(1, round((y1 - y0) / k)), max(1, round((x1 - x0) / k)))
                z = d.read(1, window=w, out_shape=shape, resampling=Resampling.nearest)
                t = d.window_transform(w) * d.transform.scale(w.width / shape[1], w.height / shape[0])
                crs = d.crs
            break
        except rasterio.errors.RasterioIOError as e:
            if i == 3:
                print('  FAILED', url[-40:], str(e)[:80], flush=True)
                return None
            time.sleep(1 + i)
    o = np.zeros((H, W), 'u2')
    kind = Resampling.nearest if 'SCL' in url else Resampling.bilinear
    reproject(
        z,
        o,
        src_transform=t,
        src_crs=crs,
        dst_transform=from_bounds(*box, W, H),
        dst_crs='EPSG:4326',
        src_nodata=0,
        dst_nodata=0,
        resampling=kind,
    )
    return np.minimum(o, 20000).astype('i2')


def composite(name, box, W, H, m):
    f = RAW / f'{name}.npy'
    if f.exists():
        return
    w, s, e, n = box
    S = [q for q in scenes() if q['box'][0] < e and q['box'][2] > w and q['box'][1] < n and q['box'][3] > s]
    t0 = time.time()
    # Each scene only on its own part of the grid, or the coarse layer would need 17 GB of memory
    part_of = []
    for q in S:
        x0, x1 = (np.clip((np.array([q['box'][0], q['box'][2]]) - w) / (e - w), 0, 1) * W).astype(int) + (0, 1)
        y0, y1 = (np.clip((n - np.array([q['box'][3], q['box'][1]])) / (n - s), 0, 1) * H).astype(int) + (0, 1)
        part_of.append((x0, y0, min(W, x1), min(H, y1)))
    J = []
    for q, (x0, y0, x1, y1) in zip(S, part_of):
        b = (w + x0 * (e - w) / W, n - y1 * (n - s) / H, w + x1 * (e - w) / W, n - y0 * (n - s) / H)
        J += [IO.submit(band, q['url'][k], b, x1 - x0, y1 - y0, m) for k in BANDS]
    A = []
    for i in range(len(S)):
        z = [j.result() for j in J[4 * i : 4 * i + 4]]
        J[4 * i : 4 * i + 4] = [None] * 4
        if all(q is not None for q in z) and z[0].any():
            A.append((part_of[i], np.stack(z)))
    out = np.zeros((3, H, W), 'i2')

    def part(y):
        a = []
        for (x0, y0, x1, y1), z in A:
            u, v = max(y, y0), min(y + 64, H, y1)
            if u < v:
                q = np.zeros((4, min(64, H - y), W), 'i2')
                q[:, u - y : v - y, x0:x1] = z[:, u - y0 : v - y0]
                a.append(q)
        if not a:
            return
        a = np.stack(a)
        v = (a[:, :3] > 0).all(1)
        clear = v & ~np.isin(a[:, 3], [3, 8, 9, 10])  # shadow, cloud, thin cloud
        v = np.where(clear.any(0), clear, v)
        with warnings.catch_warnings():
            warnings.simplefilter('ignore')
            q = np.nanmedian(np.where(v[:, None], a[:, :3], np.nan).astype('f4'), 0)
        out[:, y : y + 64] = np.nan_to_num(q)

    with ThreadPoolExecutor(6) as p:
        list(p.map(part, range(0, H, 64)))
    np.save(f, out)
    print(name, len(A), 'scenes', round(time.time() - t0), 's', flush=True)


def terrain(name, box, n, r):
    """Heights of whole degrees, n points per degree"""
    f = RAW / f'{name}_dem.npy'
    w, s, e, t = box
    w, s, e, t = int(np.floor(w)), int(np.floor(s)), int(np.ceil(e)), int(np.ceil(t))
    if not f.exists():

        def one(q):
            a, o = q
            try:
                with rasterio.open('/vsicurl/' + DEM.format(r=r, s={30: 10, 90: 30}[r], a=-a, o=-o)) as d:
                    return d.read(1, out_shape=(n, n), resampling=Resampling.average)
            except rasterio.errors.RasterioIOError as e:
                if any(k in str(e) for k in ('404', 'does not exist', 'not recognized')):
                    return np.zeros((n, n), 'f4')
                raise

        L = list(itertools.product(range(t - 1, s - 1, -1), range(w, e)))
        z = list(IO.map(one, L))
        np.save(f, np.block([z[i : i + e - w] for i in range(0, len(z), e - w)]).astype('f4'))
    return np.load(f)


def get():
    print(len(scenes()), 'scenes')
    terrain('ant_wide', COARSE, 200, 90)
    composite('ant_wide', COARSE, CW, CH, 450)
    for o, a in corners():
        box = (o, a, o + AW, a + AH)
        if (terrain(f'ant_{-o}_{-a}', box, 1200, 90) > 1).sum() < 30:
            continue
        k = 2 if (o, a) == SHARP else 1
        if k == 2:
            terrain(f'ant_{-o}_{-a}_30', box, 3600, 30)
        composite(f'ant_{-o}_{-a}', box, N * k, N * k, 40 // k)


def paint(c, h, dx, dy, **k):
    """Sea ice and icebergs change every week: the sea is open water, as in the rest of the page"""
    c = np.where((h < 0.6) & (c > 0), np.minimum(c, 350), c)
    # Snow everywhere would come out as one flat white: less bright, so that its slopes and shadows show
    snow = np.clip((c.mean(0) - 2500) / 3500, 0, 1) * (h >= 0.6)
    out, sea = shade.grade(c * (1 - 0.2 * snow), h, dx, dy, coast=0.8, **k)
    return out * (1 - 0.48 * snow), sea


def metres(n, W, H, pw, ph):
    lat = n - (np.arange(H) + 0.5) * ph / H
    return 111320 * np.cos(np.radians(lat)) * pw / W, 111132 * ph / H


def big(z, W, H):
    k = [(np.arange(n) + 0.5) * m / n - 0.5 for n, m in ((H, z.shape[0]), (W, z.shape[1]))]
    return ni.map_coordinates(z, np.meshgrid(*k, indexing='ij'), order=1, mode='nearest')


def points(z, rows, cols):
    k = [np.linspace(0, n, m) - 0.5 for n, m in ((z.shape[0], rows), (z.shape[1], cols))]
    return ni.map_coordinates(z, np.meshgrid(*k, indexing='ij'), order=1, mode='nearest')


def coarse():
    w, s, e, n = COARSE
    c = np.load(RAW / 'ant_wide.npy').astype('f4')
    h = np.load(RAW / 'ant_wide_dem.npy')
    h = big(h[(int(np.ceil(n)) - n > 0) * 100 :], CW, CH)
    o, sea = paint(c, h, *metres(n, CW, CH, e - w, n - s), big=300)
    image(o, WEB / 'ant_wide.avif', 60)
    pack(points(ni.gaussian_filter(np.where(sea, 0, h), 2.0), 341, 401), WEB / 'ant_wide.bin')
    return dict(west=w, south=s, east=e, north=n, rows=341, cols=401)


def calm(h, o, a, n, m):
    """The ice cap of Nelson Island has a false step in the source, where two surveys meet: smooth it, away from the coast"""
    lon = o + (np.arange(n + 2 * m) - m + 0.5) * AW / n
    lat = a + AH - (np.arange(n + 2 * m) - m + 0.5) * AH / n
    y = slice(*np.flatnonzero((lat > -62.40) & (lat < -62.22))[[0, -1]])
    x = slice(*np.flatnonzero((lon > -59.35) & (lon < -58.80))[[0, -1]])
    z = h[y, x]
    land = (z > 0.6).astype('f4')
    s = ni.gaussian_filter(z * land, 28) / np.maximum(ni.gaussian_filter(land, 28), 1e-3)
    k = np.clip((ni.distance_transform_edt(land) - 12) / 40, 0, 1) * np.clip((z - 40) / 40, 0, 1)
    h[y, x] = z * (1 - k) + s * k


def fine_south(t):
    """The tile with a margin from its neighbours, so that shadows and blurs match at the seams"""
    o, a = t
    k = 2 if t == SHARP else 1
    n = N * k
    m = M * k
    c = np.zeros((3, n + 2 * m, n + 2 * m), 'f4')
    h = np.zeros((n + 2 * m, n + 2 * m), 'f4')
    for i, j in itertools.product((-1, 0, 1), repeat=2):  # rows from the north, columns from the west
        q = f'ant_{-(o + j * AW)}_{-(a - i * AH)}'
        f = RAW / f'{q}.npy'
        ys, xs = (
            [(slice(0, m), slice(n - m, n)), (slice(m, m + n), slice(0, n)), (slice(m + n, None), slice(0, m))][r + 1]
            for r in (i, j)
        )
        if (RAW / f'{q}_dem.npy').exists():
            g = RAW / f'{q}_30_dem.npy'
            h[ys[0], xs[0]] = big(np.load(g if k == 2 and g.exists() else RAW / f'{q}_dem.npy'), n, n)[ys[1], xs[1]]
        if f.exists():
            z = np.load(f)
            if z.shape[1] < n:
                z = z.repeat(2, 1).repeat(2, 2)
            elif z.shape[1] > n:
                z = z[:, ::2, ::2]
            c[:, ys[0], xs[0]] = z[:, ys[1], xs[1]]
    if t == SHARP:
        calm(h, o, a, n, m)
    dx, dy = metres(a + AH + m / n * AH, n + 2 * m, n + 2 * m, AW * (1 + 2 * m / n), AH * (1 + 2 * m / n))
    out, sea = paint(c, h, dx, dy)
    name = f'ant_{-o}_{-a}'
    image(out[:, m:-m, m:-m], WEB / f'{name}.avif', 62)
    z = ni.gaussian_filter(np.where(sea, 0, h), 1.6 * k)[m:-m, m:-m] if k == 1 else np.where(sea, 0, h)[m:-m, m:-m]
    pack(points(z, G, G), WEB / f'{name}.bin')
    print(name, round(float(z.max())), 'm', flush=True)
    return [o, a, int(k == 2)]


def make():
    T = [t for t in corners() if (RAW / f'ant_{-t[0]}_{-t[1]}.npy').exists()]
    with ProcessPoolExecutor(5) as p:
        w = p.submit(coarse)
        L = list(p.map(fine_south, T))
        w = w.result()
    s = dict(
        wide=w, west=AREA[0], top=AREA[3], w=AW, h=AH, cols=(AREA[2] - AREA[0]) // AW, rows=(AREA[3] - AREA[1]) // AH
    )
    f = WEB / 'index.json'
    f.write_text(json.dumps(dict(json.loads(f.read_text()), south=dict(s, tiles=L))))
    index()


if __name__ == '__main__':
    get() if 'get' in sys.argv else make()
