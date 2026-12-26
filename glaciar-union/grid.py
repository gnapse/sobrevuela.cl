"""The Glaciar Unión grid: metres from a point between the runway and the station. A transverse Mercator projection of its own, because the UTM zones are only 20 km apart per degree here: north is up in the middle of the scene. Boxes are x and y (north) of the corners."""

from pathlib import Path
import numpy as np

HERE = Path(__file__).parent
RAW = HERE / 'data/raw'
WORK = HERE / 'data/work'
WEB = HERE / 'data/web'
CRS = '+proj=tmerc +lat_0=-79.77 +lon_0=-83.1 +k=1 +x_0=0 +y_0=0 +datum=WGS84 +units=m'
NEAR = (-11000, -9000, 10000, 6000)  # the runway, the station and the hills around them
MID = (-45000, -45000, 45000, 45000)  # the glacier and the Heritage Range
FAR = (-160000, -120000, 140000, 200000)  # the horizon, up to the Vinson massif in the north


def local(lon, lat):
    from pyproj import Transformer

    return Transformer.from_crs(4326, CRS, always_xy=True).transform(lon, lat)


def lonlat(x, y):
    from pyproj import Transformer

    return Transformer.from_crs(CRS, 4326, always_xy=True).transform(x, y)


def read(url, box, r, bands=1, how='average', **k):
    """A window of an image on the internet or on the disk, on the local grid with cells of r metres. Reads the small copies inside the file when they are enough."""
    import rasterio
    from rasterio.enums import Resampling
    from rasterio.transform import from_origin
    from rasterio.vrt import WarpedVRT

    w, h = round((box[2] - box[0]) / r), round((box[3] - box[1]) / r)
    with rasterio.open(url) as d:
        few = [i for i, f in enumerate(d.overviews(1)) if f * d.res[0] <= r * 1.01]
    with (
        rasterio.open(url, **(dict(overview_level=few[-1]) if few else {})) as d,
        WarpedVRT(
            d, crs=CRS, transform=from_origin(box[0], box[3], r, r), width=w, height=h, resampling=Resampling[how], **k
        ) as v,
    ):
        return v.read(bands)
