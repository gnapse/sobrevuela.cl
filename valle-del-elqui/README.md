# The Elqui valley from the sky (prototype)

From the bay of Coquimbo and La Serena up the valley to Vicuña, Montegrande and Pisco Elqui, and the observatories of Cerro Tololo and Cerro Pachón. A test to decide whether the place gets its own flyover: no names, cards, opening flight, recorded video or panel on the home page. Not deployed.

- `PORT=5194 pnpm run view`: open http://localhost:5194/valle-del-elqui/. `?v=rubin` opens a view (ids in `places.mjs`), `?noche` the night view, `?movil` the scene for phones.

## Scripts

| File                            | What it does                                                                                                |
| ------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `fetch.py`, `cbers.py`, `ob.py` | Copernicus heights, OpenStreetMap, Overture; CBERS-4A images; heights of buildings by Google                |
| `stack.py`, `lake.py`           | Ground colour of 10 m, from Sentinel-2 of 15 March 2018, and where the water is                             |
| `ground.py`                     | Ground colour of 2 m around the towns, the dam and the summits: the detail of CBERS-4A in the colours above |
| `far.py`                        | The horizon                                                                                                 |
| `terrain.py`                    | Heights, with the dam of Puclaro and the levelled summits by hand                                           |
| `close.py`                      | 600 to 1,000 m around each model at 0.5 m: roads, levelled ground, crags, loose rocks                       |
| `buildings.py`, `trees.py`      | 178,674 buildings of the towns and 75,000 trees of the valley                                               |
| `stars.py`                      | The night: stars, Milky Way, and how the sky is turned at that moment                                       |
| `export.py`, `pack.py`          | Write `data/web/`. `unpack.js` reads it                                                                     |

Order: `fetch`, `cbers`, `ob`, `stack`, `lake`, `far`, `ground`, `terrain`, `close`, `buildings`, `trees`, `export`, `stars`. Everything runs on the processor. `stars.py` also needs the package `openexr`, and two files by hand in `data/raw/sky/`: `hyg.csv.gz` (HYG 4.1, plain CSV in spite of its name) and `mw4k.exr` (`milkyway_2020_4k.exr` of NASA SVS 4851). `close.py` reads `data/raw/osm_close.json`: every way with its geometry inside the boxes of `close.py` and the dam, from Overpass.

`models.js` has the buildings with a shape of their own: Rubin and its auxiliary telescope, Gemini South, SOAR, Blanco and about 25 small domes of Tololo, the Faro Monumental, the Cruz del Tercer Milenio and the top of the dam. Plans and positions are from OpenStreetMap; shapes from photos.

## The place

- Metres from 320,000 E 6,672,000 N, UTM zone 19S (`grid.py`). 108 × 53 km at 10 m, and the horizon to 150 km.
- 15 March 2018 has no clouds from the sea to the Andes, green vineyards and a full reservoir. **Puclaro is usually lower than that.** The fine image is of November 2025.
- Night: 17 April 2026, 23:20 in Chile, over Cerro Tololo towards the south-east. New moon. The centre of the galaxy is 21° over the horizon. As a photo with a long exposure, not as the eye sees it. The turn of the sky was checked with Acrux, Antares and the centre of the galaxy.

## Limits

- The heights have 30 m. Cliffs and gullies near the camera are smooth, and the slopes behind the summits look soft from less than 2 km.
- La Serena and Coquimbo are plainer than Valparaíso: ground at 4 m, no trees, no streets drawn, heights and colours of the houses made up. Good from 600 m up, poor from closer.
- Made up: the grain of the ground, rocks, exact trees, rows in the vineyards, walls and roofs of the houses. The beach by the lighthouse is narrower than the real one.
- Gemini South: its height is not confirmed by a source. The vents of its dome are closed.
- The height of the Cross: 83 m in the official tourist map, 93 m in OpenStreetMap. The model has 83 m.

## Weight

|                                                   | Computer     | Phone         |
| ------------------------------------------------- | ------------ | ------------- |
| Download, day                                     | 20 MB        | 9 MB          |
| Download, night                                   | 2.3 MB more  | -             |
| Graphics memory, by adding up textures and shapes | about 1.3 GB | about 0.45 GB |

Not tried on a real phone.

## Stories it could tell (nothing written yet)

- **Gabriela Mistral.** Born in Vicuña in 1889; lived in Montegrande from 1892 to 1900, and is buried there ([Consejo de Monumentos](https://www.monumentos.gob.cl/sites/default/files/monte_grande_gabriela_mistral.pdf), [Chile Travel](https://chile.travel/itinerarios/ruta-patrimonial-4-dias-tras-los-pasos-de-gabriela-mistral/)).
- **Pisco.** Since 1931 the name is only for what is made in Atacama and Coquimbo ([law of the Día Nacional del Pisco](https://www.bcn.cl/leychile/navegar?i=1002182)). The village La Unión became Pisco Elqui with a law of 1936 ([Wikipedia](https://en.wikipedia.org/wiki/Pisco_Elqui)); read the law before writing the card. Why it changed is in dispute with Peru.
- **The reservoir.** Gualliguaica was flooded and moved up the hill ([Universidad de Chile](https://repositorio.uchile.cl/handle/2250/191598)). Sources give 1998 or 1999 for the end of the works, and 83 or 84 m for the height ([Structurae](https://structurae.net/structures/puclaro-dam), [Wikipedia](https://en.wikipedia.org/wiki/Puclaro_Dam)).
- **Astronomy.** Tololo was chosen in 1962 ([Wikipedia](https://en.wikipedia.org/wiki/Cerro_Tololo_Inter-American_Observatory)); the land of AURA is the first International Dark Sky Sanctuary, 2015, and has the name of Gabriela Mistral ([DarkSky](https://darksky.org/places/gabriela-mistral-dark-sky-sanctuary/)). That joins two stories. Rubin: [its site](https://rubinobservatory.org/explore/how-rubin-works/technology/summit-facility).

See [CREDITS.md](CREDITS.md) for sources and licences.
