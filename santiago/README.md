# Santiago from the sky

A 3D view of Santiago, Chile: Costanera Center in front of the Andes, Cerro San Cristóbal and downtown. Built from open map data with three.js.

- `pnpm run view`: open the page at http://localhost:5180/santiago/. It plays the flyover. The menu at the top left shows 45 places with pictures, and the labels on the map also fly there. The Vista menu at the top turns on the morning light, metro and train lines, the borders of the districts and the names. Once the metro is on, a second switch adds the lines that are not open yet. The [main README](../README.md#controls) lists the controls.
- `CHROMIUM=/path/to/chrome pnpm santiago:video`: render `renders/santiago-from-the-sky.mp4`. Needs ffmpeg.

- `CHROMIUM=/path/to/chrome pnpm santiago:promo`: render `renders/santiago-promo.mp4`, a 52-second flight past the main landmarks. The route is in `promo.mjs`. Takes about 9 minutes on an M4 Pro.
- `pnpm build`: write `dist/santiago/`, about 78 MB. The city shows after about 20 MB. Then a computer downloads 30 MB more, and a phone 15 MB.

## How the page stays small

The page loads `data/web/`, not the full data. Buildings are sent as outlines with a height and a colour, and `build.worker.js` builds the walls and roofs in the browser. Building corners are rounded to 5 cm, terrain to 10 cm (50 cm in the far mountains). Images are AVIF.

## Loading in two stages

The city shows after about 20 MB, on computers and phones. The rest comes while the camera already moves. `stages.py` makes the files from the finished ones in `data/web/`; `pack.py` and `prep_buildings.py` call it. To make them alone: `cd santiago && ../.venv/bin/python stages.py`.

- **First:** terrain, trees near the stops, landmarks, the river, the buildings from 9 m high or 250 m² (`buildings-1.bin`, 28% of them) and small ground images (`*-s.avif`).
- **Then:** the other buildings, one file per map tile (`rest/`), and the full images. Four downloads at a time, the tiles nearest to the camera first, or to the place it flies to. They enter the scene in small pieces, a few milliseconds per frame (`step` in `scene.js`). `picture.worker.js` opens the images one at a time: Safari stops the page while it opens or cuts one.
- **On phones:** the same first stage, then the half-size images (`*-m.avif`) and `rest-m/`, without the small buildings that phones leave out. The most graphics memory in use is the same as loading everything at once.
- **At the end:** the reflections in the glass are made again, once the camera is still.
- Without these files the page loads everything at once. So do the scripts that record the page (`KEEP`, `FILM`).

## Rebuild the data

