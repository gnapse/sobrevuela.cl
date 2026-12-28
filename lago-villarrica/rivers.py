"""Write the fixed river labels in rios.mjs. Each site lies on a reach of the OpenStreetMap water. The script moves it to the middle of the river and turns the name along the longest straight line that stays on the water."""

from shapes import HERE, WORK, MID, sample
import numpy as np

# Name, x and z of the centre, maximum viewing distance (m)
SITES = (
    ('Río Toltén', -26587, -18837, 6000),
    ('Río Toltén', -25261, -17324, 3500),
    ('Río Pucón', 641, -17712, 6000),
    ('Río Pucón', 6471, -15491, 4000),
    ('Río Pucón', 8123, -14421, 4000),
    ('Río Liucura', 13062, -17274, 3500),
    ('Río Carrileufú', 7724, -19005, 4000),
    ('Río Llancahue', -7945, 17885, 4000),
    ('Río Huanehue', -24724, 18801, 4000),
)


def main():
    sd = np.load(WORK / 'sd_mid.npy', mmap_mode='r')
    wet = lambda x, z: -sample(sd, MID, 10, np.asarray(x, 'f8'), -np.asarray(z, 'f8'))
    rows = []
    for name, x, z, far in SITES:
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
