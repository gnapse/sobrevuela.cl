# Río Mapocho

[Fly upstream](https://sobrevuela.cl/mapocho/) from the outskirts of Santiago. The route follows the Mapocho to the confluence of the San Francisco and Molina, takes a scenic detour to Farellones and returns to the San Francisco valley. It passes [Pérez Caldera](https://sobrevuela.cl/mapocho/?v=perez-caldera) and the neutralisation plant before reaching [Los Bronces](https://sobrevuela.cl/mapocho/?v=los-bronces). The mine card opens the [downstream flight](https://sobrevuela.cl/mapocho/?bajada), which skips Farellones.

## Interpretation

The December 2026 [SMA report DFZ-2026-3207-XIII-RCA](https://snifa.sma.gob.cl/General/Descargar/1104458097#page=3) describes impacts on both rivers. Page 22 records the inspection locations and the operator's account of the overflow via La Disputada. Page 26 places the plant at 375339 E, 6328598 N and describes a separate neutralised discharge. Page 37 records diversions to the tailings facility. The study distinguishes those diversions from discharges into the river. It does not infer a dam failure, map a plume, predict travel time or assess drinking water.

The overlay follows the Overture line named Estero Dolores below the plant, then the San Francisco and Mapocho. The SMA calls the reach below the junction with Plomito and Dolores the San Francisco. Small channels and the route through the works are omitted. The Molina joins the San Francisco according to the [municipal catchment report](https://lobarnechea.cl/wp-content/uploads/2022/04/Informe-Diagnostico-junio-2021.pdf#page=14).

The mine marker is on the western excavation in the March 2025 image. The [Pérez Caldera reference point](https://es.wikipedia.org/wiki/Tranque_P%C3%A9rez_Caldera) and the satellite image locate the impoundment. Its marker is on the basin. The river marker is the inspection site at 373649 E, 6313675 N. Farellones is the village west of El Colorado, located from the imagery and the [G-21 approach](https://chile.travel/atractivos/valle-nevado/). The grid begins at 336000 E, 6344000 N.

## Exploring the mountains

The [descent](https://sobrevuela.cl/mapocho/?bajada) ends at the mouth of the valley. The first river marker faces Santiago and offers the city scene or a new climb. This marker also limits westward panning. The camera can orbit behind the marker to frame the mountains. The city itself has no geometry in these flights.

The inset uses shaded relief with north up. Its arrow marks the camera target and heading. The dotted line points to central Santiago. Tap the inset to fold it. Tap the elevation to switch from the ground at the target to the camera above sea level. During flight these readings use the terrain mesh and the absolute camera altitude, rounded to 10 m. At a selected stop the ground reading uses the card value. The flight cuts across some bends and ridges, so the reading can rise on a descent.

The layer menu controls the locator, summit labels, the white dashed border and the yellow roads. The inset keeps the border as a reference. The road overlay follows selected OpenStreetMap ways. It makes no claim about current access or closures. Summit positions, additional names and heights come from the OSM objects in `labels.json`. The four summit cards use Andeshandbook elevations. The border uses ways shared by the Chilean and Argentine boundary relations, for orientation only.

The road layer includes G-21, G-245 and G-251. Compare [El Plomo](https://www.andeshandbook.org/montanismo/cerro/18/el_plomo) with the [Nevado del Plomo](https://www.andeshandbook.org/montanismo/cerro/296/del_plomo) on the [border](https://sobrevuela.cl/mapocho/?v=nevado).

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
