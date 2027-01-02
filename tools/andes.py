"""Geographic context for the local river flights. Coordinates in metres east and south."""

import json
import subprocess
from pathlib import Path
from collections import defaultdict
from itertools import product

import numpy as np
from PIL import Image
from pyproj import Transformer
import rasterio
from rasterio.transform import from_origin
from rasterio.warp import reproject, Resampling
import shapely as sh

raw = Path('data/rios')
raw.mkdir(parents=True, exist_ok=True)
project = Transformer.from_crs(4326, 32719, always_xy=True)


def xy(p):
    x, y = project.transform(p['lon'], p['lat'])
    return round(x - 375000), round(6300000 - y)


def relief(left, top, step, width, height):
    h = np.zeros((height, width), 'f4')
    for lat, lon in product([33, 34] if top > 6350000 else [34], (70, 71)):
        with rasterio.open(raw / f'{lat}_00_W0{lon}.tif') as src:
            reproject(
                rasterio.band(src, 1),
                h,
                dst_transform=from_origin(left - step / 2, top + step / 2, step, step),
                dst_crs='EPSG:32719',
                resampling=Resampling.cubic,
                init_dest_nodata=False,
            )
    assert h.min() > 0
    return h


def osm(file, query):
    if not file.exists():
        tmp = file.with_suffix('.part')
        subprocess.run(
            [
                'curl',
                '--compressed',
                '-fsSL',
                '--retry',
                '3',
                '-A',
                'map-script/1.0',
                'https://overpass-api.de/api/interpreter',
                '--data-urlencode',
                'data=[out:json][timeout:90];' + query,
                '-o',
                tmp,
            ],
            check=True,
        )
        json.loads(tmp.read_text())['elements']
        tmp.rename(file)
    return json.loads(file.read_text())['elements']


def overview(page, info):
    # North-up, equal scales. Keep the reference city inside each extent.
    top = {'portillo': 6399000, 'mapocho': 6344000, 'maipo': 6314000}[page]
    h = relief(335000, top, 200, 481, 371)
    dz, dx = np.gradient(h, 200)
    light = np.clip((0.7 + dx * 0.65 + dz * 0.55) / np.sqrt(1 + dx**2 + dz**2), 0, 1)
    grey = (np.clip(h / 5600, 0, 1) * 0.55 + light * 0.45)[..., None]
    rgb = np.array([19, 37, 48]) + grey * np.array([99, 106, 107])
    Image.fromarray(rgb.astype('u1')).save(page + '/data/web/relieve.webp', quality=90)
    info['map'] = [-40000, 6300000 - top, 96000, 74000]
    if page == 'portillo':
        info['origin'] = [-24581, -66019]
        info['city'] = 'Los Andes'
    else:
        info['santiago'] = xy(dict(lon=-70.6505, lat=-33.4372))


def coords(g, step):
    return np.round(sh.get_coordinates(g.simplify(2).segmentize(step))).astype(int).tolist()


def context(page, info):
    overview(page, info)
    clip = sh.box(*info['bounds'])
    cache = Path('chile/data/raw/frontera.json')
    frontier = osm(
        cache if cache.exists() else raw / 'frontera.json',
        'rel(167454);way(r)->.c;rel(286393);way(r)->.n;way.c.n;out geom;',
    )
    info['border'] = []
    for w in frontier:
        if not -35 < w['bounds']['minlat'] < -32:
            continue
        line = sh.LineString([xy(p) for p in w['geometry']])
        for g in sh.get_parts(line.intersection(clip)):
            if g.length:
                info['border'].append(coords(g, 35))
    return clip


def overlay(page, info):
    clip = context(page, info)
    north = page == 'mapocho'
    from rios_osm import ways, names

    roads = defaultdict(list)
    streets = defaultdict(list)
    refs = ['G-21', 'G-245', 'G-251'] if north else ['G-25', 'G-455']
    for w in ways:
        t = w['tags']
        ref = t.get('ref')
        if 'highway' not in t:
            continue
        line = sh.LineString([xy(p) for p in w['geometry']])
        if ref in refs:
            for g in sh.get_parts(line.intersection(clip)):
                if g.length > 2:
                    roads[ref].append(coords(g, 22))
        if north or t['highway'] in ['footway', 'steps', 'path', 'track', 'cycleway', 'service']:
            continue
        for g in sh.get_parts(line.intersection(sh.box(-1150, 20800, 260, 24100))):
            if g.length < 5:
                continue
            name = t.get('name')
            if (
                name
                not in (
                    'Comercio',
                    'Camino al Volcán',
                    'Cañada Norte',
                    'Cañada Sur',
                    'Del Cerro',
                    'Calle Del Río',
                    '1 Sur',
                    'Madre Paula Montal',
                    'Camino al Toyo',
                )
                or g.length < 60
            ):
                continue
            for s in np.arange(30, g.length - 25, 95):
                a, b = g.interpolate(s - 25), g.interpolate(s + 25)
                streets[name].extend(
                    [*map(round, g.interpolate(s).coords[0]), round(np.degrees(np.arctan2(b.y - a.y, b.x - a.x)))]
                )
    info['roads'] = roads
    info['streets'] = [
        [k, 2 if k == 'Comercio' else 3, v] for k, v in sorted(streets.items(), key=lambda item: -len(item[1]))
    ]
    landmarks(page, info, clip, names)


def landmarks(page, info, clip, names):
    info['labels'] = []
    config = json.loads(Path(page, 'labels.json').read_text())
    for w in names:
        key = str(w['id'])
        if key not in config:
            continue
        p = w.get('center', w)
        x, z = xy(p)
        assert clip.contains(sh.Point(x, z)), w['tags']['name']
        label, far = config.pop(key)
        info['labels'].append(
            [
                label or w['tags']['name'],
                x,
                z,
                far,
                w['tags'].get('ele') if w['tags'].get('natural') == 'peak' else None,
            ]
        )
    assert not config, config
    print(page, len(info['border']), {k: len(v) for k, v in info["roads"].items()}, len(info['labels']))
