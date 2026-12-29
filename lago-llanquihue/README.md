# Lake Llanquihue and the Osorno from the sky

The lake from Puerto Varas and Frutillar, the Osorno and Calbuco volcanoes, lake Todos los Santos, and the falls of Petrohué. Three places are made by hand and seen from close by: the falls, the church of Puerto Varas and the Teatro del Lago of Frutillar. It has an opening flight, a menu of eleven places, names and cards. It has a panel on the home page and opens from the Chile map.

`PORT=5195 pnpm run view`, then http://localhost:5195/lago-llanquihue/. `?v=saltos` opens a place (`places.mjs`), `?movil` the scene for phones. Pictures of the menu: `node tools/thumbs.mjs lago-llanquihue`.

## Scripts

| File                  | What it does                                                                                                    |
| --------------------- | --------------------------------------------------------------------------------------------------------------- |
| `fetch.py`            | Copernicus heights, OpenStreetMap                                                                               |
| `stack.py`            | Ground colour of 10 m from Sentinel-2 of 2 January 2025; colour of the lakes from 25 January 2024               |
| `far.py`              | The horizon, up to 160 km away                                                                                  |
| `terrain.py`          | Heights: takes 9 m off under the forest, levels the lakes and the rivers                                        |
| `saltos.py`           | The falls of Petrohué by hand, 520 by 720 m at 0.5 m: rock, water, foam, walks, trees                           |
| `pueblos.py`          | The ground of the church and of the theatre, two squares of 512 m: streets, levels, gardens, beach, trees, houses |
| `casas.py`            | 74,733 houses of Overture Maps                                                                                  |
| `export.py`,`pack.py` | Write `data/web/`. `../portada/unpack.js` reads it                                                                         |

Order: `fetch`, `stack`, `far`, `terrain`, `export`, `saltos`, `casas get`, `pueblos`. Everything runs on the processor.

`scene.js` draws the ground, `bosque.js` the trees, `saltos.js` the water of the falls, `../portada/casas.js` the houses. `iglesia.js` and `teatro.js` are the two buildings, `entorno.js` the houses, cars and lamps around them, and `../portada/obra.js` their material. These four use parts of `portada/` (`kit`, `look`, `shade`, `town`, `props`, `color`): a change there shows here too. `places.mjs` has the views, the names and the cards. `path.mjs` has the opening flight. The flights between places are those of `portada/viaje.js`: they keep one altitude.

## Opening flight

52 s from Puerto Varas over the lake, along the south side of the Osorno and up to the falls, where it stops in the view «saltos». Over the towns and the woods it stays high: closer they look like a model. On a tall screen the last view looks lower, so that the card does not cover the falls.

## What is real and what is not

- **Osorno:** the plain 30 m Copernicus terrain, with nothing by hand. Compared with the skyline of three photos, half of the points are within about 10 m. Its top is at 2,674 m in the terrain and at 2,652 m on the maps.
- **Snow:** that of 2 January 2025, midsummer. The crater is full of ice and does not show at 30 m. Crevasses are left out: made-up ones looked false.
- **Falls:** the outline of the river and the bare rock are from OpenStreetMap. The edge, the drop of about 6.5 m, the shape and cracks of the lava, the rocks in the falling water, the foam, the mist and the trees are from photos, by eye. The photos were only looked at. No survey of heights was found.
- **Church of Puerto Varas:** its sizes come from solving the cameras of five photos together. They agree within some 10 cm, and the outline in the map fixes its place. The tower is 32 m to the tip of the spire and 34.6 m with the cross. The colours are those of the photos of the last years: faded red spires, dark nave. Not known: the inside of the porch, the east side low down, the exact number of steps.
- **Teatro del Lago:** the same method over the outline in the map. The pattern of the painted strips, the south side low down and the furniture of the terrace are by eye.
- **Around both:** streets, outlines of houses and the mapped trees are real. Levels come from the 30 m terrain and are corrected by eye. The look of the houses, the cars and most garden trees are made up. The roofs next to each building have the colour seen in aerial pictures, which were only looked at.
- **Forest:** where it grows is from the image. Each tree is made up.
- **Houses:** their places are real. Shapes, colours and heights are not, and there are no streets.
- **Retouched:** one small cloud and its shadow, north of the Calbuco.
- **Sun:** it moves with the camera, so it is no real moment.

