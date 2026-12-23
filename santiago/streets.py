"""Points where the name of a street can stand, for the map labels: data/web/streets.json. Run after fetch.py."""

import numpy as np, duckdb, json
from shapely import from_wkb
from pyproj import Transformer
from pack import WEB, manifest

C = (350602, 6301337)
T = Transformer.from_crs(4326, 32719, always_xy=True).transform
BOX = (-12500, 12000, -6500, 14000)
CENTRE = (-7600, -1300, 900, 4700)  # x and z, metres from Costanera Center
# Name in the map data: name on the page, if it is not the same with "Avenida" as "Av."
BIG = {
    "Avenida Libertador Bernardo O'Higgins": 'Alameda',
    'Avenida Providencia': 0,
    'Avenida Nueva Providencia': 0,
    'Avenida Apoquindo': 0,
    'Avenida Las Condes': 0,
    'Avenida Vitacura': 0,
    'Avenida Presidente Kennedy': 'Av. Kennedy',
    'Avenida Américo Vespucio': 0,
    'Avenida Américo Vespucio Norte': 'Av. Américo Vespucio',
    'Avenida Américo Vespucio Sur': 'Av. Américo Vespucio',
    'Avenida Vicuña Mackenna': 0,
    'Avenida Andrés Bello': 0,
    'Avenida Santa María': 0,
    'Autopista Costanera Norte': 'Costanera Norte',
    'Autopista Central': 0,
    'General Velásquez': 0,
    'Autopista Vespucio Norte': 'Vespucio Norte',
    'Autopista Vespucio Sur': 'Vespucio Sur',
    'Avenida Irarrázaval': 0,
    'Avenida Grecia': 0,
    'Avenida Francisco Bilbao': 0,
    'Avenida Manuel Antonio Matta': 'Av. Matta',
    'Avenida Independencia': 0,
    'Avenida Recoleta': 0,
    'Avenida Santa Rosa': 0,
    'Gran Avenida José Miguel Carrera': 'Gran Avenida',
    'Avenida Presidente Balmaceda': 0,
    'Avenida Los Pajaritos': 0,
    'Avenida Departamental': 0,
    'Avenida Tobalaba': 0,
    'Avenida La Florida': 0,
    'Avenida Vicuña Mackenna Oriente': 'Av. Vicuña Mackenna',
}
MID = [
    'Avenida Walker Martínez',
    'Rojas Magallanes',
    'Avenida Lo Ovalle',
    'Avenida Las Industrias',
    'Avenida Elías Fernández Albano',
    'Avenida El Parrón',
    'Avenida Punta Arenas',
    'Avenida Santa Raquel',
    'Froilán Roa',
    'Santa Amalia',
    'Avenida Goycolea',
    'Avenida Pedro de Valdivia',
    'Avenida Los Leones',
    'Avenida Cristóbal Colón',
    'Eliodoro Yáñez',
    'Avenida Salvador',
    'Avenida Manuel Montt',
    'Avenida Antonio Varas',
    'Avenida José Miguel Infante',
    'Avenida General Bustamante',
    'Avenida Condell',
    'Avenida Italia',
    'Avenida Santa Isabel',
    'Avenida Diez de Julio Huamachuco',
    'Avenida Portugal',
    'Avenida Macul',
    'Avenida José Pedro Alessandri',
    'Avenida Ossa',
    'Avenida Larraín',
    'Avenida Príncipe de Gales',
    'Avenida Quilín',
    'Avenida Rodrigo de Araya',
    'Dublé Almeyda',
    'Avenida Simón Bolívar',
    'Avenida José Arrieta',
    'Avenida Padre Hurtado',
    'Avenida Padre Hurtado Norte',
    'Avenida Padre Hurtado Central',
    'Avenida Padre Hurtado Sur',
    'Avenida Tomás Moro',
    'Avenida Manquehue Sur',
    'Avenida Manquehue Norte',
    'Avenida Manquehue',
    'Avenida Alonso de Córdova',
    'Avenida Nueva Costanera',
    'Avenida Presidente Riesco',
    'Isidora Goyenechea',
    'Avenida El Bosque Norte',
    'Avenida El Golf',
    'Avenida Bicentenario',
    'Los Militares',
    'Avenida Presidente Errázuriz',
    'Avenida Pocuro',
    'Avenida Ricardo Lyon',
    'Bellavista',
    'Avenida Perú',
    'Avenida El Salto',
    'Avenida Dorsal',
    'Avenida Domingo Santa María',
    'Avenida Fermín Vivaceta',
    'Avenida Mapocho',
    'San Pablo',
    'Matucana',
    'Avenida Portales',
    'Avenida Ecuador',
    'Avenida Brasil',
    'Avenida Ricardo Cumming',
    'Avenida Ejército Libertador',
    'Avenida Almirante Blanco Encalada',
    'Avenida Beaucheff',
    'Avenida Viel',
    'Avenida Club Hípico',
    'Avenida General Rondizzoni',
    'Avenida España',
    'Exposición',
    'Avenida Pedro Aguirre Cerda',
    'Avenida Alcalde Carlos Valdovinos',
    'Avenida Presidente Salvador Allende Gossens',
    'Avenida Las Industrias',
    'Avenida Carrascal',
    'San Diego',
    'Franklin',
    'Avenida General Velásquez',
    'Camino El Alba',
    'Carlos Antúnez',
    'Avenida Costanera Sur',
    'Costanera Sur San Josemaría Escrivá de Balaguer',
    'Avenida Las Rejas Sur',
    'Avenida 5 de Abril',
    'Avenida Isabel Riquelme',
    'Avenida Marathon',
    'Avenida José Joaquín Pérez',
    'Avenida La Florida',
    'Avenida Vicuña Mackenna Oriente',
    'Pío Nono',
    'José Victorino Lastarria',
]
SMALL = [
    'Agustinas',
    'Moneda',
    'Huérfanos',
    'Ahumada',
    'Estado',
    'Bandera',
    'Morandé',
    'Teatinos',
    'Amunátegui',
    'San Antonio',
    'Enrique Mac Iver',
    'República',
    'Miraflores',
    'Merced',
    'Monjitas',
    'Santo Domingo',
    'Compañía de Jesús',
    'Catedral',
    'Rosas',
    'San Martín',
    'Nataniel Cox',
    'Arturo Prat',
    'San Francisco',
    'Carmen',
    'Lira',
    'San Isidro',
    'Serrano',
    'Dieciocho',
    'Londres',
    'Libertad',
    'Constitución',
    'Dardignac',
    'Purísima',
    'Loreto',
    'Patronato',
    'Ismael Valdés Vergara',
    'José Miguel de la Barra',
    'Marín',
    'Maipú',
    'Chacabuco',
    'Avenida Manuel Rodríguez',
    'Avenida Cardenal José María Caro',
]
RANK = {**{n: 1 for n in BIG}, **{n: 2 for n in MID}, **{n: 3 for n in SMALL}}
SHOW = {
    'Avenida Ejército Libertador': 'Av. Ejército',
    'Avenida Diez de Julio Huamachuco': 'Diez de Julio',
    'Avenida Alcalde Carlos Valdovinos': 'Av. Carlos Valdovinos',
    'Avenida Presidente Salvador Allende Gossens': 'Av. Salvador Allende',
    'Avenida Almirante Blanco Encalada': 'Blanco Encalada',
    'Costanera Sur San Josemaría Escrivá de Balaguer': 'Costanera Sur',
    **{k: v for k, v in BIG.items() if v},
}
show = lambda n: SHOW.get(n) or n.replace('Avenida ', 'Av. ')
q = duckdb.connect()
q.execute('load spatial')
P = {}
for name, cls, fl, g in q.execute(
    "select name,class,flags,ST_AsWKB(geom) from 'data/overture/streets.parquet' where class not in('service','footway','steps','path','cycleway','track') order by id"
).fetchall():
    r = RANK.get(name)
    # Tunnels have no street to see
    if not r or fl and 'is_tunnel' in fl:
        continue
    g = from_wkb(bytes(g))
    c = np.column_stack(T(*np.asarray(g.coords)[:, :2].T)) - np.array(C)
    c[:, 1] *= -1
    b = CENTRE if r == 3 else BOX
    for a, e in zip(c[:-1], c[1:]):
        l = np.hypot(*(e - a))
        n = int(np.ceil(l / 15))
        for k in range(n):
            x, z = a + (e - a) * (k + 0.5) / n
            if b[0] < x < b[1] and b[2] < z < b[3]:
                P.setdefault((r, show(name)), []).append((x, z, np.arctan2(e[1] - a[1], e[0] - a[0]), l / n))
