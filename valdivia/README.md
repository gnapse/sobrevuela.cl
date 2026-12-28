# Valdivia from the sky

The city between its rivers, the wetlands of the river Cruces, and the bay of Corral with its Spanish forts. The river front of the centre is made by hand and seen from close by: the river market, the bridge Pedro de Valdivia, the municipal market, the cathedral, the hotel and the submarine O'Brien. It has an opening flight, a menu of fourteen places, names and cards.

It is a trial: `noindex`, with no panel on the home page and no link from the Chile map. There is no recorded flight for phones and no picture for shared links yet.

`PORT=5196 pnpm run view`, then http://localhost:5196/valdivia/. `?v=mercado` opens a place (`places.mjs`), `?movil` the scene for phones. Pictures of the menu: `node tools/thumbs.mjs valdivia`.

## Scripts

| File                  | What it does                                                                                              |
| --------------------- | --------------------------------------------------------------------------------------------------------- |
| `fetch.py`            | Copernicus heights, Overture Maps, OpenStreetMap                                                          |
| `cells.py`            | Google Open Buildings 2.5D, June 2023: height and presence of houses every 2 m                            |
| `stack.py`            | Ground colour from Sentinel-2: one clear day at 10 m, and eight days together at 5 m in the city and bay  |
| `far.py`              | The horizon, 280 by 240 km                                                                                |
| `terrain.py`          | Heights without houses and trees, all open water at 0, distance to the shore, where there is forest       |
| `roads.py`            | Distance to the edge of the streets, and the list of the bridges                                           |
| `ground.py`           | Ground colour without houses, with lawns, car parks and beaches of the map                                |
| `buildings.py`        | 79,482 buildings: outline, height, roof, colour                                                           |
| `export.py`,`pack.py` | Write `data/web/`. `unpack.js` reads it                                                                   |
| `centro.py`           | The centre painted from the map at 0.5 m, its heights, the quay, cars, lamps, benches, walls of the forts |

Order: as in the table. `export.py` and `centro.py` take an argument to do only a part. `shapes.py` and `grid.py` are shared pieces. Everything runs on the processor.

`scene.js` draws the ground and the water, `build.worker.js` the buildings, `bosque.js` the forest and the trees. `centro.js` has the bridges, the quay and the market, `edificios.js` the municipal market, the cathedral and the hotel, `barcos.js` the submarine and the boats, `fuertes.js` the forts. They use parts of `chiloe/` (`kit`, `look`, `shade`, `props`, `palafitos`): a change there shows here too. The flights between places are those of `valle-del-elqui/viaje.js`.

## What is real and what is not

- **Outlines** of buildings, streets, bridges, piers, walls and mapped trees are real.
- **Heights of buildings:** 1,223 come from the map. The others come from Google, with a mean error of 1.5 m on those we could check, but 14 m for the few over 20 m. On hillsides and for small houses Google goes wrong, up to false towers of ten floors in Niebla and Corral, so there the height is limited to two or three floors.
- **Fronts** are made up. Roof colours are measured in the image for one house in six.
- **Made by hand:** the shapes are from photos, by eye and against railings and floors. The photos were only looked at. The cathedral has the 50 m of the map.
- **Forts:** the lines of the walls are from the map. Their height, about 2 m over the ground behind, is ours. The six cannons of Niebla stand in the battery of the map, but not each in its place.
- **Terrain:** 30 m, soft from close by. Slopes and cliffs at Niebla are rounder than the real ones.
- **Trees:** 123,635. Some thousands are from the map, the others stand where the image is green.
- **Water** is level. The brown flats are the drowned fields and marshes, as in the image.
- **Cars, people and boats** are made up. No sea lions.

## How near each place holds

| Place                    | Convinces from                 | Closer                                                      |
| ------------------------ | ------------------------------ | ----------------------------------------------------------- |
| Market, bridge           | 30 m high                      | Flat cloth, no stalls to look at                            |
| Submarine                | 26 m high                      | Plain sides                                                 |
| Hotel                    | 60 m high                      | Fine, but the houses around it look like a model            |
| Square and cathedral     | 100 m high                     | The other fronts are all alike                              |
| Isla Teja, Cau Cau       | 120 m over the ground          | The lawns blur. The lifting part of the bridge is not drawn |
| Niebla, Corral, Mancera  | 150 m high                     | Soft ground, blurred shore, plain walls                     |
| Punucapa, river Cruces   | 300 m high, better from 1,000 m | Image of 10 m                                               |

