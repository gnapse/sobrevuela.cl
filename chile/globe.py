"""The rest of the Earth, for the horizon: NASA Blue Marble, matched to the colours of the coarse layer. Run after prep.py"""

import urllib.request
import numpy as np
from PIL import Image
from scipy import ndimage as ni
from prep import *

f = RAW / 'bluemarble.jpg'
if not f.exists():
    urllib.request.urlretrieve(
        'https://assets.science.nasa.gov/content/dam/science/esd/eo/images/bmng/bmng-base/january/world.200401.3x5400x2700.jpg',
        f,
    )
lin = lambda x: np.where(x <= 0.04045, x / 12.92, ((x + 0.055) / 1.055) ** 2.4)
b = lin(np.asarray(Image.open(f).convert('RGB').resize((4096, 2048), 3)).transpose(2, 0, 1) / 255.0)
sea = (b[2] > b[0] * 1.6) & (b.sum(0) < 0.35)
w = json.loads((WEB / 'index.json').read_text())['wide']
im = lin(np.asarray(Image.open(WEB / 'wide.avif')).transpose(2, 0, 1) / 255.0) * shade.WHITE
k = 4096 / 360
W, H = round((w['east'] - w['west']) * k), round((w['north'] - w['south']) * k)
small = np.stack([np.asarray(Image.fromarray(q.astype('f4')).resize((W, H), 4)) for q in im])
x0, y0 = round((w['west'] + 180) * k), round((90 - w['north']) * k)
c = b[:, y0 : y0 + H, x0 : x0 + W]
m = ~ni.binary_dilation(sea[y0 : y0 + H, x0 : x0 + W], iterations=2) & (small.sum(0) < 1.2)
out = np.empty_like(b)
for i in range(3):
    A = np.polyfit(np.log(c[i][m] + 0.004), np.log(small[i][m] + 0.004), 1)
    out[i] = np.exp(A[1]) * (b[i] + 0.004) ** A[0] - 0.004
    print('gain', np.exp(A[1]).round(2), 'gamma', A[0].round(2))
# The match above comes from land without much snow and turns the Antarctic pink: make it a neutral, slightly blue white
lat = 90 - (np.arange(2048) + 0.5) / k
ice = np.clip((-58 - lat) / 2, 0, 1)[:, None] * np.clip(b.min(0) / 0.35, 0, 1)
out = out * (1 - ice) + out.mean(0) * np.array([0.94, 1.0, 1.08])[:, None, None] * ice
s = ni.gaussian_filter(sea.astype('f4'), 0.7)
deep = np.array([0.0045, 0.021, 0.052])[:, None, None]
image((np.clip(out, 0, shade.WHITE) * (1 - s) + deep * s).astype('f4'), WEB / 'globe.avif', 55)
index()
print((WEB / 'globe.avif').stat().st_size)