out = []
for (r, name), p in sorted(P.items()):
    p = np.array(p)
    left = np.ones(len(p), bool)
    A = []
    # One point about every 120 m, in the middle of the roadways. Not where the street bends or a branch leaves it
    for i in np.lexsort((p[:, 1], p[:, 0])):
        if not left[i]:
            continue
        m = np.hypot(p[:, 0] - p[i, 0], p[:, 1] - p[i, 1]) < 45
        w = p[m, 3]
        d = np.exp(2j * p[m, 2])
        s = (w * d).sum() / w.sum()
        x, z = np.average(p[m, :2], axis=0, weights=w)
        left &= np.hypot(p[:, 0] - x, p[:, 1] - z) > 120
        if abs(s) > 0.96 and w.sum() > 60:
            A += [int(round(x)), int(round(z)), int(round(np.degrees(np.angle(s) / 2)))]
    if A:
        out.append([name, r, A])
json.dump(out, open(WEB + 'streets.json', 'w'), ensure_ascii=False, separators=(',', ':'))
manifest()
import os

print(len(out), 'streets', sum(len(o[2]) // 3 for o in out), 'points', os.path.getsize(WEB + 'streets.json'), 'bytes')
print('not found:', [n for n in RANK if (RANK[n], show(n)) not in P])
