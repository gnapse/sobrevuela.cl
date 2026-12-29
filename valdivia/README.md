# Valdivia from the sky

The city between its rivers, the wetlands of the river Cruces, and the bay of Corral with its Spanish forts. The river front of the centre is made by hand and seen from close by: the river market, the bridge Pedro de Valdivia, the municipal market, the cathedral, the hotel and the submarine O'Brien. The opening flight ends at the market. The menu has thirteen places. Punucapa keeps its name on the map.

[Open Valdivia](https://sobrevuela.cl/valdivia/). Phones try the lighter 3D scene first. If it fails, the next visit plays the recorded flight.

## Local viewer

`PORT=5196 pnpm run view`, then http://localhost:5196/valdivia/. `?v=mercado` opens a place (`places.mjs`), `?movil` the scene for phones.

## Scripts

| File                  | What it does                                                                                              |
| --------------------- | --------------------------------------------------------------------------------------------------------- |
| `fetch.py`            | Copernicus heights, Overture Maps, OpenStreetMap                                                          |
| `cells.py`            | Google Open Buildings 2.5D, June 2023: height and presence of houses every 2 m                            |
| `stack.py`            | Ground colour from Sentinel-2: 3 December 2026 at 10 m, eight dates on a 5 m grid in the city and bay  |
| `far.py`              | The horizon, 280 by 310 km                                                                                |
| `terrain.py`          | Heights without houses and trees, all open water at 0, distance to the shore, where there is forest       |
| `roads.py`            | Distance to the edge of the streets, and the list of the bridges                                           |
| `ground.py`           | Ground colour without houses, with lawns, car parks and beaches of the map                                |
| `buildings.py`        | 79,476 buildings: outline, height, roof, colour                                                           |
| `export.py`,`pack.py` | Write `data/web/`. `../portada/unpack.js` reads it                                                                   |
| `centro.py`           | The centre painted from the map at 0.5 m, its heights, the quay, cars, lamps, benches, walls of the forts |
| `niebla.py`, `corral.py` | Model the cliffs, shore, lawns and ditches at the forts. Heights every 0.8 m, colour every 0.25 m |
| `rivers.py` | Measure the water around each fixed label and write the usable lengths and widths to `rios.mjs` |

Run the scripts in order. After changing the scene, generate menu pictures again from the project root with `heavy node tools/thumbs.mjs valdivia` and CHROMIUM set to the browser executable. `export.py` and `centro.py` take an argument to do only a part. `shapes.py` and `grid.py` are shared pieces. The Python scripts run on the CPU.

`scene.js` draws the ground and the water, `build.worker.js` the buildings, `../portada/bosque.js` the forest and the trees. `centro.js` has the bridges, the quay and the market, `edificios.js` the municipal market, the cathedral, the hotel and the tower of the former Hotel Schuster. `barcos.js` draws the submarine and boats, `caucau.js` the raised bridge, `castillo.js` Niebla and `fuertes.js` Corral and Mancera. They use parts of `portada/` (`kit`, `look`, `shade`, `props`, `color`): a change there shows here too. The flights between places are those of `portada/viaje.js`.

## Names

`places.mjs` holds the views, cards and fixed labels. `main.js` checks the line of sight and reserves space for the controls, the card and nearby labels.

**Vista → Nombres de los ríos** starts off. The main label button hides all names and preserves the river setting. The bay and ocean belong to the main labels. `../portada/nombresmar.js` anchors each name to a fixed point on the water and rotates it with the reach. Text stays at 14 CSS pixels. If it cannot fit, it disappears. To move a river name, edit `SITES` in `rivers.py` and rerun the script after `terrain.py`.

Turn north-northeast to see the sign for Santiago. The distance is 745 km in a straight line from the centre. The bearing on the UTM grid is 20°.

Look southeast from Valdivia to see Osorno. The peaks use the local high points of the terrain grid. The heights printed on the labels are summit elevations. At 5,400 m, Lake Llanquihue is barely a line. Its name appears from 7,000 m when the view is clear. At 10,500 m the lake is easier to see. The camera stays in the Valdivia area.

## How closely the scene follows the map

- **Outlines** of buildings, streets, bridges, piers, walls and mapped trees are real.
- **Heights of buildings:** 1,223 come from the map. The others come from Google, with a mean error of 1.5 m on those we could check, but 14 m for the few over 20 m. On hillsides and for small houses Google goes wrong, up to false towers of ten floors in Niebla and Corral, so there the height is limited to two or three floors.
- **Fronts** in the centre use six patterns based on photos, with shops at street level. The arrangement of windows, colours and shops is illustrative. Roof colours are measured in the image for one house in six.
- **Made by hand:** the shapes are from photos, by eye and against railings and floors. The photos were only looked at. The cathedral has the 50 m of the map. The [Hotel Dreams Pedro de Valdivia](https://valdivia.dreams.cl/) has 13 rows of windows in the model. Its height is an estimate. Cau Cau is shown open so both leaves are visible. It normally carries road traffic.
- **Forts:** Niebla has a rock-cut moat, cliffs, walkways, lighthouse, museum and 14 guns facing the bay. The spacing of the guns and the heights of the cuts are estimates. Corral has a separate shore, terrace and thick walls. Mancera uses the simpler walls of the original map.
- **Terrain:** 30 m, soft from close by. The finer terrain at the two forts is a reconstruction from photos and map outlines.
- **Trees:** 123,889. Some thousands are from the map, the others stand where the image is green.
- **Water** is level. The brown flats are the drowned fields and marshes, as in the image.
- **Cars, people and boats** are made up. No sea lions.

## How near each place holds

| Place                    | Convinces from                 | Closer                                                      |
| ------------------------ | ------------------------------ | ----------------------------------------------------------- |
| Market, bridge           | 30 m high                      | Flat cloth, no stalls to look at                            |
| Submarine                | 26 m high                      | Plain sides                                                 |
| Hotel                    | 60 m high                      | Fine, but the houses around it look like a model            |
| Square and cathedral     | 100 m high                     | Some shop fronts repeat                              |
| Isla Teja | 120 m over the ground | The lawns blur |
| Cau Cau | 40 m over the river | Simple cars and banks |
| Niebla | 60 m over the sea | Repeated rock texture and round bushes |
| Corral | 110 m high | The rocks at the waterline blur |
| Mancera | 150 m high | Soft ground and plain walls |
| River Cruces             | 300 m high, better from 1,000 m | Image of 10 m                                               |

`room` in `main.js` keeps the camera 20 m over the roofs in the centre, 38 m at Cau Cau, 60 m at Niebla, about 110 m in the rest of the city and in the bay, and 280 m elsewhere.

## Weight and memory

- Computer scene data: 9.79 MB. About 1.16 GB of graphics memory, including shadows.
- Phone scene data (`?movil`): 5.38 MB. About 0.24 GB of graphics memory.
- Data sizes include the scene files in `scene.js`. With the unbundled code, the local viewer loaded 12.4 MB on desktop and 8.0 MB in phone mode. The menu pictures add 0.23 MB. Memory is the sum of what the page asks from WebGL, counted on a computer. The browser and the screen take a little more. Not yet tried on a real phone.

## Sources of the cards

- **Valdivia:** river courses from [OpenStreetMap](https://www.openstreetmap.org/#map=14/-39.811/-73.253). Founded in 1552; the same earthquake figures as the card of the Chile map: [Memoria Chilena](https://www.memoriachilena.gob.cl/602/w3-article-98075.html), [Wikipedia](https://es.wikipedia.org/wiki/Valdivia).
- **Costanera, the Riñihue:** two months of work, emptied slowly from 24 July 1960, floods down the river but no disaster: [El Mostrador](https://www.elmostrador.cl/destacado/2020/07/25/a-60-anos-del-rinihuazo-la-amenaza-y-la-tragedia-podrian-repetirse/). Raúl Sáez, and the flooded river front: [Wikipedia](https://en.wikipedia.org/wiki/Ri%C3%B1ihuazo). Memoria Chilena says one month. The height of the dam is left out: 24 or 26 m.
- **Market:** [Chile Travel](https://chile.travel/atractivos/isla-teja-y-mercado-fluvial/). Trade in this place before the Spaniards: Cordero and Cerda, Revista AUS 38. No date of the building was found.
- **Bridge Pedro de Valdivia:** open to traffic in 1954, main span of 69 m, the earthquake: [Hormigón y Acero 305](https://doi.org/10.33586/hya.2020.2779). The flood: [Wikipedia](https://en.wikipedia.org/wiki/Pedro_de_Valdivia_Bridge).
- **Submarine:** [Chile Travel](https://chile.travel/blog/el-submarino-de-la-guerra-fria-que-puedes-visitar-en-valdivia/). Wikipedia gives a later end of service.
- **Cathedral:** the one of 1911 destroyed in 1960, first stone of 1987, opened on 9 October 1998: [Wikipedia](https://es.wikipedia.org/wiki/Catedral_de_Valdivia). The English page says 1988, which does not fit.
- **Universidad Austral:** 7 September 1954: [its newspaper](https://diario.uach.cl/uach-conmemoro-70-aniversario-con-masiva-y-emotiva-ceremonia/).
- **Bridge Cau Cau:** 70 m span with two 35 m leaves in the [MOP tender](https://www.mercadopublico.cl/Procurement/Modules/RFB/DetailsAcquisition.aspx?qs=90jmWRXp0BZVIpfQOuZK1Q%3D%3D). In use since 2018, final repair in January 2024: [Cooperativa](https://www.cooperativa.cl/noticias/site/artic/20240121/pags-amp/20240121105116.html). First bascule bridge of Chile: [Diario Financiero](https://www.df.cl/empresas/actualidad/firma-espanola-azvi-construira-el-primer-puente-levadizo-de-chile-por).
- **River Cruces:** fields that sank in 1960, 4,877 ha, Ramsar since 27 July 1981: [Ramsar](https://rsis.ramsar.org/ris/222), [form of the site](https://rsisd10.unepgrid.ch/RISapp/files/RISrep/CL222RIS.pdf). How far they sank is left out: not confirmed for this place.
- **Bay:** up to seventeen forts and more than a hundred guns: [Memoria Chilena](https://www.memoriachilena.gob.cl/602/w3-article-94646.html). 3 and 4 February 1820: [Wikipedia](https://es.wikipedia.org/wiki/Toma_de_Valdivia).
- **Niebla:** rock-cut battery, 14 guns, moat and Casa del Castellano from the [museum](https://www.castillodeniebla.gob.cl/quienes-somos). 1645 to 1672: [Welcome Chile](https://www.welcomechile.com/valdivia/forts-castles.html). Cancagua and what it is good for: [Wikipedia](https://es.wikipedia.org/wiki/Castillo_de_Niebla_(Chile)).
- **Corral and Mancera:** [Wikipedia](https://es.wikipedia.org/wiki/Castillo_de_San_Sebasti%C3%A1n_de_la_Cruz), [castle](https://es.wikipedia.org/wiki/Castillo_de_San_Pedro_de_Alc%C3%A1ntara_de_Mancera) and [island](https://es.wikipedia.org/wiki/Isla_Mancera).

## Sources for the cards and map

- Industry and the surviving building of the Anwandter brewery. [Memoria Chilena](https://www.memoriachilena.gob.cl/602/w3-article-650344.html), [Universidad Austral](https://diario.uach.cl/adjudican-obras-para-primera-etapa-de-rehabilitacion-la-lenera/).
- Service dates of the submarine and provisional opening of Cau Cau. [Registro de Museos](https://www.registromuseoschile.cl/663/w3-article-119207.html), [Cooperativa](https://www.cooperativa.cl/noticias/site/artic/20180815/pags-amp/20180815154456.html).
- The wetland, the attack on Corral and construction of Niebla. [CONAF](https://www.conaf.cl/parque_nacionales/santuario-de-la-naturaleza-rio-cruces-y-chorocamayo/), [Chilean Navy](https://www.armada.cl/armada/tradicion-e-historia/principales-acciones-navales/laguerra-de-la-independencia-1810-1826/la-toma-de-corral-y-valdivia-3-y-4-defebrero-de-1820/2015-03-23/152008.html), [Welcome Chile](https://www.welcomechile.com/valdivia/fuertes-castillos.html).
- The same height for Lanín appears on the Chile and Villarrica maps. [Smithsonian](https://volcano.si.edu/volcano.cfm?vn=357122).
- Regional capital and the 1950 work at Niebla. [Chile Travel](https://chile.travel/destinos/valdivia/), [Consejo de Monumentos Nacionales](https://www.monumentos.gob.cl/sites/default/files/articles-48024_doc_pdf.pdf#page=81).
- The lime trees in the main square and the boats at Muelle Schuster. [Plaza de la República](https://www.munivaldivia.cl/doctos/plan_regulador/anexos_pladetur.pdf#page=23), [Muelle Schuster](https://www.munivaldivia.cl/doctos/plan_regulador/anexos_pladetur.pdf#page=24).
- The university campus and botanical garden on Isla Teja. [Chile Travel](https://chile.travel/itinerarios/conoce-los-imperdibles-de-valdivia-en-2-dias/).

## Close detail

Compare `?v=plaza` or `?v=mercado` with the same link plus `&detalle=0`. The loading screen reuses the market thumbnail. Packed outlines around the square and waterfront receive awnings, parapet trim and occasional rooftop structures. Nearby gabled houses in the city, Niebla and Corral use the timber style with the slope of the existing roof. The market, cathedral, bridges and forts keep their own models. The source is the existing local buildings extract. Everything added above the original meshes is illustrative.

The current selection has 435 eligible buildings. The extra instance buffers have a 6 MB limit in the light scene and 16 MB on desktop. Inspect `view.scene.detail.stats`. The overview releases them.

## Staged loading

The first download includes both roof grids (city and bay), the close detail zones and buildings around the stops. Outlying districts load during the flight. Use `?etapas=0` to compare with a single load.

## Temperate vegetation pilot

Compare `?v=caucau` with `?v=caucau&vegetacion=0` for the previous trees and ground. Check `teja` for groups of trees, `plaza` for individual crowns, `niebla` for the coastal slopes and `cruces` for the distant ground. Use the same camera, resolution and light mode in each pair.

Only Valdivia selects the optional profile in `portada/templado.js`. It reuses the existing tree positions, heights, noise and aerial images. Crown shapes and colours are illustrative, not a survey of species. The same seed shapes the tree and its shadow. At middle distance the broadleaf crown uses eight coarse clumps instead of eight subdivided ones. The ground samples the same colour pattern as the tree groups beyond the mesh range.

For future performance work, measure a cold visit and a return visit separately. Compare deferring the coastal images and splitting `woods.bin` and `trees.bin` by proximity against the cost of extra requests. Check the shadow resolution separately on a low flight and an overview. Keep these changes independent of the vegetation comparison.
