# Valparaíso and Viña del Mar from the sky

One flight over the whole bay: from Laguna Verde to the river Aconcagua, and inland to the edge of Quilpué and Placilla. 230,000 buildings on 24 by 23 km.

- `PORT=5181 pnpm run view`: open http://localhost:5181/valparaiso/. Add `?movil` for the phone scene.

## Scripts

| File                       | What it does                                                                             |
| -------------------------- | ---------------------------------------------------------------------------------------- |
| `cells.py`, `fetch.py`     | Outlines and streets of Overture Maps, heights of Google Open Buildings 2.5D, Sentinel-2 |
| `cbers.py`, `reg.py`       | The image of 2 m of 17 November 2025, and where it falls against Sentinel-2              |
| `oam.py`                   | Two drone images, for the colour of about 1,500 roofs                                    |
| `far.py`                   | The horizon                                                                              |
| `terrain.py`               | Heights: Copernicus of 30 m without the buildings, with streets level from side to side  |
| `tracks.py`                | The cut of each funicular, and level ground for the stadiums and the Quinta Vergara       |
| `ground.py`                | Ground colour, and the same without houses                                               |
| `roads.py`                 | Distance to the nearest street                                                           |
| `roofs.py`, `buildings.py` | Outline, height, kind of roof and colours of each building                               |
| `fire.py`                  | The ground burnt in February 2024, and the houses that are gone                          |
| `heroes.py`                | Known buildings with their own height, walls or shape, and terraced buildings            |
| `trees.py`, `rocks.py`     | Trees and bushes, and the rocks of the shore                                             |
| `export.py`, `pack.py`     | Write `data/web/`. `../portada/unpackraw.js` reads it                                                  |

Order: `cells`, `fetch`, `cbers 2025 1 2 3 4 0`, `oam`, `far`, `terrain`, `tracks`, `reg 2025`, `ground sharp`, `ground bare`, `roads`, `fire`, `buildings`, `trees`, `export`, `rocks`. The file `index.json` with the sizes comes from `pack.manifest()`, so run `export.py extras` last. INPE is slow: the image of 2 m takes about a quarter of an hour. The rest takes seconds to a few minutes, on the processor. The heights in `data/raw/dem` are the same files as in `santiago/data/dem`.

`pieces.js` and `heroes.py` have what is modelled by hand from photos: 17 funiculars, port cranes, containers, piers, plaza Sotomayor with the navy headquarters and its monument, the Congress, the Turri clock, the Lutheran church, the Palacio Baburizza, the stadiums of Playa Ancha and Sausalito, the Quinta Vergara, the Castillo Wulff, the casino, the Reloj de Flores, the flower gull of Reñaca and the terraced buildings of Reñaca and Concón. They have the right place, size and general shape, not the detail. Several funiculars are closed today. The flower clock always shows ten past ten.

The names on the map are in `places.mjs`, with positions from OpenStreetMap. Dark ones are places of the menu and can be clicked, light ones are buildings, squares and beaches, and green ones are areas.

## What is real and what is made up

- Real: outlines, position, streets, terrain (30 m), ground, and the colour of 97 % of the roofs, measured in the images.
- Heights: 451 from OpenStreetMap, 7,596 from its number of floors, 206,388 from Google (June 2023) and 14,589 with none. Checked against tagged buildings left out: 2.5 m of error on average, 8.9 m in towers over 30 m.
- Made up: the colour of the walls, except the buildings of `heroes.py`. The proportions of the colours come from photos. Also windows, balconies, stilts and the shape of the roofs.
- Trees: 6,696 from OpenStreetMap. The others, about 535,000, stand where the images are green.
- Rocks: the rocky shore is where the map has no beach, pier or port. Each rock is made up.
- Port: the cranes are roughly where the image of November 2025 shows them. The containers are made up.
- Lower stations of the funiculars Concepción, El Peral and Reina Victoria: from the rise in Wikipedia, because the terrain is too soft there.

## How close the camera goes

150 m from any house (`GAP` in `main.js`, `clear` in `scene.js`): from nearer the houses look like repeated boxes. Over the sea it can fly low. A few places of the menu go closer, with `near` in `places.mjs`, and the distance grows back as somebody moves away.

## The fire of February 2024

The heights are from June 2023, and the outlines of Google and Microsoft have no date. `fire.py` finds the burnt ground with Sentinel-2 of 18 January and 12 February 2024. In the streets that got much darker (5,643 buildings) it takes out the 1,531 whose outline shows the same bare earth inside and around in the image of November 2025. There every standing roof is new and bright, so this works well enough. In the other streets old roofs look like earth too, so nothing is taken out. Houses built after 2023 on other plots are missing.

