"""Cavancha sand, surf, coastal paths and parks on a half-metre local grid."""

import json
from pathlib import Path
from urllib.parse import urlencode
from urllib.request import Request, urlopen
import numpy as np
import pyproj
from PIL import Image, ImageDraw
from scipy.ndimage import distance_transform_edt, gaussian_filter
from shapely.geometry import Polygon, LineString

raw = Path("data/raw/cavancha.json")
if not raw.exists():
    query = '[out:json][timeout:70];(way(id:115782008,566739725,601411837,599932497);way["highway"="footway"](-20.238,-70.154,-20.218,-70.144);rel(8406870););out geom;'
    req = Request(
        'https://overpass-api.de/api/interpreter?' + urlencode({'data': query}),
        headers={'User-Agent': 'Sobrevuela.cl Iquique geographic research'},
    )
    with urlopen(req, timeout=90) as response:
        raw.write_bytes(response.read())
features = {f['id']: f for f in json.loads(raw.read_text())['elements']}
tr = pyproj.Transformer.from_crs(4326, 32719, always_xy=True)


def coords(f):
    return [(x - 380000, 7762000 - y) for x, y in (tr.transform(p['lon'], p['lat']) for p in f['geometry'])]


def pixels(points):
    return [(round((x + 650) * 2), round((z + 1600) * 2)) for x, z in points]


size = (2880, 3200)
im = Image.new('RGBA', size)
draw = ImageDraw.Draw(im)
rng = np.random.default_rng(61)
# The coast is traced north to south. Keep a transition into the satellite sea.
beach = {m['ref']: coords(m) for m in features[8406870]['members'] if m['role'] == 'outer'}
shore = beach[601411836]
back = beach[30735781]
assert shore[0] == back[0] and shore[-1] == back[-1]
rock = [p for p in coords(features[601411837]) if p[1] >= -1570]
if rock[0][1] > rock[-1][1]:
    rock.reverse()
sea = Image.new('L', size)
ImageDraw.Draw(sea).polygon(pixels([(-650, -1600)] + rock + shore + [(-95, 0), (-650, 0)]), 1)
ocean = np.asarray(sea)
d = distance_transform_edt(ocean).astype('f4') * 0.5


