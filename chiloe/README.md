# Chiloé from the sky

Central Chiloé: the church of San Francisco and the palafitos of Gamboa of Castro, the church and the square of Achao, the church, the square and the craft market of Dalcahue, and the church and the square of Chonchi, seen from close by, and the landscape around them, 50 by 46 km, with the volcanoes of the mainland on the horizon. It has an opening flight, a menu, names, two layers and cards. It has a panel on the home page and opens from the Chile map.

`PORT=5193 pnpm run view`, then http://localhost:5193/chiloe/. The menu «Explorar» has the places, and `?v=medio` opens one (`places.mjs`). Its pictures: `node tools/thumbs.mjs chiloe`. `?movil` opens the scene for phones.

## What is real and what is invented

| Thing | Real | Invented or by eye |
|---|---|---|
| Church | Place, size of the plan, proportions and colours from photos. About 30 m to the crosses | No survey was found: heights are measured on photos. Wikipedia says 42 m, which does not fit the photos |
| Church of Achao (`loreto.js`) | Place and plan from the map. 46.3 by 14.3 m and 22 m high, from its [official record](https://surdoc.cl/registro/22-78/pdf). Parts and colours, from photos of 2009 to 2020 | The west side, which the parish house hides: its windows repeat the east side |
| Square of Achao (`achao.js`, `achao.py`) | Streets and paths from the map. The steps, paving, benches, lamps, conifers, busts, bollards and fences are in photos of 2013 to 2024 | Where each thing stands, and the shape of the beds: no photo from above was found. The heights of the ground, because the terrain data has the roofs in it. The photos of 2024 show lighter benches |
| Parish house of Achao | Place, two floors, gable, shingles, red roof, from photos of 2013 | Its sides and back |
| Church of Dalcahue (`dolores.js`) | Place from the map. Plan, section and heights from the [drawings of its restoration](https://www.madera21.cl/project-view/restauracion-iglesia-nuestra-senora-de-los-dolores-de-dalcahue/): 38 by 17 m, 27 m to the top of the cross. Colours, from photos of 2017 to 2024 | The back and the east side come from the plan alone |
| Square of Dalcahue (`dalcahue.js`, `dalcahue.py`) | Streets, paths and lawns from the map. Araucarias, lamps, benches, bust, flagpole, kerbs: placed by crossing photos | Each thing can be 1 or 2 m off. The heights of the ground, by eye. The boat of the playground is simplified. Cars |
| Craft market and kitchens of Dalcahue | Outlines from the map. Shapes, colours and signs from photos of 2013 to 2024 | Heights, by eye on photos. The outline of the deck, its benches, what hangs in the stalls, the north end of the kitchens, the wall of the quay, the boats |
| Church of Chonchi (`borromeo.js`) | Place and plan from the map. Heights, tower, arches, doors and colours from photos of 2010 to 2024, whose cameras were solved with the map: 47 by 17.5 m, 26 m to the top of the cross. About 10 cm of error in the front, half a metre in the rest | No drawings were found. The back, part of the south side and its last windows. The round window at the top of the gable is in all the photos but the one of January 2024, which looks retouched: it stays |
| Square of Chonchi (`chonchi.js`, `chonchi.py`) | Paving, beds, terrace of boards, benches, bollards and crossings, read from three photos from the air laid flat on the ground. The slope of the ground, from the same photos | Each thing can be 1 m off. The bands of the paving are simplified. The plants of the beds, the cars, the lamps |
| Houses around the square of Chonchi | The parish house, the big old house, the town hall, the red house of the corner, four more: outlines from the map (the corner house, from Overture), shape and colours from photos | The sides that no photo shows. The three houses of the south side are seen only from far away: their windows are invented. A wall with a painted sea, at the east end, is missing: its place is not clear |
| Letters of the square (`sign` in `around.js`) | Colours, order, base of shingles and place, from a photo of about a year ago given by the owner of the site and others of 2025. The place is good to about 1 or 2 m | Exact size: about 1.2 m the letters, 7 m the base |
| Blocks beside the church (`around.js`) | Place, height, roofs and colours, measured with the church as the ruler on an aerial photo published in December 2026. It is older than the letters, which it does not show | The sides that the photo does not show, shop windows, posters |
| 12 palafitos (`KNOWN` in `palafitos.js`) | Order, place, shape and colours, from photos of 2016 and 2019 | Small details, and any change after the photos |
| The other houses over the water | Outline | Height, colours, windows |
| The other houses of the town | Outline. Colour of the biggest roofs, from Sentinel-2 | Height (Open Buildings, scaled down by eye), walls, windows, most roofs |
| Trees | Where the satellite image is dark green | Each tree. The willows of Gamboa follow the photos |
| Bridge of Gamboa (`puente.js`) | Outline and curve from OpenStreetMap. Two spans, green steel beams with 23 parts each, one row of four columns, walls, barriers, railings and lamps from photos of January 2019. The four feet of the old bridge, south of it, from the same photos | Its height over the water (4.8 m) and the thickness of the beams, by eye. Two of the four lamps. Paint on the road, cars, each stone. The place of the old feet is good to some metres. What people have painted on its walls is left out |
| Ground at both ends of that bridge (`WAYS` in `prep.py`) | Lines of the streets from the map | Heights, from photos: the terrain data has the trees and the buildings in it, and was up to 9 m too high |
| Streets | Lines of the map | Width, crossings, cars, poles |
| The landscape: ground, shore, lakes | Heights every 20 m from Copernicus, shore from the map, colours of 3 December 2026 | Fine grain of the ground. The shore slopes 5% everywhere |
| The 100,000 houses outside Castro (`cottages` in `land.js`) | Place and outline. Colour of the biggest roofs | Height, colours, windows, shape of the roof |
| Woods (`woods` in `land.js`) | Where they are, by the image, every 10 m | Each tree, its height |
| Roads outside Castro | Lines, and whether they are paved, from the map. Where it does not say (one in five), by the kind of road | Width |
| Salmon rafts and mussel lines (`farms.py`) | Place, size and direction, from the image of 3 December 2026. The rafts were checked one by one. Only the clear blocks of mussels are there, so many are missing | Rails, posts, colours of the floats |
| Marks of the currents on the water | From the same image | Waves |
| Horizon | Heights every 400 m, colours of 2021 | |
| Water | High tide, fixed | The bank under the floors |

The colours of the church are the present ones: worn yellow and purple. A new coat of paint was announced on 22 December 2026. On 27 December 2026 the work had not started: it was still being tendered. When it is painted, change the colours in `church.js`.

## How close you can go

16 m at the letters, 30 m at the church, the palafitos and the bridge of Gamboa, 28 m at the churches and the squares of Achao, Dalcahue and Chonchi and at the market, 420 m elsewhere. In between, the limit grows with the distance from them (`NEAR` in `places.mjs`, `closest` in `main.js`). The camera also stays above the roofs (`top` in `scene.js`). Far from the places made by hand, or more than 90 m back from them, it has to look from higher up, because the invented houses look like a scale model from low down.

The sun depends on the place, not on the clock. In Castro it is an early morning of December (azimuth 107°, height 19°), because the front of the church looks south and gets direct sun only on summer mornings and evenings. The church of Achao looks north: there the sun is in the north-east (52°, height 36°). It moves from one to the other between 12 and 3.5 km from Achao (`LATE` in `scene.js`). The two do not belong to the same hour or the same day. Dalcahue and Chonchi have the sun of Castro: the church of Chonchi looks east-north-east, so it lights its front.

## Names and layers

The names (`nombres.mjs`) help to know what one is looking at: towns, the airfield, islands, lakes, channels, and the volcanoes and towns of the mainland, with how far they are. A touch on a dark one flies there. The button with a label hides them all. Below 90 m over the ground there are none, so that nothing covers the churches. When two do not fit, the one with the lower `rank` stays. The heights of the volcanoes are left out, because the sources differ.

The menu «Vista» has two layers, both off at first: Ruta 5, which ends at Quellón, and the 16 churches of the World Heritage list. Ruta 5 starts at the channel of Chacao and has two lines around Castro: the old way through the town and the by-pass.

## Opening flight and cards

`path.mjs` has the opening flight: 60 s from the channels, over Achao and Quinchao, along the fjord and the palafitos of Gamboa, to the front of the church of Castro. It goes low only where the houses are made by hand. On a tall screen it ends further back and higher, so that the card at the bottom does not cover the church. The views of the four churches do the same (`tall` in `places.mjs`).

`fichas.mjs` has the cards: the four churches with a model, Castro, the palafitos, the market of Dalcahue, and the 12 other churches of the World Heritage list. A touch on a church of the layer opens its card. The 12 have no model, and their card says so. For the years, the site of the official route was compared with the file that Chile sent to UNESCO. Where they differ, the card gives a range or a round date. The source of each card is linked in it.

## Flights between places

`main.js` asks `../portada/cerca.js` first. If the two places are less than 700 m apart, and the two cameras less than 2.6 km, the camera goes straight, and rises only over the roofs on its way: 10 m from the church to its letters. For the others it uses the flight of the Elqui valley (`../portada/viaje.js`), which climbs. That one is not changed.

## Rebuild the data

`data/` is not in Git. From the repository root:

```sh
.venv/bin/python chiloe/wide.py && .venv/bin/python chiloe/land.py && .venv/bin/python chiloe/farms.py
.venv/bin/python chiloe/achao.py && .venv/bin/python chiloe/dalcahue.py && .venv/bin/python chiloe/chonchi.py
.venv/bin/python chiloe/fetch.py && .venv/bin/python chiloe/prep.py
.venv/bin/python chiloe/ruta.py
```

| File | What it does |
|---|---|
| `fetch.py` | Downloads Overture, Open Buildings, the terrain and one clear Sentinel-2 date |
| `prep.py` | Writes `data/web/`: terrain, painted ground, trees and houses of Castro. After `land.py heights`, because its edges meet the landscape |
| `wide.py`, `land.py`, `farms.py` | The same for the landscape. `land.py` takes the names of its steps. `-m` in a file name: the light one, for phones |
| `pack.py`, `unpack.js` | Compact files |
| `land.js` | Draws the landscape: ground, woods, houses, roads, farms |
| `../portada/vivienda.js`, `../portada/color.js` | Wooden houses, colours and seeded random numbers |
| `../portada/kit.js` | Builds walls with holes, frames, posts and turned shapes |
| `achao.py`, `achao.js` | The painted ground of the square of Achao, and what stands on it |
| `dalcahue.py`, `dalcahue.js` | The same for Dalcahue, with the market and the kitchens |
| `chonchi.py`, `chonchi.js` | The same for Chonchi, with the houses around the square. `villa` builds a house from the two corners of its front |
| `church.js`, `loreto.js`, `dolores.js`, `borromeo.js`, `palafitos.js` | The models made by hand |
| `puente.js` | The bridge of Gamboa and what is left of the old one |
| `around.js`, `letters.js` | The letters of the square, the blocks beside the church, the street |
| `../portada/town.js`, `../portada/props.js` | Houses, trees, cars, poles, lamps |
| `../portada/look.js`, `../portada/shade.js` | Light, materials drawn by the shader, soft shade |
| `scene.js`, `main.js` | The scene, the mirror of the water, the camera |
| `path.mjs` | The opening flight |
| `fichas.mjs` | The text of the cards |
| `../portada/cerca.js` | The flight between two places that are close |
| `nombres.mjs`, `nombres.js` | The names, and how they are drawn |
| `ruta.py`, `ruta.js` | The line of Ruta 5, from the raw data of the Chile map, and its layer. It is drawn with `../portada/linea.js` |

The bridge over the Dalcahue channel is not there because it does not exist: in 2024 it was still being studied, and nothing newer was found.

No open drone image was found for Castro (OpenAerialMap), and no CBERS image of 2 m.

## Sources for the cards and map

- Clothes and carvings in the church, the waterfront in Castro and the food stalls in Dalcahue. [Church route](https://www.rutaiglesiaschiloe.cl/iglesias/dalcahue), [Castro](https://chile.travel/itinerarios/imperdibles-de-chiloe-que-ver-y-hacer-durante-tres-dias/), [Dalcahue](https://chile.travel/blog/recorre-chiloe-en-3-dias-conoce-lo-mejor-de-la-magica-isla-chilena-2/).
- Foundation of Castro. [Consejo de Monumentos](https://www.uchile.cl/cultura/chiloe/articulos/Postulaciones%20de%20las%20iglesias%20de%20Chiloe.pdf).

## Optional close detail

Compare `?v=plaza-chonchi` with `?v=plaza-chonchi&detalle=0`. The same switch works on fresh links to Castro and Gamboa. The shared timber style adds estimated trim to 341 eligible generic houses in the current extract. The hand-built landmarks retain their materials. The forest profile varies crown dimensions on the existing vegetation mask. These are illustrative choices based on local scene data. No extra map or model is downloaded. The instance cache holds up to 4 MB on mobile or 10 MB on desktop. Inspect `view.s.detail.stats` when enabled.

## Loading screen

The shared loader reuses the Castro thumbnail from the menu. The first half of the bar counts completed resources, including image decoding. The rest follows scene construction, shadows and the first view. The percentage describes stages, not elapsed time. The optional timber layer can continue after the screen clears.

## Vegetation

The rainforest profile gives groups of trees a shared tint. Keep the local crown rings and exclusions around the four detailed towns. Compare `?v=lejos` with `?v=lejos&vegetacion=0`. The first group covers the stops. The remaining groups load during the flight. Use `&etapas=0` to load the full file at once.
