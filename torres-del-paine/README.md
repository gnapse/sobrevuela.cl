# Torres del Paine from the sky

The massif, its lakes and the Grey glacier, with a horizon of 120 km. Names with heights, twelve views in the menu, and the W and O circuits with their camps in the «Vista» menu. The camera, buttons, menu and cards are shared with the other flyovers (`portada/`).

- `pnpm run view`: open http://localhost:5180/torres-del-paine/. Add `?movil` for the phone scene.

## Why the terrain is not just a height model

No open model finer than 30 m covers the park. The open ones (Copernicus, ALOS, NASADEM) have holes on the highest walls, filled with a smooth surface: Paine Grande came out 500 m too low. So the massif (15 × 13 km, 6 m grid) joins four things:

| File | What it does |
|---|---|
| `shadows.py` | Finds where the open models agree, and a ceiling for the rest: a point in the sun cannot be higher than the light that passes over it. 52 dates of Sentinel-2 |
| `photos/` | Measures heights in photos taken from the International Space Station. `pose2.py` places each photo, `ba2.py` solves them together, `run2.py` matches them, `merge.py` writes the grid. Needs its own environment with OpenCV, PyTorch and `romatch` |
| `solids.py` | The three Torres and the three Cuernos, by hand: outlines read in those photos, heights from photos taken on the ground |
| `grande.py` | Paine Grande, by hand: edges from the satellite image, heights from `photos/ground.py` (four photos from the ground solved together) and from the shadow ceiling |
| `relief.py` | Joins all of it, and the 10 m grid around. Where Copernicus is wrong it takes the median of the three models. It also makes the front of the Grey glacier and smooths the slopes under the Cuernos |
| `outlines.py` | Lakes and glaciers from OpenStreetMap, and the water where the Grey glacier has gone since the heights were measured |
| `stack.py`, `paint.py` | Ground colour from 12 summer dates of Sentinel-2, without shadows. Granite and dark rock on the modelled walls |
| `far.py` | The horizon |
| `trails.py` | The W and the O from OpenStreetMap, to `data/web/senderos.json`. `senderos.js` draws them, `senderos.mjs` has the texts |
| `export.py`, `pack.py` | Write `data/web/`. `../portada/unpack.js` reads it |

Order: `fetch` (raw data), `shadows_get`, `shadows`, `far`, `stack`, then `paint` (masks), `relief`, `paint`, `export`, `trails`. `shadows_get`, `stack` and `far` download the satellite images themselves. The whole raw folder takes about 6 GB. Between `shadows` and `relief`, `photos/` needs its own steps, see the table. The menu pictures come from `tools/thumbs.mjs`.

## Heights

The page shows the figure that most sources repeat, and none where they disagree too much (Fortaleza, Escudo, Catedral, Máscara, Hoja, Espada). The scene has its own measurements, with an error of 50 m or more, so the relief does not match the labels:

| Peak | On the label | In the scene | How it was measured |
|---|---|---|---|
| Paine Grande | 2884 m | 2850 m | Shadows; the ground photos give 2800 ± 70 m. The label is the GPS height of 2011. The page of CONAF still says 3050 m |
| Torre Sur | 2500 m | 2570 m | Photo from Laguna Azul, space photos |
| Torre Central | 2460 m | 2590 m | The same. Here the Central is the highest; the usual figures say the Sur |
| Torre Norte | 2260 m | 2412 m | The same |
| Cuerno Principal | 2110 m | 2235 m | Photo from lake Pehoé, space photos |
| Punta Bariloche | none | 2458 m | Ground photos |

The three Torres are named one tower too far south in OpenStreetMap (December 2026).

## Trails

The lines are the route relations of OpenStreetMap: the W has 48.9 km without the parts walked twice, the O 93.0 km. The distances and times in the cards are those of CONAF, whose stages of the O add up to 92.9 km. With the way back from the viewpoints the W is about 70 km. There is nothing in the page about prices, bookings or closed trails.

## What is real and what is not

- **Real:** the ground colour, the lakes and their outline, the trails, the terrain outside the holes, the position and outline of the Torres and Cuernos.
- **Adjusted:** the colour of each lake is the average around each point of the satellite image, so waves and glitter go away. Shade has some colour added. The Grey glacier ends where the satellite image shows it, with a front about 30 m high.
- **Measured with less certainty:** a quarter of the massif comes from the space photos.
- **Modelled by hand:** the Torres, the Cuernos, Paine Grande.
- **Guessed:** another quarter of the massif, where no source agrees. Mainly the north and west faces of Paine Grande, and the gullies under the Cuernos.
- **Invented:** the fine texture of the rock, the ice on the summit of Paine Grande, the crevasses (their place and direction follow the flow, but each one is drawn), the dark streaks on the wall over lago Torres, waves, clouds.

Known defects: small teeth on the steep east shore of lago Grey, because of the 30 m models, and vertical streaks of snow on the cliffs of Cerro Blanco Sur.

See [CREDITS.md](CREDITS.md) for sources and licences.

## Sources for the place cards

The account from [Las Torres](https://blog.lastorres.com/es/montanas-de-torres-del-paine-conoce-los-senderos-picos-e-historias-de-este-iconico-escenario-de-la-patagonia-chilena) identifies the granite of the Torres and the two rocks of the Cuernos. [Chile Travel](https://chile.travel/blog/5-imperdibles-de-torres-del-paine-mas-alla-del-sendero-base/) describes the colour change at the tips of the Cuernos. The cards leave out summit heights where sources differ.

## Border with Argentina

From the repository root, run `python tools/borders.py torres-del-paine` after exporting the terrain. It uses the shared OpenStreetMap ways in `chile/data/raw/frontera.json` from `chile/lineas.py`. The line follows the terrain and has its own switch in Vista.

Only the eastern stretch (50.8–51.85° S, 72.6–71.95° W) is shown. The script checks it against the [Argentine IGN](https://www.ign.gob.ar/NuestrasActividades/InformacionGeoespacial/ServiciosOGC) international boundary, Tramo 07, in both directions. It stops if the separation reaches half the 400 m terrain step. Delete `data/raw/ign-east.geojson` to refresh the reference. Do not extend the line into the Southern Ice Field. See [the 1998 agreement, section B](https://www.argentina.gob.ar/normativa/nacional/ley-25110-58471/texto).

## Local ground maps

The opening flight keeps the ice, rock and water masks. Only the colour of the massif waits until the camera is within 25 km of its grid or a nearby stop is selected. Direct links start with the full map.

Use `?etapas=0` to load all maps at startup. Run `node tools/cercania.mjs torres-del-paine` from the repository root to check the menu, direct links, interrupted trips and retry.