## How near each place holds

| Place                | Convinces from               | Closer                                                                          |
| -------------------- | ---------------------------- | ------------------------------------------------------------------------------- |
| Falls                | 60 m away                    | At 35 m the rock looks wrinkled, and the rocks in the falling water look placed |
| Church               | 50 m away                    | Flat walls and few leaves. The houses around have a made-up look                |
| Teatro del Lago      | 60 m away                    | The glass shows no inside                                                       |
| Osorno from the west | 350 m over the lake or woods | The image blurs                                                                 |
| Osorno, upper cone   | about 3 km from the summit   | A blank white slope                                                             |
| Petrohué, east lake  | 350 m over the ground        | The village has few buildings, and the lava is a blur                           |
| The towns            | 600 m over the town          | At 350 m it looks like a model                                                  |
| Calbuco              | about 5 km from the summit   | The rock is a blur                                                              |

`room` in `main.js` keeps the camera 300 m from the ground, 550 m over Puerto Varas and Frutillar, and 14 m at the falls, the church and the theatre. `roof` in `scene.js` keeps it out of the two buildings. Near the two summits it stays 1.2 and 1.6 km over them.

## Weight and memory

- Computer: 14 MB to download. About 0.8 to 0.9 GB of graphics memory: 0.28 images, 0.27 shadows, 0.2 ground and trees (0.28 at the falls), 0.07 the church and the theatre, the rest the screen.
- Phone (`?movil`): 7 MB. About 0.3 GB. Worked out from the sizes, not measured, and not yet tried on a real phone.
- Speed on an M4 Pro at 1440 by 900: 60 pictures a second in the flights, 30 to 41 when the camera turns 60 m from the falls. The trees are about half of that work. At the church and the theatre one picture takes 17 and 9 ms. The phone scene at 390 by 844 gives 60 on the same computer. `window.fps` counts the loop, not the pictures drawn, so it says 60 when the camera is still.

## Sources of the cards

