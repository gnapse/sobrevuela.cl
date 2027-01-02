# Sobrevuela

Chile from the air: one website with a folder for each flyover. Address: `https://sobrevuela.cl`, with a path per flyover.

| Folder | Address | What it shows |
|---|---|---|
| [index.html](index.html), `portada/` | `/` | Todo Chile and 16 destinations |
| [santiago](santiago/README.md) | `/santiago/` | The city of Santiago in front of the Andes |
| [mapocho](mapocho/README.md) | `/mapocho/` | From Santiago to Farellones and Los Bronces |
| [maipo](maipo/README.md) | `/maipo/` | From Santiago to Embalse El Yeso through San José de Maipo |
| [portillo](portillo/README.md) | `/portillo/` | From Los Andes to Portillo and Paso Los Libertadores |
| [valparaiso](valparaiso/README.md) | `/valparaiso/` | The bay of Valparaíso and Viña del Mar, from Laguna Verde to Concón, seen from a little above the hills |
| [chile](chile/README.md) | `/chile/` | The whole country from north to south, seen from about 80 km up. Prototype |
| [san-pedro-de-atacama](san-pedro-de-atacama/README.md) | `/san-pedro-de-atacama/` | The Valle de la Luna, the Salar de Atacama and its lagoons, the volcanoes, ALMA and the Tatio |
| [glaciar-union](glaciar-union/README.md) | `/glaciar-union/` | The glacier in the Antarctic with its blue ice runway and the Chilean summer station. No panel on the home page: it opens from the map of Chile |
| [iquique](iquique/README.md) | `/iquique/` | Cavancha, the port and Alto Hospicio above the coastal cliff |
| [antofagasta](antofagasta/README.md) | `/antofagasta/` | La Portada, the coast, the city and the Mejillones peninsula |
| [valle-del-elqui](valle-del-elqui/README.md) | `/valle-del-elqui/` | The Elqui valley from the bay of Coquimbo to its villages and the observatories of Mamalluca, Cerro Tololo and Cerro Pachón, with a view of the night sky |
| [concepcion](concepcion/README.md) | `/concepcion/` | The bridges over the Biobío, Concepción and Talcahuano with the Huáscar |
| [lago-villarrica](lago-villarrica/README.md) | `/lago-villarrica/` | The crater of Villarrica, Pucón and the lake down to the start of the Toltén |
| [valdivia](valdivia/README.md) | `/valdivia/` | The rivers, the market, the wetlands and the forts of Corral Bay |
| [lago-llanquihue](lago-llanquihue/README.md) | `/lago-llanquihue/` | Lake Llanquihue with Puerto Varas and Frutillar, the Osorno and Calbuco volcanoes, lake Todos los Santos, and, by hand, the falls of Petrohué, the church of Puerto Varas and the Teatro del Lago |
| [chiloe](chiloe/README.md) | `/chiloe/` | The middle of Chiloé, its channels and islands, with the churches of Castro, Achao, Dalcahue and Chonchi and the palafitos of Gamboa made by hand |
| [aysen](aysen/README.md) | `/aysen/` | Lake General Carrera and the marble caves near Puerto Río Tranquilo |
| [torres-del-paine](torres-del-paine/README.md) | `/torres-del-paine/` | The Paine massif, its lakes and the Grey glacier, with the W and O trails |
| [canal-beagle](canal-beagle/README.md) | `/canal-beagle/` | The Beagle Channel from the glaciers of the Cordillera Darwin to Cabo de Hornos, with Puerto Williams, the southernmost city in the world |
| [estrecho-magallanes](estrecho-magallanes/README.md) | `/estrecho-magallanes/` | The Strait of Magellan from the Atlantic to the Pacific, with Punta Arenas, Cabo Froward and the snowy islands of the west |
| [punta-arenas](punta-arenas/README.md) | `/punta-arenas/` | The city and its waterfront. Enter from the Strait or Chile through «Ver de cerca». |
| [rapa-nui](rapa-nui/README.md) | `/rapa-nui/` | The whole of Rapa Nui, with closer views of the moai |

## Get started

Needs Node.js 22 or newer and pnpm.

```sh
pnpm install
pnpm data:get   # download the files the pages load, about 700 MB
pnpm run view   # open http://localhost:5180
```

