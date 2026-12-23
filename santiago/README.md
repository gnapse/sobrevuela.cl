# Santiago from the sky

A 3D view of Santiago, Chile: Costanera Center in front of the Andes, Cerro San Cristóbal and downtown. Built from open map data with three.js.

- `pnpm view`: open the page at http://localhost:5180/santiago/. It plays the flyover. The menu at the top left flies to the landmarks, and so do their labels. Drag to turn, right-drag or Shift-drag to move, scroll or pinch to zoom.
- `CHROMIUM=/path/to/chrome pnpm santiago:video`: render `renders/santiago-from-the-sky.mp4`. Needs ffmpeg.

- `CHROMIUM=/path/to/chrome pnpm santiago:promo`: render `renders/santiago-promo.mp4`, a 52-second flight past the main landmarks. The route is in `promo.mjs`. Takes about 9 minutes on an M4 Pro.
- `pnpm build`: write `dist/santiago/`, about 43 MB.

## How the page stays small

The page loads `data/web/`, not the full data. Buildings are sent as outlines with a height and a colour, and `build.worker.js` builds the walls and roofs in the browser. Building corners are rounded to 5 cm, terrain to 10 cm (50 cm in the far mountains). Images are AVIF.

## Rebuild the data

`data/` (about 4 GB) and `renders/` are not in Git. From the repository root:

```sh
uv venv .venv && uv pip install -r requirements.txt && pnpm install
cd santiago && for s in fetch heights calib ground prep_ground prep_buildings prep_city pack streets; do ../.venv/bin/python $s.py || break; done
```

`fetch.py` names one Overture release. Overture removes old releases, so change `REL` if the download fails.

## Phones

Phones get the same scene with less graphics memory: about 0.7 GB instead of 2.8 GB. `pack.py` writes the phone images (`*-m.avif`); `phones()` writes only those.

- Ground images at half size: the city at 2 m per pixel instead of 1 m.
- Terrain mesh with every second point: 40 m near the city, 120 m far away.
- Shadow map 2048² instead of 8192². Reflections in the glass 512 and 256 instead of 2048 and 1024.
- Buildings under 150 m² more than 4 km from Costanera are left out, about 30% of the building geometry (`cut` in `build.worker.js`).

## What is real and what is not

- **Real:** terrain (no height exaggeration), snow cover on 25 August 2025, building footprints, streets, the river.
- **Estimated:** most building heights. The order is: known towers, OSM height, OSM floors, then Google Open Buildings 2.5D corrected against the tagged buildings. The average error on held-back buildings is about 3 m, but untagged towers above about 70 m come out too low.
- **Modelled by hand from photos** (`landmarks.py`): Torre Entel, Torre Telefónica, La Moneda (both fronts, sides, courtyards and roofs) with its square, flags and fountains, Estadio Nacional, the Bahá’í Temple, the San Cristóbal statue and masts. Their positions, and the heights of the two towers, come from the map data.
- **Names that are not in the menu** (`MARKS` in `places.mjs`): peaks, hills, ski villages and a few city spots. A name hides when a hill blocks it or another name is in the way. Valle Nevado is missing because mountains hide it from the city.
- **Names near the camera:** a second level of places (`SPOTS` in `places.mjs`) and the names of about 150 streets show only close up. At most 14 places and 16 streets show at a time, or 6 and 6 on a phone. Streets that show at a distance are in `BIG` in `streets.py`, the others in `MID` and `SMALL`. It writes `data/web/streets.json`: points along each street where the name can stand. Names behind a building or a hill are hidden. That check uses 20 m cells, so a name can sit partly over a roof. Barrios have no exact edge: their position is approximate.
- **Touched up:** Parque Intercomunal has greener grass than the winter satellite image. Its footpaths are real.
- **Left out:** in the outer districts, buildings under 100 m². Elsewhere, buildings under 40 m².
- **Invented:** facades, windows, wall colours, which untagged towers are glass, roof boxes, and the shape and exact position of trees.

See [CREDITS.md](CREDITS.md) for sources and licences.
