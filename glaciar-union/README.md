# Glaciar Unión from the sky

The glacier in the Ellsworth Mountains, Antarctica, with its blue ice runway, the Chilean summer station and the hills around. The Vinson Massif stands on the horizon, 150 km away.

It has no panel on the home page. The way in is the map of Chile: the name at the end of the arc from Punta Arenas in «Chile completo», and the picture in the group «Antártica» of the menu.

- `pnpm run view`: open http://localhost:5180/glaciar-union/. Add `?movil` for the phone scene.

## Scripts

| File | What it does |
|---|---|
| `fetch.py` | REMA heights, Sentinel-2 images of the days in `days.json`, OpenStreetMap |
| `stack.py` | Ground colour: takes the light of the sun out of each day and joins the days |
| `far.py` | The horizon |
| `export.py`, `pack.py` | Write `data/web/`. `../portada/unpack.js` reads it |

Order: `fetch`, `stack`, `far`, `export`. Everything runs on the processor. The raw data takes 2 GB, the files for the page 14 MB with the versions for phones.

## The place

- Local projection, metres from 79.77° S 83.1° W (`grid.py`). Up on the map is true north at that point.
- Heights are above the WGS84 ellipsoid, as in REMA. The heights in the labels are above sea level, from the sources.
- The sun is that of the satellite images: from the east, 16.5° high. At midnight in summer it stands over the South Pole, 13.5° high.
- Terrain: points 6 m apart around the glacier (21 by 15 km), 40 m up to 45 km, 200 m to the horizon.

## Names, positions and heights

- The station is at 79°46.0′ S 82°53.9′ W in the image of 22 December 2026. The ice moves about 20 m a year, so older coordinates are a little off. The English Wikipedia gives 83°15′ W, which is the runway.
- The camp of ALE, a private company, is 1.3 km to the north-east of the station.
- The runway is 3,000 m long. Sources give its width as 50, 80 and 100 m, and its distance from the camp as 8 or 9 km.
- Vinson: 4,892 m. REMA has 4,810 m there, because its cells average the summit.

## Phones

Images at half size, half the points of the ground and a smaller shadow map: about 0.15 GB of graphics memory. On a tall screen the opening flight passes Mount Rossman and ends over the blue ice.

## Limits

The camera stays within 42 km of the middle of the map. The Vinson is real relief on the horizon, with 200 m between points, too coarse to go near.

The station works only in summer, and its label says so. Chile claims this part of the Antarctic, and no other country does at this longitude. The Antarctic Treaty holds all claims in suspense, so no limits are drawn.

## What is made up

- The grain of the snow, the ice and the rock near the camera: the images have 10 m.
- The shape and the colour of the buildings. The positions of the larger ones come from the dark marks in the image of 22 December 2026. The row of small tents comes from photos, not from the image.

See [CREDITS.md](CREDITS.md) for sources and licences.

## Sources for the place cards

- The [Chilean Navy](https://www.armada.cl/estacion-polar-cientifica-conjunta-glaciar-union) dates the station to 2014. [INACH](https://www.inach.cl/concluye-expedicion-cientifica-antartica-de-invierno-y-comienza-la-campana-estival-en-el-continente-blanco/) describes the summer campaign and the ice cores.
- [NASA](https://science.nasa.gov/earth/earth-observatory/seeing-blue-during-schirmachers-summer-melt-season/) estimates the fraction of Antarctica covered by blue ice. The runway operator describes the local conditions and flights.