That is all you need to change the pages: cameras, menus, labels, shaders, the home page.

## Commands

- `pnpm run view`: serve every page at http://localhost:5180, on this computer only.
- `pnpm build`: write `dist/`, with the home page and one folder per flyover. The build checks the canonical URLs and lists them in `sitemap.xml`, linked from `robots.txt`. Any static web host can serve it.
- `pnpm format`: format the JavaScript, CSS and Python (Prettier and Ruff). Ruff comes with `requirements.txt`.
- `pnpm run deploy` runs `pnpm check` and the offline navigation checks before building and uploading to Cloudflare. Run `pnpm wrangler login` once. The upload uses this computer's data. A pending data release produces a warning. Follow the [release checks](NEW-PLACE.md#verify-a-release) to verify the default download separately.
- `pnpm wrangler deploy -c tools/www.jsonc`: deploy the redirect from HTTP and `www.sobrevuela.cl` to `https://sobrevuela.cl/`, keeping the path and query. Run it when the redirect script or its routes change.

## HTTP cache and open tabs

The [build pass](tools/cache.mjs) runs after esbuild and the generation of local data. It keeps stable aliases and emits versioned files under `/<page>/_v/<hash>/`. The hash covers the sorted file names and bytes in each group (SHA-256 truncated to 128 bits). Scripts include their data paths, so changing data changes the script URL and the HTML that selects it. Workers stay beside the main script. The source viewer and the GitHub data archive use the original paths.

Each flight has separate groups for data and code. The menu and search share a thumbnail group across flights. Other groups cover the catalog, shared scripts and styles, icons, home media and mobile recordings. A change invalidates its group and dependent scripts. This trades some reuse between releases for relative paths that work with generated names. Check the build pass when adding a cross-page path, a new URL pattern or a worker that fetches data.

Only the generated groups get one year of immutable caching in `dist/_headers`. HTML, stable aliases and the sitemap keep Cloudflare's revalidation policy. Other hosts must apply equivalent headers. Never edit files in dist in place. Some aliases are hard links.

Use `pnpm run deploy` for releases. It checks the live `/cache-version.txt` against the local snapshot, includes the previous versioned files and rules, then saves the current groups in `dist-data/cache-deployed/` after Wrangler succeeds. Keep that ignored directory with the release or transfer it before changing machines. A missing marker (404) is expected only for the initial migration. A mismatch stops deployment. If interrupted after upload, compare the SHA-256 of `cache-next/_headers` under `dist-data/` to the live marker before recovering that snapshot. A plain build is independent of both snapshots. Uploading dist directly skips retention.

