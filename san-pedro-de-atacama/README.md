# San Pedro de Atacama from the sky

The Valle de la Luna and the salt range in detail, and around them the town, the Salar and its lagoons, the Licancabur, the Láscar, ALMA, the Tatio and the lagoons Miscanti and Miñiques.

- `pnpm run view`: open http://localhost:5180/san-pedro-de-atacama/. Add `?movil` for the phone scene.

## Scripts

| File | What it does |
|---|---|
| `fetch.py` | Height models and OpenStreetMap |
| `pan.py` | The images of 2 m, only the salt range |
| `far.py` | The horizon |
| `stack.py` | Ground colour from Sentinel-2 |
| `stereo.py` | Pairs of images from neighbouring orbits: the same ridge seen from two sides, 8 degrees apart. Corrects the ridges by up to 20 m |
| `relief.py`, `carve.py` | Joins the pairs with Copernicus. Then reads the small slopes from how the light changes between dates, and makes the walls as steep as their shadows say. Also takes the light out of the colour |
| `near.py` | Colour of the salt range: tint from Sentinel-2, brightness from the images of 2 m |
| `valley.py` | The Anfiteatro and the Duna Mayor, by hand |
| `places.py` | Finer images of eight places, which load when somebody goes there |
| `border.py` | The borders with Bolivia and Argentina |
| `alma.py` | Where the antennas of ALMA stand |
| `export.py`, `pack.py` | Write `data/web/`. `../portada/unpackraw.js` reads it |
| `town.py` | Town buildings, trees and streets after export |

Order: `fetch`, `pan` (with the dates in `SUNS` of `relief.py` and `PAIRS` of `stereo.py`), `far`, `stack`, `stereo`, `relief`, `near`, `valley`, `places`, `border`, `alma`, `export`, `town`. Everything runs on the processor. `relief` takes 5 minutes, the rest seconds to 2 minutes. `stereo`, `relief`, `carve` and `valley` need OpenCV (`opencv-python-headless`), which is not in `requirements.txt`.

## The town

The «El pueblo» filter lists only San Pedro. Toconao has satellite imagery and Quitor has terrain without the fort walls. Both have `menu: false` in `places.mjs`. Their map labels, search results and direct links (`?v=toconao` and `?v=quitor`) still open the original views.

The existing menu stop and the Chile link both use `?v=pueblo`. The view looks across the plaza towards the church. The small map returns to `../chile/?v=sanpedro`. The labels switch from the town name to the plaza, church and Caracoles as the camera approaches. The border and name controls still work separately. The opening flight stays over the salt range. In the centre, along the north arm through El Carmen and across the southern ayllus the minimum horizontal distance is 48 m and the free camera clears the ground by at least 28 m. The limits rise back to 450 m and 60 m outside the town.

Run `.venv/bin/python san-pedro-de-atacama/town.py` from the root after `export.py`, or with the published `near.avif` installed. The script caches the Overpass responses and the Overture extract as `ayllus*` in `data/raw/`. It writes the building and tree tiles, the street masks and the size index. Run `node tools/thumbs.mjs san-pedro-de-atacama pueblo quitor` after changing the view. Keep these files in the data archive.

