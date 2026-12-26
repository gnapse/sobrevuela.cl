"""The horizon, 300 by 320 km: colour from clear days of Sentinel-2, without the light of the day as in stack.py."""

import json, os, sys, time, urllib.request, numpy as np
from concurrent.futures import ThreadPoolExecutor
from scipy import ndimage as nd
from fetch import *
from stack import light

STAC = 'https://earth-search.aws.element84.com/v1/search'
R = 100


def ask(p):
    """The clearest images over a point."""
    o, a = lonlat(*p)
    b = dict(
        collections=['sentinel-2-l2a'],
        intersects=dict(type='Point', coordinates=[float(o), float(a)]),
        datetime='2022-11-20T00:00:00Z/2026-12-20T00:00:00Z',
        query={
            'eo:cloud_cover': {'lt': 20},
            's2:nodata_pixel_percentage': {'lt': 50},
            'view:sun_elevation': {'gt': 14},
        },
        sortby=[dict(field='properties.eo:cloud_cover', direction='asc')],
        limit=60,
    )
    q = urllib.request.Request(STAC, json.dumps(b).encode(), {'Content-Type': 'application/json', **UA})
    out = []
    for f in json.load(urllib.request.urlopen(q, timeout=90))['features']:
        p, u = f['properties'], f['assets']['red']['href']
        if u.startswith('https'):
            out.append(
                dict(
                    id=f['id'],
                    cell=p['grid:code'],
                    day=p['datetime'][:10],
                    score=p['eo:cloud_cover'] * 4 + (p.get('s2:nodata_pixel_percentage') or 0),
                    sun=p['view:sun_elevation'],
                    az=p['view:sun_azimuth'],
                    url=u[: -len('B04.tif')],
                )
            )
    return out


def scenes(n=3):
    f = RAW / 'far_scenes.json'
    if not f.exists():
        x, y = np.linspace(FAR[0], FAR[2], 6), np.linspace(FAR[1], FAR[3], 6)
        with ThreadPoolExecutor(6) as e:
            A = [s for r in e.map(ask, [(i, j) for i in x for j in y]) for s in r]
        g = {}
        for s in sorted(A, key=lambda s: s['score']):
            d = g.setdefault(s['cell'], {})
            if len(d) < n:
                d.setdefault(s['day'], s)
        f.write_text(json.dumps([s for d in g.values() for s in d.values()]))
    return json.loads(f.read_text())


def main():
    z = np.load(RAW / 'far_z.npy')[4:-4, 4:-4]
    z = np.where(np.isnan(z), nd.generic_filter(np.nan_to_num(z), np.max, 5), z) if np.isnan(z).any() else z
    S = scenes()
    print(len(S), 'images of', len({s['cell'] for s in S}), 'cells', flush=True)

    def one(s):
        try:
            return [read(f'{s["url"]}{b}.tif', FAR, R, nodata=0).astype('f4') / 1e4 for b in ('B04', 'B03', 'B02')]
        except rasterio.errors.RasterioIOError as e:
            print('missing', s['id'], str(e)[:80])

    T, W = np.zeros((3, *z.shape), 'f4'), np.zeros(z.shape, 'f4')
    E = np.linspace(0, 2.6, 27)
    with ThreadPoolExecutor(8) as ex:
        for s, q in zip(S, ex.map(one, S)):
            if q is None:
                continue
            q = np.stack(q)
            on = nd.binary_erosion(q[2] > 0.01, iterations=2)
            if on.sum() < 5000:
                continue
            c, v = light(z, R, s['az'], s['sun'])
            e = c * v
            flat = on & (np.abs(c - 1) < 0.06) & (v > 0.99) & (q[0] > 0.7)
            if flat.sum() < 2000:
                continue
            base = np.median(q[:, flat], axis=1)
            k = np.clip((e / E[1]).astype(int), 0, 26)
            curve = [np.array([0.6, 0.78, 0.96])]
            for i in range(27):
                m = on & (k == i)
                curve.append(np.percentile(q[:, m], 80, axis=1) / base if m.sum() > 200 else curve[-1])
            curve = nd.gaussian_filter1d(np.array(curve[1:]), 0.7, axis=0)
            curve[10:] = np.maximum(curve[10:], 1.03)
            a = np.stack([b / np.interp(e, E + E[1] / 2, g) for b, g in zip(q, curve.T)])
            a *= (np.array([0.93, 0.945, 0.955]) / base)[:, None, None]
            # clouds are brighter than the snow in the near infrared only, so the days are joined with less weight for what differs from white or rock
            w = on * (0.05 + np.clip(e, 0, 1)) / (1 + s['score'] / 10)
            T += a * w
            W += w
    print('without colour', (W == 0).mean())
    c = np.where(W > 0, T / np.maximum(W, 1e-6), np.array([0.93, 0.945, 0.955])[:, None, None])
    np.save(WORK / 'far_c.npy', np.clip(c, 0.01, 1).astype('f4'))


if __name__ == '__main__':
    main()