- **Osorno, 1835.** Darwin saw it from the Beagle, at anchor in San Carlos (Ancud), in the night of 19 January 1835: [his notes](https://darwin-online.org.uk/converted/manuscripts/Darwin_C_R_Geological_diary_CUL-DAR36.447-451.html), [paper of 2012](https://ui.adsabs.harvard.edu/abs/2012Tectp.530..102L). Leave out his link with the earthquake of February.
- **Calbuco, 2015.** It began on 22 April at 18:04, and the column rose more than 15 km over the crater: [Smithsonian](https://volcano.si.edu/volcano.cfm?vn=358020). About 6,600 people left, a figure from the press only.
- **Puerto Varas:** the card is about its wooden houses, a choice of the owner of the site: a good side of the city, not the conflict of the settlement. Villa on 30 October 1897, Zona Típica by decree 290 of 1992, houses from about 1900 on of native wood and alerce shingles, with German influence, the skill of the carpenters of Chiloé and Huilliche heritage: [Turismo Puerto Varas](https://turismo.ptovaras.cl/recursos/tou_informationdigitals/gYcI0VQWS6tTaw7yl1GGXjrbD1570K2gOig69qFi.pdf).
- **Vicente Pérez Rosales, 17 August 1926:** say «the oldest national park of Chile that still exists», not «the first». The park Benjamín Vicuña Mackenna was made in 1925 and undone four years later: [Radio UChile](https://radio.uchile.cl/2026/11/14/declarar-no-es-proteger-las-deudas-de-la-conservacion-en-chile/). Other sources do call it the first.
- **Osorno:** at least ten important eruptions in the 18th and 19th centuries and none in the 20th: [Memoria Chilena](https://www.memoriachilena.gob.cl/602/w3-article-98217.html). The card gives both dates for the last eruption.
- **Calbuco:** a second eruption at 01:00 on 23 April: [Bulletin of Volcanology](https://repositorio.uchile.cl/bitstream/handle/2250/142920/Eruptive-parameters-and-dynamics-of-the-April-2015.pdf). The numbers of people who left do not agree, so the card gives none.
- **Lake Llanquihue:** 860 km² on Wikipedia, 877 elsewhere. The depth is left out: 317 m or more than 350 m.
- **Lake Todos los Santos:** the names are from [Wikipedia](https://en.wikipedia.org/wiki/Todos_los_Santos_Lake).
- **Falls:** some sources say basalt and others andesite, so the card says only «lava».
- **Church:** ordered in 1915 from Edmundo Niklitschek and Bernardo Klenner, opened in 1918, inspired by the Marienkirche of the Black Forest, ulmo and roble covered with iron, National Monument: [Turismo Puerto Varas](https://turismo.ptovaras.cl/recursos/tou_informationdigitals/s3OZ7UZsjKZ0pCVrDj19RCfgWCmaXVNrFGvNbb92.pdf). The height on the card is ours.
- **Theatre:** opened on 6 November 2010, 11,000 m², about 1,200 seats: [its own page](https://www.teatrodellago.cl/en/arquitectura/). Wikipedia says 10,000 m² and 1,178 seats.
- **Frutillar:** the first Creative City of Chile, 31 October 2017: [Ministry of Cultures](https://www.cultura.gob.cl/actualidad/frutillar-es-reconocida-por-la-unesco-como-la-primera-ciudad-creativa-de-chile/). The theatre opened on 6 November 2010: [Wikipedia](https://es.wikipedia.org/wiki/Teatro_del_Lago).

## Sources for the cards and map

- Ski facilities and the eruption Darwin saw. [Chile Travel](https://chile.travel/atractivos/centro-de-montana-volcan-osorno/), [Darwin Correspondence Project](https://darwinproject.ac.uk/commentary/geology/darwin-s-earthquakes).
- The two dates for the last eruption. [Sernageomin](https://rnvv.sernageomin.cl/volcanes/osorno), [Smithsonian](https://volcano.si.edu/volcano.cfm?vn=358010).
- The date of the national park. [Marca Chile](https://www.marcachile.cl/en/cien-anos-de-parques-nacionales-en-chile-la-evolucion-de-un-sistema-para-proteger-la-naturaleza/).
- The lava at the falls and the sand in the river. [Chile Travel](https://chile.travel/blog/parques-nacionales-de-chile-5-senderos-y-cascadas-imperdibles/), [Wikipedia](https://en.wikipedia.org/wiki/Petrohu%C3%A9_Waterfalls).

## Optional roof details

Near Puerto Varas and Frutillar the generic houses use the slope and orientation of the instanced roofs. The two detailed squares are excluded. Forests share crown geometry with Villarrica and keep their local profile. Colours, trim and fixtures are illustrative. They use the existing building data. Compare `?v=iglesia`, `?v=teatro` with the same links plus `&detalle=0`. The shared cache limits instance buffers to 4 MB on mobile and 10 MB on desktop.

## Vegetation

The temperate canopy shares its shapes and tint with Valdivia. The local forest renderer still controls the distance limits and the exclusions around the falls. Compare `?v=iglesia` with `?v=iglesia&vegetacion=0`. The first group covers the stops. The remaining groups load during the flight. Use `&etapas=0` to load the full file at once.

## Local ground maps

Keep the church at the start over Puerto Varas. Start the theatre and waterfall maps within 7 km of the camera, its aim or a selected stop. Keep the rock mask and terrain in place. Direct links keep all local maps.

Use `?etapas=0` to load all maps at startup. Run `node tools/cercania.mjs lago-llanquihue` from the repository root to check the menu, direct links, interrupted trips and retry.