- The scene uses EPSG:32719, x east and z south of (576000, 7465000). The 2,048 × 3,584 m town mask starts at (5024, −3648) and covers the last blocks beyond calle Seis. The 3,328 × 4,224 m southern mask starts at (3744, −384). Both follow OpenStreetMap centre lines with estimated widths. Each street file stores the town first and the ayllus second. Keep `streets` and `ayllus` in `pueblo.js` in sync with `town.py`. The shader blends the two in the overlap. Buildings and trees use a single set of tiles across the boundary. The salt range relief interprets some roof and tree shadows as hills. A local average over roughly 100 m removes these bumps before the renderer samples the ground.
- The December 2026 extract has 7,541 buildings and 255 wall sections. OpenStreetMap comes first. The clinic and Vilacoyo use the outer rings of building relations, so the roof covers the inner courtyard. Google footprints from Overture fill gaps. The heights (about 3–3.7 m), materials, roof shapes, openings, beam ends and colours are estimates. The [Consejo de Monumentos Nacionales](https://www.monumentos.gob.cl/sites/default/files/articles-22416_documento_01.pdf#page=25) describes continuous fronts, common heights and earthen walls. [Arquitectura de remeseros](https://www.scielo.cl/scielo.php?pid=S0717-69962014000300014&script=sci_arttext) documents plastered adobe and single-pitch roofs.
- [The church](https://www.openstreetmap.org/way/131492330) stands west of [the plaza](https://www.openstreetmap.org/way/30660691). Its outline is excluded from the ordinary buildings. The [UCN field guide](https://www.tripleheliceucn.cl/sitio/wp-content/uploads/2024/07/Ruta9_Guia_de_Campo_com2023_Ricci_gsuaj4.pdf#page=258) describes a 41 × 7.5 m nave and two side chapels. The external dimensions, tower, gates and arches in `iglesia.js` and `town.py` are approximate. The finish follows [the restored church](https://e-struc.com/2016/04/05/arquitectura-de-adobe-iglesias-atacama/). The [restoration record](https://www.monumentos.gob.cl/sites/default/files/2025-06/articles-50332_documento_01.pdf#page=180) mentions two east entrances.
- Of 17,819 trees, 32 use mapped positions. The rest sample darker green patches in the 2 m image with fixed jitter and exclusions around buildings, roads, the plaza, atrium and mapped water. In the south, sample local differences in brightness to keep uniformly green fields open. The [Ministry of the Environment](https://clasificacionespecies.mma.gob.cl/wp-content/uploads/2020/12/Geoffroea_decorticans_17RCE_PAC.pdf#page=3) describes chañar stands in the local ayllus. The [FAO description of algarrobo blanco](https://www.fao.org/4/ad314s/AD314S01.htm) informed the spreading crown. Tree heights and species mix are illustrative.

The first approach queues about 342 kB of map files on desktop and 283 kB on mobile. The street masks use one byte per texel. The town uses a 1 m step and the ayllus use 2 m. Both steps double on mobile. The shared woods renderer plants nearby squares and frees distant ones. The building cache keeps up to 16 MB of instance arrays on desktop or 6 MB on mobile. Test `?v=pueblo&detalle=0` for the base buildings and `?v=pueblo&vegetacion=0` to skip trees. Both options work together. Run `node tools/details.mjs` for retry, zoom, eviction and return visits.

### Southern ayllus

The [municipal development plan](https://www.munispa.cl/wp-content/uploads/2021/04/PLADECO_Vigente-San-Pedro-Atacama.pdf#page=9) describes the mix of farming and settlement around San Pedro. The close flight area follows the broader strip from Solcor through Larache and Yaye, then narrows around Checar and Séquitor. The last mapped homes lie near z = 3070. The gap east of x = 6100 and south of z = 1500 separates this area from the next settlement. These are rendering limits, not administrative boundaries.

The five nearby labels use OpenStreetMap nodes [Solcor](https://www.openstreetmap.org/node/11067752915), [Larache](https://www.openstreetmap.org/node/5909074194), [Yaye](https://www.openstreetmap.org/node/5909074195), [Checar](https://www.openstreetmap.org/node/5909074196) and [Séquitor](https://www.openstreetmap.org/node/2991877871). The renderer preserves field colours from the aerial image and reuses the shared adobe and oasis profiles. The tests in `tools/details.mjs` visit the five labels and both ends of the southern extension.

### Town labels

The names use the existing distance, collision and visibility rules. Positions come from OpenStreetMap nodes or outlines projected on the same grid as the buildings. A label identifies the site. Only the church has its own model.

- The [municipality](https://munispa.cl/direcciones/) and the [CESFAM](https://www.munispa.cl/wp-content/uploads/2025/08/Plan-de-Salud-Comunal-2025-2028.pdf#page=59) are on Gustavo Le Paige (ways 243209729 and 1547457166, clinic building relation 9404030). The [Registro Civil](https://www.openstreetmap.org/node/4842241321) is on Gabriela Mistral. The [fire station](https://www.openstreetmap.org/way/281200550) is on Las Parinas.
- The [Museo del Meteorito](https://www.museodelmeteorito.cl/) is north of the plaza (way 307887205). The [UCN museum](https://www.ucn.cl/universidad/nuestras-sedes-y-oficinas/san-pedro-de-atacama/) uses the institute grounds (way 718985988). The [Sala de Arte](https://fme.cl/extension-cultural/sala-de-arte-san-pedro-atacama/) is at Gustavo Le Paige 527 (node 9210241417).
- Use the ticket offices (way 388367950) for the bus terminal and way 281201836 for the Pueblo de Artesanos. The [municipality](https://munispa.cl/san-pedro-de-atacama-inauguro-el-primer-centro-cultural-de-la-comuna/) places the Centro Cultural beside the terminal. Its marker is approximate, on [Tumisa](https://municipal.cl/espectaculos/taller-de-tocados-en-san-pedro-de-atacama/) at the terminal frontage.
- [Hotel Kimal](https://kimal.cl/hotel-kimal), [Altiplánico](https://www.altiplanico.cl/altiplanico-san-pedro-de-atacama/hotel/) and [Explora Atacama](https://www.explora.com/es/lodge-atacama) use nodes 995139473, 1447207658 and 995139471. The northern guides are [El Carmen](https://www.openstreetmap.org/node/11061882405) and the eastern stretch of Ignacio Carrera Pinto.

## The relief of the salt range

The open height models have 30 m, and the ridges come out soft. INPE (Brazil) gives away images of 2 m, taken by CBERS-4A, and the relief comes from nine of them. `carve.py` leaves the date in `CHECK` out of the work and says at the end how well its shadows match.

Two dates mislead `relief.py`. That of 15 May 2025 has cloud shadows: only `stereo.py` uses it. That of 18 February 2026 has wet ground: its brightness is levelled first.

`valley.py` makes the Anfiteatro and the Duna Mayor by hand on points 1.5 m apart: the lines of the walls and the crest are drawn over the image of 2 m, and the heights come from shadows, ALOS and photos. The shadows of 22 May 2026 match a little less than with the relief made by `carve.py`, which was fitted to shadows (0.57 and 0.65 against 0.64 and 0.82). The shapes are much closer to the photos.

## What is made up

- The grain of the sand and the layers and grooves on the walls.
- The steam of the Tatio. The vents are the six geysers on the Chilean side in OpenStreetMap, with three smaller ones around each.
- The shape of the antennas, and where they point. The places are real, of 27 October 2025: 47 of the 66. Those very close together count as one in the image.
- The Pukará de Quitor and the Aldea de Tulor are only names on the ground: the images do not show the ruins.

## Phones

Images at half size, half the points of the ground and a smaller shadow map: about 0.22 GB of graphics memory, and 0.05 GB more with the finer images. On a tall screen the opening flight comes from the west, and the views have a wider lens. In the iOS simulator the ground near the camera is dark, as in Rapa Nui: the simulator draws the shadow map wrong.

## Names and heights

- Heights that the sources do not agree on: Licancabur 5,916 m (OpenStreetMap 5,920; Global Volcanism Program 5,913) and Juriques 5,704 m (others 5,710 and 5,750).
- «Laguna Baltinache» in OpenStreetMap, near the Valle de la Luna, is doubtful: the Lagunas Escondidas de Baltinache are 30 km to the south-west. It has no name here.
- Distances on the horizon are straight lines from the town: the coast 205 km, Antofagasta 239, Arica 540, Santiago 1,195.

See [CREDITS.md](CREDITS.md) for sources and licences.

## Sources for the place cards

- The [local account of the salt mines](https://valledelaluna.com/el-valle-de-la-luna/) gives the old name of the Valle de la Luna. [Chile Travel](https://chile.travel/blog/que-hacer-en-san-pedro-de-atacama-y-sus-alrededores-2/) confirms the age and location of Quitor.
- [Chile Travel](https://chile.travel/blog/7-salares-de-chile-que-te-sorprenderan-y-como-visitarlos/) places Chaxa in the Salar de Atacama. The municipal site describes the feeding grounds. For swimming at Cejar, the [specific guide](https://chile.travel/atractivos/laguna-cejar/) distinguishes the neighbouring Laguna Piedra.
- The [ALMA fact sheet](https://www.almaobservatory.org/es/ficha-basica-de-alma/) gives the antenna count and the location on the Chajnantor plateau.
