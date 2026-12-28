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
| `export.py`, `pack.py` | Write `data/web/`. `../portada/unpack.js` reads it |

Order: `fetch`, `pan` (with the dates in `SUNS` of `relief.py` and `PAIRS` of `stereo.py`), `far`, `stack`, `stereo`, `relief`, `near`, `valley`, `places`, `border`, `alma`, `export`. Everything runs on the processor. `relief` takes 5 minutes, the rest seconds to 2 minutes. `stereo`, `relief`, `carve` and `valley` need OpenCV (`opencv-python-headless`), which is not in `requirements.txt`.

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
