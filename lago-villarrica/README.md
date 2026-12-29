# Lake Villarrica from the sky

The lake with a town at each end, Villarrica and Pucón, and the volcano between them and lake Calafquén. The crater is made by hand from a measured plan. The opening flight takes 72 seconds: around the crater, down to Villarrica and the start of the river Toltén, and along the lake to the black beach of Pucón. The menu has ten places.

The [live page](https://sobrevuela.cl/lago-villarrica/) opens from the home page and the map of Chile.

What it has that `lago-llanquihue` does not: an open crater to look into, the grey tracks of the lahars down to two lakes, three volcanoes in a line, and two towns with different stories on the same lake.

## Local viewer

`PORT=5196 pnpm run view`, then http://localhost:5196/lago-villarrica/. `?v=crater` opens a place (`places.mjs`), `?movil` the scene for phones.

## Scripts

| File | What it does |
| --- | --- |
| `fetch.py` | Copernicus heights, Overture Maps, OpenStreetMap |
| `cells.py` | Google Open Buildings 2.5D: height and presence of houses |
| `stack.py` | Ground colour from Sentinel-2: 25 December 2024 at 10 m, eight dates on a finer grid in the towns |
| `far.py` | The horizon, 300 by 260 km |
| `terrain.py` | Heights without houses and trees, level lakes, distance to the shore, where there is forest |
| `roads.py` | Distance to the edge of the streets |
| `ground.py` | Ground colour without houses, black beaches, one blue for each lake |
| `reg.py`, `crater.py` | Fit the plan of the crater to the map, and model it at 1 m from the lines in `crater.json` |
| `buildings.py` | 143,901 buildings: outline, height, roof, colour |
| `orillas.py` | Bridges, piers, ski lifts and parasols, written to `orillas.mjs` |
| `export.py`, `pack.py` | Write `data/web/`. `../portada/unpack.js` reads it |
| `rivers.py` | Put each river name in the middle of the water and write `rios.mjs` |

Run them in that order. `export.py` takes the parts to do. After changing the scene, make the menu pictures again from the project root with `heavy node tools/thumbs.mjs lago-villarrica` and CHROMIUM set.

`scene.js` draws the ground, the snow and the water. `piedra.js` is the texture of the lava, `hotel.js` the Gran Hotel, `orillas.js` the shore, `barcos.js` the boats, `build.worker.js` the houses. The forest is `portada/bosque.js`, and the trips between places are `portada/viaje.js`: a change there shows here too.

## Names

`places.mjs` has the views, cards and fixed labels. The lakes that are far away have a label. Near ones have their name on the water. **Vista → Nombres de los ríos** starts off. `../portada/nombresagua.js` is the one of Valdivia with the height of each lake or river.

The horizon names Lanín, Llaima, Lonquimay, Sollipulli, Mocho-Choshuenco and Puyehue-Cordón Caulle when no hill hides them. Santiago is 672 km away in a straight line, at 12° on the grid. Cerro Cañi and Cerro Chaquilcura have no height: the map gives none.

150 views in each of the two sizes of screen, turning, moving and zooming around every place: no label on top of another.

## How closely the scene follows the map

- **Crater:** the lines of equal height of Fig. 1a of Rosenblatt and others (2022), from a drone survey of January 2020. Its rim, pit and terrace follow the plan. The rock, snow and colours are made up. The bottom has no lava. Nothing on the page shows the activity of the volcano. The crater changes over the years.
- **Terrain:** 30 m, a little soft on the ridges.
- **Outlines** of houses, streets, bridges and piers are real. Railings and pillars are made up.
- **Heights of houses:** 87 come from the map. The others come from Google, with a mean error of 2.2 m on those, and 11 m for the few over 20 m. The buildings in front of the hotel had false heights and were set by eye.
- **Gran Hotel Pucón:** by hand from photos, looked at only.
- **Fronts, colours, boats, cars, parasols** and most trees are made up.

## How near each place holds

| Place | Convinces from | Closer |
| --- | --- | --- |
| Crater | 60 m over the rim | The rock looks like dry mud |
| Hotel and beach | 45 m high | Fine, but the wings at its sides are plain blocks |
| Bridges of the Toltén | 80 m over the river | Simple deck |
| La Poza | 180 m high | Large plain buildings behind |
| Villarrica | 250 m high, better from 500 m | Repeated fronts, grey centre, a pale patch of ground at the point |
| Licán Ray, Coñaripe | 500 m high | Only 10 m of image, small houses |
| Mouth of the Trancura | 300 m high | Flat green |
| Ski centre | 1,500 m away | The lifts are almost invisible, the snow blurs |

`room` in `main.js` keeps the camera 25 m over the crater, 100 m over the towns and 230 m elsewhere. The camera stays inside a box from Villarrica to the valley of Pucón and from the north shore to Coñaripe.

## Weight and memory

- Computer: 15.3 MB of scene data. About 1.33 GB of graphics memory.
- Phone (`?movil`): 8.5 MB. About 0.30 GB of graphics memory.
- The menu pictures add 0.15 MB. Memory is the sum of what the page asks from WebGL, counted on a computer. Not tried on a real phone.

## Sources of the cards

- **Pucón:** fort of 27 February 1883: [Interpatagonia](https://www.interpatagonia.com/pucon/historia.html), [Wikipedia](https://en.wikipedia.org/wiki/Puc%C3%B3n). Hotel by the state railways: [Memoria Chilena](https://www.memoriachilena.gob.cl/602/w3-article-543974.html), [Geocrítica](https://www.ub.edu/geocrit/sn/sn-418/sn-418-12.htm). They say 1934 or 1935, so the card says the middle of the thirties.
- **Trancura, Toltén, lake:** Wikipedia on the [lake](https://en.wikipedia.org/wiki/Lake_Villarrica) and the [river](https://en.wikipedia.org/wiki/Tolt%C3%A9n_River), [Ministry of the Environment](https://mma.gob.cl/wp-content/uploads/2017/12/Tolten.pdf). Passengers by train and boat: [Biblioteca Nacional](https://www.bibliotecanacionaldigital.gob.cl/bnd/629/w3-article-613328.html). The level of 213 m is from the terrain.
- **Villarrica:** The military expedition of 1883 and resistance by Epulef are documented in [Memoria Chilena](https://www.memoriachilena.gob.cl/602/w3-article-96472.html). Foundation in 1552 and destruction in 1602 are described by [Interpatagonia](https://www.interpatagonia.com/villarrica/historia.html).
- **Crater:** plan and drone survey: [Rosenblatt and others, 2022](https://doi.org/10.1007/s00445-022-01607-y). Lava lake and the crater as a horn: Johnson and others, 2018, and Watson and others, 2019, in Geophysical Research Letters and Eos.
- **Volcano:** Rucapillán and height: [Wikipedia](https://en.wikipedia.org/wiki/Villarrica_(volcano)). Lahars of 1971: [Naranjo and Moreno, 2004](https://biblat.unam.mx/en/revista/boletin-servicio-nacional-de-geologia-y-mineria/articulo/laharic-debris-flows-from-villarrica-volcano) for the north, [a thesis of the UCSC](https://tesis.ucsc.cl/bitstreams/41611449-6fa2-4597-842e-604e436aceaa/download) for the rest. Park of 1940: [Wikipedia](https://en.wikipedia.org/wiki/Villarrica_National_Park).
- **Three volcanoes:** [Wikipedia](https://en.wikipedia.org/wiki/Villarrica_(volcano)). The map uses 3,776 m for Lanín.
- **Licán Ray:** [Interpatagonia](https://www.interpatagonia.com/licanray/licanray-peninsula-ziwilwe-playas-y-arco-de-piedra.html). Who looks after the peninsula is left out: sources disagree.
- **Coñaripe:** March 1964, about half of the village destroyed. The older article misdates the eruption. [La Tercera](https://www.latercera.com/que-pasa/noticia/de-la-destruccion-de-conaripe-a-los-28-muertos-de-1971-estas-son-las-peores-erupciones-del-volcan-villarrica/BMCFGEY5TZE4BJEWI4T6GIU47Q/), [T13](https://www.t13.cl/noticia/actualidad/nacional/las-principales-erupciones-que-ha-tenido-el-volcan-villarrica). The number of dead is left out: 22 to 27.
- **Left out:** the origin of the water at Ojos del Caburgua, guests of the Hotel Antumalal, and the coat of arms with the island. Not confirmed well enough.

## Sources for the cards and map

- The map uses the lake centre and the local spelling of the island name. [GeoNames](https://www.geonames.org/3894273/lago-colico.html), [Visit Villarrica](https://www.visitvillarrica.cl/que-visitar/isla-aillaquilen-1516649512_1516719850/).
- Height of Lanín and branches of the Toltén. [Smithsonian](https://volcano.si.edu/volcano.cfm?vn=357122), [River basin](https://mma.gob.cl/wp-content/uploads/2017/12/Tolten.pdf#page=7).
- The accounts of the lahar differ on the date and hour. [Michigan Tech](https://www.geo.mtu.edu/volcanoes/boris/mirror/mirrored_html/Villa_1963.html), [T13](https://www.t13.cl/noticia/actualidad/nacional/las-principales-erupciones-que-ha-tenido-el-volcan-villarrica).
- Villarrica serves nearby towns. Its waterfront runs for 1.8 km to the road to Pucón. [Municipality](https://www.munivillarrica.cl/historia/), [Local development plan](https://www.munivillarrica.cl/wp-content/uploads/2023/07/pladeco_2023.pdf#page=50), [Municipal tourism association](https://www.municipalidadesturisticaschile.cl/ilustre-municipalidad-de-villarica/).
- The beach and hot springs at Coñaripe. [Chile Travel](https://chile.travel/atractivos/conaripe/).

## Border with Argentina

From the repository root, run `python tools/borders.py lago-villarrica` after exporting the terrain. It uses the shared OpenStreetMap ways in `chile/data/raw/frontera.json` from `chile/lineas.py`. The line follows the terrain and has its own switch in Vista.

## Optional roof details

The building worker passes selected outlines near Pucón and the Toltén outlet to the detail layer. The range is 1.7 times the city range to suit the higher camera. Shop parapets and shed roofs are excluded. Colours, trim and fixtures are illustrative. They use the existing building data. Compare `?v=pucon`, `?v=tolten` with the same links plus `&detalle=0`. The shared cache limits instance buffers to 4 MB on mobile and 10 MB on desktop.

## Staged loading

Keep the Villarrica and Pucón roof grids and both eaves areas in the first download. Group the remaining tiles by location so a flight across the lake can change their priority. Use `?etapas=0` to compare with a single load.

## Vegetation

The temperate canopy colours follow the aerial image. Keep the existing tree mask and the altitude cutoff on the volcano. Compare `?v=pucon` with `?v=pucon&vegetacion=0`. The first group covers the stops. The remaining groups load during the flight. Use `&etapas=0` to load the full file at once.

## Local ground maps

The opening flight starts at the crater. Start each town map and its road mask within 9.5 km of the camera, its aim or a selected stop. Blend both together. Keep both town maps for direct links.

Use `?etapas=0` to load all maps at startup. Run `node tools/cercania.mjs lago-villarrica` from the repository root to check the menu, direct links, interrupted trips and retry.