An open tab can fetch its original details through **one subsequent release**. Older tabs may need a refresh. Tabs opened before versioning still use stable URLs, so keep the first release compatible with the existing data. The combined file must fit [Cloudflare's 100-rule limit](https://developers.cloudflare.com/workers/static-assets/headers/).

Run `pnpm check:cache` with Chrome and the data installed. It builds twice in a temporary directory, changes the Santiago script and district boundaries there, and simulates both uploads without contacting Cloudflare. It checks return visits, the menu, a fresh link and the first deferred download in each tab. For host behavior run `pnpm build` and `pnpm exec wrangler dev --local`. Visit the home page and Santiago twice in one profile via a blank tab with caching enabled. Count requests in the server log. A browser can list cached resources even when it sends no request. Check the HTML, a stable alias, a versioned script, a worker and a binary with `curl -I`. Repeat on the live site after release and on physical Safari, including video playback and an open tab across releases.

## Local checks

Run `pnpm check` after installing the dependencies and data, and before publishing. It builds the same entry points as `pnpm build` in memory. It checks destinations, camera fields, menu pictures, card links and indexed file sizes. It compares SHA-256 hashes of bundles, camera lists and all served data against [tools/checks.json](tools/checks.json). Data hashes include relative paths and file contents per page. They are tied to the release tag in [tools/data.mjs](tools/data.mjs). The check runs offline and also verifies the version recorded by `data:get` when present. All indexed files must match their recorded sizes.

For an intentional change, inspect the differences first. Run `pnpm check --save bundles` to update just the JavaScript hashes. Use `cameras` for reviewed view changes and `data` only with verified release files and the matching tag. You can pass several groups together. Review the JSON diff and run `pnpm check` again.

The browser checks start a temporary local server and a clean Chrome profile. Set `CHROMIUM` to use a different executable. Run one command at a time.

1. Before editing, run `pnpm check:visual --save` to save pictures and styles in the ignored `reference/visual/` directory.
2. After editing, run `pnpm check:visual` on the same machine with the same browser and GPU. It compares the home page and three fixed views per scene at 1120 × 700 and 390 × 844. The scene pictures exclude moving labels and controls. The check compares computed styles on the same elements with the current and saved CSS. It then forces WebGL loss and checks the desktop prompt or mobile video. A different PNG gets an `.actual.png` copy. Append page names to either command to limit the run, for example `pnpm check:visual valdivia chiloe`.
3. Run `pnpm check:recovery` to interrupt downloads, lose WebGL and test the fallback. Emulation cannot reproduce an iPhone memory limit. Check Safari on the device too.
4. Run `pnpm check:navigation` for the links from Chile, return maps, both screen sizes, history, keyboard, reduced motion, video and special destinations. Append `desktop`, `phone`, `still`, `search` or `special` to run a subset. Use `pnpm check:navigation links` to verify the route matrix and a sample destination for every published page without Chrome.
5. Run `node tools/startup.mjs` to check that the mobile bundles open without a separate size index, fetch terrain and buildings once, and offer a retry if a required file fails. The test also interrupts optional downloads and checks that retrying fetches only the missing group.
6. Run `node --test tools/wood-stages.test.mjs` after installing the published data to verify the [vegetation groups](NEW-PLACE.md#vegetation) against the full files in reverse arrival order.

## Links to places

Add `?v=` and the menu id to any flyover, for example `/valle-del-elqui/?v=puclaro`. [Public names](portada/enlace.js) also work. The original ids keep working and still name the photos. A link opens the place, its light and its card or layer when available. In Elqui, `?noche` and `?v=noche` open the night sky on a computer and Cerro Tololo by day in the light scene. The backup video keeps the address for a retry in 3D.

Choosing a place replaces the current address, title and canonical link. The canonical link only includes the place. Small camera moves keep it. Starting the opening flight clears it. From Chile, only «Ver de cerca» opens the other page. The small map goes back to its region in Chile.

## Data

Each flyover has a `data/` folder that is not in Git. It has two parts:

| Part | Size | What it is | Who needs it |
|---|---|---|---|
| `<page>/data/web/`, `portada/data/web/` | ~680 MB | The finished files the site loads | Everyone. `pnpm data:get` downloads them from a [GitHub release](https://github.com/gnapse/sobrevuela.cl/releases) |
| The rest of `<page>/data/` | ~9 GB | Raw downloads (satellite images, terrain, buildings, maps) and in-between files | Only to change how a scene is built. Each page's README says how to rebuild it |

The raw sources are public: Copernicus DEM, Sentinel-2, ESA WorldCover, Overture Maps, OpenStreetMap, Google Open Buildings and the Santiago transit timetable. Most of them can be downloaded again at any time. Overture removes old releases, and OpenStreetMap and the timetable change every day, so a rebuild months later gives a slightly different result.

`pnpm data:get` needs `tar` and about 1.4 GB of free space. It downloads the archive to a temporary directory, checks its SHA-256 against the pinned release and extracts it there. A mirror set with `DATA_URL` must serve the same bytes. The installer replaces each entire `data/web` directory, removing obsolete files. It preserves raw data and rolls back failed replacements. It writes the tag and digest to `data/version.json` last. Run `node --test tools/data.test.mjs` to test interrupted downloads and rollback offline.

To install a local copy of the pinned archive, run `pnpm data:get --local /path/to/data-web.tar.gz`. Without a path, `--local` reads `dist-data/data-web.tar.gz`.

After a rebuild, run `pnpm data:pack` (Python 3.11 or later). It writes `dist-data/data-web.tar.gz` with fixed metadata and sorted paths, plus `dist-data/manifest.json` with the archive digest and the size and digest of each file. Use the same Python and zlib versions for byte-for-byte reproduction. Review the changes, set the new tag and SHA-256 in `release` in `tools/data.mjs`, install with `pnpm data:get --local` and verify before publishing. Switch the default download only after the release is available.

## Add a flyover

See [NEW-PLACE.md](NEW-PLACE.md) for how to add another city or place, data included. The short version for the web side: create a folder with `index.html`, `main.js` and any `*.worker.js`. Put the files the page loads in `data/web/` inside it. Use relative addresses, so that the page works under any path or subdomain. `tools/view.mjs` and `tools/build.mjs` find the folder by its `index.html`. Add the home button (`#home`, a link to `../`) as in the other pages.

## Search

Open the magnifying glass on the home page or beside «Inicio» in a flyover. Command K and Ctrl K also work. Use the arrows and Enter to choose a result, or Escape to close. Try «plaza» in Santiago, «faro» in the Strait or «iglesias Chiloé» from anywhere. Search ignores accents and gives more weight to the current flyover. If there are no matches, it tries one typing error in words of five letters or more.

`tools/search.mjs` builds `portada/lugares.json` for the viewer and the static site. It uses the public pages, their menu entries, linked map names and the extra points in Punta Arenas. The five old Strait links still work. Search lists their detailed city destinations once. The browser loads the index on first use. On the same page, search uses the menu's camera action. Other results open the public link. The light scene omits the night sky in Elqui, as its menu does.

## Menu of places

Most flyovers use `portada/pagina.css` for the common layout and keep local rules after it. Chiloé keeps its own layout. The menu with pictures is the same code in every flyover: `portada/lugares.js` and `portada/lugares.css`. `pnpm build` puts both inside each page. Each page passes its `PLACES` from `places.mjs`, and may pass groups to filter by, as Santiago and Chile do. The pictures are in `<page>/data/web/places/`, not in Git, and download when the menu opens. To make them, from the repository root:

```sh
CHROMIUM=/path/to/chromium node tools/thumbs.mjs <page> [id ...]
```

Run it again after a change to a scene, or with ids after a change to some views. The page needs `window.view` with `go(id)` and `busy`.

## Controls

The same in every flyover, close to Google Maps and Google Earth. The code is in `portada/controles.js` (gestures, keyboard, buttons), `portada/agarre.js` (keeps the ground under the cursor), `portada/ayuda.js` (help and first visit) and `portada/controles.css`. Each page keeps its own limits and its own way to move the camera. [NEW-PLACE.md](NEW-PLACE.md#connect-the-controls) says how to connect a new one.

| | Computer | Phone |
|---|---|---|
| Move | Drag, or W A S D | One finger |
| Turn and tilt | Drag with the right or middle button, or with Shift or Ctrl. Arrow keys. The round button | Twist two fingers. Slide both up or down to tilt |
| Zoom | Wheel, + −, the buttons. The wheel goes toward the cursor | Pinch |
| Back to north | The compass | The compass |

- Google Earth turns with [Shift](https://support.google.com/earth/answer/148186), Google Maps with Ctrl. Both work here. The right button is what most other 3D maps use.
- The point under the cursor stays there. Near the horizon it does not, on purpose: the held point is never further than 3 times the distance to the middle of the view (`FAR` in `agarre.js`), or a short drag would cross the whole map.
- The arrows, on screen and on the keyboard, move the camera round what it looks at. They do not move the map, because dragging already does.
- On a phone only the compass shows. The other buttons are there for keyboards and screen readers.

With reduced motion the camera starts at the end of the flight. Press play to fly. Pause keeps the exact frame until you resume or move the camera.

**First visit:** a line during the first flight says that this is not a video. When the flight stops, a card shows the gestures. Both are gone for good, in every flyover, once somebody uses the controls or closes the card (`controles` in `localStorage`). Add `?ayuda` to the address to see them again, or open the card from the help panel. Scripts never see them (`navigator.webdriver`), unless they add `?ayuda`.

**Credits:** the full text is in «Ayuda y créditos» at the bottom of each flyover. The [attribution guidelines of OpenStreetMap](https://osmfoundation.org/wiki/Licence/Attribution_Guidelines) allow that only if the credit is in sight first. So each page has a short line at the bottom right (`#src`), which goes with the first move.

## Home page

`index.html` shows a still picture per flyover. On a computer, pointing at a panel plays a 12-second loop, which is only downloaded then. The pictures and loops are in `portada/data/web/`, not in Git. To make them again, run `pnpm run view`, and in another terminal:

```sh
CHROMIUM=/path/to/chromium sh portada/media.sh          # all the panels
CHROMIUM=/path/to/chromium sh portada/media.sh paine    # only one
```

- `portada/santiago.mjs`, `portada/chile.mjs`, `portada/isla.mjs`, `portada/paine.mjs`, `portada/atacama.mjs`, `portada/valparaiso.mjs`, `portada/beagle.mjs`, `portada/estrecho.mjs`, `portada/elqui.mjs`, `portada/llanquihue.mjs`, `portada/chiloe.mjs` and `portada/ciudades.mjs` (Iquique, Antofagasta, Valdivia, Concepción, Lake Villarrica and Aysén) hold the camera moves. The loops come from the real flyovers.

`404.html` is the page for addresses that do not exist. Its picture of the Atacama Desert comes from `portada/desierto.mjs`. It can appear at any path, so its links start with `/`.

`portada/share.mjs` makes the pictures for shared links (`share-*.jpg`) and `apple-touch-icon.png`, from the stills and `favicon.svg`. With names after it, it makes only those. The tags for shared links in each page need full addresses, so they contain `https://sobrevuela.cl/`.

## Phones and tablets

On computers the 3D scenes need 0.7 to 2.7 GB of graphics memory. Safari on an iPhone closes a page that uses that much. Most of it goes to large ground images and an 8192² shadow map. Each flyover checks for a touch screen without a mouse.

Each flyover then loads a lighter 3D scene: about 0.15 GB for Glaciar Unión, 0.21 GB for Aysén, 0.25 GB for Valdivia, San Pedro de Atacama, Valparaíso and Canal Beagle, 0.3 GB for Concepción, Lake Villarrica, Antofagasta, the Estrecho and Lake Llanquihue, 0.35 GB for Rapa Nui and Torres del Paine, 0.45 GB for the Elqui valley and Chiloé, 0.6 GB for Chile and 0.7 GB for Santiago. Each README says what is left out. Add `?movil` to the address to see it on a computer.

If WebGL fails in the lighter scene, or Safari closed the page on the last visit, the phone gets `portada/movil.js` in the place of `main.js`: a recorded vertical flight with the place names, and a button to try 3D again. `portada/lite.js` keeps this in `localStorage` under `3d-<page>`.

A failed download shows “Reintentar”. It clears the pending Safari marker and leaves 3D available. A desktop WebGL failure offers “Recargar”. Run `pnpm check:recovery` with Chrome installed (or set `CHROMIUM` to its executable) to test both cases, video playback and optional layers locally.

The canvas is `100dvh` high, never `100vh`: in Safari on an iPhone `100vh` goes behind the bar of the browser, 40 points more than `innerHeight`. The picture stretches, and the names come off the ground.

`CHROMIUM=/path/to/chromium sh portada/movil.sh` records the flights from the real pages, with `pnpm run view` running. Each page's `path.mjs` has a camera path for tall screens, used on any phone held upright and in these recordings. With names after it, it records only those. Record again after a visible change to a flyover.

To try a page on a phone, run `HOST=0.0.0.0 pnpm run view`. It prints this computer's addresses on the local network. Open one on a phone on the same Wi-Fi.

## Film

`film/` makes a 45-second film of the whole site, horizontal (1920×1080) and vertical (1080×1920). The shots, captions and camera paths are in `film/clips.mjs`. `film/sound.py` makes the sound tracks from noise and sine waves: `viento` (wind and waves at Rapa Nui), `acorde` (a slow chord, no melody) and `acorde-viento` (both). It also makes `santiago`, the track of the Santiago film (`pnpm santiago:promo`). `sh film/mux.sh <track>` puts one on the films without recording the picture again, and `sh film/mux.sh none` takes the sound off. `film.sh` uses `SOUND=<track>`, by default `acorde-viento`. With `pnpm run view` running:

```sh
CHROMIUM=/path/to/chromium sh film/film.sh wide
CHROMIUM=/path/to/chromium sh film/film.sh tall
```

The files go to `film/renders/`, not in Git. The frames need several GB until each film is joined.

## License

The code is under the [MIT License](LICENSE). The data keeps its own licences: OpenStreetMap and Overture under ODbL, Google Open Buildings under CC BY 4.0, Copernicus and ESA WorldCover under their own terms, with attribution. Each page's `CREDITS.md` lists them. The site's data files are derived from OpenStreetMap, so they are offered under ODbL too.
