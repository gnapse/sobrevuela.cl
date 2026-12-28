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
the Strait when available. The three additional stops use the city overview.

The study reuses the Strait terrain, satellite imagery, street map and landmark
models. The build retains the outlines of buildings within 1,560 m of the plaza,
large buildings and buildings with courtyards. The remaining buildings use fitted
rectangles. OpenStreetMap floor counts and Overture heights take priority over
estimates. Roof colours use Sentinel imagery as a guide. Facades, roof details,
vegetation, road markings, vehicles, vessels and cemetery monuments are illustrative.
The help panel lists credits and licences.

Run `node punta-arenas/check.mjs` to check the menu, images and comparison
links in desktop Chrome and a simulated touch viewport.
