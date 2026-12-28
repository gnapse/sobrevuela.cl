"""Write the fixed river labels in rios.mjs. Each site lies on a straight reach
chosen from the OpenStreetMap centre lines. Check both ends against the same
shore distances as the scene so that a long name stays on the water."""

from shapes import HERE, WORK, CITY, MID, sample
import numpy as np

# Name, x and z of the centre, vector along the river, maximum viewing distance (m).
SITES = (
    ('Río Biobío', -8340, -1480, -100, -7, 30000),
    ('Río Biobío', -2500, 100, -50, -87, 22000),
    ('Río Biobío', -340, 4800, -3, -100, 26000),
    ('Río Biobío', 320, 9100, -3, -100, 24000),
    ('Río Andalién', 1180, -7420, 72, -69, 11000),
)


def main():
    city, mid = (np.load(WORK / f'sd_{k}.npy', mmap_mode='r') for k in ('city', 'mid'))
    rows = []
    for name, x, z, dx, dz, far in SITES:
        length = np.hypot(dx, dz)
        # Use the shorter side of the reach. Stop before the line nears either bank.
        d = np.arange(-1500, 1501, 5)
        X, Y = x + dx * d / length, -z - dz * d / length
        local = (X > CITY[0]) & (X < CITY[2]) & (Y > CITY[1]) & (Y < CITY[3])
        clear = -np.where(local, sample(city, CITY, 2.5, X, Y), sample(mid, MID, 10, X, Y))
        radius = clear[len(d) // 2]
        assert radius > 15, (name, x, z, radius)
        half = np.min(np.abs(d[clear < radius * 0.45]), initial=1505) - 5
        assert half >= 90, (name, x, z, half)
        rows.append(f"  ['{name}', {x}, {z}, {dx}, {dz}, {half}, {round(radius * 2)}, {far}],")
    (HERE / 'rios.mjs').write_text(
        '// Written by rivers.py: name, x, z, direction, half-length of the reach, width, range (m).\n'
        'export const RIVERS = [\n' + '\n'.join(rows) + '\n];\n'
    )


if __name__ == '__main__':
    main()
