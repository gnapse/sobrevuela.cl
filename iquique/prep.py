import os

os.environ.update(GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR', GDAL_HTTP_MAX_RETRY='3')
import numpy as np, rasterio
from rasterio.warp import reproject, Resampling
from rasterio.transform import from_origin
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from urllib.request import urlretrieve

raw = Path('data/raw')
web = Path('data/web')
for p in raw, web:
    p.mkdir(parents=True, exist_ok=True)
tile = 'Copernicus_DSM_COG_10_S21_00_W071_00_DEM'
dem = raw / 'dem.tif'
if not dem.exists():
    urlretrieve(f'https://copernicus-dem-30m.s3.amazonaws.com/{tile}/{tile}.tif', dem)
url = 'https://e84-earth-search-sentinel-data.s3.us-west-2.amazonaws.com/sentinel-2-c1-l2a/19/K/CT/2026/12/S2C_T19KCT_20261221T145046_L2A/'


def band(name):
    f = raw / (name + '.npy')
    if not f.exists():
        with rasterio.open(dem if name == 'dem' else url + name + '.tif') as s:
            a = np.zeros((3600, 3000), 'f4')
            reproject(
                rasterio.band(s, 1),
                a,
                dst_transform=from_origin(370000, 7780000, 10, 10),
                dst_crs='EPSG:32719',
                resampling=Resampling.bilinear,
            )
            print(name, a.min(), a.max(), flush=True)
            np.save(f, a)
    return np.load(f)


with ThreadPoolExecutor(5) as pool:
    r, g, b, n, h = pool.map(band, ['B04', 'B03', 'B02', 'B08', 'dem'])

from PIL import Image
from scipy.ndimage import gaussian_filter, distance_transform_edt, binary_propagation

url = url.replace('20261221T145046', '20261201T145011')


def patch(name):
    if (raw / (name + "city.npy")).exists():
        return
    with rasterio.open(url + name + '.tif') as s:
        a = np.zeros((500, 500), 'f4')
        reproject(
            rasterio.band(s, 1),
            a,
            dst_transform=from_origin(379000, 7767000, 10, 10),
            dst_crs='EPSG:32719',
            resampling=Resampling.bilinear,
        )
        np.save(raw / (name + 'city.npy'), a)


with ThreadPoolExecutor(3) as pool:
    list(pool.map(patch, ['B04', 'B03', 'B02']))

# Cloud and shadow over the north of Iquique, feathered into the earlier observation.
y, x = np.ogrid[:500, :500]
alpha = np.clip((200 - np.hypot(x - 200, y - 215)) / 50, 0, 1)
for name, channel in zip(['B04', 'B03', 'B02'], [r, g, b]):
    region = channel[1300:1800, 900:1400]
    region += alpha * (np.load(raw / (name + 'city.npy')) - region)
# Trace only dark pixels connected to the Pacific.
seed = np.zeros_like(h, bool)
seed[:, 0] = True
sea = binary_propagation(seed, mask=(h < 1) | ((h < 16) & (n < 1350)))
depth = distance_transform_edt(sea)
rgb = np.stack([r, g, b], axis=-1)
rgb = 255 * np.clip((rgb - 1040) / 4000, 0, 1) ** 0.68
rgb += 0.55 * (rgb - gaussian_filter(rgb, (1, 1, 0)))
foam = np.exp(-depth / 2.3)
shelf = np.exp(-depth / 34)
for k, (deep, light) in enumerate([(13, 6), (71, 79), (108, 61)]):
    rgb[:, :, k] = np.where(sea, deep + light * shelf + foam * 83 + (g - 1380).clip(-200, 500) * 0.065, rgb[:, :, k])
image = Image.fromarray(rgb.clip(0, 255).astype('uint8'))
image.save(web / 'ground.webp', quality=93)
image.resize((1500, 1800)).save(web / 'lite.webp', quality=90)
# Centre of each 30 m cell, north first.
h[sea] = 0
h = gaussian_filter(h, 1.3)
# Smooth the DSM over the built-up coast. Preserve the dune and cliff.
urban = (h < 75) & ~sea
h[urban] = (gaussian_filter(h * urban, 6) / np.maximum(0.01, gaussian_filter(urban.astype("f4"), 6)))[urban]
z, x = np.ogrid[-17995:18000:10, -9995:20000:10]
for cx, cz, w, d, level in [
    (-354, -1910, 55, 457, 10),
    (-390, -2370, 107, 165, 10),
    (-126, -2656, 110, 80, 12),
    (-312, -2932, 67, 92, 3),
    (4811, 3437, 78, 78, 531.5),
    (5566, 3990, 104, 100, 529),
    (1511, -156, 101, 100, 37.5),
    (329, -97, 75, 82, 5.3),
    (439, -555, 108, 91, 6.3),
    (1644, 709, 95, 128, 46),
]:
    weight = np.clip(1 - np.maximum(abs(x - cx) - w, abs(z - cz) - d) / 65, 0, 1)
    h += (level - h) * weight
np.rint(h[1::3, 1::3] * 10).astype('<i2').tofile(web / 'height.bin')
