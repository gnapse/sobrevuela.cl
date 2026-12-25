"""The two trails of the park, from OpenStreetMap: the W and the O. Writes data/web/senderos.json: for each one, lines of [x, z, x, z, …] in metres, each point as the difference from the one before."""

import json
import numpy as np
from grid import RAW, WEB, utm
from outlines import join

ROUTES = {'w': 2203617, 'o': 7705906}
TOL = 3.0  # metres that a line may move when points are left out


def thin(p):
    """Leaves out the points that a straight line passes within TOL of."""
    if len(p) < 3:
        return p
    a, b = p[0], p[-1]
    d = b - a
    n = np.hypot(*d)
    q = p[1:-1] - a
    e = np.abs(d[0] * q[:, 1] - d[1] * q[:, 0]) / n if n > 1 else np.hypot(*q.T)
    i = int(e.argmax())
    if e[i] < TOL:
        return np.array([a, b])
    return np.vstack([thin(p[: i + 2])[:-1], thin(p[i + 1 :])])


def main():
    E = json.loads((RAW / 'trails.json').read_text())['elements']
    N = {e['id']: (e['lon'], e['lat']) for e in E if e['type'] == 'node'}
    W = {e['id']: e['nodes'] for e in E if e['type'] == 'way'}
    out = {}
    for k, i in ROUTES.items():
        rel = next(e for e in E if e['type'] == 'relation' and e['id'] == i)
        ids = dict.fromkeys(m['ref'] for m in rel['members'] if m['type'] == 'way' and m['role'] != 'excursion')
        lines, km, n = [], 0, 0
        for c in join([W[j] for j in ids]):
            p = np.column_stack(utm(*np.array([N[j] for j in c]).T))
            km += np.hypot(*np.diff(p, axis=0).T).sum() / 1000
            q = np.round(thin(p) * [1, -1]).astype(int)
            n += len(q)
            lines.append(np.diff(q, axis=0, prepend=[[0, 0]]).ravel().tolist())
        out[k] = lines
        print(k, len(lines), 'lines', n, 'points', round(km, 1), 'km without the ways walked twice')
    f = WEB / 'senderos.json'
    f.write_text(json.dumps(out, separators=(',', ':')))
    print(f.stat().st_size, 'bytes')


main()
