"""Drone images from OpenAerialMap (CC BY 4.0), at 0.5 m: Barrio Puerto (26 June 2024) and Playa Ancha (16 February 2023). Only to measure the colour of roofs."""

import os

os.environ.update(GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR')
import rasterio, numpy as np
from rasterio.enums import Resampling
from grid import *

URL = {
    'puerto': 'https://oin-hotosm-temp.s3.us-east-1.amazonaws.com/667daeac1b35ab0001a536fb/0/667daeac1b35ab0001a536fc.tif',
    'playaancha': 'https://oin-hotosm-temp.s3.amazonaws.com/63fb8a904a608b000517b88d/0/63fb8a904a608b000517b88e.tif',
}
if __name__ == '__main__':
    for k, u in URL.items():
        with rasterio.open(u) as d:
            b = d.bounds
            h, w = round((b.top - b.bottom) / 0.5), round((b.right - b.left) / 0.5)
            a = d.read([1, 2, 3], out_shape=(3, h, w), resampling=Resampling.average)
        np.savez(
            RAW / f'oam/{k}.npz', a=a, box=np.array([b.left - C[0], b.bottom - C[1], b.right - C[0], b.top - C[1]])
        )
        print(k, a.shape)
