# Add a new place

How to make a flyover of another city or place, like Santiago or Rapa Nui. Be warned: this is not a template yet. Each flyover is its own set of scripts, written for that place. Making a new one means copying the closest one and changing the parts that name the old place. Expect a few days of work, not an afternoon.

## Pick a starting point

| Copy | When | What you get |
|---|---|---|
| `rapa-nui/` | A small area, mostly land and terrain: an island, a valley, a park | Terrain, satellite ground colour, roads, a small town. About 14 MB online |
| `santiago/` | A city with many buildings | All of the above, plus every building with a height, streets with names, a city ground image. About 60 MB online |
| `chile/` | A whole country or region, seen from very high up | Terrain tiles that load as the camera moves. No buildings |

## What every flyover has

- **Web side**, in the folder: `index.html`, `main.js` (page logic, menu, camera), `scene.js` (three.js scene), `places.mjs` (places in the menu and names on the map), `path.mjs` (the opening flight), `unpack.js` (reads the packed files) and any `*.worker.js`.
- **Data side**, in the same folder: Python scripts that download raw data into `data/` and write the finished files into `data/web/`. Only `data/web/` is served.
- `README.md` with the steps to rebuild, and `CREDITS.md` with every source and its licence.

## Steps

1. **Copy the folder**, for example `cp -r santiago lima`. Delete `lima/data/` if it came along. The page shows up in `pnpm run view` once it has an `index.html`.
2. **Find what names the old place.** These live in more than one file. In `santiago/`, search for:
   - `32719`: the map projection, UTM zone 19S. Pick the UTM zone of the new place (`EPSG:326xx` north of the equator, `327xx` south).
   - `C = (350602, 6301337)`: the centre of the scene in that projection (Costanera Center). Every coordinate in the scene is metres east and north of this point.
   - The bounding boxes: `BB` and `CROSS` in `fetch.py`, `BOX` and `CENTRE` in `streets.py`, the box in `comunas.py` and the envelope in `prep_city.py`.
   - The grids in `ground.py`: the area and resolution of the terrain and satellite images.
   - The Sentinel-2 date in `ground.py`: choose a clear day. Santiago uses a winter day for the snow.
   - The transit timetable in `metro.py`, and the names in `places.mjs`, `streets.py` and `prep_buildings.py` (`KNOWN`, heights of known towers).
3. **Remove what you will not use.** The hand-made models (`landmarks.py`, `churches.py`, `civic.py`, `park.py`), the metro layers and the district borders are only for Santiago. Remove their imports and calls from `prep_buildings.py`, `prep_city.py`, `prep_ground.py`, `main.js` and `scene.js`, or keep them switched off.
4. **Run the pipeline** in the order the README of the copied folder gives. Start with a small area: downloads and steps take much less time, and you will see mistakes sooner.
5. **Check the scene** with `pnpm run view`. Then set the opening flight in `path.mjs` and the places in `places.mjs`, and make the menu pictures with `tools/thumbs.mjs`.
6. **Check phones.** Add `?movil` to the address. The phone scene must stay under about 0.7 GB of graphics memory, or Safari on an iPhone closes the page. See "Phones and tablets" in the main README.
7. **Fill in `CREDITS.md`**, and add the page to the home page (`index.html`, `portada/`).

## Where the data comes from

All sources are public and free, and most cover the whole world:

| Data | Source | Coverage |
|---|---|---|
| Terrain | Copernicus DEM, 30 m and 90 m | World |
| Ground colour, snow, trees | Sentinel-2 | World |
| Buildings, roads, water, land use | Overture Maps | World. Building heights are often missing |
| Missing building heights | Google Open Buildings 2.5D | Africa, South and Southeast Asia, Latin America. Not Europe or North America |
| Names, transit lines, borders | OpenStreetMap | World |
| Land cover (Chile) | ESA WorldCover | World |
| Metro timetable | DTPM (GTFS) | Santiago only. Other cities publish their own GTFS |

In Europe or North America, Open Buildings has no data. There, building heights come only from Overture and OpenStreetMap, which are often good in large cities.

## Send it back

A pull request with the new folder is welcome. Do not commit `data/`. Say where the data comes from, and attach or link the `data/web/` files, so that the page can be reviewed without rebuilding it.
