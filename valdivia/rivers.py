"""Write the fixed river labels in rios.mjs. Each site lies on a straight reach
chosen from the OpenStreetMap centre lines. Check both ends against the same
shore distances as the scene so that a long name stays on the water."""

from shapes import HERE, WORK, CITY, MID, sample
import numpy as np

# Name, x and z of the centre, vector along the river, maximum viewing distance (m).
# The short reach at the market is for close views only.
SITES = (
    ('Río Valdivia', -151, -19, -27, 86, 2600),
    ('Río Valdivia', -1994, 3295, -128, 237, 24000),
    ('Río Valdivia', -8467, 5599, -266, 61, 22000),
    ('Río Calle-Calle', 828, -346, 198, 173, 14000),
    ('Río Calle-Calle', 3096, -841, 21, 268, 4200),
    ('Río Calle-Calle', 6592, -1626, 138, 232, 12000),
    ('Río Cau Cau', -441, -1399, 168, 87, 4000),
    ('Río Cruces', -2564, -890, 20, 269, 18000),
    ('Río Cruces', 4890, -10800, -106, 165, 20000),
    ('Río Tornagaleones', -7484, 11536, 101, 249, 18000),
    ('Río Tornagaleones', -2371, 13250, -18, 267, 9500),
    ('Río Angachilla', 4808, 8439, 260, -63, 11000),
    ('Río Futa', 4647, 15269, 255, 65, 6000),
    ('Río Cayumapu', 7453, -8650, 247, 98, 9000),
    ('Río Pichoy', 7698, -12447, 230, -80, 11000),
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