## Graphics memory

About 1.2 GB on a computer, most of it the shadow map, and 0.25 GB on a phone, measured with `?movil` on a computer. The phone scene has images of half size, half the points of the ground, one tree in three, no buildings under 45 m² and a smaller shadow map. Downloads: 17 MB and 12 MB.

The recorded flight for phones without 3D comes from `sh portada/movil.sh valparaiso`, and the panel of the home page from `portada/valparaiso.mjs`.

## Sources for the place cards

[Chile Travel](https://chile.travel/atractivos/quinta-vergara/) describes the festival and the museum in the Quinta Vergara. The [municipal walking tour](https://visitavina.munivina.cl/tour-parque-quinta-vergara/) also covers the Vergara family and the park.

## Street fronts and the Marga Marga

`landmarks.js` uses the local UTM grid of `grid.py` (19S, east and south). The footprints and road axes come from the local Overture extract. For full replacements, `build.worker.js` skips the original walls and roof by their first packed vertex. Check those corners after repacking buildings. The original outlines still contribute to camera clearance. The Viña and bay terrain grids share the same channel profile. Only the Valparaíso inset needs the correction under the naval headquarters.

- Plaza Sotomayor: [former Intendencia](https://www.monumentos.gob.cl/sites/default/files/ex_intendencia_de_valparaiso.pdf#page=2), the plaza photographs in the local photo study and [Hotel Reina Victoria](https://www.booking.com/hotel/cl/reina-victoria.es.html). The slope behind the plaza and the steps, dormers and proportions of the mansards are estimates.
- [La Sebastiana](https://www.chile.travel/blog/las-3-casas-del-poeta-pablo-neruda/) and [the cathedral](https://sanpablochile.cl/blogs/news/catedral-de-valparaiso-region-de-valparaiso). The curved windows, tower, dome and heights are approximate.
- Viña: [Cerro Castillo](https://patrimonio.bienes.cl/patrimonio/palacio-presidencial-de-cerro-castillo/), the local Casino photos, [municipal tourism inventory](https://www.munivina.cl/wp-content/uploads/2025/10/INFORME-FINAL_-PLADETUR-VDM.pdf#page=82) and [Mall Marina](https://www.mallmarina.cl/sobre-mall-marina). The façades, number of bays, roof lights and colours are visual estimates. The three matching apartment footprints east of [El Sol](https://visitavina.munivina.cl/playa-el-sol/) have estimated balconies and floor counts. No development name is assumed.
- [Larraguibel and Huaso](https://www.munivina.cl/noticias/trabajos-de-limpieza-y-restauracion-de-monumento-a-larraguibel-fue-valorado-por-alcaldesa-virginia-reginato/) at [OSM way 1239806384](https://www.openstreetmap.org/way/1239806384). The sculpture is a simplified silhouette. The pool radius is approximate.
- `marga.js` follows the water polygon and nine road crossings from Puente Casino to Alonso de Riveros. Water narrows upstream of Villanelo. The water level, bed depth, exposed banks, palm spacing, deck widths, railings and piers are estimates for one static view. The model does not simulate tides or floods.

## Seafront details

The local Overture building outlines locate the Miramar, Tierra de Fuego and Edificio A. The front of Edificio A is west of the campus label. The two curved casino wings keep their packed shells. The new balconies face the sea. The footprint below the Brunet label spans several volumes, modelled as a single castle.

- [Miramar aerial view](https://www.df.cl/empresas/industria/emblematico-hotel-sheraton-miramar-cumple-20-anos-remodelando-sus-142) and [structural engineer’s project sheet](https://renelagos.com/wp-content/uploads/2021/05/Brochure_RLE_Comprimido.pdf#page=65). The bay widths, roof equipment, terrace and pool are estimates.
- [Tierra de Fuego at 8 Norte](https://puranoticia.pnt.cl/regiones/conflicto-por-la-concesion-de-la-playa-acapulco-de-vina-del-mar-devela), [casino hotel](https://www.diarioestrategia.cl/texto-diario/mostrar/1107891/enjoy-adjudica-licitacion-4-cinco-casinos-disputa), [Castillo Brunet](https://www.monumentos.gob.cl/monumentos/monumentos-historicos/castillo-brunet) and [Casa Central](https://secretariageneral.usm.cl/wp-content/uploads/2024/10/Informe-salida_Fase-1_preparatoria-para-actualizacio%CC%81n-Estatutos.pdf#page=8). The masonry, window spacing, towers, stairs and gardens approximate the silhouettes. The clock is fixed.
- [Muelle Vergara gallery](https://www.latercera.com/noticia/galeria-reinauguran-muelle-vergara-vina-del-mar/) and [Parque Borde Costero](https://visitavina.munivina.cl/playa-el-sol/). The pier uses the existing deck polygons. The walks in `promenade.js` follow simplified beach edges and road lines from the local extract. Paths, planting, rocks, street furniture, crane details and summer umbrellas are illustrative.

## Ascensor Concepción and Paseo Gervasoni

Open `?v=ascensor` or choose Ascensor Concepción. The camera and public ID are unchanged. The station uses the red cladding and wood trim in [the 2026 photograph](https://commons.wikimedia.org/wiki/File:Ascensor_Concepci%C3%B3n_en_2026.jpg). The car braces, yellow track hardware and planting refer to [the two cars seen from below](https://commons.wikimedia.org/wiki/File:Ascensor_Concepci%C3%B3n,_Valpara%C3%ADso_-_ambos_carros.JPG). The track-facing openings, roof, dimensions and planting are estimates.

The church openings use the existing church model. Overture pedestrian and step lines from the local roads extract locate the Atkinson railing, steps and Escalera Piano in `gervasoni.js`. Railing offsets, tread spacing, keys, benches, lamps, plantings and colours are estimates. The terrain smooths the actual grade.

## Neighbourhood detail

Open `?comparar&v=barrio` and select any of the 15 review stops. The switch hides the additional building detail, walks and shrubs and restores the simpler station without changing the camera. The track clearance stays in both versions. Labels start off in this mode. Ordinary links and the photo menu keep their original destinations.

`barrios.js` selects 1,282 generic footprints in the current extract by first corner, once per building. The areas include Concepción, Alegre, Sotomayor, the port, Artillería, La Sebastiana, Santa María, Congreso, Reloj de Flores, Castillo Wulff, Casino, Muelle Vergara, Quinta Vergara and Reñaca. The shared generator uses existing heights and roof slopes. Painted fronts, stone colours, glazed bands, warehouse doors and balconies are illustrative. Bespoke landmarks keep their own geometry.

The flight prepares 85 m tiles for the camera and destination. Fine detail starts at 320 m (250 m on mobile), simplified fronts at 540 m. A 22 m margin avoids repeated changes near a boundary. Beyond 730 m from both cameras the tile geometry is released. Street furniture and plants appear within 460 m. The instance cache holds up to 17 MB on mobile or 57 MB on desktop, reserving a further 3 MB for the walk and plants. Inspect `view.scene.barrio.stats` for instance bytes and the separate street estimate. These figures exclude the base scene, GPU copies and temporary allocations.

## Loading screen

The shared loader reuses the bay thumbnail from the menu. Downloaded bytes account for the first 60% of progress. Completed building jobs take it to 97%, followed by the landmarks and camera setup. These weights describe stages, not elapsed time. The closing fade does not wait for optional close detail. To turn off close detail for iPhone Safari on both pilot pages, set `disableOnIphone` in `portada/detalle.js` to true and rebuild.

## Staged loading

The viewer and static build derive the stages from the published building, tree and terrain files. No new data release is required. Keep the original `buildings.bin` for old links, captures and the single-stage comparison. The build stores both variants, but a visitor downloads only one.

- `stages.mjs` keeps a complete tile in the first view if it contains a building at least 40 m tall or an outline starting within 900 m of a menu target or 120 m of a detail zone. These distances are display choices. Both variants include the highest roof in every 20 m cell, even for deferred or hidden buildings. The mobile pack skips the same footprints under 45 m² as the original worker.
- After the first draw, `portada/etapas.js` prioritises groups near the camera or the destination. It prepares up to two groups at a time on phones and three on desktop. A slow download does not block navigation. A failed group can retry without reloading the flight.
- Desktop starts with the mobile bay, road and horizon textures and replaces them with full resolution images. This costs extra bytes over a complete visit. The detailed insets and phone textures download once.
- Compare `?v=cerros` and `?v=cerros&etapas=0`. The separate `detalle=0` switch still controls architectural detail. Wait for `view.done && !view.busy` and check `view.scene.background.failed === 0` for the final view. Test the menu during loading and run `node tools/startup.mjs` for the interrupted download case.

## Vegetation

The Mediterranean profile shares its colours with Santiago. Keep the exclusions around the ascensor and the estero. The palm fans share their geometry with Iquique. Compare `?v=costa` with `?v=costa&vegetacion=0`. The first group covers the stops. The remaining groups load during the flight. Use `&etapas=0` to load the full file at once.

## Street names

`calles.js` selects label positions and directions from Overture Maps road segments in `data/raw/roads.parquet`, projected with `grid.py`. The names layer shows main avenues first, then connecting roads and central streets. The distance ranks are editorial choices.
