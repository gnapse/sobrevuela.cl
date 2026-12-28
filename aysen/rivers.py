"""Look for a straight reach under each name, on the water of OpenStreetMap."""

from terrain import *

SITES = [
    ('Río Murta', -18531, -22674, 6200),
    ('Río Leones', -27887, 9310, 6800),
    ('Río Jeinemeni', 60049, -9444, 6800),
    ('Río Resbalín', -16430, -24062, 4800),
    ('Río Engaño', -19922, -22475, 5000),
]


def main():
    mask = np.load(WORK / 'w_mid.npy', mmap_mode='r')
    rows = []
    for name, x, z, far in SITES:
        i, j = (35000 + z) // 10, (40000 + x) // 10
        box = (MID[0] + (j - 110) * 10, MID[3] - (i + 110) * 10, MID[0] + (j + 110) * 10, MID[3] - (i - 110) * 10)
        sd = nd.distance_transform_edt(mask[i - 110 : i + 110, j - 110 : j + 110] > 0.5) * 10
        wet = lambda x, z: sample(sd, box, 10, x, -z)
        i, j = np.meshgrid(np.arange(-60, 61, 5), np.arange(-60, 61, 5))
        w = wet(x + i.ravel(), z + j.ravel())
        x, z, radius = x + int(i.ravel()[w.argmax()]), z + int(j.ravel()[w.argmax()]), float(w.max())
        d = np.arange(-900, 901, 5)
        best = (0, 0)
        for a in range(0, 180, 2):
            u, v = np.cos(np.radians(a)), np.sin(np.radians(a))
            clear = wet(x + u * d, z + v * d)
            best = max(best, (np.min(np.abs(d[clear < radius * 0.35]), initial=905) - 5, a))
        half, a = best
        print(name, x, z, 'half', half, 'width', round(radius * 2))
        if radius < 12 or half < 70:
            continue
        rows.append(
            f"  ['{name}', {x}, {z}, {np.cos(np.radians(a)):.3f}, {np.sin(np.radians(a)):.3f}, {half}, {round(radius * 2)}, {far}],"
        )
    (HERE / 'rios.mjs').write_text(
        '// Written by rivers.py: name, x, z, direction, half-length of the reach, width, range (m).\n'
        'export const RIVERS = [\n' + '\n'.join(rows) + '\n];\n'
    )


if __name__ == '__main__':
    main()
