"""The zones that broke in the great earthquakes (data/web/terremotos.json), from data of the USGS. Needs the finished tiles in data/web/, for the heights.
python chile/terremotos.py   downloads into data/raw/terremotos/ the first time. The names and facts of the cards are in terremotos.mjs"""

import json, urllib.request
import numpy as np
import shapely
from rasterio import features
from rasterio.transform import from_origin
from scipy.interpolate import griddata
from scipy.ndimage import gaussian_filter
from shapely.geometry import Polygon, shape
from lineas import RAW, WEB, km, pack

D = RAW / 'terremotos'
# Measured: the model of the slip on the fault that the USGS made from modern records. The zone is where the fault moved at least LEAST metres, with the gaps narrower than JOIN degrees closed and without the parts narrower than THIN degrees
LEAST, JOIN, THIN = 1, 0.3, 0.26
MEASURED = {
    'maule2010': 'official20100227063411530_30',
    'iquique2014': 'usc000nzvd',
    'illapel2015': 'us20003k7a',
}
# Estimated: limits in latitude from the literature, see "Earthquakes" in README.md: the part that studies agree on (south, north), and the longest zone proposed (south, north)
# Then how deep the zone reaches on the contact between the plates, in km: from, to. That contact is Slab2, so its shape is known, but not which part of it broke. 0 is the trench
ESTIMATED = {
    'valparaiso1730': (-36.0, -30.6, -37.0, -29.8, 0, 45),
    'iquique1877': (-22.5, -20.5, -23.5, -19.0, 12, 48),
    'valparaiso1906': (-34.7, -32.9, -35.4, -32.1, 18, 48),
    'vallenar1922': (-30.0, -28.0, -30.05, -26.0, 0, 45),
    'valdivia1960': (-45.7, -38.0, -46.2, -37.2, 0, 42),
    'algarrobo1985': (-34.4, -32.6, -34.6, -32.4, 12, 48),
}
# A bar at sea shows the length of each zone. Bars in the same lane do not overlap. The first lane is OFF km west of the trench, the others GAP km further
LANES = {
    'iquique2014': 0,
    'illapel2015': 0,
    'maule2010': 0,
    'iquique1877': 1,
    'vallenar1922': 1,
    'algarrobo1985': 1,
    'valdivia1960': 1,
    'valparaiso1906': 2,
    'valparaiso1730': 3,
}
OFF, GAP, TICK = 32, 42, 11


def get(url):
    return urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'map-script/1.0'}), timeout=60)


def saved(name, url):
    """url: a function that finds the address, called only if the file is not there yet"""
    f = D / name
    if not f.exists():
        D.mkdir(parents=True, exist_ok=True)
        f.write_bytes(get(url()).read())
    return f


def slip(id):
    def url():
        d = json.load(get(f'https://earthquake.usgs.gov/fdsnws/event/1/query?format=geojson&eventid={id}'))
        return d['properties']['products']['finite-fault'][0]['contents']['FFM.geojson']['url']

    q = json.loads(saved(f'{id}.geojson', url).read_text())['features']
    s = np.array([f['properties']['slip'] for f in q])
    # The model is a grid of rectangles: a smooth surface through their middles
    c = np.array([np.mean([p[:2] for p in f['geometry']['coordinates'][0][:-1]], 0) for f in q])
    h, (w, _), (_, n) = 0.02, c.min(0) - 1, c.max(0) + 1
    x, y = np.meshgrid(np.arange(w, c[:, 0].max() + 1, h), np.arange(n, c[:, 1].min() - 1, -h))
    v = gaussian_filter(np.nan_to_num(griddata(c, s, (x, y))), 3)
    zones = features.shapes((v >= LEAST).astype('u1'), transform=from_origin(w - h / 2, n + h / 2, h, h))
    a = [shape(g) for g, k in zones if k]
    a = shapely.union_all(a).buffer(JOIN / 2).buffer(-(JOIN + THIN) / 2).buffer(THIN / 2)
    a = max(getattr(a, 'geoms', [a]), key=lambda p: p.area)
    return Polygon(a.exterior).simplify(0.012).buffer(0.12).buffer(-0.24).buffer(0.12).simplify(0.001)


