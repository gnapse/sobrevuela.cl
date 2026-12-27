# Castro, a sample

A sample to decide on a flyover of central Chiloé: the church of San Francisco and the palafitos of Gamboa, seen from close by. It has no menu of places and no recorded flight for phones. Published on 27 December 2026 at `/chiloe/` to try it on a phone, without a link from the home page and hidden from search engines (`noindex`).

`PORT=5193 pnpm run view`, then http://localhost:5193/chiloe/. The buttons and the keys 1 to 7 go to the views. `?v=medio` opens one (`places.mjs`).

## What is real and what is invented

| Thing | Real | Invented or by eye |
|---|---|---|
| Church | Place, size of the plan, proportions and colours from photos. About 30 m to the crosses | No survey was found: heights are measured on photos. Wikipedia says 42 m, which does not fit the photos |
| Letters of the square (`sign` in `around.js`) | Colours, order, base of shingles and place, from a photo of about a year ago given by the owner of the site and others of 2025. The place is good to about 1 or 2 m | Exact size: about 1.2 m the letters, 7 m the base |
| Blocks beside the church (`around.js`) | Place, height, roofs and colours, measured with the church as the ruler on an aerial photo published in December 2026. It is older than the letters, which it does not show | The sides that the photo does not show, shop windows, posters |
| 12 palafitos (`KNOWN` in `palafitos.js`) | Order, place, shape and colours, from photos of 2016 and 2019 | Small details, and any change after the photos |
| The other houses over the water | Outline | Height, colours, windows |
| The other houses of the town | Outline. Colour of the biggest roofs, from Sentinel-2 | Height (Open Buildings, scaled down by eye), walls, windows, most roofs |
| Trees | Where the satellite image is dark green | Each tree. The willows of Gamboa follow the photos |
| Streets | Lines of the map | Width, crossings, cars, poles |
| Water | High tide, fixed | The bank under the floors |

The colours of the church are the present ones: worn yellow and purple. A new coat of paint was announced on 22 December 2026. Check it before publishing.

## How close you can go

16 m at the letters, 30 m at the church and the palafitos, 320 m elsewhere. In between, the limit grows with the distance from them (`NEAR` in `places.mjs`, `closest` in `main.js`). The camera also stays above the roofs (`top` in `scene.js`). Far from the places made by hand, or more than 90 m back from them, it has to look from higher up, because the invented houses look like a scale model from low down.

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
| `around.js`, `letters.js` | The letters of the square, the blocks beside the church, the street |
| `town.js`, `props.js` | Houses, trees, cars, poles, lamps |
| `look.js`, `shade.js` | Light, materials drawn by the shader, soft shade |
| `scene.js`, `main.js` | The scene, the mirror of the water, the camera |

No open drone image was found for Castro (OpenAerialMap), and no CBERS image of 2 m.
