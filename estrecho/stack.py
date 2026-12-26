"""Ground colour from four clear days of Sentinel-2, all of spring: 27 October 2025, and where it has clouds, 31 October 2021, 23 October 2026 and 28 September 2026. Writes c_NAME.npy (red, green, blue, near infrared) and s_NAME.npy (how clear) to data/work.

stack.py [NAME ...]"""

import json, os, sys, time

os.environ.update(
    GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR',
    GDAL_HTTP_MAX_RETRY='5',
    GDAL_HTTP_TIMEOUT='240',
    GDAL_HTTP_RETRY_DELAY='2',
)
import rasterio, numpy as np
from rasterio.enums import Resampling
from rasterio.transform import from_origin
from rasterio.warp import reproject, transform_bounds
from rasterio.windows import from_bounds, Window
from scipy import ndimage as nd
from concurrent.futures import ThreadPoolExecutor
from grid import *

DAYS = ('2025-10-27', '2021-10-31', '2026-10-23', '2026-09-28')
BANDS = ('red', 'green', 'blue', 'nir', 'scl')


def part(*a):
    """The network fails at times: try again."""
    for t in range(6):
        try:
            return read(*a)
        except rasterio.errors.RasterioIOError as e:
            err = e
            time.sleep(3 * (t + 1))
    raise err


def read(url, box, r, scl):
    """One band of one square of 100 km, on the grid of the box. None if it does not touch it."""
    level = {10: -1, 20: 0, 40: 1}[r] - (1 if scl else 0)  # SCL is already of 20 m
    with rasterio.open(url, **(dict(overview_level=level) if level >= 0 else {})) as s:
        b = transform_bounds(CRS, s.crs, *box, densify_pts=21)
        if b[0] >= s.bounds[2] or b[2] <= s.bounds[0] or b[1] >= s.bounds[3] or b[3] <= s.bounds[1]:
            return None
        w = from_bounds(*b, s.transform).round_offsets().round_lengths()
        w = w.intersection(Window(0, 0, s.width, s.height))
        # kept on the disk, to go on after a failure
        f = (
            RAW
            / 's2'
            / f'{url.split("/")[-2]}_{url.split("/")[-1][:-4]}_{r}_{int(w.col_off)}_{int(w.row_off)}_{int(w.width)}_{int(w.height)}.npy'
        )
        if f.exists():
            a = np.load(f)
        else:
            a = s.read(1, window=w)
            f.parent.mkdir(exist_ok=True)
            np.save(f, a)
        if not a.any():
            return None
        out = np.zeros((round((box[3] - box[1]) / r), round((box[2] - box[0]) / r)), a.dtype)
        reproject(
            a,
            out,
            src_transform=s.window_transform(w),
            src_crs=s.crs,
            dst_transform=from_origin(box[0], box[3], r, r),
            dst_crs=CRS,
            src_nodata=0,
            dst_nodata=0,
            resampling=Resampling.nearest if scl else Resampling.bilinear,
        )
    return out


def colour(name):
    t = time.time()
    box, r = JOB[name]
    F = json.loads((RAW / 's2.json').read_text())
    n = round((box[3] - box[1]) / r), round((box[2] - box[0]) / r)
    acc, left = np.zeros((4, *n), 'f4'), np.ones(n, 'f4')
    with ThreadPoolExecutor(16) as e:
        for d in DAYS:
            f = [x for x in F if x['day'] == d]
            day = np.zeros((4, *n), 'u2')
            cls = np.zeros(n, 'u1')
            jobs = [(x, i) for x in f for i in range(5)]
            got = {}
            for (x, i), a in zip(jobs, e.map(lambda j: part(j[0]['href'][BANDS[j[1]]], box, r, j[1] == 4), jobs)):
                got[i] = a
                if i < 4 or any(v is None for v in got.values()):
                    continue
                bad = np.isin(got[4], (0, 1, 3, 8, 9, 10))
                full = np.min([got[k] for k in range(4)], 0) > 0
                # two passes ten minutes apart overlap: the clear one wins
                take = full & ((cls == 0) | (np.isin(cls, (1, 3, 8, 9, 10)) & ~bad))
                for k in range(4):
                    day[k][take] = got[k][take]
                cls[take] = np.maximum(got[4][take], 1)
            have = cls > 0
            bad = ~have | np.isin(cls, (1, 3, 8, 9, 10))
            # small specks marked as cloud are bright ice or beaches
            bad = nd.binary_opening(bad, iterations=max(1, round(80 / r)))
            w = np.clip(nd.distance_transform_edt(~bad).astype('f4') * r / 1500, 0, 1)
            w = np.maximum(w, 1e-3) * have * left
            for k in range(4):
                acc[k] += w * (day[k] * 1e-4 - 0.1)
            left = left - w
            print(
                name,
                d,
                'clear',
                round(float(1 - bad.mean()), 3),
                'left',
                round(float((left > 0.5).mean()), 4),
                round(time.time() - t),
                's',
                flush=True,
            )
    T = 1 - left
    np.save(WORK / f'c_{name}.npy', np.where(T > 1e-4, acc / np.maximum(T, 1e-4), 0).astype('f2'))
    np.save(WORK / f's_{name}.npy', T.astype('f2'))
    print(name, n, round(time.time() - t), 's', flush=True)


if __name__ == '__main__':
    WORK.mkdir(exist_ok=True)
    for k in sys.argv[1:] or JOB:
        colour(k)