def slab():
    """The trench and the depth of the contact between the plates, by latitude: a function that gives the longitude at a latitude and a depth in km"""

    def url():
        d = json.load(get('https://www.sciencebase.gov/catalog/item/5aa41473e4b0b1c392eaaf2d?format=json'))
        return next(f['url'] for f in d['files'] if f['name'] == 'sam_slab2_dep_02.23.18.xyz')

    a = np.genfromtxt(saved('slab2.xyz', url), delimiter=',')
    a = a[np.isfinite(a[:, 2]) & (a[:, 1] > -47) & (a[:, 1] < -17)]
    rows = {}
    for lat in np.unique(a[:, 1]):
        r = a[a[:, 1] == lat]
        r = r[np.argsort(r[:, 0])]
        lon, z = r[:, 0] - 360 * (r[:, 0] > 180), np.maximum.accumulate(-r[:, 2])
        rows[lat] = [lon[0], *(np.interp(k, z, lon) for k in range(8, 61))]
    lats = np.array(list(rows))
    T = np.array(list(rows.values()))
    # The model has no deep part south of 44.5° S: there the contact keeps the width that it has at that point
    i = np.searchsorted(lats, -44.5)
    T[:i] = T[:i, :1] + T[i] - T[i, 0]
    # Without the small steps of the grid
    k = np.hanning(17)
    T = np.apply_along_axis(lambda c: np.convolve(np.pad(c, 8, 'edge'), k / k.sum(), 'valid'), 0, T)
    return lambda lat, z: np.interp(lat, lats, T[:, 0 if z < 8 else round(z) - 7])


def ends(a, at):
    """The south and north end of the bar of a zone, as latitudes: as long as the zone is in the direction of the trench, and with the same middle"""
    y = np.linspace(a.bounds[1] - 1, a.bounds[3] + 1, 1000)
    mid = (a.bounds[1] + a.bounds[3]) / 2
    k = [np.cos(np.radians(mid)), 1]
    u = np.subtract(*(np.array([at(q, 0), q]) * k for q in (a.bounds[3], a.bounds[1])))
    p = np.array(a.exterior.coords) * k @ u
    s, n = np.interp([p.min(), p.max()], np.column_stack([at(y, 0), y]) * k @ u, y)
    return float(mid - (n - s) / 2), float(mid + (n - s) / 2)


def flat(P):
    """As pack() in lineas.py, for lines on the sea"""
    q = np.round(np.column_stack([np.asarray(P) * 1e4, np.zeros(len(P))])).astype(int)
    return np.diff(q, axis=0, prepend=np.zeros((1, 3), int)).ravel().tolist()


if __name__ == '__main__':
    at = slab()
    run = lambda s, n, step=0.04: np.linspace(s, n, max(2, round((n - s) / step)))
    out = []
    for id, lane in LANES.items():
        if id in MEASURED:
            a = slip(MEASURED[id])
            core = most = ends(a, at)
            ring = list(a.exterior.coords)
        else:
            s, n, s1, n1, top, low = ESTIMATED[id]
            core, most = (s, n), (s1, n1)
            y = run(s1, n1)
            ring = [*zip(at(y, top), y), *zip(at(y, low)[::-1], y[::-1])]
            a = Polygon(ring).simplify(0.004)
            assert a.is_valid, id
            ring = list(a.exterior.coords)
        east = lambda y, d: at(y, 0) - d / 111.2 / np.cos(np.radians(y))
        w = OFF + GAP * lane
        bar = lambda s, n: np.column_stack([east(y := run(s, n), w), y])
        tick = lambda y: [(float(east(y, w + TICK)), y), (float(east(y, w - TICK)), y)]
        o = dict(
            id=id,
            ring=np.round(ring, 3).tolist(),
            core=np.round(core, 3).tolist(),
            most=np.round(most, 3).tolist(),
            bar=[flat(bar(*core)), flat(tick(core[0])), flat(tick(core[1]))],
        )
        if id in MEASURED:
            o['edge'] = pack(ring)
        else:
            o['more'] = [flat(bar(*q)) for q in ((most[0], core[0]), (core[1], most[1])) if q[1] - q[0] > 0.1]
        y = run(*core)
        z = lambda y: float(km(c := np.column_stack([at(y, 0), y])[:-1], np.column_stack([at(y, 0), y])[1:]).sum())
        print(id, len(ring), 'points, length', round(z(y)), 'to', round(z(run(*most))), 'km', np.round(a.bounds, 2))
        out.append(o)
    f = WEB / 'terremotos.json'
    f.write_text(json.dumps(out, separators=(',', ':')))
    print(f.stat().st_size, 'bytes')
