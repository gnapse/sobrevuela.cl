# Los Andes to Paso Los Libertadores

[Climb from the outskirts of Los Andes](https://sobrevuela.cl/portillo/) or [fly back](https://sobrevuela.cl/portillo/?bajada). Open the pass from Chile, Santiago or global search. The inset links back to Chile. The home button leads to the public home page. The last card offers the descent and the first offers the climb. The western limit keeps the target outside the city.

## Route and sources

The [Ministry of Public Works study](https://repositoriodirplan.mop.gob.cl/biblioteca/server/api/core/bitstreams/8f24cbdf-aa9f-4f86-a8f5-0120a4d52797/content#page=15) describes the route up the Juncal valley from Guardia Vieja through [Los Caracoles](https://sobrevuela.cl/portillo/?v=caracoles). The [border service](https://www.pasosfronterizos.gov.cl/complejos-fronterizos/valparaiso/paso-sistema-cristo-redentor/) identifies the Chilean approach as Ruta 60-CH.

The [international tunnel](https://sobrevuela.cl/portillo/?v=tunel) runs under the divide. Dashed yellow lines project tunnel alignments onto the terrain. The flight follows the [switchbacks](https://sobrevuela.cl/portillo/?v=cuesta) of the [old E-773 road](https://www.openstreetmap.org/way/420904875) to the [monument](https://www.argentina.gob.ar/capital-humano/cultura/monumentos/monumento-al-cristo-redentor-de-los-andes). The final marker locates the monument. It has no sculptural model. The crossing, depicted roads and lifts do not indicate operating conditions.

The inset points to Los Andes (OSM node 214195569), with north up and a marker for the centre and heading of the view. Tap it to fold it. Tap the altitude to switch between ground at the target and camera height. The values use the local mesh and are rounded to 10 m. The cards use estimated terrain elevations at the markers. The camera cuts across bends. The readings can rise during the descent. The road, summit, border and locator layers can be hidden separately. The river button shows the mapped stretches of the Aconcagua, Juncal and Juncalillo.

## Portillo

The [resort view](https://sobrevuela.cl/portillo/?v=portillo) looks north across the [lake](https://sobrevuela.cl/portillo/?v=laguna). The [hotel view](https://sobrevuela.cl/portillo/?v=hotel) faces the lakefront elevation. The hotel model follows [OSM way 272711273](https://www.openstreetmap.org/way/272711273) and the [resort photograph](https://skiportillo.com/wp-content/uploads/2022/04/Ski-Guides-Ski-Portillo-Hotel.jpeg). The wings, timber upper storey, decks, windows, balconies, pool and colours are estimates. The [hotel](https://skiportillo.com/hotel/hotel-portillo/) and [ski area](https://skiportillo.com/montana/experiencia-en-la-montana/) describe the facilities. Small buildings use bounding rectangles. Chairlift lines follow the mapped terminals. Tower spacing is illustrative.

The lake uses [OSM way 25749554](https://www.openstreetmap.org/way/25749554). Its surface sits at the local DEM median of about 2,829 m. The lake bed, hotel foundation and pool terrace are adjusted locally. The shader estimates reflections from a 40 m height grid. Imagery shows late summer.

## Rebuild

Run from the repository root with the project Python environment, Chrome and FFmpeg.

```sh
.venv/bin/python tools/paso.py
node tools/thumbs.mjs portillo
node tools/cuencas.mjs portillo
PORT=5194 pnpm run view
```

The 88 × 56 km grid starts at 336000 E, 6396000 N in WGS 84 / UTM 19S. The scene origin is 375000 E, 6300000 N. Positive x is east and positive z is south. The 40 m desktop and 80 m phone meshes use a 5 m and 10 m interpolated patch at the lake. This adds shoreline detail without increasing the resolution of the source elevation data. The OSM extracts from Overpass are cached in `data/rios/`. The border uses common ways of the two national relations. OSM IDs in `labels.json` select additional names and summit heights. The site serves the recorded climb as a backup for phones without 3D. See [credits](CREDITS.md).
