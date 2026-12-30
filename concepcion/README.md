# Concepción and Talcahuano from the sky

The mouth of the Biobío, the city on its north bank, the hills between them and the two bays of Talcahuano. The opening flight comes in from the ocean and ends over the bridges. The menu has eleven places.

The [live page](https://sobrevuela.cl/concepcion/) opens from the home page and the map of Chile.

## Local viewer

`PORT=5196 pnpm run view`, then http://localhost:5196/concepcion/. `?v=plaza` opens a place (`places.mjs`), `?movil` the scene for phones.

## Scripts

| File | What it does |
| --- | --- |
| `fetch.py` | Copernicus heights, Overture Maps, OpenStreetMap |
| `cells.py` | Google Open Buildings 2.5D, June 2023: height and presence of buildings every 2 m |
| `stack.py` | Ground colour from Sentinel-2: 8 November 2026 at 10 m, eight dates on a 5 m grid in the city |
| `far.py` | The horizon, 300 by 280 km |
| `terrain.py` | Heights without houses and trees, level of the water, distance to the shore, forest |
| `roads.py` | Distance to the edge of the streets and railways, and the list of the bridges |
| `ground.py` | Ground colour without houses, with lawns, car parks and beaches of the map |
| `fire.py` | Areas burnt between 28 December 2025 and 6 February 2026 |
| `puentes.py` | Bridges, piers, breakwaters and tanks, to `puentes.mjs` |
| `buildings.py` | 207,986 buildings: outline, height, roof, colour. Very deep ones in commercial use get blank walls, not windows |
| `rivers.py` | Room on the water for each river name, to `rios.mjs` |
| `export.py`, `pack.py` | Write `data/web/`. `../portada/unpack.js` reads it |

Run them in this order, through `heavy`. `terrain.py` and `export.py` take arguments to do only a part. After a change to the scene, make the menu pictures again from the project root: `heavy node tools/thumbs.mjs concepcion`, with CHROMIUM set.

`scene.js` draws the ground and the water, `build.worker.js` the buildings. By hand: `puentes.js` (bridges, piers, tanks), `hitos.js` (bell tower, arch, cathedral, theatre, memorial, stadium), `edificios.js` (Mallplaza Trébol, La Tortuga, Mercado Central), `huascar.js` and `barcos.js`. They use shared models and materials from `portada/`: a change there shows here too.

## Names

`places.mjs` holds the views, cards and fixed names. Bays, ocean and gulf are part of the general names. **Vista → Nombres de los ríos** starts off. To move a river name, edit `SITES` in `rivers.py` and run it.

A name must not blink. The name of a town ignores the roofs around it, only hills hide it. For the others, what is in the way counts after 0.4 s, and a hidden name rests 0.9 s (`portada/firme.js`).

Turn to 32° on the map grid for the sign to Santiago, 435 km in a straight line. The volcanoes on the horizon use the summit heights of OpenStreetMap. In the terrain grid each one is within 130 m of them.

## How closely the scene follows the map

- **Image:** there is no CBERS image of 2 m here. The ground holds from about 100 m high in the city. Outside it (Penco, Lirquén, Tomé, Quiriquina, Coronel) it has 10 m and no streets, so the camera stays about 420 m up there.
- **Outlines** of buildings, streets, railways, bridges, piers and mapped trees are real.
- **Heights of buildings:** 2,106 come from the map. Most others in the city come from Google, with a mean error of 3.1 m on those we could check, and 13 m over 20 m. Outside the city houses get one or two made-up floors.
- **Torre del Centro:** the map says 112 m. The model has 105 m, from its 27 floors. The card does not give a height.
- **New railway bridge:** the line and the length are real. The 60 spans, the 13 m masts and the 9.5 m over the water are estimates from photos.
- **Old railway bridge:** real line, spacing of the columns by eye.
- **Huáscar:** its place is on the map. The bow to the north-northeast was deduced from photos. Masts, turret and boats by eye.
- **Memorial 27F:** eight towers of 23 m, as published. The place of each tower is by eye.
- **Cathedral, bell tower, arch, theatre, stadium:** real outlines or places, details from photos.
- **Mallplaza Trébol:** outline of the map; roofs, galleries of glass and halls placed over a picture from above. Heights by eye and from Google. The works that began in June 2026 are not shown, nor is the car park building to the north-west. Kiosks in the car parks are left out.
- **La Tortuga:** size from a picture from above. The 27 m of the shell and the 33 m of the block are estimates from one photo.
- **Mercado Central:** as it stands since the fire of 2013, bare arches over an empty floor. Outline of the map, 18.5 m high by eye, twelve arches.
- **Water levels:** the sea at 0, the river climbs inland, each lake has its own level.
- **Burnt houses:** 1,179 outlines inside the areas burnt in the summer of 2026 are left out. Some may stand, and others may be rebuilt. No card mentions it.
- **Made up:** cargo ships, fronts, most roof colours, and part of the trees.

## How near each place holds

| Place | Convinces from | Closer |
| --- | --- | --- |
| Huáscar | 20 m | Plain deck houses |
| Railway bridges | 35 m | Fine |
| University, theatre | 30 m | The other buildings of the campus are generic |
| Mallplaza Trébol, La Tortuga, Mercado Central | 110 m | Plain walls, no signs |
| Plaza and cathedral | 60 m | No fountain in the square, generic fronts |
| San Vicente, Huachipato, refinery | 250 m | Sheds and tanks only. No blast furnace, no pipes, no cranes |
| ASMAR | 300 m | Rough quays, no dry docks |
| Penco, Lirquén, Quiriquina | 450 m | No streets on the ground |
| Mouth of the river | 900 m | Sand bar of November 2026. It moves |

## Measured

- Download: 17.1 MB on a computer, 11.6 MB with `?movil`.
- Graphics memory, added up from the calls of the page: 1.34 GB on a computer (0.54 are shadows) and about 0.31 GB with `?movil`.
- Opening flight on the computer: 60 frames per second, 99% of the frames under 17 ms.
- 630 views on each screen size: no name on top of another, no jump and no change of size while turning, moving and zooming. The names on the water are not in this count.
- Opening flight: the name Concepción went from 138 changes to 2.
- 110 flights between places: 2.6 to 7.3 s, one climb each, never under 40 m over the ground or the roofs.

## Sources of the cards

- Biobío: [length and width](https://en.wikipedia.org/wiki/Biob%C3%ADo_River), [Puente Industrial](https://www.infraestructurapublica.cl/el-mas-largo-de-chile-por-ahora-entra-en-operaciones-el-puente-industrial-sobre-el-biobio/), open since September 2025.
- Railway bridges: [Wikipedia](https://es.wikipedia.org/wiki/Nuevo_puente_ferroviario_Biob%C3%ADo_en_Concepci%C3%B3n), [CNN Chile](https://www.cnnchile.com/pais/inauguran-etapa-inicial-nuevo-puente-ferroviario-concepcion-asi-funcionara/), [first train](https://www.biobiochile.cl/noticias/nacional/region-del-bio-bio/2025/07/21/biotren-realiza-primer-viaje-por-nuevo-puente-ferroviario-sobre-rio-bio-bio.shtml). Sources disagree on the length of the tunnel, so the card leaves it out.
- Lagoons: [decree of the sanctuary](https://www.bcn.cl/leychile/navegar?idNorma=1173275).
- Cathedral: [BioBioChile](https://www.biobiochile.cl/noticias/sociedad/curiosidades/2017/02/11/los-9-misterios-que-se-esconden-en-la-catedral-de-concepcion.shtml).
- University: [Memoria Chilena](https://www.memoriachilena.gob.cl/602/w3-article-3371.html).
- Theatre: [Dezeen](https://www.dezeen.com/2018/07/27/architecture-smiljan-radic-eduardo-castillo-gabriela-medrano-teatro-regional-del-biobio-chile-concepcion/), [prize](https://radionuevomundo.cl/2026/03/smiljan-radic-arquitecto-de-teatro-biobio-obtiene-el-premio-pritzker-2026/?print=pdf). Memorial: [La Tercera](https://www.latercera.com/la-tercera-pm/noticia/el-abandonado-memorial-del-terremoto-del-27f-en-concepcion-cumple-nueve-anos-esperando-ser-restaurado/H67THLUP3ZAELC76OUXDEXSTDI/). Earthquake: [Ohio State](https://news.osu.edu/researchers-show-how-far-south-american-cities-moved-in-quake/).
- Talcahuano: the strip of about 2 km was measured on the map, 2.2 to 2.4 km at its narrowest. Furnace: [BioBioChile](https://www.biobiochile.cl/noticias/nacional/region-del-bio-bio/2024/09/16/el-ultimo-arrabio-que-sale-se-apaga-alto-horno-de-huachipato-y-pone-fin-a-74-anos-de-historia.shtml).
- Huáscar: [Wikipedia](https://en.wikipedia.org/wiki/Hu%C3%A1scar_(ironclad)). It is a memorial for Peru and Chile: keep the card even-handed.
- Mallplaza Trébol: [name and works](https://chocale.cl/2026/07/tiendas-gastronomia-y-entretencion-inician-ampliacion-de-mallplaza-trebol-en-el-gran-concepcion/). Mallplaza Premium Outlets, before Mirador Biobío: [Chocale](https://chocale.cl/2026/04/mallplaza-inauguro-su-primer-outlet-en-el-pais-esta-en-concepcion/). Mercado Central: [The Clinic](https://www.theclinic.cl/2026/07/28/aprueban-anteproyecto-de-recuperacion-del-mercado-central-de-concepcion-asi-sera-la-nueva-cara-del-monumento-historico-tras-incendiarse/), still a project in 2026.
- Quiriquina: [Wikipedia](https://en.wikipedia.org/wiki/Quiriquina_Island). Penco: [Memoria Chilena](https://www.memoriachilena.gob.cl/602/w3-article-573.html).

## Sources for the cards and map

- The river as a frontier and the two lagoons. [Memoria Chilena](https://www.memoriachilena.gob.cl/602/w3-article-92262.html), [Map of the frontier](https://ediciones.uct.cl/wp-content/uploads/Los-mapuches-del-siglo-XVIII-1.pdf#page=14), [Municipal plan, p. 24](https://www.cultura.gob.cl/redcultura/wp-content/uploads/sites/69/2023/06/pmc-san-pedo-de-la-paz-2020-2024.pdf#page=24).
- The two hill heights at the river mouth come from OpenStreetMap. [Hualpén](https://www.openstreetmap.org/#map=13/-36.76/-73.18).
- The proclamation and the Mexican gift to the university. [Universidad del Bío-Bío](https://revistas.ubiobio.cl/index.php/RU/article/download/484/447/1939), [Atenea](https://revistas.udec.cl/index.php/atenea/article/download/12868/11046/33463#page=3).
- The port and naval base. [Chilean Navy](https://www.armada.cl/dos-mil-deportistas-de-diversos-lugares-del-pais-participaron-en-la).
- Hualpén and the crew of the Dresden. [Consejo de Monumentos Nacionales](https://www.monumentos.gob.cl/sites/default/files/articles-48024_doc_pdf.pdf#page=72), [Armada de Chile](https://www.armada.cl/tradicion-e-historia/efemerides-navales/marzo/14-de-marzo-de-1915).
- The two halls and the translucent exterior of the theatre. The towers are part of the memorial next door. [Teatro Biobío](https://blog.teatrobiobio.cl/teatro-biobio-gana-el-premio-aporte-urbano-2026-como-mejor-proyecto-de-infraestructura-urbana-del-pais/), [La Tercera](https://www.latercera.com/la-tercera-pm/noticia/el-abandonado-memorial-del-terremoto-del-27f-en-concepcion-cumple-nueve-anos-esperando-ser-restaurado/H67THLUP3ZAELC76OUXDEXSTDI/).
- The beach at Penco and the location of Fort La Planchada. [Ministry of the Environment](https://gefhumedales.mma.gob.cl/wp-content/uploads/2025/03/Ruta-Patrimonial-Humedales-Urbanos-del-Biobio.pdf#page=29), [Consejo de Monumentos Nacionales](https://www.monumentos.gob.cl/sites/default/files/articles-48024_doc_pdf.pdf#page=72).

## Close detail

Compare `?v=plaza` and `?v=udec` with the same links plus `&detalle=0`. The loading screen reuses the Biobío thumbnail. The centre and university area use arcades on mapped shopfronts, bands on tall buildings and timber trim on eligible gabled houses. Two smaller selections include the surroundings of the theatre and the Huáscar. Only a few generic buildings qualify there. The hand-built landmarks keep their own models. The outlines, heights and building classes come from the existing local extract. The trim, columns, skylights and rooftop equipment are estimates.

The current selection has 516 eligible buildings on desktop and 515 in the light scene. The extra instance buffers have a 6 MB limit in the light scene and 16 MB on desktop. Inspect `view.scene.detail.stats`. The overview releases them.

## Staged loading

The first download covers the stops, taller buildings and the areas in `zones.js`. The mobile packs use the same local footprint cutoffs as the worker. The full roof grid is available before outlying districts arrive. Use `?etapas=0` to compare with a single load.

## Vegetation

The transition profile has a narrower crown and a warmer green than Valdivia. The mapped tree types still select broadleaf, conifer and palm shapes. Compare `?v=udec` with `?v=udec&vegetacion=0`. The first group covers the stops. The remaining groups load during the flight. Use `&etapas=0` to load the full file at once.

## Street names

`calles.js` selects label positions and directions from Overture Maps road segments in `data/raw/roads.parquet`, projected with `grid.py`. The names layer shows main avenues first, then connecting roads and central streets. The distance ranks are editorial choices.
