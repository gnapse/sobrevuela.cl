# Torres del Paine from the sky

**Prototype of the massif (stage 1).** Missing: names on the map, trails, more places, the shared camera controls, the entries from the home page and from Chile, and one script that downloads all the raw data.

- `pnpm run view`: open http://localhost:5180/torres-del-paine/. Add `?movil` for the phone scene.

## Why the terrain is not just a height model

No open model finer than 30 m covers the park. The open ones (Copernicus, ALOS, NASADEM) have holes on the highest walls, filled with a smooth surface: Paine Grande came out 500 m too low. So the massif (15 × 13 km, 6 m grid) joins four things:

| File | What it does |
|---|---|
| `shadows.py` | Finds where the open models agree, and a ceiling for the rest: a point in the sun cannot be higher than the light that passes over it. 52 dates of Sentinel-2 |
| `photos/` | Measures heights in photos taken from the International Space Station. `pose2.py` places each photo, `ba2.py` solves them together, `run2.py` matches them, `merge.py` writes the grid. Needs its own environment with OpenCV, PyTorch and `romatch` |
| `solids.py` | The three Torres and the three Cuernos, by hand: outlines read in those photos, heights from photos taken on the ground |
| `grande.py` | Paine Grande, by hand: edges from the satellite image, heights from `photos/ground.py` (four photos from the ground solved together) and from the shadow ceiling |
| `relief.py` | Joins all of it, and the 10 m grid around |
| `stack.py`, `paint.py` | Ground colour from 12 summer dates of Sentinel-2, without shadows. Granite and dark rock on the modelled walls |
| `far.py` | The horizon |
| `export.py`, `pack.py` | Write `data/web/`. `unpack.js` reads it |

Order: `shadows_get`, `shadows`, `far`, `stack`, then `paint` (masks), `relief`, `paint`, `export`. The menu pictures come from `tools/thumbs.mjs`.

## Heights

These are measurements of this project, with an error of 50 m or more. They are not official, and they do not match the figures in OpenStreetMap or those that are often repeated. Check before showing any height on the page.

| Peak | In the scene | How |
|---|---|---|
| Torre Central | 2590 m | Photo from Laguna Azul, space photos |
| Torre Sur | 2570 m | The same |
| Torre Norte | 2412 m | The same |
| Cuerno Principal | 2235 m | Photo from lake Pehoé, space photos |
| Paine Grande | 2850 m | Shadows; the ground photos give 2800 ± 70 m |
| Bariloche (Paine Grande) | 2458 m | Ground photos |

The three Torres are named one tower too far south in OpenStreetMap (December 2026).

## What is real and what is not

- **Real:** the ground colour, the lakes and their colour, the terrain outside the holes, the position and outline of the Torres and Cuernos.
- **Measured with less certainty:** a quarter of the massif comes from the space photos.
- **Modelled by hand:** the Torres, the Cuernos, Paine Grande.
- **Guessed:** another quarter of the massif, where no source agrees. Mainly the north and west faces of Paine Grande, and the gullies under the Cuernos.
- **Invented:** the fine texture of the rock, the ice on the summit of Paine Grande, waves, clouds.

See [CREDITS.md](CREDITS.md) for sources and licences.
