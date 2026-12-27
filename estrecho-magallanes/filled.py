"""How much of the land of Copernicus was filled from older and coarser models, by zone. Prints a table."""

from heights import *

Z = dict(
    froward=(-20000, -80000, 40000, -40000),
    sarmiento=(25000, -130000, 62000, -100000),
    dawson=(45000, -100000, 90000, -30000),
    darwin_norte=(75000, -152000, 150000, -110000),
    santa_ines=(-100000, -75000, -45000, -20000),
    gran_campo_nevado=(-135000, 40000, -85000, 90000),
    boca_pacifico=(-225000, 20000, -140000, 90000),
    punta_arenas=(15000, 0, 60000, 60000),
    oriente=(90000, 60000, 215000, 130000),
)
for k, b in Z.items():
    z, f, w = (dem(n, *b, 60) for n in ('cop', 'flm', 'wbm'))
    l = (w == 0) & (z > 0)
    if not l.any():
        print(k, 'not downloaded yet')
        continue
    hi = l & (z > np.percentile(z[l], 95))
    v, n = np.unique(f[l], return_counts=True)
    print(
        f'{k:18s} filled {np.isin(f[l], (3, 4, 5, 6, 7, 8)).mean():6.1%}  top 5% {np.isin(f[hi], (3, 4, 5, 6, 7, 8)).mean():6.1%}  highest {z.max():6.0f} m  median {np.median(z[l]):5.0f} m',
        dict(zip(v.astype(int).tolist(), (n / n.sum()).round(3).tolist())),
        flush=True,
    )
