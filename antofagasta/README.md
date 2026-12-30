# Antofagasta from the sky

La Portada and its cliffs, the city between the hills and the sea, and the peninsula of Mejillones. La Portada is made by hand and is the main piece. The cliffs, the ruins of Huanchaca, the old pier, the clock tower, the cathedral, the old customs house and the stadium are made by hand too. It has an opening flight, a menu of ten places, names and cards.

[Open Antofagasta](https://sobrevuela.cl/antofagasta/). Phones try the lighter 3D scene first. If it fails, the next visit plays the recorded flight.

## Local viewer

`PORT=5196 pnpm run view`, then http://localhost:5196/antofagasta/. `?v=huanchaca` opens a place (`places.mjs`), `?movil` the scene for phones. Pictures of the menu: `node tools/thumbs.mjs antofagasta`.

## Scripts

| File                  | What it does                                                                               |
| --------------------- | ------------------------------------------------------------------------------------------ |
| `fetch.py`            | Copernicus heights, Overture Maps, OpenStreetMap                                           |
| `cbers.py`            | CBERS-4A image of 11 March 2026: grey at 2 m, for the city and La Portada                  |
| `s2.py`               | Sentinel-2 of the same morning: colour at 10 m                                             |
| `cells.py`            | Google Open Buildings 2.5D, June 2023: height and presence of houses                       |
| `far.py`              | The horizon                                                                                |
| `cliff.py`            | The edge and the foot of the cliff, read in the shadow of the 2 m image                    |
| `terrain.py`          | Heights without houses, the cut of the cliff, the terraces of Huanchaca, the flat port     |
| `ground.py`           | Ground colour: `sharp` puts the 2 m grey over the 10 m colour, `bare` takes the houses out |
| `buildings.py`        | 85,926 buildings: outline, height, roof, colour                                            |
| `roads.py`            | Distance to the edge of the streets                                                        |
| `arco.py`             | La Portada: a volume from photos, turned into a surface (`nets.py`)                        |
| `muro.py`             | The wall of the cliff, beds of sandstone along the edge                                 |
| `export.py`,`pack.py` | Write `data/web/`. `../portada/unpack.js` reads it                                                    |

Order: as in the table. `terrain.py`, `ground.py` and `export.py` take an argument to do only a part. `shapes.py` and `grid.py` are shared pieces. Everything runs on the processor.

`scene.js` draws the ground and the sea, `build.worker.js` the buildings, `roca.js` the arch and the cliff, `ruinas.js` Huanchaca, `centro.js` the pier, the square, the cathedral and the stadium, `puerto.js` the port, `palmas.js` the palms, `aves.js` the birds. `muelles.mjs` has the outline of the quays, their edges and berths: the page and `shapes.py` read the same file. After changing it, run `terrain.py`, `buildings.py` and `export.py terrain` again.

Trees come from `portada/bosque.js`, the names of the water from `portada/nombresmar.js`, the tools for pieces by hand from `portada/`, the flights between places from `portada/viaje.js`: a change there shows here too.

## What is real and what is not

- **La Portada:** its place, direction and length are from the 2 m image: 68 to 71 m, as the 70 m that are published. The shape is from photos, by eye. It is 36.6 m high. **Many pages say 43 m**, but the proportions in the photos give 34 to 38 m over the water. We could not settle it, so no height is on the card. The back is seen in fewer photos than the front.
- **Cliffs:** the edge is from the 2 m image. The height is from the 30 m terrain, 35 to 49 m in most of it. The beds of rock are like those of the photos, not each in its place.
- **Huanchaca:** the plan is from one photo from straight above, heights by eye. Broken tops of walls are ours.
- **Cathedral:** the front, the tower and the side that shows over the roofs are from photos, with the outline of the map. The back has no photo and is ours. The two banks beside it and the white tower behind are simple shapes, also from photos.
- **Pier, clock, customs house, stadium:** outlines from the map, heights from photos. The cranes of the pier stand about where the photos show them. The colours of the panels and the seats of the stadium are not in their real order.
- **Port:** the lines of the quays and the breakwater are from the 2 m image, made straight. The map did not have the outer breakwater. The slabs, rails, lamps, bollards and blocks are ours. Ships, containers and cranes are made up. The long sheds are blue, as in the photos. The works to make it longer, begun in June 2026, are not drawn.
- **Outlines** of the other buildings and the streets are real.
- **Heights of buildings:** 488 from the map, 67,998 from Google, 17,438 by a rule. Where it can be checked Google is 4 m off, and 9.5 m for those over 20 m. On slopes, towers of Google without a shadow in the image are cut down.
- **Fronts** are made up. Hangars and large shops have no windows.
- **Trees and palms:** 21,914. The map says which trees are palms only for some. Half of the others in squares and by the sea are made palms, in the way of the photos.
- **Sea:** the white water is where the image has it, that morning. It moves in the shader.
- **Birds** are made up: 46, with the size of gulls and pelicans.

## How near each place holds

| Place                   | Convinces from       | Closer                                    |
| ----------------------- | -------------------- | ----------------------------------------- |
| La Portada              | 14 m over the sea    | The rock is soft from less than 60 m away |
| Cliffs                  | 30 m high            | Flat beaches, beds too even               |
| Huanchaca               | 34 m over the ground | Stones all alike                          |
| Pier                    | 26 m high            | Fine. The bank behind is a blur           |
| Square                  | 46 m high            | The other fronts are all alike            |
| Stadium, seafront       | 90 m over the roofs  | Fronts repeat                             |
| Port                    | 90 m high            | Quays without trucks or people            |
| City                    | 200 m high           | Fronts repeat                             |
| Morro Moreno, peninsula | 1,000 m high         | Image of 10 m, terrain of 30 m            |

`room` in `main.js` keeps the camera 14 m over the sea at La Portada, 26 m over the roofs at the pier and the square, 34 m at Huanchaca, 90 m in the rest of the city and 300 m outside.

## Left out

- **Mano del Desierto:** 57 km to the south. The page would have to grow by more than half, with little on the way, for one sculpture. It is also a work of an artist, Mario Irarrázabal.
- **Tropic of Capricorn monument:** a name on the map only. It is a recent work with authors.
- **The town of Mejillones:** only a name and its houses, seen from high up. The ground there has 10 m and no streets.
- The War of the Pacific is not told: a card is too short to be fair to it.

## Names

`places.mjs` has the names that are not in the menu: neighbourhoods, water, hills, health, universities, government, shops, towers and land. Each one is fixed to its point, always the same size, and hides when something covers it or when it does not fit. `far` and `near` say from how far it shows: hills and large neighbourhoods from high up, buildings only from near. In no view that we tried were they crowded, so there is no layer to turn them off apart from the button.

Santiago has a sign of its own under the horizon, in its true direction: 1,085 km in a straight line, measured from plaza Colón to plaza de Armas.

A hill on the horizon is named only where the terrain lets it be seen. Cerro Paranal and Cerro Armazones show from about 3,000 m. The telescope being built on Armazones: [ESO](https://elt.eso.org/).

Names and positions are from OpenStreetMap and Overture. These were checked in a second source:

- **Neighbourhoods:** Coviefi and La Chimba: [CREO Antofagasta](https://a.fme.cl/creo/201030-Estudio_de_Potencial_Urbano_Antofagasta.pdf). Bonilla and Jardines del Sur: [census districts](https://telencuestas.com/censos-de-poblacion/chile/2017/antofagasta/antofagasta/antofagasta). **The others come from the map only.**
- **Army and air force:** [Ministry of Energy](https://www.energia.gob.cl/noticias/antofagasta/3deg-brigada-acorazada-la-concepcion-se-suma-la-revolucion-solar-e-inaugura-proyecto-techos-solares-publicos?page=8), [Defensa.com](https://www.defensa.com/chile/v-brigada-aerea-fuerza-aerea-chile-cumple-27-anos).
- **Clínica Bupa:** [Superintendencia de Salud](https://www.superdesalud.gob.cl/registro/clinica-bupa-antofagasta/). **Bus terminal:** [Pasajebus](https://www.pasajebus.com/en/bus-terminal/terminal-de-buses-de-antofagasta).
- **Shops:** Parque Angamos: [Modaes](https://www.modaes.com/equipamiento/parque-arauco-apuesta-por-los-malls-regionales-en-chile-y-abre-en-antofagasta). Paseo La Portada: [environmental authority](https://snifa.sma.gob.cl/General/DescargarPdcReporte/3120) and [the shopping centre’s directory](https://paseolaportada.cl/tiendas/).
- **Towers:** [Icono](https://skyscraperpage.com/b58993), [Rapallo](https://www.diarioestrategia.cl/texto-diario/mostrar/1486800/almagro-construye-antofagasta-edificio-habitacional-alto-latinoamerica), [Pérez Zujovic](https://www.urbipedia.org/hoja/Torre_Edmundo_P%C3%A9rez_Zujovic).

Left out: heights of the towers (the sources do not agree), the neighbourhoods Miramar and Prat B (no position), an old name of a regiment, the prison, and the clinics Cumbres and La Portada.

## Weight and memory

- Computer: 11.6 MB of data to download. 1.4 GB of graphics memory, 0.54 of it the shadows.
- Phone (`?movil`): 5.5 MB of data. 0.28 GB.
- Memory is the sum of what the page asks from WebGL, counted on a computer. The browser and the screen take a little more. Not yet tried on a real phone.

## Sources of the cards

- **La Portada:** andesite below, marine sandstone and shells above, 31.27 ha, monument since 5 October 1990: [Meteored](https://www.meteored.cl/noticias/actualidad/la-formacion-rocosa-que-desafia-al-oceano-un-icono-natural-de-antofagasta.html), [Wikipedia](https://es.wikipedia.org/wiki/La_Portada). No way down to the beach: [CONAF](https://www.conaf.cl/parques/monumento-natural-la-portada/).
- **Cliffs:** birds, path of 45 to 60 minutes, closed some summers for the oystercatcher: [CONAF](https://www.conaf.cl/parques/monumento-natural-la-portada/).
- **Antofagasta:** 401,096 people in the commune, census of 2024: [Library of Congress of Chile](https://www.bcn.cl/siit/reportescomunales/comunas_v.html?anno=2026&idcom=2101). Port of the saltpetre and the silver of Caracoles, then copper: [Memoria Chilena](https://www.memoriachilena.gob.cl/602/w3-article-3296.html). Length and width are ours, measured on the buildings, from La Chimba to Coloso.
- **Seafront, water:** a few millimetres of rain, and the pipe of over 300 km, as told in a book of about 1900: [Wikipedia](https://es.wikipedia.org/wiki/Antofagasta). All of it from the sea since March 2025: [24 Horas](https://www.24horas.cl/conciencia-24-7/sostenibilidad/antofagasta-primera-ciudad-latinoamerica-agua-desalada), [Radio Agricultura](https://www.radioagricultura.cl/noticias/nacional/antofagasta-se-convierte-en-la-primera-gran-ciudad_20250326/). First plant in 2003: [Portal Minero](https://www.portalminero.com/ampliacion-de-la-planta-desaladora-permitira-a-aguas-antofagasta-cubrir-el-100-de-la-demanda-de-la-capital-regional).
- **Square:** [Wikipedia](<https://es.wikipedia.org/wiki/Plaza_Col%C3%B3n_(Antofagasta)>). The English page says 1912 for the clock.
- **Pier:** 1872 to 1880, first saltpetre loading pier: [Wikipedia](https://es.wikipedia.org/wiki/Muelle_Salitrero_Compa%C3%B1%C3%ADa_Melbourne_Clark). [Mundo Marítimo](https://mundomaritimo.cl/noticias/editor/8513) gives only 1872. Its length is left out: 198 m in one page, 148 m on the map. Customs house, made in Valparaíso in 1867, then Mejillones, here since 1888: [Ministry of Cultures](https://www.cultura.gob.cl/actualidad/museo-regional-de-antofagasta-inauguro-su-recorrido-virtual/).
- **Port and railway:** 1873, pulled by animals, Oruro in 1892, only freight today: [Wikipedia](https://es.wikipedia.org/wiki/Ferrocarril_de_Antofagasta_a_Bolivia). Breakwater begun in August 1920: [Portal Minero](https://www.portalminero.com/wp/puerto-de-antofagasta-rememora-inicios-de-construccion-a-mas-de-100-anos-de-su-historia). The contract is of 1918.
- **Huanchaca:** 1892 to 1902, more than 1,000 workers, why it closed: [Wikipedia](https://es.wikipedia.org/wiki/Ruinas_de_Huanchaca), [Universidad de Chile](https://revistas.uchile.cl/index.php/AICH/article/download/31198/32953/). The furnaces began to work in February 1893.
- **Morro Moreno:** about ninety species, plants of the fog: [CONAF](https://www.conaf.cl/parques/parque-nacional-morro-moreno/). The cactus: [Ministry of the Environment](https://clasificacionespecies.mma.gob.cl/wp-content/uploads/2019/10/Eulichnia_morromorenoensis.pdf). Height from OpenStreetMap; our terrain gives 1,152 m.
- **Peninsula:** both earthquakes end below it, and it acts as a barrier: [Delouis and others, 2009](https://www.csn.uchile.cl/wp-content/uploads/2016/11/BSSA-Tocopilla2007.pdf). Normal faults from north to south: [Journal of Maps](https://doi.org/10.1080/17445647.2013.867419). How fast it rises is left out: the studies do not agree.

## Sources for the cards and map

- The population is for the municipality. The dimensions are estimates from the map. [2024 census via BCN](https://www.bcn.cl/siit/reportescomunales/comunas_v.html?idcom=02101).
- The arch and the closed beach access. [CONAF](https://www.conaf.cl/parques/monumento-natural-la-portada/), [Meteored](https://www.meteored.cl/noticias/actualidad/la-formacion-rocosa-que-desafia-al-oceano-un-icono-natural-de-antofagasta.html).
- The first saltpetre pier. The two records give different dates for protection. [Chile Patrimonios](https://www.chilepatrimonios.gob.cl/index.php/ficha?doi=01PMN-2159), [Consejo de Monumentos](https://www.monumentos.gob.cl/monumentos/monumentos-historicos/molo-y-muelle-de-la-ex-compania-de-salitre).
- The water pipeline, the start of work on the breakwater and the workforce at Huanchaca. [Pipeline, p. 49](https://www.andesacd.org/wp-content/uploads/2012/10/El-mito-del-Silala.pdf#page=49), [PortalPortuario](https://portalportuario.cl/molo-de-abrigo-de-antofagasta-cumple-100-anos-desde-el-inicio-de-su-construccion/), [Minería Chilena](https://www.mch.cl/negocios-industria/rescatando-el-valor-historico-de-la-mineria-2/).
- Creation of Morro Moreno National Park. [Decree 5](https://www.bcn.cl/leychile/navegar?i=1012443).
- The clock tower in Plaza Colón. [Consejo de Monumentos Nacionales](https://www.monumentos.gob.cl/sites/default/files/articles-48024_doc_pdf.pdf#page=21), [Municipalidad de Antofagasta](https://turismo.municipalidadantofagasta.cl/tour/torre-reloj-plaza-colon/).
- Cargo from mining and from Bolivia, and the containers used for mineral concentrates. [Puerto Antofagasta](https://www.puertoantofagasta.cl/es/noticias/gerente-general-carlos-escobar-lo-que-decidamos-hoy-va-a-definir-el-puerto-que-antofagasta-tendra-para-las-proximas-generaciones), [Tipping containers](https://www.puertoantofagasta.cl/es/servicios/contenedor-volteo).

## Close detail

Compare `?v=plaza`, `?v=muelle`, `?v=costanera` and `?v=huanchaca` with the same link plus `&detalle=0`. The loader reuses the La Portada thumbnail. The shared city renderer reads the existing packed outlines and heights. The local profile covers 573 flat-roof buildings in the current extract around Plaza Colón, the historic pier, the waterfront and Huanchaca. It skips walls without windows, stone landmarks and pitched roofs. The arch, ruins and hand-built centre keep their original models.

The shades on north and west walls, roof fittings and balconies on west-facing tower walls are estimates. Coastal towers have twice the ordinary detail range. The retained instance data in `view.scene.detail.stats` is capped at 6 MB on mobile or 16 MB on desktop. The La Portada overview releases the city detail.

## Staged loading

Keep the high-rise skyline and the areas in `zones.js` in the first download. The rest of the coast loads in groups near the camera or its destination. Use `?etapas=0` to compare with a single load.

## Vegetation

The dry coastal canopy uses the existing mapped tree locations. The promenade palms keep their detailed mesh and share a frond profile with the other coastal pages. Compare `?v=plaza` with `?v=plaza&vegetacion=0`.

## Street names

`calles.js` selects label positions and directions from Overture Maps road segments in `data/raw/roads.parquet`, projected with `grid.py`. The names layer shows main avenues first, then connecting roads and central streets. The distance ranks are editorial choices.
