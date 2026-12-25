# Chile from the sky

A prototype of one flight over the whole country, from Arica to Cape Horn, on a curved Earth. It takes 115 seconds and starts 130 km up, stays about 80 to 100 km up, and climbs to 250 km at the end. The Pacific coast stays in the picture all the way.

- `pnpm run view`, then open `/chile/`. The play button pauses and continues the flight from the place you are looking at. Drag to turn, right-drag or Shift-drag to move, scroll or pinch to zoom.
- The menu «Explorar» shows places with pictures in four groups: 15 landscapes, 4 islands (Rapa Nui opens its own flyover), 4 views of the Antarctic and the 28 cities of `CITIES`, from north to south under four headings. The name of a city on the map also opens its view. The menu «Vista» shows or hides the border, the regions with their provinces, Ruta 5, the rivers and the names. The border is on from the start, except in the pictures and recordings made by scripts. Regions turn the border on, and turning it off hides them.
- «Chile completo» shows the whole country from space, with arcs to Rapa Nui, Juan Fernández and the Antarctic and their distances. The dashed line is the length of the mainland, to compare. The arcs stay while the camera moves freely, and go with the next view or the flight. The name Rapa Nui opens its flyover. Arcs, distances and names are in `ARCS` and `ENDS` in `places.mjs`.
- The route is in `path.mjs`. Menu views, names and cities are in `places.mjs`. Neighbouring cities share one label. Smaller towns (`TOWNS`) show only within 330 km of the camera, where the other names leave room.

## How it works

- `scene.js` draws a sphere in kilometres. The camera stays at the origin and the Earth moves round it, which avoids shaking from rounded numbers.
- Three layers: a world map (10 km per pixel), southern South America (0.9 km) and 88 fine tiles of 2° by 1.5° over Chile (81 m north to south). Only the fine tiles near the camera are loaded, at most 33 at once.
- The islands Robinson Crusoe and Alejandro Selkirk have a tile each, of 13 m per pixel, made by `islas.py`. They load within 500 km of the camera, which may go as near as 12 km there. They count among the fine tiles.
- The Antarctic is a second region, with its own coarse layer (74° to 54° W, 69° to 60.5° S) and fine tiles of 2° by 1° (about 50 m per pixel) over the north of the peninsula and the South Shetland Islands. The tile with the bases Frei, Escudero and Prat has twice the detail, except on phones. All of it downloads only when the camera goes south of 52° S or far into space.
- `tile.worker.js` turns each fine image into plain pixels, and `scene.js` gives the graphics card 256 rows per frame. A whole image at once stopped the picture for about 40 ms.
- `lineas.js` draws the border, the regions and provinces, Ruta 5 and the rivers, downloaded when first needed. They count as a little nearer than they are, so that only large mountains and the horizon hide them.
- Sunlight and shadows are painted into the ground images by `shade.py`. The sun therefore cannot move without running `prep.py` again.
- The air, the blue edge and the glitter on the sea are computed in the browser.

## Phones

Phones keep at most 14 fine tiles at once instead of 30: about 0.6 GB of graphics memory at most during the flight, instead of 1 GB. On a tall screen the flight has a wider lens, flies higher, and looks further west in the north to keep the coast in view (`path.mjs`).

## Rebuild the data

Only needed to change the scene itself. To run the page, `pnpm data:get` is enough (see the [main README](../README.md#get-started)).

`data/` is not in Git: about 6 GB in `data/raw/`, and 42 MB in `data/web/`, which is what the page loads. From the repository root:

```sh
.venv/bin/python chile/fetch.py && .venv/bin/python chile/prep.py && .venv/bin/python chile/islas.py && .venv/bin/python chile/globe.py && .venv/bin/python chile/lineas.py
```

The Antarctic has its own source and script. `antartica.py get` downloads and combines about 650 satellite scenes, needs about 8 GB of memory at its peak and takes some 15 minutes. `antartica.py` alone makes the files from them:

```sh
.venv/bin/python chile/antartica.py get && .venv/bin/python chile/antartica.py
```

Then make the pictures of the menu: `CHROMIUM=/path/to/chrome node tools/thumbs.mjs chile`. Run it again after a change to the scene or to a view in `places.mjs`.

The download takes a few minutes. If it says that some files failed, run it again: it continues where it stopped. `prep.py` takes about 2 minutes on an M4 Pro.

## What is real and what is not

- **Real:** the shape of the land, the ground colours, snow, ice, lakes and coast, from satellite images of 2020 and 2021 (2017 to 2026 in the Antarctic). The curvature is also real.
- **Exaggerated:** heights, 1.6 times.
- **Adjusted:** colours have more contrast and saturation. The air over the ground is thinner than in reality, so that the colours survive.
- **Invented:** the position of the sun (west-northwest and 27° high everywhere) with its shadows, the higher sun when the camera is more than 3,000 km up, the white of the Antarctic, the plain blue of the open sea and dark lakes, and the lack of clouds.
- **Filled in:** the source has gaps where salt flats and snow are too bright. Flat gaps in the north are painted as salt, the others with the colours around them.
- **West cliffs of Alejandro Selkirk:** the terrain source has a gap there, about a tenth of the island, and fills it with a flat table 145 m high. `islas.py` replaces it with an even slope down to the sea. The colours are real, less blue.
- **Border:** the land border, the Beagle Channel and the mouth of the Strait of Magellan. It has a gap in the Campo de Hielo Sur, from Fitz Roy to about 49.8° S, where Chile and Argentina have not agreed on a line.
- **Ruta 5:** one line from the border with Peru to Quellón, 3,368 km. The dashed part is the ferry across the channel of Chacao.
- **Rivers:** 40 of them, listed in `lineas.py`. Each is one line of constant width, from its end up to the furthest point with the same name in OpenStreetMap. Side arms are left out, and small gaps are closed with a straight line. The Palena includes its upper part in Argentina, the Carrenleufú.
- **Regions and provinces:** 16 regions and 55 provinces, all but Isla de Pascua. Dashed lines between regions and dotted ones between provinces, so that they do not look like rivers. Only the lines between them are drawn, not the coast or the border with other countries. Lines stop near the coast. With the whole country in view, only the names of regions show, over the sea, where there is room.
- **Not shown:** cities have a name but no buildings. Rapa Nui, Juan Fernández and the Antarctic are outside the flight. «Chile completo» marks where they are: the islands are too small to see there, and have views of their own. The Antarctic claim is not drawn, because it overlaps those of Argentina and the United Kingdom and the Antarctic Treaty holds all of them in suspense. Only Chilean bases are marked, though other countries have bases there too.
- **Antarctic:** each pixel is the median of the clear summer scenes of 2017 to 2026, so it is no single day. The sea has no ice, icebergs or ice floes. The ice cap of Nelson Island is smoothed, because the terrain source has a false step there. The heights are 1.6 times too, and the sun is as invented as in the rest.
- **Weak spots:** thin towers such as Torres del Paine and Fitz Roy come out rounded, because ground points are about 500 m apart. Below about 25 km the image turns soft.

See [CREDITS.md](CREDITS.md) for sources and licences.
