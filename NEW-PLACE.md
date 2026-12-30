# Add a new place

How to make a flyover of another city or place, like Santiago or Rapa Nui. Be warned: this is not a template yet. Each flyover is its own set of scripts, written for that place. Making a new one means copying the closest one and changing the parts that name the old place. Expect a few days of work, not an afternoon.

Read the [editorial guide](EDITORIAL.md) before writing names, cards and descriptions. Use the [review checklist](#review-a-flyover) for new pages and for changes to existing ones.

## Pick a starting point

| Copy | When | What you get |
|---|---|---|
| `rapa-nui/` | A small area, mostly land and terrain: an island, a valley, a park | Terrain, satellite ground colour, roads, a small town. About 14 MB online |
| `santiago/` | A city with many buildings | All of the above, plus every building with a height, streets with names, a city ground image. About 60 MB online |
| `chile/` | A whole country or region, seen from very high up | Terrain tiles that load as the camera moves. No buildings |

## What every flyover has

- **Web side**, in the folder: `index.html`, `main.js` (page logic, menu, camera), `scene.js` (three.js scene), `places.mjs` (places in the menu and names on the map), `path.mjs` (the opening flight), a reader for packed files and any `*.worker.js`.
- **Data side**, in the same folder: Python scripts that download raw data into `data/` and write the finished files into `data/web/`. Only `data/web/` is served.
- `README.md` with the steps to rebuild, and `CREDITS.md` with every source and its licence.

## Steps

1. **Start from the tracked files** of a similar page. Leave its data and renders behind. Add an empty `LOCAL_ONLY` file in the new folder while it is a study. The local viewer will serve it. The build, sitemap and data archive will skip it. Remove the marker when the page is ready to join the public checks.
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
6. **Check phones.** Add `?movil` to load the light scene. Compare its graphics memory with a similar page. Safari can close a page under memory pressure. The limit varies by device and workload.
7. **Document sources and connect the page.** Fill in `CREDITS.md` and the in-page credits. For a place in Chile, register it in `FLYOVERS` and link to it from the matching Chile views. A city can share a regional home panel, as Punta Arenas does with the Strait. Document its entry points and update the expected panels in `tools/visual.mjs`.

## Views, data and shared code

- Keep scene code in the page that uses it. When two pages need the same JavaScript, put it in `portada/` and import it by relative path. Avoid imports from another flyover. Preserve entry points and worker names inside each page.
- Use `portada/unpack.js` for standard packed data. Santiago and Valparaíso use `portada/unpackraw.js`. Chiloé has its own reader. Match the reader to the Python writer.
- Use `portada/ficha.js` for cards, `viaje.js` for flights between places and `cerca.js` for short hops. The Estrecho's historical voyages use its local `viaje.js`. For water labels use `nombresmar.js` at sea level or `nombresagua.js` at the local elevation.
- For urban flights, use `cityStreets` in `portada/calles.js` after the other names. Pass the occupied boxes, control exclusion test, camera distance and flight state. In the page's `calles.js`, list roads in priority order as `[name, rank, [x, z, angle, ...]]`. Sample the actual road in scene metres, with angles in degrees from east towards south. Ranks 1–3 reach 4500, 2400 and 1000 m. Check both the street and its direction at each sample.
- Keep the page's script selector, `#load` and `#retry`. Set the same page slug in the storage key and the script's `data-page`. Call `guard(canvas)` before loading. Pass startup errors to `fail(error)` from `portada/lite.js`. Handle optional layer errors on their own controls. Include the vertical video and poster in `portada/data/web/`.
- Export `PLACES` from `places.mjs`. Each entry needs a stable `id` (lowercase letters, digits or hyphens, unique on this page), a `name` and a camera. The default picture is `data/web/places/<id>.webp`. Set `img` to reuse a file. When the menu has groups, set `cat` to a key in `CATS`.
- Most cameras use `x, z, h, a, d, y, f` in the scene's coordinates. Santiago also accepts `up` above the ground instead of `y`. Chile uses `lat, lon, d, a, p` with optional `f`. The optional `tall` object overrides fields in portrait mode. On Santiago and Rapa Nui, `near` is a pair of radius and minimum distance. Elsewhere a number controls label visibility.
- Use `navigation(PLACES, lite)` from `portada/enlace.js` before loading the scene. Apply `first` to the camera, light and card. Call `select(place)` only for a choice and `select()` when restarting. Use `opening` from `portada/vuelo.js` for the flight clock. Keep public aliases separate from the menu ids.
- In Chile use `fly` for the page and optional `at` for its internal menu id. Set the small map's link to the matching view of Chile. Add the expected routes and a sample to `tools/navigation.mjs`.
- A card normally lives in `data` on a place. Chiloé uses `fichas.mjs`, and Chile keeps cards with each layer. Supply `name`, `type`, `rows` (label and value pairs), `text`, an optional `note` and `link` (source name and absolute web address).
- Expose `window.view.go(id)` and `busy` for thumbnails. For moving water support `view.look(place, milliseconds)` so the visual check can hold the camera and waves still. Follow the [local checks](README.md#local-checks) before updating references. Verify a new page on both screens.

## Connect the controls

Mouse, touch, keyboard, the buttons and the help of the first visit are shared: see "Controls" in the main README. A page copied from another already has them. To connect a page by hand:

1. In `index.html`, load `../portada/controles.css` after `lugares.css`. Load `../portada/pagina.css` next, then the page’s own styles. Chiloé keeps its different layout in the page. Put `#go`, `#layers` (if any) and `#cr` inside `<div id=top>`. The shared controls move `#cr` next to `#lab` in `#ui`. The explorer adds search beside Home. If the page has extra destinations outside the photo menu, include them in `tools/search.mjs` and pass the full list as the fourth argument to `explorer`. The first heading of `#panel` must be «Cómo usarlo», with its paragraph after it, and an English version in `div[lang=en]`. The heading of the credits needs `id=credits`. Add `<button id=src>© …</button>` with the main sources.
2. In `main.js`, remove `touchHelp`, `playing` and all the code for pointers, wheel, keys and closing menus. Keep `free`, `move`, `turn` and `zoom`:

   ```js
   import { controls } from '../portada/controles.js';
   import { plane, ease } from '../portada/agarre.js';
   const state = () => ({ now, goal }),
     hands = controls({
       state,
       free, // stops the flight or the trip, and calls hands.playing(false) when it was flying
       hold: plane({ state, ground: s.ground, lim }), // surface: roofs, if the cursor should hold on to them
       move, // (right, forward), as a part of goal.d
       turn, // (degrees to the right, degrees up)
       zoom, // (factor)
       north, // turns goal to the north
       heading, // () => degrees from north to east of what is on screen, for the compass
       tap, // optional, (x, y, reach): a click that was not a drag
       hover, // optional, (x, y, reach): true over something to click
     });
   ```

3. Use `intro.connect(hands, restart)` as in Rapa Nui. It updates the play button. When taking over the camera, read `intro.progress`, call `intro.stop()` and update the button with `hands.playing(false)`.
4. In the loop, when the camera is free: `const m = ease(now, goal, k, s.ground)`, and draw also when `hands.fresh()` is true.
5. In the labels, leave out those where `hands.room(x, y, width)` is false: the buttons are there.

`plane` is for views `{ x, z, h, a, d, y, f }` on flat ground, as in Santiago and Rapa Nui. `rapa-nui/main.js` is the shortest example. For another kind of view, `chile/agarre.js` shows what `holder` needs. `tools/view.mjs` serves every `.js` and `.css` in `portada/`, and `pnpm build` puts the styles inside the page, so there is nothing to add there.

## Optional close detail

Start with a few areas near existing destinations. Adapt mapped footprints to metres in scene coordinates (x east, z south, y up). Exclude hand-built landmarks. Pick painted, civic, glass, apartment or warehouse fronts from `portada/arquitectura.js`, timber trim from `portada/madera.js`, or scrub and rainforest profiles from `portada/paisaje.js`. Verify wall normals and roof heights before extending an area.

Use a page-local `detail.worker.js` to transfer matrices and colours from `portada/instancias.js`. Update `portada/sectores.js` after updating the camera matrix, pass the landing position during trips, and keep drawing while pending, including with reduced motion. Choose separate mobile and desktop byte limits. Count additional meshes separately. Leave the base scene usable if the worker fails.

Use `portada/detalle.js` for the shared iPhone Safari switch and the per-link override `detalle=0`. Run `node tools/details.mjs` for the bay, Chiloé, Valdivia, Concepción, Santiago, Antofagasta and San Pedro de Atacama. Compare repeated flights on a physical iPhone with both settings, including rotation and backgrounding. Check for sudden detail changes, dropped frames, reloads and video fallback.

### Reuse the city renderer

Antofagasta, Valdivia and Concepción share `portada/manzanas.js` and the base worker in `portada/pisos.js`. Use this pair only for the same tile format (`[count, vertices, x, z, baseHeight]`, 5 cm units and the same roof and wall classes). Lago Villarrica and Valle del Elqui reuse the tile loader with their own workers. Valparaíso uses its own renderer. Pass the light-scene area cutoff and local zones in `scene.js`. Each zone uses its centre x and z and half-widths dx and dz in metres. The first matching zone wins. Set its optional `minArea` in square metres when the usual 45 m² threshold would skip small homes. The mobile base cutoff still applies. Set `shops` to `awning` or `arcade` where appropriate, or omit it to leave shopfronts alone.

For staged downloads, register the page in `tools/derived.mjs`. The viewer and build generate the same groups from the published files. Use `tools/block-stages.mjs` for compatible tiles. Match the worker’s mobile cutoff and include every close detail area in the first group. Include all roof grids used by the camera and labels, in reader order. Use `portada/progreso.js` to start optional work after the first frame and retry failed groups. Compare the same stop with and without `etapas=0` and wait for `view.done` before comparing the final scene.

`detailWorker` in `portada/instancias.js` transfers instance data for the styles imported by the local worker. `portada/comercio.js` keeps the existing façade shaders. `portada/azotea.js` fits details inside flat roof outlines. `portada/madera.js` accepts the actual roof rise and overhang. Keep geometry generation in the worker. For byte manifests, use `startMap` in `portada/mapas.js` with only the files needed for the first view. Read each file once. The build embeds the page’s size index, and the local viewer fetches it. Use `mapSizes` when the choice of files depends on the index. Compare the first usable view separately from the time until nearby detail finishes.

Use `portada/alturas.js` for relief over existing façade materials. It supports glazed curtain walls, solid office fronts, coastal balconies and low buildings in the desert. The city adapter selects the style. For Antofagasta, class 3 means a stone landmark, so the southern shopfront rule would be wrong. Pass a local `profile` to `cityBlocks` and keep the matching base worker. Santiago selects single-ring towers in its own base worker after exclusions. Its coordinates use a different vertical datum.

For low earthen buildings, pass the `earthen` material patch from `portada/adobe.js` to the existing Lambert shader with `uN` noise. Use `pisos.js` for the base. Use clockwise x,z outlines and call `detailWorker(adobe)`. Select `adobe` for flat roofs and `adobe-shed` for single pitches (roof 3). Both draw simple openings at intermediate distances. Only flat roofs take a level parapet. The close pass adds lintels, frames and short shades. Keep enclosure walls on skin 0 and exclude custom landmarks. San Pedro sets `minArea` to 0 because the data script already filters small footprints and the mobile pass has its own cutoff.

For small sets of footprints with no floor elevations, `cityBlocks` accepts an optional `ground(x,z)` sampler. Set the tile altitude below the lowest corner and within the unsigned 5 cm range. The renderer assigns the mean corner height to the floor and extends the base a metre below the lowest corner. Both workers use these offsets. Omit the sampler to preserve packed elevations.

Group similar viewing distances with `reach` on each footprint. It scales the distance thresholds including eviction. Use the default of 1 for ordinary buildings. Check the number of visible tiles, retained bytes and a return to an overview before expanding coverage. The 150 m cells for Santiago group more buildings than the default 85 m cells. Its trim receives shadows without updating the large shadow map every time a tile arrives.

## Vegetation

Choose a profile for the local landscape. Keep mapped positions, exclusions and height sampling in the page. A profile describes the appearance, not a botanical identification. Use `vegetation` from `portada/vegetacion.js` to restore the old appearance with `?vegetacion=0`. Keep it independent of `detalle` and `etapas`.

- For the forest grid and garden trees, use `portada/bosque.js` with a canopy from `portada/templado.js`. Supply local aerial colour, noise and the same deformation in the colour and shadow passes. Select the ground shader only where the matching terrain inputs exist. The island and lake renderers keep their own masks and distance limits.
- For mapped groves in irrigated desert valleys, use `oasis` from `portada/templado.js` with `createWoods`. It gives round crowns a broader spread and olive tones. Use `desert` for narrower dry coastal trees. Supply the positions, tree heights and planting exclusions locally. San Pedro uses only mapped garden tiles, with the forest grid disabled.
- For mapped spheres, use `openCrown` and `leaves` in `portada/vegetacion.js`. Apply the palette by position. Keep a stable seed across distance levels. Use `portada/palmeras.js` for folded fans or a frond profile in a custom mesh.
- Register large forest grids or quarter-metre urban tree tiles in `tools/derived.mjs`. The viewer and build derive groups from the release. Keep the archive files as the single-load fallback. Forest blocks must align with planting squares. Skip unloaded squares so they can be planted on the next draw. Feed tasks to the existing page queue and check `view.done` as well as camera motion.
- Compare the same view in both modes, on desktop and mobile. Check the first frame, the final canopy and its shadow. Block an optional group and verify recovery. Check both the initial bytes and all groups together before enabling staging for small files.

## Review a flyover

Run the [local checks](README.md#local-checks). For a new page, review the first stable views before saving its visual references. Compare the existing pages against their earlier references. Inspect the controls and labels separately because the scene screenshots hide them.

- **Destinations.** Add a representative menu ID to `samples` in `tools/navigation.mjs`. Check the menu, an old link if applicable, the public `?v=` URL, reload, Back, title, canonical URL and sharing. Confirm camera, light, selection and card agree. Free movement keeps the link. Restart clears it. Check «Ver de cerca» from relevant menus and layers, including the return map.
- **Content.** Verify the map projection, axis signs and label position against a source. Distinguish the landmark from the camera and its aim point. Give distinctive stops a useful sourced card. Leave overview flights clear. Put dates on changing claims and keep modelling details in the README.
- **Orientation and layers.** Check the compass and applicable horizon labels in all four directions. Give meaningful overlays independent controls and matching help in both languages. Verify border segments against suitable cartography. Omit uncertain stretches and document the extent. Check toggles while names are hidden.
- **Interaction.** Try mouse, touch, keyboard, Escape and focus return. Check search where present, reduced motion, interrupted trips, pause, rotate and resume. In portrait and landscape, check that labels, cards, maps and controls stay readable and clear of each other. Check loading and error announcements with a screen reader when available.
- **Recovery.** Test an interrupted essential download and a missing optional layer. The first needs a retry. The second should leave the flight usable. Check WebGL loss, blocked storage, the mobile poster and video, and a retry in 3D at the same URL. Set the essential file in `tools/recovery.mjs` if the scene loads something other than `index.json` first.
- **Performance.** Compare startup, peak memory and idle drawing on the same device with the same camera and settings. Test several pages in one tab via Home and Back. A browser can retain previous documents. Check for repeated growth after rest and measure the first interaction on return. Report browser process memory separately from WebGL allocations. Test the light scene on an iPhone when possible.

## Verify a release

1. For data changes, regenerate affected indexes, thumbnails, poster and video as needed. Check cross-page dependencies. Test the candidate with `pnpm data:get --local /path/to/data-web.tar.gz` in a separate checkout. Verify the archive and manifest before changing the default download.
2. Run `pnpm check`, `pnpm check:navigation links` and `pnpm build`. Run the browser suites for changed behavior. Review any changes to bundles, cameras and data separately. Keep sources and licences with the page.
3. Check the published tag and SHA-256 values against GitHub. Once available, use `export const published = release` in `tools/data.mjs` and remove candidate-only handling. From a clean copy of the intended revision, run `pnpm install --frozen-lockfile`, then `pnpm data:get` without a local path or `DATA_URL`. Repeat the checks and compare the built files. The installer replaces whole web data directories.
4. After an authorized deployment, check the live page, its deep links, scripts, changed data, sitemap and HTTPS redirects. Compare responses with the tested build after propagation. Report the deployed revision, remote branch and data release separately if they differ.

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
