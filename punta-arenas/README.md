# Punta Arenas

This local study compares a city flight with the public Strait of Magellan flight.
The LOCAL_ONLY file keeps the study out of the public build, sitemap, regression
hashes and shared data release. The local viewer and thumbnail tool include it.

Start with the Punta Arenas data for the Strait described in the root README.
Use the same Python environment as the Strait builder. The first run needs
network access if the raw OpenStreetMap and Overture files are missing.

```sh
.venv/bin/python punta-arenas/ciudad.py
CHROMIUM="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" node tools/thumbs.mjs punta-arenas
PORT=5180 pnpm run view
```

Open http://localhost:5180/punta-arenas/ for the flight or use
`?v=plaza` for a fixed view. The comparison link opens the same stop in
the Strait when available. The new stops around Plaza Muñoz Gamero
link to the plaza in the Strait. Other city-only stops link to the overview.
The Goleta Ancud card also links to the 1843 voyage.

The study reuses the Strait terrain, satellite imagery, street map and landmark
models. The build retains the outlines of buildings within 1,560 m of the plaza,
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

Run `node punta-arenas/check.mjs` to check the menu, images and comparison
links in desktop Chrome and a simulated touch viewport.
