# Rapa Nui from the sky

A 3D view of the whole island (Rapa Nui), built from open data with three.js.

- `pnpm run view`: open http://localhost:5180/rapa-nui/. It plays a 26 s flight from the ocean, past Rano Kau, up to a view of the whole island. The menu at the top left shows 13 places with pictures, and the labels on the map also fly there.
- `pnpm build`: write `dist/rapa-nui/`, about 9 MB.

## How close you can go

| Where | Closest | Why |
|---|---|---|
| Whole island | 420 m | The ground colour comes from satellite images that are about 6 m sharp |
| Rano Raraku | 190 m | A real drone model covers the quarry side |
| Ahu Tongariki, Anakena, Ahu Tahai | 60 m | Modelled statues, platforms, rocks and finer painted ground |
| Ahu Akivi | 55 m | The same |

The limits are in `places.mjs` (`near`) and in `lim` in `main.js`.

## Phones

Phones get the same scene with less graphics memory: about 0.4 GB instead of 1.1 GB. The ground and coast images (`land-m`, `shore-m`, `surf-m`) are half size: pixels of 5 m instead of 2.5 m. The patches and the sea stay the same. The shadow map is 2048² instead of 8192². `export.py` writes both sets; `phones()` writes only the phone set. On a tall screen the flight uses a wider lens and the tall path in `path.mjs`.

## Rebuild the data

Only needed to change the scene itself. To run the page, `pnpm data:get` is enough (see the [main README](../README.md#get-started)).

`data/` (about 3 GB) is not in Git. From the repository root:

```sh
uv venv .venv && uv pip install -r requirements.txt && pnpm install
cd rapa-nui && for s in fetch stack raraku coast ground patches objects export; do ../.venv/bin/python $s.py || break; done
```

Then make the pictures of the menu, from the repository root: `CHROMIUM=/path/to/chrome node tools/thumbs.mjs rapa-nui`. Run it again after a change to the scene or to a view in `places.mjs`.

`fetch.py` names one Overture release. Overture removes old releases, so change `REL` if the download fails.

| File | What it does |
|---|---|
| `stack.py` | Aligns and averages 44 clear satellite dates, so the picture is sharper than any single one |
| `raraku.py` | Turns the drone model into heights and colour seen from above |
| `coast.py` | Heights on a 10 m grid. The mapped coastline decides where the cliffs end |
| `ground.py` | Ground colour with roads and the runway, sea colour, surf |
| `sites.py` | The platforms and their statues, one by one |
| `patches.py` | Finer ground at five places |
| `objects.py` | Houses, trees and statues |
| `export.py`, `pack.py` | Write `data/web/`. `unpack.js` reads it |
| `moai.js` | Shapes made in code: statues, platforms, palms, rocks, houses |

## What is real and what is not

- **Real:** terrain (no height exaggeration), ground and sea colour, where the surf breaks (seen over many dates), coastline, roads, outlines of the houses, position and direction of the platforms. At Rano Raraku, shape and colour of the quarry side, about a quarter of the 1.2 km square around it.
- **Modelled from photos:** the number, order, relative heights and topknots of the statues on nine restored platforms: Tongariki 15, Nau Nau 7, Akivi 7, Vai Uri 5, Hanga Kio’e 2, and one each at Ature Huki, Tahai, Ko Te Riku and Huri a Urenga. All statues share one basic shape.
- **Adjusted:** colours are brighter and more saturated than the satellite image. Cliffs are steeper than in the terrain model, which blurs them. The drone colours at Rano Raraku are matched to the satellite, because that flight was in a drier season. Houses are simple rectangles.
- **Partly real:** the other mapped statues stand or lie at their mapped positions. In the quarry, 81 are placed on bumps in the drone model. The pose and size of the rest are invented. 123 on steep rock are left out: many there are unfinished.
- **Invented:** close-up grass, stones and shore rocks, small rocks at sea except their positions, tree shapes and exact positions (woods come from the map and the image), the palms at Anakena, house heights, roofs and colours, runway paint, waves and clouds.
- **Missing:** the stone houses of Orongo, the buildings of the archaeological sites, walls and most ruins.

See [CREDITS.md](CREDITS.md) for sources and licences.
