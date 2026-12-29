# Punta Arenas

This city flight shares a home panel with the Strait of Magellan. The panel
opens the Strait. Choose Punta Arenas there or in Chile and use «Ver de cerca»
to enter this page. The horizon sign on Glaciar Unión offers the same flight.

See [sources and licences](CREDITS.md), including the shared textures.
Build the terrain and satellite textures for the Strait first. The city reads
the regional imagery from the Strait at runtime. The builder caches the original
map data in `estrecho-magallanes/data/raw` and writes city assets to `data/web`.
Use the same Python environment as the Strait builder. The first run needs
network access if the raw OpenStreetMap and Overture files are missing.

```sh
.venv/bin/python punta-arenas/ciudad.py
export CHROMIUM="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
node tools/thumbs.mjs punta-arenas
PORT=5180 pnpm run view
```

With the viewer running, use `node portada/share.mjs punta-arenas` for the
sharing image and `sh portada/movil.sh punta-arenas` for mobile video fallback.

Open http://localhost:5180/punta-arenas/ for the flight or use
`?v=plaza` for a fixed view. «Ir al estrecho» returns to its regional view.
The Goleta Ancud card also links to the 1843 voyage.

The places menu searches the featured views and the additional points in
`puntos.mjs`. Each point links to its source on [OpenStreetMap](https://www.openstreetmap.org/copyright)
(© OpenStreetMap contributors, ODbL). Coordinates use the same grid as the
Strait. Heights are label offsets above the ground. The six scales set camera
distance and label range. Labels share a screen space budget and avoid the
controls and open card. Search works even when labels are off.

«Vista» filters street names, water names and places independently. Run
`.venv/bin/python punta-arenas/calles.py` after updating the cached street
map to regenerate `trazados.mjs`. Punta Arenas uses the same perspective
and collision checks as Santiago for these names. Laguna Lynch lies west of
the detailed tiles, so its view uses the regional terrain and limits zoom.

The flight reuses the Strait terrain and satellite imagery. The build retains the outlines of buildings within 1,560 m of the plaza,
large buildings and buildings with courtyards. The remaining buildings use fitted
rectangles. OpenStreetMap floor counts and Overture heights take priority over
estimates. Roof colours use Sentinel imagery as a guide. Facades, roof details,
vegetation, road markings, vehicles, vessels and cemetery monuments are illustrative.
The help panel lists credits and licences.

The city adds exterior models of the Palacio de Gobierno and Casa de los Intendentes,
Hotel Cabo de Hornos, the Chilean Antarctic Institute and the José Menéndez,
José Montes and Braun Menéndez palaces. The footprints follow the street map.
Heights and details of the facades and roofs are estimated from photographs.

The José Bohr theatre stop faces the entrance on Magallanes. The market stop
looks through the curved waterfront facade into a simplified dining room.
The entrance on 21 de Mayo and the timber roof follow the
[market photographs](https://arauco.com/chile/ayuda_proyectos/mercado-municipal-de-punta-arenas/).

The waterfront has two modelled hotels and an interpretation of Guillermo Meriño’s
[monument to the crew of the Ancud](https://guillermomerino.com/esculturas.shtml).
Building outlines and road alignments come from the map. Sculpture poses, dimensions,
materials and street furniture are estimates from photographs. The Colón view
approximates the view from the hotel side of the avenue.

The northern views include the Salesian church and museum, Estadio Fiscal,
Tres Puentes and the airport. The airport uses the existing satellite image
at overview scale. The hospital wings, racecourse, football pitches, ferry,
shipyard and wrecks use simplified geometry. The hulls and masts at the
[Nao Victoria museum](https://www.registromuseoschile.cl/663/w3-article-50786.html)
follow the mapped positions of the four replicas. Labels also mark places
that still use generic buildings.

- `plaza.js` uses map positions and approximate proportions. The statue, trees, benches, lamps, fences and cars are simplified. No photos are served. The Cerro de la Cruz view is from above the lookout.
- [Plaza Muñoz Gamero](https://www.bibliotecanacionaldigital.gob.cl/bnd/635/w3-article-613589.html) and [protected area plan](https://www.monumentos.gob.cl/sites/default/files/planos/00526_ZT_12101_POd_D330_2015.pdf). [Cerro de la Cruz](https://chile.travel/blog/cruceros-a-la-antartica-desde-chile-la-puerta-al-continente-blanco/).
- [Cathedral dimensions and dates](https://iglesiademagallanes.cl/hace-118-anos-se-inauguro-la-iglesia-catedral-de-punta-arenas/), [facade](https://www.tangol.com/Fotos/Tours/city-tour-panoramico-punta-arenas_540_202310172056361.JPG) and [bell tower](https://laprensaaustral.cl/2022/05/27/las-campanas-de-la-catedral-dejaron-de-sonar/). [Palacio Sara Braun](https://www.hotelnogueira.com/arquitectura/) and [corner view](https://www.kimkim.com/e/explore-punta-arenas).
- [Empresa Portuaria Austral](https://www.epaustral.cl/empresa-portuaria/terminales/terminal-arturo-prat/) gives 18 m for the width of Muelle Prat. The outline follows OpenStreetMap, including the narrow extension. The two old piers, [Stubenrauch](https://www.openstreetmap.org/way/107932029) and [Loreto](https://www.openstreetmap.org/way/107932021), are shown as rows of piles. Their spacing and state of repair are estimates.

The [Army guide, page 44](https://www.bienestarejercito.cl/pdf/Guiafinal.pdf#page=44)
describes the original residence of José Menéndez and its use by the Army.

Run `node punta-arenas/check.mjs` to check the menu, search, label spacing,
images and links between flights in desktop Chrome and a simulated touch viewport.

## Optional roof details

The roof edges around the square and the waterfront follow the same ridge vertices as the base mesh. Existing chimneys and custom landmarks keep their own geometry. Colours, trim and fixtures are illustrative. They use the existing building data. Compare `?v=plaza`, `?v=muelle-prat` with the same links plus `&detalle=0`. The shared cache limits instance buffers to 4 MB on mobile and 10 MB on desktop.

## Staged loading

Load all buildings and the base street map first. The offshore opening waits until the first frame to request the street props in `entorno.bin`. Direct links and reduced motion keep them in the first view. Load the barrio, plaza and costa street textures separately in order of distance. Keep the base map visible if a texture fails. Use `?etapas=0` to compare with a single load.

## Vegetation

The austral palette varies with position. Tree instances have a low, slightly leaning silhouette. Compare `?v=plaza` with `?v=plaza&vegetacion=0`.
