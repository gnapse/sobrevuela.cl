"""The names of the rivers lie on the water, along the river, like the names of the streets of Santiago. This writes rios.mjs: points every 90 m along the middle of the water, and how wide it is there.

The lines are from the map (OpenStreetMap); they run near one bank in places, so each point moves to the middle."""

from shapes import *

# name on the map, name on the page, how far away it shows (m)
R = (
    ('Río Valdivia', 'Río Valdivia', 30000),
    ('Río Calle Calle', 'Río Calle-Calle', 26000),
    ('Río Cau Cau', 'Río Cau Cau', 12000),
    ('Río Cruces', 'Río Cruces', 30000),
    ('Río Tornagaleones', 'Río Tornagaleones', 24000),
    ('Río Angachilla', 'Río Angachilla', 14000),
    ('Río Futa', 'Río Futa', 14000),
    ('Río Cayumapu', 'Río Cayumapu', 16000),
    ('Río Pichoy', 'Río Pichoy', 16000),
)
STEP = 90
LEVELS = (('city', CITY, 2.5), ('bay', BAY, 2.5), ('mid', MID, 10))


def main():
    from terrain import BOX, STEP as RES

    Z = {k: (np.load(WORK / f'sd_{k}.npy'), b, r) for k, b, r in LEVELS}
    r, g = read(f"select name,ST_AsWKB(geom) from {tab('water')} where name is not null and ST_Dimension(geom)=1")

    def shore(x, y):
        """Metres from the bank, positive on the water."""
        for a, b, s in Z.values():
            if b[0] + 40 < x < b[2] - 40 and b[1] + 40 < y < b[3] - 40:
                return -float(sample(a, b, s, np.array([y * 0 + x]), np.array([y]))[0])
        return -1.0

    out = []
    for key, name, far in R:
        L = shapely.line_merge(shapely.union_all([q for (n,), q in zip(r, g) if n == key]))
        for l in getattr(L, 'geoms', [L]):
            if l.length < 1200:
                continue
            n = int(l.length // STEP)
            P = np.array([l.interpolate(i * STEP).coords[0] for i in range(n + 1)])
            t = np.gradient(P, axis=0)
            t = nd.gaussian_filter1d(t, 2, axis=0)
            t /= np.hypot(*t.T)[:, None] + 1e-9
            N = np.column_stack([-t[:, 1], t[:, 0]])
            o, w = np.zeros(len(P)), np.zeros(len(P))
            for i, (p, m) in enumerate(zip(P, N)):
                # across the river, both ways, as far as the banks
                ends = []
                for s in (1, -1):
                    d = 0
                    while d < 900 and shore(*(p + m * s * d)) > 0:
                        d += 6
                    ends.append(d)
                w[i] = sum(ends)
                o[i] = (ends[0] - ends[1]) / 2
            ok = (w > 24) & (w < 1700)
            o = nd.gaussian_filter1d(nd.median_filter(np.where(ok, o, 0), 9), 3)
            w = nd.minimum_filter1d(nd.median_filter(w, 5), 5)
            Q = P + N * o[:, None]
            Q = nd.gaussian_filter1d(Q, 2.5, axis=0)
            run = []
            for q, a, b in zip(Q, w, ok):
                if b:
                    run.append((round(q[0]), round(-q[1]), round(a)))
                elif len(run) > 8:
                    out.append((name, far, run))
                    run = []
                else:
                    run = []
            if len(run) > 8:
                out.append((name, far, run))
    for n, f, p in out:
        print(n, len(p), p[0], p[-1], 'width', int(np.median([q[2] for q in p])))
    s = '// Written by rivers.py: the middle of the rivers, for their names. runs: x, z and width of the water, every 90 m\n'
    s += 'export const RIVERS = [\n'
    for key in dict.fromkeys((n, f) for n, f, _ in out):
        runs = [[int(v) for q in p for v in q] for n, f, p in out if (n, f) == key]
        s += f"  {{ name: '{key[0]}', far: {key[1]}, runs: {json.dumps(runs, separators=(',', ':'))} }},\n"
    (HERE / 'rios.mjs').write_text(s + '];\n')


if __name__ == '__main__':
    main()