`room` in `main.js` keeps the camera 20 m over the roofs in the centre, about 110 m in the rest of the city and in the bay, and 280 m elsewhere.

## Weight and memory

- Computer: 9.2 MB to download. 1.0 to 1.1 GB of graphics memory, half of it the shadows.
- Phone (`?movil`): 5.2 MB. 0.22 GB.
- Memory is the sum of what the page asks from WebGL, counted on a computer. The browser and the screen take a little more. Not yet tried on a real phone.

## Sources of the cards

- **Valdivia:** founded in 1552; the same earthquake figures as the card of the Chile map: [Memoria Chilena](https://www.memoriachilena.gob.cl/602/w3-article-98075.html), [Wikipedia](https://es.wikipedia.org/wiki/Valdivia).
- **Costanera, the Riñihue:** two months of work, emptied slowly from 24 July 1960, floods down the river but no disaster: [El Mostrador](https://www.elmostrador.cl/destacado/2020/07/25/a-60-anos-del-rinihuazo-la-amenaza-y-la-tragedia-podrian-repetirse/). Raúl Sáez, and the flooded river front: [Wikipedia](https://en.wikipedia.org/wiki/Ri%C3%B1ihuazo). Memoria Chilena says one month. The height of the dam is left out: 24 or 26 m.
- **Market:** [Chile Travel](https://chile.travel/atractivos/isla-teja-y-mercado-fluvial/). Trade in this place before the Spaniards: Cordero and Cerda, Revista AUS 38. No date of the building was found.
- **Bridge Pedro de Valdivia:** open to traffic in 1954, main span of 69 m, the earthquake: [Hormigón y Acero 305](https://doi.org/10.33586/hya.2020.2779). The flood: [Wikipedia](https://en.wikipedia.org/wiki/Pedro_de_Valdivia_Bridge).
- **Submarine:** [Chile Travel](https://chile.travel/blog/el-submarino-de-la-guerra-fria-que-puedes-visitar-en-valdivia/). Wikipedia gives a later end of service.
- **Cathedral:** the one of 1911 destroyed in 1960, first stone of 1987, opened on 9 October 1998: [Wikipedia](https://es.wikipedia.org/wiki/Catedral_de_Valdivia). The English page says 1988, which does not fit.
- **Universidad Austral:** 7 September 1954: [its newspaper](https://diario.uach.cl/uach-conmemoro-70-aniversario-con-masiva-y-emotiva-ceremonia/).
- **Bridge Cau Cau:** in use since 2018, final repair in January 2024: [Cooperativa](https://www.cooperativa.cl/noticias/site/artic/20240121/pags-amp/20240121105116.html). First bascule bridge of Chile: [Diario Financiero](https://www.df.cl/empresas/actualidad/firma-espanola-azvi-construira-el-primer-puente-levadizo-de-chile-por).
- **River Cruces:** fields that sank in 1960, 4,877 ha, Ramsar since 27 July 1981: [Ramsar](https://rsis.ramsar.org/ris/222), [form of the site](https://rsisd10.unepgrid.ch/RISapp/files/RISrep/CL222RIS.pdf). How far they sank is left out: not confirmed for this place.
- **Punucapa:** [Wikipedia](https://es.wikipedia.org/wiki/Punucapa).
- **Bay:** up to seventeen forts and more than a hundred guns: [Memoria Chilena](https://www.memoriachilena.gob.cl/602/w3-article-94646.html). 3 and 4 February 1820: [Wikipedia](https://es.wikipedia.org/wiki/Toma_de_Valdivia).
- **Niebla:** 1645 to 1672: [Welcome Chile](https://www.welcomechile.com/valdivia/forts-castles.html). Cancagua and what it is good for: [Wikipedia](https://es.wikipedia.org/wiki/Castillo_de_Niebla_(Chile)).
- **Corral and Mancera:** [Wikipedia](https://es.wikipedia.org/wiki/Castillo_de_San_Sebasti%C3%A1n_de_la_Cruz), [castle](https://es.wikipedia.org/wiki/Castillo_de_San_Pedro_de_Alc%C3%A1ntara_de_Mancera) and [island](https://es.wikipedia.org/wiki/Isla_Mancera).
