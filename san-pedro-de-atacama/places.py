"""Images of the places that load when somebody goes there: tint from Sentinel-2, brightness from CBERS-4A. Writes p_NAME.npy to data/work.

places.py [NAME ...]"""

import datetime, os, sys, time

os.environ.update(GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR', GDAL_HTTP_MAX_RETRY='4', GDAL_HTTP_TIMEOUT='60')
import rasterio, numpy as np
from rasterio.enums import Resampling
from rasterio.windows import from_bounds
from scipy import ndimage as nd
from concurrent.futures import ThreadPoolExecutor
from grid import *
from heights import dem

URL = 'https://brazil-eosats.s3.us-west-2.amazonaws.com/CBERS4A/WPM/{p}/{r}/CBERS_4A_WPM_{k}_L4/CBERS_4A_WPM_{k}_L4_BAND0.tif'


def sun(day, lon=-68.0, lat=-23.0, utc=14.8):
    """Height and direction of the sun, radians, when the satellite passes."""
    n = datetime.date(int(day[:4]), int(day[4:6]), int(day[6:8])).timetuple().tm_yday
    g = 2 * np.pi * (n - 1 + (utc - 12) / 24) / 365
    eq = 229.18 * (
        0.000075 + 0.001868 * np.cos(g) - 0.032077 * np.sin(g) - 0.014615 * np.cos(2 * g) - 0.040849 * np.sin(2 * g)
    )
    d = 0.006918 - 0.399912 * np.cos(g) + 0.070257 * np.sin(g) - 0.006758 * np.cos(2 * g) + 0.000907 * np.sin(2 * g)
    h = np.radians((utc * 60 + eq + 4 * lon) / 4 - 180)
    p = np.radians(lat)
    el = np.arcsin(np.sin(p) * np.sin(d) + np.cos(p) * np.cos(d) * np.cos(h))
    az = np.arctan2(-np.sin(h), np.tan(d) * np.cos(p) - np.sin(p) * np.cos(h))
    return el, az


def grey(k, box, r):
    f = RAW / f'cbers/{k}_{box[0]}_{box[1]}_{r}.npy'
    if f.exists():
        return np.load(f)
    H, W = (box[3] - box[1]) // r, (box[2] - box[0]) // r
    N = 6

    def strip(i):
        a, b = H * i // N, H * (i + 1) // N
        with rasterio.open(URL.format(k=k, p=k[9:12], r=k[13:])) as d:
            w = from_bounds(box[0] + C[0], box[3] - b * r + C[1], box[2] + C[0], box[3] - a * r + C[1], d.transform)
            return d.read(
                1, window=w, boundless=True, fill_value=0, out_shape=(b - a, W), resampling=Resampling.average
            )

    with ThreadPoolExecutor(N) as e:
        a = np.concatenate(list(e.map(strip, range(N))))
    np.save(f, a)
    return a


def make(name):
    t = time.time()
    box, r, k = PLACES[name]
    g = grey(k, box, r).astype('f4')
    H, W = g.shape
    empty = (g == 0).mean()
    c = np.load(WORK / f'c_{name}.npy')
    y, x = np.meshgrid((np.arange(H) + 0.5) * r / 10 - 0.5, (np.arange(W) + 0.5) * r / 10 - 0.5, indexing='ij')
    c = np.stack([nd.map_coordinates(b, [y, x], order=1, mode='nearest') for b in c])
    # without the light of that day on the large slopes
    z = dem('cop', *box, 30)
    q, p = np.gradient(nd.gaussian_filter(z, 0.7), 30)
    el, az = sun(k)
    l = (-p * np.sin(az) * np.cos(el) + q * np.cos(az) * np.cos(el) + np.sin(el)) / np.sqrt(1 + p * p + q * q)
    l = np.maximum(l, 0) + 0.13
    l = nd.map_coordinates(
        l,
        [(np.arange(H)[:, None] + 0.5) * r / 30 - 0.5 + 0 * x, (np.arange(W)[None] + 0.5) * r / 30 - 0.5 + 0 * x],
        order=1,
        mode='nearest',
    )
    dark = np.percentile(g[g > 0], 0.1)
    g = np.maximum(g - 0.75 * dark, 1) / np.maximum(l / (np.sin(el) + 0.13), 0.3)
    # the brightness of Sentinel-2 over 60 m and up, that of CBERS below
    m = c.mean(0)
    s = 30 / r
    f = g / np.maximum(nd.gaussian_filter(g, s), 1) * nd.gaussian_filter(m, s) / np.maximum(m, 0.01)
    # half way: Sentinel-2 has no detail under 10 m, but its light is higher
    np.save(WORK / f'p_{name}.npy', np.clip(c * np.clip(f, 0.25, 2.5), 0.002, 0.98).astype('f4'))
    print(
        name,
        (W, H),
        'empty',
        round(empty, 3),
        'sun',
        np.degrees([el, az]).round(1),
        round(time.time() - t),
        's',
        flush=True,
    )


if __name__ == '__main__':
    print('check, 21 July 2025 is 38.2 35.5:', np.degrees(sun('20250721')).round(1))
    for k in sys.argv[1:] or PLACES:
        make(k)
