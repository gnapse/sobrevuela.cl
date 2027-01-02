# Cajón del Maipo

[Fly upstream](https://sobrevuela.cl/maipo/) from the edge of Santiago. The camera follows the Maipo past the Colorado junction, [San José de Maipo](https://sobrevuela.cl/maipo/?v=san-jose) and San Alfonso. At the [Yeso junction](https://sobrevuela.cl/maipo/?v=rio-yeso) it turns up the tributary to [Embalse El Yeso](https://sobrevuela.cl/maipo/?v=embalse).

## Landmarks

The grid begins at 342000 E, 6296000 N. The junctions are shared endpoints of Overture lines. Follow the main Maipo channel and omit the secondary arm and upper reaches beyond the turn. The Yeso overlay ends below the dam. The reservoir marker is the centroid of the mapped water polygon. The two towns are marked on their built-up areas in the March 2025 image.

[Chile Travel](https://chile.travel/atractivos/san-jose-de-maipo/) describes the town centre, [Cascada de las Ánimas](https://chile.travel/atractivos/cascada-de-las-animas/) in San Alfonso and the [reservoir's role in Santiago's water supply](https://chile.travel/atractivos/embalse-el-yeso/). The [description of the Yeso](https://es.wikipedia.org/wiki/R%C3%ADo_Yeso) agrees with the river geometry at San Gabriel. The camera follows the valley, not a road or an access route.

## Exploring the mountains

The [descent](https://sobrevuela.cl/maipo/?bajada) ends at the mouth of the valley. The first river marker faces Santiago and offers the city scene or a new climb. This marker also limits westward panning. The camera can orbit behind the marker to frame the mountains. The city itself has no geometry in these flights.

The inset uses shaded relief with north up. Its arrow marks the camera target and heading. The dotted line points to central Santiago. Tap the inset to fold it. Tap the elevation to switch from the ground at the target to the camera above sea level. During flight these readings use the terrain mesh and the absolute camera altitude, rounded to 10 m. At a selected stop the ground reading uses the card value. The flight cuts across some bends and ridges, so the reading can rise on a descent.

The layer menu controls the locator, summit labels, the white dashed border and the yellow roads. The inset keeps the border as a reference. The road overlay follows selected OpenStreetMap ways. It makes no claim about current access or closures. Summit positions, additional names and heights come from the OSM objects in `labels.json`. The four summit cards use Andeshandbook elevations. The border uses ways shared by the Chilean and Argentine boundary relations, for orientation only.

The G-25 and G-455 lead up the valleys. See the [Mesón Alto](https://www.andeshandbook.org/montanismo/cerro/10/meson_alto) above the reservoir and [San José](https://www.andeshandbook.org/montanismo/cerro/36/san_jose) on the [border](https://sobrevuela.cl/maipo/?v=volcan).

### San José de Maipo

The [square](https://sobrevuela.cl/maipo/?v=plaza) uses OSM way 41265517. The [municipal heritage guide](https://cdn.sanjosedemaipo.cl/files/downloads/dia%20del%20patrimonio%202012.pdf#page=2) and [municipal tourism page](https://www.sanjosedemaipo.cl/turismo/) describe the church and former Hotel Francia. The tower, nave, paths, facades and shadows are illustrative. The street layer follows OSM geometry. The 1.6 × 3.2 km town patch uses Overture building footprints and the shared block worker. Missing heights use one or two floors, 3.1 m per floor, and 7 m for the former sanatorium. Roof shapes and colours are estimates. The shared open crowns and valley palette represent trees sampled from green pixels outside roads and buildings. The model has no inventory of individual trees.

## Rebuild both flights

Run these commands from the repository root with the Python environment in the main README, Chrome and FFmpeg with libx264. The Python script downloads the source files to the ignored directory `data/rios/`. It needs the December 16, 2026 Overture release or its cached extract.

```sh
.venv/bin/python tools/cuencas.py
.venv/bin/python maipo/pueblo.py
export CHROMIUM='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
node tools/thumbs.mjs mapocho
node tools/thumbs.mjs maipo
node tools/cuencas.mjs mapocho maipo
PORT=5194 pnpm run view
```

The two grids cover 88 × 56 km each. Coordinates use WGS 84 / UTM 19S (EPSG:32719). The origin is 375000 E, 6300000 N. Positive x points east and positive z points south. The camera altitude is absolute. Except for summits, each card reports the nearest GLO-30 pixel at the marker, rounded to 10 m, relative to the EGM2008 geoid. The figure stays the same on both screens. It describes the surface at that point. It can differ from a town's published elevation and from current water levels or excavation depths.

The mesh spacing is 40 m on desktop and 80 m on mobile. Ground imagery is 10 m and 20 m respectively. The easternmost 24 km use 20 m and 40 m imagery. Altitudes and colours come from different dates. Small terrain features and steep walls can look soft. The river layer uses selected Overture centre lines simplified to 7 m, sampled at most 24 m apart. Width, vertical offset and downstream animation are illustrative. The waves button controls the overlay independently of names.

Both pages use the shared flight clock, controls, search, cards and recovery. The home button goes to the public home page. Open either flight from Santiago, Chile or global search. Links below the inset return to Santiago and Chile. The backup videos and posters live in `portada/data/web/`. Only the main opening flight has a recording. See [credits](CREDITS.md).
