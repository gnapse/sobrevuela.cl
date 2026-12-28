# Valparaíso and Viña del Mar from the sky

One flight over the whole bay: from Laguna Verde to the river Aconcagua, and inland to the edge of Quilpué and Placilla. 230,000 buildings on 24 by 23 km.

- `PORT=5181 pnpm run view`: open http://localhost:5181/valparaiso/. Add `?movil` for the phone scene.

## Scripts

| File                       | What it does                                                                             |
| -------------------------- | ---------------------------------------------------------------------------------------- |
| `cells.py`, `fetch.py`     | Outlines and streets of Overture Maps, heights of Google Open Buildings 2.5D, Sentinel-2 |
| `cbers.py`, `reg.py`       | The image of 2 m of 17 November 2025, and where it falls against Sentinel-2              |
| `oam.py`                   | Two drone images, for the colour of about 1,500 roofs                                    |
| `far.py`                   | The horizon                                                                              |
| `terrain.py`               | Heights: Copernicus of 30 m without the buildings, with streets level from side to side  |
| `tracks.py`                | The cut of each funicular, and level ground for the stadiums and the Quinta Vergara       |
| `ground.py`                | Ground colour, and the same without houses                                               |
| `roads.py`                 | Distance to the nearest street                                                           |
| `roofs.py`, `buildings.py` | Outline, height, kind of roof and colours of each building                               |
| `fire.py`                  | The ground burnt in February 2024, and the houses that are gone                          |
| `heroes.py`                | Known buildings with their own height, walls or shape, and terraced buildings            |
| `trees.py`, `rocks.py`     | Trees and bushes, and the rocks of the shore                                             |
| `export.py`, `pack.py`     | Write `data/web/`. `../portada/unpackraw.js` reads it                                                  |

Order: `cells`, `fetch`, `cbers 2025 1 2 3 4 0`, `oam`, `far`, `terrain`, `tracks`, `reg 2025`, `ground sharp`, `ground bare`, `roads`, `fire`, `buildings`, `trees`, `export`, `rocks`. The file `index.json` with the sizes comes from `pack.manifest()`, so run `export.py extras` last. INPE is slow: the image of 2 m takes about a quarter of an hour. The rest takes seconds to a few minutes, on the processor. The heights in `data/raw/dem` are the same files as in `santiago/data/dem`.

`pieces.js` and `heroes.py` have what is modelled by hand from photos: 17 funiculars, port cranes, containers, piers, plaza Sotomayor with the navy headquarters and its monument, the Congress, the Turri clock, the Lutheran church, the Palacio Baburizza, the stadiums of Playa Ancha and Sausalito, the Quinta Vergara, the Castillo Wulff, the casino, the Reloj de Flores, the flower gull of Reñaca and the terraced buildings of Reñaca and Concón. They have the right place, size and general shape, not the detail. Several funiculars are closed today. The flower clock always shows ten past ten.

The names on the map are in `places.mjs`, with positions from OpenStreetMap. Dark ones are places of the menu and can be clicked, light ones are buildings, squares and beaches, and green ones are areas.

## What is real and what is made up

- Real: outlines, position, streets, terrain (30 m), ground, and the colour of 97 % of the roofs, measured in the images.
- Heights: 451 from OpenStreetMap, 7,596 from its number of floors, 206,388 from Google (June 2023) and 14,589 with none. Checked against tagged buildings left out: 2.5 m of error on average, 8.9 m in towers over 30 m.
- Made up: the colour of the walls, except the buildings of `heroes.py`. The proportions of the colours come from photos. Also windows, balconies, stilts and the shape of the roofs.
- Trees: 6,696 from OpenStreetMap. The others, about 535,000, stand where the images are green.
- Rocks: the rocky shore is where the map has no beach, pier or port. Each rock is made up.
- Port: the cranes are roughly where the image of November 2025 shows them. The containers are made up.
- Lower stations of the funiculars Concepción, El Peral and Reina Victoria: from the rise in Wikipedia, because the terrain is too soft there.

## How close the camera goes

150 m from any house (`GAP` in `main.js`, `clear` in `scene.js`): from nearer the houses look like repeated boxes. Over the sea it can fly low. A few places of the menu go closer, with `near` in `places.mjs`, and the distance grows back as somebody moves away.

## The fire of February 2024

The heights are from June 2023, and the outlines of Google and Microsoft have no date. `fire.py` finds the burnt ground with Sentinel-2 of 18 January and 12 February 2024. In the streets that got much darker (5,643 buildings) it takes out the 1,531 whose outline shows the same bare earth inside and around in the image of November 2025. There every standing roof is new and bright, so this works well enough. In the other streets old roofs look like earth too, so nothing is taken out. Houses built after 2023 on other plots are missing.

## Graphics memory

About 1.2 GB on a computer, most of it the shadow map, and 0.25 GB on a phone, measured with `?movil` on a computer. The phone scene has images of half size, half the points of the ground, one tree in three, no buildings under 45 m² and a smaller shadow map. Downloads: 17 MB and 12 MB.

The recorded flight for phones without 3D comes from `sh portada/movil.sh valparaiso`, and the panel of the home page from `portada/valparaiso.mjs`.

## Sources for the place cards

[Chile Travel](https://chile.travel/atractivos/quinta-vergara/) describes the festival and the museum in the Quinta Vergara. The [municipal walking tour](https://visitavina.munivina.cl/tour-parque-quinta-vergara/) also covers the Vergara family and the park.
