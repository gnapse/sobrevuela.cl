# Castro, a sample

A sample to decide on a flyover of central Chiloé: the church of San Francisco and the palafitos of Gamboa, seen from close by. It has no menus, no phone version and no link from the home page. **It is not meant to be published as it is.** `tools/build.mjs` takes every folder with an `index.html`, so it would go into a build.

`PORT=5193 pnpm run view`, then http://localhost:5193/chiloe/. The buttons and the keys 1 to 6 go to the views. `?v=medio` opens one (`places.mjs`).

## What is real and what is invented

| Thing | Real | Invented or by eye |
|---|---|---|
| Church | Place, size of the plan, proportions and colours from photos. About 30 m to the crosses | No survey was found: heights are measured on photos. Wikipedia says 42 m, which does not fit the photos |
| 12 palafitos (`KNOWN` in `palafitos.js`) | Order, place, shape and colours, from photos of 2016 and 2019 | Small details, and any change after the photos |
| The other houses over the water | Outline | Height, colours, windows |
| Houses of the town | Outline. Colour of the biggest roofs, from Sentinel-2 | Height (Open Buildings, scaled down by eye), walls, windows, most roofs |
| Trees | Where the satellite image is dark green | Each tree. The willows of Gamboa follow the photos |
| Streets | Lines of the map | Width, crossings, cars, poles |
| Water | High tide, fixed | The bank under the floors |

The colours of the church are the present ones: worn yellow and purple. A new coat of paint was announced on 22 December 2026. Check it before publishing.

## How close you can go

30 m at the church and the palafitos, 320 m elsewhere. In between, the limit grows with the distance from them (`NEAR` in `places.mjs`, `closest` in `main.js`). The camera also stays above the roofs (`top` in `scene.js`).

The sun is fixed: a morning of December (azimuth 107°, height 19°). The front of the church looks south, so it gets direct sun only on summer mornings and evenings.

## Rebuild the data

`data/` is not in Git. From the repository root:

```sh
.venv/bin/python chiloe/fetch.py && .venv/bin/python chiloe/prep.py
```

| File | What it does |
|---|---|
| `fetch.py` | Downloads Overture, Open Buildings, the terrain and one clear Sentinel-2 date |
| `prep.py` | Writes `data/web/`: terrain, painted ground, trees and houses |
| `kit.js` | Builds walls with holes, frames, posts and turned shapes |
| `church.js`, `palafitos.js` | The models made by hand |
| `town.js`, `props.js` | Houses, trees, cars, poles, lamps |
| `look.js`, `shade.js` | Light, materials drawn by the shader, soft shade |
| `scene.js`, `main.js` | The scene, the mirror of the water, the camera |

No open drone image was found for Castro (OpenAerialMap), and no CBERS image of 2 m.
