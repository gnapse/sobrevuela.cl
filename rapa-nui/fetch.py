"""Downloads the raw data to data/raw: satellite images, terrain, map data and the drone model of Rano Raraku. About 3 GB. Existing files are kept."""

import gzip, io, json, os, pickle, struct, sys, time, urllib.parse, urllib.request, zipfile
from concurrent.futures import ThreadPoolExecutor

os.environ.update(GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR', GDAL_HTTP_MAX_RETRY='4', GDAL_HTTP_TIMEOUT='40')
import numpy as np
from grid import *

UA = {'User-Agent': 'flyover-builder/1.0'}


def web(u, data=None, **h):
    for t in range(6):
        try:
            return urllib.request.urlopen(urllib.request.Request(u, data, headers={**UA, **h}), timeout=120).read()
        except Exception as e:
            if t == 5:
                raise
            print(u[:60], e, '- trying again')
            time.sleep(5 * (t + 1))


def dem():
    n = 'Copernicus_DSM_COG_10_S28_00_W110_00_DEM'
    (RAW / 'dem.tif').write_bytes(web(f'https://copernicus-dem-30m.s3.amazonaws.com/{n}/{n}.tif'))


def osm():
    q = (
        '[out:json][timeout:60];('
        + ''.join(
            f'nwr(-27.25,-109.5,-27.0,-109.2)[{k}];'
            for k in ('historic', 'tourism', 'natural', 'place', 'aeroway', 'landuse', 'leisure')
        )
        + ');out tags geom;'
    )
    (RAW / 'osm.json').write_bytes(
        web('https://overpass-api.de/api/interpreter', urllib.parse.urlencode(dict(data=q)).encode())
    )


def town():
    """Names, buildings, walls and sports pitches."""
    q = (
        '[out:json][timeout:120];('
        + ''.join(
            f'nwr(-27.25,-109.5,-27.0,-109.2)[{k}];'
            for k in ('name', 'building', 'amenity', 'tourism', 'historic', 'leisure', 'man_made', 'barrier')
        )
        + ');out tags geom;'
    )
    (RAW / 'town.json').write_bytes(
        web('https://overpass-api.de/api/interpreter', urllib.parse.urlencode(dict(data=q)).encode())
    )


def overture():
    """Overture removes old releases: change REL if this fails."""
    import duckdb

    REL = 's3://overturemaps-us-west-2/release/2026-12-16.0'
    BB = 'bbox.xmin>-109.48 AND bbox.xmax<-109.20 AND bbox.ymin>-27.23 AND bbox.ymax<-27.02'
    Q = dict(
        b=('buildings/type=building', 'height,num_floors,class,subtype', 'true'),
        roads=('transportation/type=segment', 'class,subclass,road_surface::varchar surf', "subtype='road'"),
        land=('base/type=land', 'class,subtype', 'true'),
        use=('base/type=land_use', 'class,subtype', 'true'),
    )

    def one(k):
        t, c, w = Q[k]
        q = duckdb.connect()
        q.execute("INSTALL httpfs;LOAD httpfs;INSTALL spatial;LOAD spatial;SET s3_region='us-west-2'")
        q.execute(
            f"COPY (SELECT id,names.primary AS name,{c},geometry geom FROM read_parquet('{REL}/theme={t}/*') WHERE {w} AND {BB} ORDER BY id) TO '{RAW}/{k}.parquet'"
        )

    with ThreadPoolExecutor(4) as e:
        list(e.map(one, Q))


def sentinel():
    """The 44 clearest dates since 2018, judged by the clouds over land."""
    import rasterio
    from rasterio.windows import from_bounds

    F, body = (
        [],
        dict(
            collections=['sentinel-2-c1-l2a'],
            bbox=[-109.46, -27.21, -109.21, -27.05],
            query={'eo:cloud_cover': {'lt': 12}},
            limit=250,
        ),
    )
    while True:
        r = json.loads(
            web(
                'https://earth-search.aws.element84.com/v1/search',
                json.dumps(body).encode(),
                **{'content-type': 'application/json'},
            )
        )
        F += r['features']
        n = [l for l in r.get('links', []) if l['rel'] == 'next']
        if not n or not r['features']:
            break
        body = n[0]['body']
    D = {}
    for f in F:
        D.setdefault(f['properties']['datetime'][:10] + f['id'][:3], []).append(f)

    def read(f, k, r):
        o = np.zeros(shape(r), 'u2')
        with rasterio.open(f['assets'][k]['href']) as d:
            b = d.bounds
            x0, y0, x1, y1 = max(X0, b.left), max(Y0, b.bottom), min(X1, b.right), min(Y1, b.top)
            a = d.read(1, window=from_bounds(x0, y0, x1, y1, d.transform).round_offsets().round_lengths())
            i, j = round((Y1 - y1) / r), round((x0 - X0) / r)
            o[i : i + a.shape[0], j : j + a.shape[1]] = a
        return o

    def join(k, b, r):
        o = np.zeros(shape(r), 'u2')
        for f in D[k]:
            a = read(f, b, r)
            o = np.where(a > 0, a, o)
        return o

    with ThreadPoolExecutor(16) as e:
        S = dict(zip(D, e.map(lambda k: join(k, 'scl', 20), D)))
    land = np.mean([np.isin(s, (4, 5)) for s in S.values()], 0) > 0.45
    rank = sorted(D, key=lambda k: (np.isin(S[k], (0, 1, 3, 8, 9, 10)) & land).sum())
    np.savez_compressed(RAW / 's2_scl.npz', **S)
    (RAW / 's2').mkdir(exist_ok=True)

    def one(k):
        if not (RAW / f's2/{k}.npy').exists():
            np.save(RAW / f's2/{k}.npy', np.stack([join(k, b, 10) for b in ('red', 'green', 'blue', 'nir')]))

    with ThreadPoolExecutor(8) as e:
        list(e.map(one, rank[:44]))
    json.dump(rank, open(RAW / 's2_rank.json', 'w'))


class Remote(io.RawIOBase):
    """Enough of a file for zipfile to read the list of contents of a zip on a web server."""

    def __init__(s, u):
        s.u = u
        s.p = 0
        s.n = int(
            urllib.request.urlopen(urllib.request.Request(u, headers={**UA, 'Range': 'bytes=0-0'}))
            .headers['Content-Range']
            .split('/')[1]
        )

    def seekable(s):
        return True

    def readable(s):
        return True

    def tell(s):
        return s.p

    def seek(s, o, w=0):
        s.p = o + (0, s.p, s.n)[w]
        return s.p

    def readinto(s, b):
        if s.p >= s.n:
            return 0
        d = web(s.u, Range=f'bytes={s.p}-{min(s.n, s.p + len(b)) - 1}')
        b[: len(d)] = d
        s.p += len(d)
        return len(d)


def raraku():
    """Level 5 of the 3D model (triangles of about 0.5 m). Neighbouring files are read in one request, one request a second."""
    U = 'https://zenodo.org/api/records/17095895/files/Mesh.slpk/content'
    E = {i.filename: i for i in zipfile.ZipFile(io.BufferedReader(Remote(U), 1 << 20)).infolist()}

    def many(ks, gap, most=40e6):
        G, o = [], {}
        for k in sorted(ks, key=lambda k: E[k].header_offset):
            a = E[k].header_offset
            b = a + E[k].compress_size + len(k) + 300
            if G and a - G[-1][1] < gap and b - G[-1][0] < most:
                G[-1][1] = b
                G[-1][2].append(k)
            else:
                G.append([a, b, [k]])
        for a, b, l in G:
            d = web(U, Range=f'bytes={a}-{b}')
            for k in l:
                p = E[k].header_offset - a
                n, x = struct.unpack('<HH', d[p + 26 : p + 30])
                c = d[p + 30 + n + x : p + 30 + n + x + E[k].compress_size]
                o[k] = gzip.decompress(c) if c[:2] == b'\x1f\x8b' else c
            time.sleep(1.1)
        return o

    by = {
        n['index']: n
        for p in many([k for k in E if k.startswith('nodepages/')], 3e6).values()
        for n in json.loads(p)['nodes']
    }
    level = [0]
    for _ in range(5):
        level = [c for i in level for c in by[i].get('children', [])]
    ks = [
        f"nodes/{by[i]['mesh']['geometry']['resource']}/{f}"
        for i in level
        for f in ('geometries/0.bin.gz', 'textures/0.jpg', '3dNodeIndexDocument.json.gz')
    ]
    pickle.dump(many([k for k in ks if k in E], 8e5), open(RAW / 'raraku_l5.pkl', 'wb'))


if __name__ == '__main__':
    RAW.mkdir(parents=True, exist_ok=True)
    for f, o in (
        (dem, 'dem.tif'),
        (osm, 'osm.json'),
        (town, 'town.json'),
        (overture, 'use.parquet'),
        (sentinel, 's2_rank.json'),
        (raraku, 'raraku_l5.pkl'),
    ):
        if not (RAW / o).exists():
            print(f.__name__, flush=True)
            f()