def noise(scale):
    a = rng.standard_normal((size[1] // scale, size[0] // scale)).astype('f4')
    return np.asarray(Image.fromarray(a).resize(size, Image.Resampling.BICUBIC))


fine = noise(2)
coarse = noise(15)
z = np.arange(size[1], dtype='f4')[:, None] * 0.5 - 1600
smooth = gaussian_filter(d, 14)
phase = smooth + 1.5 * coarse + 0.36 * fine + 3 * np.sin(z * 0.065)
foam = np.maximum(np.exp(-d / 6), 0.68 * np.exp(-(((phase - 24) / 3) ** 2)) + 0.42 * np.exp(-(((phase - 51) / 3) ** 2)))
foam = np.clip(foam * (1 + 0.4 * fine + 0.25 * coarse), 0, 1)
a = np.zeros((*d.shape, 4), 'uint8')
for j, (near, far) in enumerate([(69, 7), (194, 102), (187, 139)]):
    base = far + (near - far) * np.exp(-d / 55) + coarse * 3 + fine * 2
    a[:, :, j] = np.clip(base + (248 - base) * foam, 0, 255)
a[:, :, 3] = (
    255 * ocean * np.clip((175 - d) / 75, 0, 1) * np.clip((-z - 94) / 45, 0, 1) * np.clip((z + 1570) / 45, 0, 1)
)
im = Image.fromarray(a)
draw = ImageDraw.Draw(im)
draw.polygon(pixels(shore + back[::-1]), '#e6cd9d')
draw.line(pixels(shore), '#c2a574', 12)
draw.line(pixels(shore), '#faf4db', 4)
# The casino forecourt and the paved walk between the beach and the peninsula.
draw.polygon(pixels([(78,-86),(133,-133),(211,-130),(225,-91),(203,-8),(142,-17),(83,-28),(75,-66)]), '#cfb99a')
draw.polygon(pixels([(90,-94),(134,-136),(150,-119),(104,-77),(98,-62),(83,-62),(83,-78)]), '#929859')
draw.line(pixels([(146,-128),(100,-88),(99,-66),(148,-24),(183,-16)]), '#edd7b1', 9, joint='curve')
draw.line(pixels([(104,-89),(151,-47),(180,-22)]), '#ab8a71', 4)
# Rocky shelf between the lawns and the sea.
edge = [p for p in rock if p[1] >= -1428]
draw.polygon(pixels(edge + [(-36, -1056), (-353, -1431)]), '#896f58')
draw.line(pixels(rock), '#726253', 20, joint='curve')
parks = []
for key in [115782008, 566739725, 599932497]:
    ring = coords(features[key])
    parks.append(Polygon(ring).buffer(0))
    draw.polygon(pixels(ring), '#869653')
    draw.line(pixels(ring), '#d6be9b', 7)
for f in features.values():
    if f.get('tags', {}).get('highway') != 'footway':
        continue
    line = LineString(coords(f))
    if any(p.intersects(line) for p in parks):
        draw.line(pixels(line.coords), '#e3cfaa', 6, joint='curve')
draw.line(pixels([p for p in back if p[1] < -128]), '#dec8a1', 9)
# Keep stones and palms registered to the same traced coast and park boundaries.
shoreline = LineString(rock)
stones = []
for t in np.arange(0, shoreline.length, 2):
    p = shoreline.interpolate(t)
    if -1510 < p.y < -964:
        stones.append([round(p.x, 1), round(p.y, 1)])
Path('data/web/rock.json').write_text(json.dumps(stones, separators=(',', ':')))
# Paved field surrounds and grass in the open area between the courts and the coast.
for ring, colour in [
    ([(445, -62), (579, -521), (651, -581), (740, -544), (587, -28)], '#baa990'),
    ([(501, -218), (534, -350), (590, -475), (715, -436), (630, -180), (529, -211)], '#aea293'),
    ([(298, -211), (400, -230), (493, -171), (448, -15), (315, -5), (254, -40)], '#b69c80'),
    (
        [(339, -436), (375, -450), (447, -426), (554, -493), (560, -397), (489, -177), (394, -228), (327, -244)],
        '#beaa8b',
    ),
    ([(296, -327), (317, -323), (316, -252), (294, -264)], '#869857'),
    ([(347, -251), (370, -250), (371, -313), (347, -313)], '#839155'),
    ([(362, -364), (384, -383), (362, -407), (350, -396), (362, -382), (353, -374)], '#38b7c7'),
    ([(375, -466), (388, -463), (392, -471), (378, -472)], '#42aeb6'),
    ([(392, -190), (513, -190), (470, -38), (367, -27)], '#c9b495'),
    ([(290, -55), (340, -35), (386, -138), (312, -166), (273, -61)], '#c2ab8b'),
    ([(332, -597), (432, -594), (428, -489), (329, -493)], '#bdac8c'),
    ([(369, -586), (425, -584), (422, -498), (368, -500)], '#95925a'),
    ([(432, -607), (500, -616), (532, -603), (502, -531), (433, -529)], '#cdaf87'),
]:
    draw.polygon(pixels(ring), colour)
draw.line(pixels([(385, -184), (361, -116), (335, -40)]), '#e4d1ac', 8)
draw.line(pixels([(301, -162), (282, -100), (270, -63)]), '#e4d1ac', 7)
draw.line(pixels([(331, -435), (388, -431), (441, -399), (482, -385)]), '#e3cfaa', 5)
draw.line(pixels([(374, -496), (372, -596), (423, -596), (425, -495)]), '#d7bf98', 5)
draw.line(pixels([(472, -319), (498, -293), (470, -267), (442, -293), (472, -319)]), '#cdbca5', 9)
for x, z in pixels(rock):
    draw.ellipse((x - 10, z - 10, x + 10, z + 10), '#726253')
a = np.array(im)
grain = noise(1) * 4 + fine * 3 + coarse * 2 + noise(56) * 3
for j in range(3):
    a[:, :, j] = np.clip(a[:, :, j] + grain * (1 - ocean), 0, 255)
Image.fromarray(a).save('data/web/waterfront.webp', quality=91)

Image.fromarray(a).resize((1440, 1600), Image.Resampling.LANCZOS).save('data/web/waterfront-lite.webp', quality=90)
