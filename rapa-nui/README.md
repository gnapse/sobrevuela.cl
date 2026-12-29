# Rapa Nui from the sky

A 3D view of the whole island (Rapa Nui), built from open data with three.js.

- `pnpm run view`: open http://localhost:5180/rapa-nui/. It plays a 26 s flight from the ocean, past Rano Kau, up to a view of the whole island. The menu at the top left shows 15 places with pictures, and the labels on the map also fly there.
- `pnpm build`: write `dist/rapa-nui/`, about 14 MB.

## How close you can go

| Where | Closest | Why |
|---|---|---|
| Whole island | 420 m | The ground colour comes from satellite images that are about 6 m sharp |
| Hanga Roa | 110 m | Its ground is painted from the map in pixels of 0.5 m, over the satellite colour |
| Harbour, airport, church, Orongo | 45 to 90 m | Modelled one by one |
| Rano Raraku | 190 m | A real drone model covers the quarry side |
| Ahu Tongariki, Anakena, Ahu Tahai | 60 m | Modelled statues, platforms, rocks and finer painted ground |
| Ahu Akivi | 55 m | The same |

The limits are in `places.mjs` (`near`) and in `lim` in `main.js`. The names on the map are there too (`MARKS`): most show only from close by (`far`).

## Phones

Phones get the same scene with less graphics memory: about 0.5 GB instead of an estimated 1.2 GB. The ground and coast images (`land-m`, `shore-m`, `surf-m`) are half size: pixels of 5 m instead of 2.5 m. So is the ground of Hanga Roa (`town-m`). The patches and the sea stay the same. The shadow map is 2048² instead of 8192². `export.py` writes both sets; `phones()` writes only the phone set. On a tall screen the flight uses a wider lens and the tall path in `path.mjs`.

## Local ground maps

The opening flight uses the island and town colours with all five local height grids. A direct link to Raraku, Tongariki, Anakena, Tahai or Akivi waits for that site's colour too. Choosing a site starts its download at takeoff. Free flight and nearby sites use the distance from the camera to the mesh bounding sphere. Downloads start within 3 km, before the 1.8 km geometry switch. Each map stays on its own mesh for the rest of the visit.

The renderer copies strips of about one megapixel per frame, builds mipmaps at the end and blends the result over 350 ms. Reduced motion skips the blend. A failed optional download leaves the base visible and offers a retry for failed maps only. The opening progress counts only required files. Use `?etapas=0` to wait for all five maps, as for recordings and fixed references.

Run `node tools/rapa-nui.mjs` for the menu, links, retries, pause and interrupted trips. Compare `?v=raraku` with a flight there from the menu. Check the quarry and nearby Tongariki on both screens.

## Rebuild the data

Only needed to change the scene itself. To run the page, `pnpm data:get` is enough (see the [main README](../README.md#get-started)).

`data/` (about 3 GB) is not in Git. From the repository root:

```sh
uv venv .venv && uv pip install -r requirements.txt && pnpm install
cd rapa-nui && for s in fetch stack raraku coast ground patches town objects export; do ../.venv/bin/python $s.py || break; done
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
| `houses.py` | Houses as rectangles with a roof each. Houses with wings become several |
| `town.py` | The ground of Hanga Roa, and the outlines of the places drawn one by one |
| `objects.py` | Houses, trees and statues |
| `export.py`, `pack.py` | Write `data/web/`. `../portada/unpack.js` reads it |
| `moai.js` | Shapes made in code: statues, platforms, palms, rocks, parts of houses |
| `town.js` | Places drawn one by one: church, airport, hospital, hotels, markets, Orongo, harbours, cemeteries |

## What is real and what is not

- **Real:** terrain (no height exaggeration), ground and sea colour, where the surf breaks (seen over many dates), coastline, roads, outlines of the houses, streets, sports pitches, pools and stone walls, position and direction of the platforms. At Rano Raraku, shape and colour of the quarry side, about a quarter of the 1.2 km square around it.
- **Modelled from photos:** the number, order, relative heights and topknots of the statues on eleven restored platforms: Tongariki 15, Nau Nau 7, Akivi 7, Vai Uri 5, Hanga Kio’e 2, and one each at Ature Huki, Tahai, Ko Te Riku, Huri a Urenga and Hotake, and one and a torso at Tautira. Directions and sizes at Tautira and Hotake are estimates. All statues share one basic shape.
- **Drawn by hand from photos** (`town.js`), on mapped outlines: the church of the Santa Cruz, the airport terminal with its wooden arches and the control tower, the hospital with its red lattice, the Hotel Hangaroa with grass on its roofs, and the thatched Mercado Artesanal. Heights are estimates. For the Explora hotel and the Feria Hare Umanga there was no photo: only their outlines are real.
- **Orongo:** about 30 low stone houses with grass on top, as in photos. The real village has about 50. Their places are not mapped, so the three rows along the rim are invented.
- **Adjusted:** colours are brighter and more saturated than the satellite image. Cliffs are steeper than in the terrain model, which blurs them. The drone colours at Rano Raraku are matched to the satellite, because that flight was in a drier season. Houses are rectangles, one for each wing.
- **Partly real:** the other mapped statues stand or lie at their mapped positions. In the quarry, 81 are placed on bumps in the drone model. The pose and size of the rest are invented. 123 on steep rock are left out: many there are unfinished.
- **Invented:** close-up grass, stones and shore rocks, small rocks at sea except their positions, tree shapes and exact positions (woods come from the map and the image), the palms at Anakena, house heights, windows, doors, wall colours and roof shapes, the colour of small roofs (that of larger ones follows the satellite image), parked cars, the plane, boats, street lamps, water tanks, single graves, runway paint, waves and clouds.
- **Missing:** the buildings of the archaeological sites and most ruins.

See [CREDITS.md](CREDITS.md) for sources and licences.

## Sources for the place cards

The [University of Chile](https://geofisica.uchile.cl/noticias/163643/los-moais-que-derrumbo-el-tsunami-del-terremoto-de-valdivia) describes how the tsunami moved the fallen moai at Tongariki and how the team rebuilt the platform. [Ma’u Henua](https://mauhenuarapanui.com/producto/tonariki/) counts fifteen moai on it.

## Vegetation

Use the island palette outside the coconut grove. The local palm mesh retains its bent trunks and separate leaflets with the longer coconut fronds. Compare `?v=anakena` with `?v=anakena&vegetacion=0`.