Only needed to change the scene itself. To run the page, `pnpm data:get` is enough (see the [main README](../README.md#get-started)).

`data/` (about 4 GB) and `renders/` are not in Git. From the repository root:

```sh
uv venv .venv && uv pip install -r requirements.txt && pnpm install
cd santiago && for s in fetch heights calib ground prep_ground prep_buildings fetch_streets lanes prep_roads prep_city pack river streets metro metro_future teleferico comunas ciclovias; do ../.venv/bin/python $s.py || break; done
```

Then make the pictures of the menu, from the repository root: `CHROMIUM=/path/to/chrome node tools/thumbs.mjs santiago`. Run it again after a change to the scene, or with an id (`node tools/thumbs.mjs santiago virgen`) after a change to one view. The views are in `PLACES` in `places.mjs`.

`metro.py` names one DTPM timetable. For a newer one, change `NAME`, and then run `metro_future.py` again. That one keeps the OpenStreetMap answer in `data/osm/metro_future.json`: delete the file to download it again, and check the years in `LINES`, `YEAR` and `CHECKED`. `fetch.py` names one Overture release. Overture removes old releases, so change `REL` if the download fails.

## Phones

Phones get the same scene with less graphics memory: about 0.75 GB instead of 3 GB. `pack.py` writes the phone images (`*-m.avif`); `phones()` writes only those.

- Ground images at half size. The city at 4.8 m per pixel instead of 3 m, and the distances to the streets at 4 m instead of 2 m. The paint at 2048² instead of 4096².
- Terrain mesh with every second point: 40 m near the city, 120 m far away.
- Shadow map 2048² instead of 8192². Reflections in the glass 512 and 256 instead of 2048 and 1024.
- Buildings under 150 m² more than 4 km from Costanera are left out, about 30% of the building geometry (`cut` in `build.worker.js`).

## What is real and what is not

- **Real:** terrain (no height exaggeration), snow cover on 25 August 2025, building footprints, streets, the river.
- **Estimated:** most building heights. The order is: known towers, OSM height, OSM floors, then Google Open Buildings 2.5D corrected against the tagged buildings. The average error on held-back buildings is about 3 m, but untagged towers above about 70 m come out too low.
- **Modelled by hand from photos** (`landmarks.py`): Torre Entel, Torre Telefónica, La Moneda (both fronts, sides, courtyards and roofs) with its square, flags and fountains, Estadio Nacional, the Bahá’í Temple, the masts on San Cristóbal. In `churches.py`: the statue on San Cristóbal, the Cathedral, Sacramentinos, San Francisco, Santo Domingo and Basílica de Lourdes. In `civic.py`: the Palacio de Bellas Artes, with both museums, and Terraza Neptuno at the foot of Cerro Santa Lucía. In `heritage.py`: the Biblioteca Nacional, Estación Central and the Museo Nacional de Historia Natural. In `centro.py`: the Ex Congreso Nacional, the Palacio de Tribunales, the Mercado Central and Estación Mapocho. In `downtown.py`: the Facultad de Derecho of the Universidad de Chile, the north side of the Plaza de Armas (Correo Central, Museo Histórico Nacional and Municipalidad), the GAM and the Torre Villavicencio. In `alameda.py`: the Casa Central of the Universidad de Chile and of the Universidad Católica (with the Centro de Extensión, the other half of the same front), the Teatro Municipal, the Bolsa de Comercio, the Club de la Unión, the Basílica de la Merced, Titanium La Portada and the Universidad San Sebastián in Bellavista. Its height (31 m) is estimated from its eight floors, and the red of its roof and the place of its skylight come from the satellite image. Its west side is a guess. The roofs over the courtyards of the Universidad de Chile, the Bolsa and the Club, and the top of Titanium, are guesses. The roof of the GAM seen from above, the backs of these buildings and the unfinished east end of the GAM (works stopped in April 2026) are guesses. The outlines of these buildings are mapped. Except for the Cathedral towers, the clock tower of the Museo Histórico Nacional, the Torre Villavicencio, Titanium (200 m on the map, 194 to 205 m elsewhere), the big volumes of the Teatro Municipal, the pavilions of the Universidad Católica and the hall of Estación Central (21 m, from Memoria Chilena), the heights are estimated from photos, and so is the direction the statue faces. In `agustinas.py`: the north side of Agustinas across from the Teatro Municipal, from Street View photos: both houses of the Palacio Subercaseaux, the pavilion of the Varsovienne, three palms, the corner building at Mac Iver, a tower in a lattice of glass diamonds and a tower with glass sides and blind brown faces. In `egana.py`: Mall Plaza Egaña, from Street View photos: the glass block at the corner of Larraín and Ossa, the box in a dark frame, the fronts in bands of panels, green walls and glass, two palms, and the glass office tower behind it with the sign of the mall. In `costanera.py`, from photos on Wikimedia Commons: the World Trade Center Santiago, a white slab over a recessed block of dark glass, with a curved west end; the low parts of Costanera Center, by their mapped parts, with white fronts in bands of teal glass to the north and south, grey metal panels to Vitacura and a glass roof over the galleria; Torre 1, and the covered footbridge over Vitacura. The height of the opening under the World Trade Center is counted from floors in the photos; the backs of the mall and the deck height of the footbridge are guesses. Their positions, and the heights of those towers, come from the map data. In `campvs.py`: the Edificio Campvs 80, at Campo de Deportes and Irarrázaval, with *777*, the mural by Dasic Fernández on its tower. The mural is a picture made from two photos of the wall, `data/web/mural.avif`: `campvs.py` does not make it, so keep that file when rebuilding the data. The plan of the block is mapped. The tower, the heights (20 floors, about 60 m) and the terrace are estimated from photos.
- **Autopista Central and nearby buildings** (`central.js`): the scene builds these meshes at load time. `build.worker.js` skips the matching footprints in the existing data. Coordinates are UTM 19S relative to Costanera Center, with south positive. Overture streets and OpenStreetMap bridge tags locate the five crossings from San Pablo to Compañía and both Costanera Norte decks. San Pablo has four lanes. The 770 m cut, straightened alignment, 6.7 m depth, ramp grades, bridge sections, supports, railings and 8 m rise over Ruta 5 are estimates. The other interchange ramps remain flat. Santa Ana's two roofs follow the mapped station outlines. The platform and track details are approximate ([Line 2](https://administracionytransportes.cl/2017/12/11/todo-de-linea-2-metro-de-santiago/)).
  - Centro de Justicia: mapped outer dimensions and orientation, exposed concrete grid, glass walls and canopy from the [MOP photographs and description](https://concesiones.mop.gob.cl/uploads/sites/4/2025/02/Diptico_CJS_2020_02.pdf). The opening onto Pedro Montt, courtyard, roof details and heights are estimates.
  - Santander Arena: the round roof follows the mapped building part. The radial panels, 12 m rise, perimeter glazing and entrances are estimates from [an aerial view](https://media-front.elmostrador.cl/2020/08/A_UNO_1207849-scaled-1.jpg).
- **Streets:** the page does not load a picture of the streets.
  - Edges (`prep_roads.py`, `roads.avif`): how far each point is from the edge of the roadway and of the pavement. The page draws the edges sharp from that, at any distance.
  - Paint (`lanes.py`, `lanes.js`): lane lines, crossings and stop lines as strips, in squares of 1 km (`data/web/lanes/`). The page downloads the squares near the camera and drops old ones. It draws them from above into two pictures that follow the camera, and the ground takes the paint from there.
  - Mapped (`fetch_streets.py`, OpenStreetMap): centre lines, number of lanes, one-way streets, crossings, traffic lights, stop and give-way signs. Nearly all avenues have their number of lanes, and three of four small streets.
  - Estimated: lanes of 3.2 m, pavements of 2.5 m, the lanes of the other streets, and the exact place of the paint. Arrows and bus lanes are missing.
- **Plaza Baquedano** (`baquedano.py`), as it is since the works that opened on 5 March 2026: streets, paving, lawn, flower beds, crossings and trees drawn over the terrain, the statue of General Baquedano, the Genio de la Libertad, the obelisk to Balmaceda, the monument to Gabriela Mistral, both sites of metro line 7 (there until 2028) and the Edificios Turri with the signs they had in December 2026 (WOM, Canon and Fintual). Outlines, crossings, cycle lanes, mapped trees and the heights of the buildings, the obelisk and the Mistral monument come from OpenStreetMap. Estimated: the width of the streets (from their lanes), the painted lines, the beds and trees in front of the Turri buildings, the lawns at the tip of the Parque Bustamante, lamp posts, crane, huts and the size of statues and signs. `prep_city.py` adds the trees, `prep_buildings.py` the rest.
- **The Mapocho** (`river.py`): the ground is cut open along the river, for about 28 km.
  - Mapped: the outline of the water and the place and length of every bridge. In the centre and Providencia the walls stand on that outline.
  - Reported, not surveyed: the walled channel is 5 m deep (an engineer quoted by Emol, 27 September 2026). The water stands about there everywhere between Autopista Central and the Canal San Carlos.
  - Estimated: beyond that stretch, the depth (3.8 m) and the sloping banks, up to 14 m past the water. The width of bridges without a mapped outline (from their lanes), their thickness, rails, arching and piers. The path beside the water stands 1.2 m above it, from photos.
  - Modelled by hand from photos, with estimated heights: Los Carros, both Purísima bridges, Vicente Huidobro (the theatre), Arzobispo and Racamalac (the Condell footbridge).
  - Invented: the stones, the plants on the walls, the ripples, and a low step in the water every 62 m. Steps like these exist, but their places are not mapped.
  - Long viaducts, such as Centenario and General Velásquez, are drawn at street level and only over the river.
- **Metro and trains** (`metro.js`): lines and stations from the public timetable, downloaded only when asked for. Lines are drawn over the city, because the data has no depths. Each station dot is moved onto its line, 83 m at most.
- **Future metro lines** (`metro_future.py`): lines 7, 8 and 9 and both extensions of line 6, dashed. Tracks and stations are drawn by OpenStreetMap volunteers, and can change until the lines are built. The opening years come from the press, checked on 22 December 2026: line 7 after the 14-month delay that Metro announced on 21 December 2026. [Metro](https://www.metro.cl/nuevos-proyectos/linea-7) confirms the interchange at Isidora Goyenechea. Its [line 6 page](https://www.metro.cl/nuevos-proyectos/extension-linea-6) covers Cerrillos. As of 28 December 2026 we could not confirm an opening date for the eastern extension of line 6. Its legend and the shared station label omit the year. Lines A and 10 and the longer extensions of lines 6 and 7 are left out: they are only plans.
- **Cable cars** (`teleferico.py`): Bicentenario (Tobalaba to Ciudad Empresarial in Huechuraba), Pío Nono and the old one in Parquemet, with the metro. Cables, towers and stations from OpenStreetMap. The cable hangs 22 m above the ground at each tower and runs straight between them, without the sag. Bicentenario shows with the open lines, with 2027 on its stations: it was in test runs from 10 November 2026, and opens to the public in January or February 2027 (checked on 23 December 2026). Remove the year in `LINES` once it opens. The colour is not an official one.
- **Borders of the districts** (`comunas.py`, `comunas.js`): from OpenStreetMap, drawn like the metro lines. They fade out below 1,400 m above the ground and are gone below 600 m. While they are on, every district name on screen shows, before the other names.
- **Cycle lanes and Bike Santiago** (`ciclovias.py`, `ciclovias.js`): off until asked for. Turning it on turns the metro off, and the other way round. Lines and stations from OpenStreetMap. Dirt trails on San Cristóbal are left out. Green lines are apart from the cars, thin orange ones are only painted on the street. They are drawn over the buildings, as the metro is. The names of the stations and the number of bikes come from the live service of Bike Santiago, which states no licence, so nothing from it is saved. Without it the stations still show.
- **Names that are not in the menu** (`MARKS` in `places.mjs`): peaks, hills, ski villages and a few city spots. A name hides when a hill blocks it or another name is in the way. Valle Nevado is missing because mountains hide it from the city.
- **Names near the camera:** a second level of places (`SPOTS` in `places.mjs`) and the names of about 165 streets show only close up. At most 14 places and 16 streets show at a time, or 6 and 6 on a phone. Streets that show at a distance are in `BIG` in `streets.py`, the others in `MID` and `SMALL`. It writes `data/web/streets.json`: points along each street where the name can stand. Names behind a building or a hill are hidden. That check uses 20 m cells, so a name can sit partly over a roof. Barrios have no exact edge: their position is approximate.
- **Districts, universities and health:** the names of the districts show from 1.7 to 16 km away, at most 12 at a time (5 on a phone). Universities are purple and hospitals dark red, and show closer. Their positions come from OpenStreetMap and Overture, and are a point near the middle, not a border.
- **The south:** the camera can go as far as La Florida and La Cisterna (`SOUTH` in `main.js`). The fine ground image ends 14 km south of Costanera. Beyond that there are buildings, but the ground is a blurred satellite image without streets.
- **Touched up:** Parque Intercomunal has greener grass than the winter satellite image. Its footpaths are real.
- **Left out:** in the outer districts, buildings under 100 m², or under 60 m² from San Miguel to La Florida. Elsewhere, buildings under 40 m².
- **Invented:** facades, windows, wall colours, which untagged towers are glass, roof boxes, and the shape and exact position of trees.

See [CREDITS.md](CREDITS.md) for sources and licences.

## Sources for the cards and map

- Mall names and the former name of Clínica RedSalud Santiago. [Cenco Malls](https://www.cencomalls.cl), [Superintendencia de Salud](https://www.superdesalud.gob.cl/registro/clinica-bicentenario/).
- The INE lists a different head office. The old map point was ambiguous. [INE](https://www.ine.gob.cl/institucional/nuestra-institucion).

## Close detail

Compare `?v=sanhattan`, `?v=golf` or `?v=armas` with the same link plus `&detalle=0`. The loader uses the Costanera thumbnail. The second stage of the city continues during the flight. The extra geometry has its own worker and does not delay that stage.

`torres.js` selects tall single-ring outlines in the first batch around Costanera, Sanhattan, El Golf, Parque Araucano, the centre, Bellas Artes, Lastarria and Baquedano. It uses the existing heights, wall classes and 400 m vertical datum. The base worker first removes replacements and small buildings omitted on phones. Dedicated meshes, landmark glass, courtyard plans and raised components are excluded. The vertical fins, floor bands, balconies and roof fittings are illustrative. The original windows and reflections remain visible. Still and film renders keep their original geometry.

The current selection covers 1,429 buildings on desktop and 1,367 on phones. The tallest eastern towers get simplified trim from up to 1,944 m, so the skyline works from the standard cameras. `view.detail.stats` reports retained instance data, capped at 6 MB on mobile or 16 MB on desktop. This excludes the base scene, temporary work and graphics memory.

## Vegetation

The Mediterranean palette keeps the local dry trees, columnar trees and road clearances. The viewer and static build derive tree groups from the original file. Here `etapas=0` loads all trees up front while buildings and aerial images still use their own queue. Compare `?v=forestal` with `?v=forestal&vegetacion=0`.

## Mountain flights

The Cordillera filter groups the two river valleys with the approach from Los Andes. The latter has no marker in Santiago. The Río Mapocho stop also offers the upstream flight. It keeps its public alias and is separate from Estación Mapocho.

Farellones and Cajón del Maipo keep their existing terrain anchors. Alto Mapocho is the first point in the downstream arrival view, converted from the river grid to the Costanera origin (350602 E, 6301337 N). The city camera stays in bounds. Only the card button starts another flight. The global search catalogue indexes the destinations themselves and their stops, without duplicating the city offers. Run `node tools/cordillera.test.mjs` to test the connections.
