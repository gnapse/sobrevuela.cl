# Lake Llanquihue and the Osorno: a sample

Six fixed views, on the keys 1 to 6, to decide whether the full page is worth making. No page links here, and `noindex` keeps it out of search engines.

- `PORT=5195 pnpm run view`: open http://localhost:5195/lago-llanquihue/. `?v=saltos` opens a view (ids in `places.mjs`), `?movil` the scene for phones.

## Scripts

| File                  | What it does                                                                                                    |
| --------------------- | --------------------------------------------------------------------------------------------------------------- |
| `fetch.py`            | Copernicus heights, OpenStreetMap                                                                               |
| `stack.py`            | Ground colour of 10 m from Sentinel-2 of 2 January 2025; colour of the lakes from 25 January 2024               |
| `far.py`              | The horizon, up to 160 km away                                                                                  |
| `terrain.py`          | Heights: takes 9 m off under the forest, levels the lakes and the rivers                                        |
| `saltos.py`           | The falls of Petrohué by hand, 520 by 720 m at 0.5 m: rock, water, foam, walks, trees                           |
| `casas.py`            | 52,069 houses of Overture Maps                                                                                  |
| `export.py`,`pack.py` | Write `data/web/`. `unpack.js` reads it                                                                         |

Order: `fetch`, `stack`, `far`, `terrain`, `export`, `saltos`, `casas get`. Everything runs on the processor.

`scene.js` draws the ground, `bosque.js` the trees, `saltos.js` the water of the falls, `casas.js` the houses. The flights between views are those of `valle-del-elqui/viaje.js`.

## What is real and what is not

- **Osorno:** the plain 30 m Copernicus terrain, with nothing by hand. Compared with the skyline of three photos, half of the points are within about 10 m. Its top is at 2,674 m in the terrain and at 2,652 m on the maps.
- **Snow:** that of 2 January 2025, midsummer. The crater is full of ice and does not show at 30 m. Crevasses are left out: made-up ones looked false.
- **Falls:** the outline of the river and the bare rock are from OpenStreetMap. The edge, the drop of about 6.5 m, the shape and cracks of the lava, the rocks in the falling water, the foam, the mist and the trees are from photos, by eye. The photos were only looked at. No survey of heights was found.
- **Forest:** where it grows is from the image. Each tree is made up.
- **Houses:** their places are real. Shapes, colours and heights are not, and there are no streets.
- **Retouched:** one small cloud and its shadow, north of the Calbuco.
- **Sun:** it moves with the camera, so it is no real moment.

## How near each place holds

| Place                | Convinces from               | Closer                                                                          |
| -------------------- | ---------------------------- | ------------------------------------------------------------------------------- |
| Falls                | 60 m away                    | At 35 m the rock looks wrinkled, and the rocks in the falling water look placed |
| Osorno from the west | 350 m over the lake or woods | The image blurs                                                                 |
| Osorno, upper cone   | about 3 km from the summit   | A blank white slope                                                             |
| Petrohué, east lake  | 350 m over the ground        | The village has few buildings, and the lava is a blur                           |
| Puerto Varas         | 600 m over the town          | At 350 m it looks like a model                                                  |
| Calbuco              | about 5 km from the summit   | The rock is a blur                                                              |

`room` in `main.js` keeps the camera 300 m from the ground, 550 m over Puerto Varas and 14 m at the falls. Nothing stops it near the two summits yet.

## Weight and memory

- Computer: 13 MB to download. About 0.8 to 0.9 GB of graphics memory: 0.28 images, 0.27 shadows, 0.2 ground and trees (0.28 at the falls), the rest the screen.
- Phone (`?movil`): 6.6 MB. About 0.25 GB. Worked out from the sizes, not measured, and not yet tried on a real phone.
- Speed on an M4 Pro at 1440 by 900: 60 pictures a second in the flights, 30 to 41 when the camera turns 60 m from the falls. The trees are about half of that work. The phone scene at 390 by 844 gives 60 on the same computer. `window.fps` counts the loop, not the pictures drawn, so it says 60 when the camera is still.

## Pending ideas

- **Frutillar:** another view, from the town over the lake to the Osorno. An idea of the owner of the site, not started.

## Stories for the page, checked

- **Osorno, 1835.** Darwin saw it from the Beagle, at anchor in San Carlos (Ancud), in the night of 19 January 1835: [his notes](https://darwin-online.org.uk/converted/manuscripts/Darwin_C_R_Geological_diary_CUL-DAR36.447-451.html), [paper of 2012](https://ui.adsabs.harvard.edu/abs/2012Tectp.530..102L). Leave out his link with the earthquake of February.
- **Calbuco, 2015.** It began on 22 April at 18:04, and the column rose more than 15 km over the crater: [Smithsonian](https://volcano.si.edu/volcano.cfm?vn=358020). About 6,600 people left, a figure from the press only.
- **German settlers, from 1852** at the lake. People lived there before: the census of 1828 counts 40,000 Cunco and Huilliche people in the province, some near the lake, and they owned land there. Communities refused to leave: Memoria Chilena, [before](https://www.memoriachilena.gob.cl/602/w3-article-650343.html) and [during](https://www.memoriachilena.gob.cl/602/w3-article-650340.html).
- **Vicente Pérez Rosales, 17 August 1926:** say «the oldest national park of Chile that still exists», not «the first». The park Benjamín Vicuña Mackenna was made in 1925 and undone four years later: [Radio UChile](https://radio.uchile.cl/2026/11/14/declarar-no-es-proteger-las-deudas-de-la-conservacion-en-chile/). Other sources do call it the first.
