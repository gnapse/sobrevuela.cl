# The Elqui valley from the sky

From the bay of Coquimbo and La Serena up the valley to Vicuña, Montegrande and Pisco Elqui, and the observatories of Cerro Tololo and Cerro Pachón. It has an opening flight, menu, names and cards. Not deployed, and not linked from any page: there is no recorded flight for phones, no picture for shared links and no panel on the home page yet.

- `PORT=5194 pnpm run view`: open http://localhost:5194/valle-del-elqui/. `?v=rubin` opens a view (ids in `places.mjs`), `?noche` the night view, which is another scene, so the page opens again, `?movil` the scene for phones.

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

## The camera

- `viaje.js`: the flight between two places of the menu. It climbs once, keeps one altitude and comes down once. The altitude is chosen before it leaves, from the highest ground on the way and the length of the flight: about 700 m of room for 8 km, 4,000 m for 80 km. The ground never moves the camera on the way. Checked in the 110 flights between two views by day.
- `path.mjs`: the opening flight, 48 s from the sea to Cerro Pachón.
- Over La Serena and Coquimbo the camera stays 450 m from the ground, except around the lighthouse and the Cross: `room` in `main.js`. The coast is only the start of the flight and does not get the detail of Valparaíso.
- `CHROMIUM=... node tools/thumbs.mjs valle-del-elqui` makes the pictures of the menu, except `noche.webp`, which is taken by hand from `?noche`.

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

## Stories in the cards

- **Gabriela Mistral** (Vicuña, Montegrande). Born in Vicuña on 7 April 1889, first Nobel of Literature for Latin America ([Memoria Chilena](https://www.memoriachilena.gob.cl/602/w3-article-3429.html)); in Montegrande from 1892 to 1900 and buried there ([Consejo de Monumentos](https://www.monumentos.gob.cl/sites/default/files/monte_grande_gabriela_mistral.pdf)), as she asked ([Centro Virtual Cervantes](https://cvc.cervantes.es/Literatura/escritores/mistral/biografia.htm)).
- **The reservoir** (Puclaro). Gualliguaica was flooded in 1999 and moved uphill, and its old place shows when the water is low ([Universidad de Chile](https://repositorio.uchile.cl/handle/2250/191598)). Not in the card: sources give 83 or 84 m for the dam.
- **Pisco** (Pisco Elqui). The name La Unión changed with law 5798 of 1936 ([Wikipedia](https://en.wikipedia.org/wiki/Pisco_Elqui), [Embassy of Peru](https://www.embaperu.ch/wp-content/uploads/2020/07/PISCO-ELQUI-EL-NOMBRE-ENGANOSO.pdf)); in 1931 Chile kept the word pisco for Atacama and Coquimbo ([decree of the Día Nacional del Pisco](https://www.bcn.cl/leychile/navegar?i=1002182)). Why the village changed its name is in dispute with Peru, so the card gives no reason.
- **Astronomy** (Tololo, Pachón, Rubin). The search with mules, listed as staff ([Arcadia](https://www.environmentandsociety.org/arcadia/stars-mules-and-interferometers-early-transnational-astronomy-1960s-chile)); chosen in 1962 ([CTIO](https://www.ctio.noirlab.edu/noao/content/CTIO-Historic-Highlights)); mirrors ([Gemini South](https://noirlab.edu/public/programs/gemini-observatory/gemini-south/), [SOAR](https://noirlab.edu/public/programs/ctio/soar-telescope/), [Rubin](https://rubinobservatory.org/news/first-imagery-rubin)).
- **The dark sky** (the night). First International Dark Sky Sanctuary, 2015, with the name of Gabriela Mistral ([DarkSky](https://darksky.org/places/gabriela-mistral-dark-sky-sanctuary/)). It joins the first and the last story.
- Lighthouse: [decree of the monument](https://www.bcn.cl/leychile/navegar?idNorma=1023612). Cross: [Wikipedia](https://es.wikipedia.org/wiki/Cruz_del_Tercer_Milenio).

See [CREDITS.md](CREDITS.md) for sources and licences.
