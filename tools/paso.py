"""Run from the project root to build the Los Libertadores study."""

from pathlib import Path
import shapely as sh
import numpy as np
import rasterio
from rasterio.windows import from_bounds
from PIL import Image, ImageDraw, ImageFilter
from andes import raw, osm, xy, coords, context, landmarks
from terreno import download, surface

for lon in (70, 71):
    for lat in (33, 34):
        dem = f'Copernicus_DSM_COG_10_S{lat}_00_W0{lon}_00_DEM'
        download(f'https://copernicus-dem-30m.s3.amazonaws.com/{dem}/{dem}.tif', f'{lat}_00_W0{lon}.tif')
for tile in ['CD', 'DD']:
    download(
        f'https://sentinel-cogs.s3.us-west-2.amazonaws.com/sentinel-s2-l2a-cogs/19/H/{tile}/2025/3/S2B_19H{tile}_20250313_0_L2A/TCI.tif',
        tile + '.tif',
    )
ways = osm(
    raw / 'portillo.json',
    '''(way[highway][ref~"60|RN 7|RN7"](-32.96,-70.61,-32.74,-69.96);way[highway](-32.87,-70.18,-32.78,-70.035);way[building](-32.842,-70.136,-32.827,-70.12);way[natural=water](-32.85,-70.18,-32.78,-70.09);way[aerialway](-32.85,-70.18,-32.78,-70.09);way[waterway=river](-32.96,-70.61,-32.75,-70.045););out geom;''',
)
names = osm(
    raw / 'portnames.json',
    '''(node[natural=peak][name](-32.99,-70.54,-32.61,-69.93);node[place][name](-32.96,-70.62,-32.74,-70.04);nwr[name](-32.86,-70.16,-32.8,-70.05););out center;''',
)


def shore(h, info, left, top):
    # A finer shoreline replaces part of a single 8 km tile. Heights between
    # DEM samples are interpolated, apart from the lake bed and the hotel terrace.
    x0, z0, w, d = info['detail']
    z, x = np.mgrid[z0 : z0 + d + 1 : 5, x0 : x0 + w + 1 : 5]
    u = (x + 375000 - left) / 40
    v = (z + top - 6300000) / 40
    i, j = u.astype(int), v.astype(int)

    def row(k):
        return h[k, i] * (1 - u + i) + h[k, i + 1] * (u - i)

    patch = row(j) * (1 - v + j) + row(j + 1) * (v - j)
    lake = sh.Polygon(info['lake'])
    for radius in [65, 45, 25, 14, 7]:
        mask = sh.contains_xy(lake.buffer(radius), x, z)
        patch[mask] = np.minimum(patch[mask], 2827 + max(0, radius - 10) * 0.64)
    platform = (abs(x - 19286) < 66) & (z >= -66436) & (z < -66374)
    patch[platform] = 2870
    patch[(abs(x - 19271) < 25) & (z < -66436) & (z > -66470)] = 2863
    out = Path('portillo/data/web')
    patch.round().astype('<u2').tofile(out / 'shore.bin')
    with rasterio.open(raw / 'CD.tif') as src:
        arr = src.read(window=from_bounds(x0 + 375000, 6300000 - z0 - d, x0 + 375000 + w, 6300000 - z0, src.transform))
    im = Image.fromarray(arr.transpose(1, 2, 0)).resize((w, d), Image.Resampling.BICUBIC)
    rgb = np.array(im, dtype='f4')
    rz, rx = np.ogrid[z0 : z0 + d, x0 : x0 + w]
    fade = np.clip((480 - np.hypot(rx - 19286, rz + 66380)) / 175, 0, 1)[..., None]
    rgb += fade * ((np.array([145, 122, 100]) - rgb) * 0.68 + np.random.default_rng(51).normal(0, 7, (d, w, 1)))
    im = Image.fromarray(np.clip(rgb, 0, 255).astype('u1'))
    draw = ImageDraw.Draw(im)
    for way in ways:
        t = way['tags']
        points = [(x - x0, z - z0) for x, z in map(xy, way['geometry'])]
        if t.get('highway') in ['service', 'unclassified', 'residential', 'trunk', 'primary']:
            draw.line(points, '#756759', 7)
            draw.line(points, '#938475', 5)
    shade = Image.new('L', im.size)
    shadows = ImageDraw.Draw(shade)
    for way in ways:
        t = way['tags']
        if 'building' in t:
            k = 11 if t['building'] == 'hotel' else 4
            points = [(x - x0 + k, z - z0 + k) for x, z in map(xy, way['geometry'])]
            shadows.polygon(points, 100)
    im = Image.composite(Image.new('RGB', im.size, '#241c16'), im, shade.filter(ImageFilter.GaussianBlur(2)))
    im.save(out / 'shore.webp', quality=87)


Path('portillo/data/web').mkdir(parents=True, exist_ok=True)
info = dict(
    detail=[18040, -69600, 1760, 3840],
    bounds=[-39000, -96000, 49000, -40000],
    lines=[],
    roads={'60-CH': [], 'E-773': []},
    streets=[],
    lifts=[],
    tunnels=[],
    cabins=[],
)
clip = context('portillo', info)
for w in ways:
    t = w['tags']
    a = [xy(p) for p in w['geometry']]
    ref = t.get('ref')
    if w['id'] == 25749554:
        info['lake'] = a
    if w['id'] in [30433806, 1077831108, 421075157]:
        info['lines'].append(coords(sh.LineString(a), 24))
    if t.get('aerialway') == 'chair_lift':
        info['lifts'].append(a)
    if t.get('building') and t['building'] != 'hotel' and len(a) > 3:
        rect = sh.Polygon(a).minimum_rotated_rectangle
        if rect.area > 45:
            info['cabins'].append(sh.get_coordinates(rect).round().astype(int).tolist()[:4])
    if ref not in ['60', 'E-773']:
        continue
    g = sh.LineString(a).intersection(sh.box(-20100, -71000, 25500, -54000))
    for part in sh.get_parts(g):
        if part.length < 2:
            continue
        group = info['tunnels'] if t.get('tunnel') == 'yes' else info['roads']['60-CH' if ref == '60' else ref]
        group.append(coords(part, 8))
landmarks('portillo', info, clip, names)
surface('portillo', 336000, 6396000, info, shore)
