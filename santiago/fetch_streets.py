"""Streets with their lanes, crossings and traffic lights from OpenStreetMap, in squares: data/osm/streets/<i>_<j>.json"""

import json, os, sys, time, urllib.parse as Q, urllib.request as U
from concurrent.futures import ThreadPoolExecutor
from pyproj import Transformer

C = (350602, 6301337)
X0, X1, Y0, Y1 = -13500, 10500, -14000, 6500
N, M = 6, 5
D = 'data/osm/streets/'
HOSTS = 'overpass-api.de', 'overpass.kumi.systems', 'overpass.private.coffee'


def get(a):
    i, j = a
    f = f'{D}{i}_{j}.json'
    if os.path.exists(f):
        return f, 'kept'
    T = Transformer.from_crs(32719, 4326, always_xy=True).transform
    w, h = (X1 - X0) / N, (Y1 - Y0) / M
    p = [T(C[0] + X0 + (i + a) * w, C[1] + Y0 + (j + b) * h) for a in (0, 1) for b in (0, 1)]
    b = '({:.5f},{:.5f},{:.5f},{:.5f})'.format(
        min(q[1] for q in p), min(q[0] for q in p), max(q[1] for q in p), max(q[0] for q in p)
    )
    q = f'[out:json][timeout:90];(way[highway][area!=yes]{b};node[highway~"^(traffic_signals|crossing|stop|give_way)$"]{b};);out body geom qt;'
    for k in range(6):  # the servers fail often
        try:
            r = U.Request(
                f'https://{HOSTS[(i + j + k) % 3]}/api/interpreter',
                data=Q.urlencode({'data': q}).encode(),
                headers={'User-Agent': 'map-data-check/1.0'},
            )
            with U.urlopen(r, timeout=100) as u:
                d = json.load(u)
            if 'remark' in d:
                raise OSError(d['remark'])
            with open(f, 'w') as o:
                json.dump(d, o)
            return f, len(d['elements'])
        except (OSError, ValueError) as e:
            err = str(e)[:80]
            time.sleep(4 + 4 * k)
    return f, 'FAILED ' + err


if __name__ == '__main__':
    os.makedirs(D, exist_ok=True)
    with ThreadPoolExecutor(3) as x:
        for r in x.map(get, [(i, j) for j in range(M) for i in range(N)]):
            print(*r, flush=True)
