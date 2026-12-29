# Punta Arenas sources and licences

The [Strait credits](../estrecho-magallanes/CREDITS.md) give the imagery dates,
licences and full Copernicus terrain notice for both flights. The city uses
the following parts of that dataset.

- `ciudad.py` extracts the local and regional height grids from the Strait's
  `terrain.bin` into `arenas.bin` and `mid.bin`. They derive from
  [Copernicus DEM](https://registry.opendata.aws/copernicus-dem/).
- At runtime `scene.js` loads `arenas.avif` (or `arenas-m.avif` on mobile)
  and `mid-m.avif` directly from `estrecho-magallanes/data/web/`. Keep that
  directory when serving the city. The images contain modified Copernicus
  Sentinel data from 2021, 2025 and 2026. The mosaic includes modified 2021
  Sentinel data processed by the ESA WorldCover consortium, © ESA WorldCover
  project, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
- Names, street and river samples, roads, parks, trees, piers, water and
  building outlines use © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright),
  [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). The points in
  `puntos.mjs` link to their individual objects. `calles.py` generates the
  samples in `trazados.mjs` from the same cached ways used for the road map.
- `fuentes.py` also reads [Overture Maps Foundation buildings](https://docs.overturemaps.org/attribution/#buildings),
  release 2026-12-16.0 (ODbL 1.0), including OpenStreetMap, Microsoft Global
  ML Building Footprints (ODbL 1.0) and Google Open Buildings (CC BY 4.0).
  The city simplifies some outlines, estimates missing heights and adds
  roofs and facades. See the [model notes](README.md) for the landmarks.
- The monument at Avenida Colón interprets the [work of Guillermo Meriño](https://guillermomerino.com/esculturas.shtml).
  The main cards link to their sources in `places.mjs`. The Ancud card
  opens the historical voyage in the Strait.
- Rendering uses [three.js](https://github.com/mrdoob/three.js/blob/r188/LICENSE)
  © 2010–2026 three.js authors (MIT). The city thumbnails and the sharing
  image, video and poster in `portada/data/web/` are renders of the scene.
