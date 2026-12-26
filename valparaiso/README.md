# Valparaíso and Viña del Mar from the sky (prototype)

One flight over the whole bay, from Playa Ancha to Reñaca. It is a test, made to decide if the place is worth finishing. Nothing links to it, and it is not published.

- `PORT=5181 pnpm run view`: open http://localhost:5181/valparaiso/. Add `?movil` for the phone scene.

## Scripts

| File                       | What it does                                                                             |
| -------------------------- | ---------------------------------------------------------------------------------------- |
| `cells.py`, `fetch.py`     | Outlines and streets of Overture Maps, heights of Google Open Buildings 2.5D, Sentinel-2 |
| `cbers.py`, `reg.py`       | The image of 2 m of 17 November 2025, and where it falls against Sentinel-2              |
| `oam.py`                   | Two drone images, for the colour of about 1,500 roofs                                    |
| `far.py`                   | The horizon                                                                              |
| `terrain.py`               | Heights: Copernicus of 30 m without the buildings, with streets level from side to side  |
| `tracks.py`                | The cut of each funicular                                                                |
| `ground.py`                | Ground colour, and the same without houses                                               |
| `roads.py`                 | Distance to the nearest street                                                           |
| `roofs.py`, `buildings.py` | Outline, height, kind of roof and colours of each building                               |
| `trees.py`                 | Trees and bushes                                                                         |
| `export.py`, `pack.py`     | Write `data/web/`. `unpack.js` reads it                                                  |

Order: `cells`, `fetch`, `cbers 2025 1 2 3 4 0`, `oam`, `far`, `terrain`, `tracks`, `reg 2025`, `ground sharp`, `ground bare`, `roads`, `buildings`, `trees`, `export`. INPE is slow: the image of 2 m takes about a quarter of an hour. The rest takes seconds to a few minutes, on the processor. The heights in `data/raw/dem` are the same files as in `santiago/data/dem`.

`pieces.js` has what is modelled by hand: funiculars, port cranes, containers, piers, the clock of the Turri building and the tower of the Lutheran church.

## What is real and what is made up

- Real: outlines, position, streets, terrain (30 m), ground, and the colour of 97 % of the roofs, measured in the images.
- Heights: 422 from OpenStreetMap, 3,317 from its number of floors, 119,869 from Google (June 2023) and 6,986 with none. Checked against tagged buildings left out: 2.9 m of error on average, 9.6 m in towers over 30 m.
- Made up: the colour of the walls, except the navy headquarters and the Palacio Baburizza. The proportions of the colours come from photos. Also windows, balconies, stilts and the shape of the roofs.
- Trees: 5,070 from OpenStreetMap. The others stand where the images are green.
- Port: the cranes are roughly where the image of November 2025 shows them. The containers are made up.
- Lower stations of the funiculars Concepción, El Peral and Reina Victoria: from the rise in Wikipedia, because the terrain is too soft there.

## How close the camera goes

150 m from any house (`GAP` in `main.js`, `clear` in `scene.js`): from nearer the houses look like repeated boxes. Over the sea it can fly low. Two places of the menu go closer, with `near` in `places.mjs`, and the distance grows back as somebody moves away.

## Old data

The big fire was in February 2024. The heights are from June 2023, and the outlines of Google and Microsoft have no date. So in the burnt parts of Viña, at the east edge, there may be houses that no longer stand, and new ones are missing.
