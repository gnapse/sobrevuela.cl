# Glaciar Unión from the sky

The glacier in the Ellsworth Mountains, Antarctica, with its blue ice runway, the Chilean summer station and the hills around. The Vinson Massif stands on the horizon, 150 km away.

**State: prototype.** Nothing in the rest of the site links here yet.

- `pnpm run view`: open http://localhost:5180/glaciar-union/. Add `?movil` for the phone scene.

## Scripts

| File | What it does |
|---|---|
| `fetch.py` | REMA heights, Sentinel-2 images of the days in `days.json`, OpenStreetMap |
| `stack.py` | Ground colour: takes the light of the sun out of each day and joins the days |
| `far.py` | The horizon |
| `export.py`, `pack.py` | Write `data/web/`. `unpack.js` reads it |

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

## What is made up

- The grain of the snow, the ice and the rock near the camera: the images have 10 m.
- The shape and the colour of the buildings. The positions of the larger ones come from the dark marks in the image of 22 December 2026. The row of small tents comes from photos, not from the image.

See [CREDITS.md](CREDITS.md) for sources and licences.
