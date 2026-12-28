# The Strait of Magellan

A 64 s flight from the Atlantic to the Pacific, 570 km, at a height of 5 to 17 km. The map of Chile opens it from the names «Estrecho de Magallanes» and «Punta Arenas».

`PORT=5191 pnpm run view`, then open http://localhost:5191/estrecho-magallanes/. `?movil` shows the lighter scene of the phones.

## Rebuild

`fetch`, `far`, `border`, `stack`, `export`, `viajes`, all with `heavy`. `far` goes before `export`. `stack.py` and `export.py` take the names of the boxes to do only those. A change of a box in `grid.py` needs its `stack`, its image and then `export.py terrain`. `filled.py` prints how much of the heights is filler. After a change to `water` in `export.py`, delete `data/work/w_*.npy`.

Menu pictures: `node tools/thumbs.mjs estrecho-magallanes`, again after a change to the scene or to a view.

## The frame

- From Cabo Pilar to Punta Dungeness, 456 by 288 km, and the horizon, 860 by 660 km. Metres from 53.4° S 71.5° W on a projection of its own, because the strait crosses two UTM zones (`grid.py`).
- Image: 40 m. 20 m in `sur` (Froward, Clarence, Dawson, Sarmiento) and `oeste` (Santa Inés, Gran Campo Nevado). 10 m in `arenas` (Punta Arenas and its airport). Heights: 150 m between points, and 50 m in the three boxes. No exaggeration.
- Days: 27 October 2025, which alone has 84 % of the land clear. Under its clouds, 31 October 2021, 23 October 2026 and 28 September 2026. Where the four fail, the mosaic of ESA WorldCover. Chosen from all the scenes of 2017 to 2026 with less than 55 % cloud.
- Size: 27 MB to download and 1.5 GB of graphics memory; on phones 9 MB and 0.3 GB. Measured in Chrome on a Mac, not on an iPhone.

## Decisions

- The first flight passes Punta Arenas offshore. Choosing the city or zooming in loads the streets and buildings.
- The border shows from the start, and Argentina has its name. Ushuaia is not named.
- The strait does not fit across a tall screen: there «Estrecho completo» turns, with the Atlantic below and the Pacific above, and the flight looks a little more to the right near Punta Arenas and Froward.
- The camera looks along angles, not at points (`path.mjs`): it turns at most 10° in a second.
- The cards say only what the page they link to says, or `Faros del Estrecho de Magallanes`. Left out because the sources disagree: the number of colonists of Sarmiento de Gamboa, the height of Monte Sarmiento, the year in which the Ambassador became a monument. Also left out: the number of penguins of Isla Magdalena, the stories of the native peoples, and the history of Isla Dawson.

## Punta Arenas

The map of Chile still opens `?v=arenas`. From there, choose the square, pier or hill. The square has links to the cathedral and palace. All six views are also in the Punta Arenas group in «Explorar».

Run `.venv/bin/python estrecho-magallanes/ciudad.py` from the root. It caches Overture buildings and OpenStreetMap ways in `data/raw/` and writes `ciudad.bin`, two street maps and their smaller phone versions to `data/web/`. With CHROMIUM set, run `node tools/thumbs.mjs estrecho-magallanes arenas plaza catedral sara-braun muelle-prat cerro-cruz` for the menu.

- The city adds 845 kB on a computer and 645 kB on a phone, plus menu pictures. The street maps have 2.5 m per pixel and 0.5 m in the centre, twice that on phones. Street widths, colours and lane markings are approximate. Terrain heights still come from the regional grid.
- `ciudad.js` instances 57,297 simplified buildings in kilometre squares. Positions, orientation and ground area come from the outlines. The roofs, windows, colours and nearly all heights are estimates. Small outbuildings and the sites modelled by hand are excluded.
- `plaza.js` uses map positions and approximate proportions. The statue, trees, benches, lamps, fences and cars are simplified. No photos are served. The camera can come within 600 m in town, 65 m in the square and 95 m at the pier. The Cerro de la Cruz view is from above the lookout.
- [Plaza Muñoz Gamero](https://www.bibliotecanacionaldigital.gob.cl/bnd/635/w3-article-613589.html) and [protected area plan](https://www.monumentos.gob.cl/sites/default/files/planos/00526_ZT_12101_POd_D330_2015.pdf). [Cerro de la Cruz](https://chile.travel/blog/cruceros-a-la-antartica-desde-chile-la-puerta-al-continente-blanco/).
- [Cathedral dimensions and dates](https://iglesiademagallanes.cl/hace-118-anos-se-inauguro-la-iglesia-catedral-de-punta-arenas/), [facade](https://www.tangol.com/Fotos/Tours/city-tour-panoramico-punta-arenas_540_202310172056361.JPG) and [bell tower](https://laprensaaustral.cl/2022/05/27/las-campanas-de-la-catedral-dejaron-de-sonar/). [Palacio Sara Braun](https://www.hotelnogueira.com/arquitectura/) and [corner view](https://www.kimkim.com/e/explore-punta-arenas).
- [Empresa Portuaria Austral](https://www.epaustral.cl/empresa-portuaria/terminales/terminal-arturo-prat/) gives 18 m for the width of Muelle Prat. The outline follows OpenStreetMap, including the narrow extension. The two old piers, Stubenrauch and Loreto, are shown as rows of piles. Their spacing and state of repair are estimates.

## The lighthouses

The eight that George Slight designed, lit from 1896 to 1920 (`faros.mjs`). «Faros» in «Vista» shows them, off at the start, and each has a view in «Explorar».

- They flash with their real period. The flash itself is longer than the real one, which lasts 0.1 to 1.5 s, so that it can be seen from afar. With reduced motion the light stays on.
- Texts, dates and lights: Martinić and Fernández, [Faros del Estrecho de Magallanes](https://www.puntaarenas.cl/archivos/500/FAROS.pdf). It gives no range for Fairway.
- Positions: OpenStreetMap. The longitude of Bahía Félix in the book, 74° 14′, is 11 km away from it and looks like a mistake.
- Left out: the lighthouse of Cabo Espíritu Santo, from 1977, the Argentine ones, and the 32 automatic lights. Shipwrecks too, until there is a good source for their positions.

## The historical voyages

Four, from the button «Viajes históricos» or the menu «Explorar»: Magallanes 1520, Sarmiento de Gamboa 1584, Darwin on the Beagle 1834, and the schooner Ancud 1843. The camera follows a name along a line, and a panel tells the story of each stop. With reduced motion, the voyage opens from above and the buttons go from stop to stop.

`viajes.py` makes the lines and `viajes.mjs` has the texts and views. Both use the same names for the stops.

- Only the stops come from the sources. Between them no source gives a track. `viajes.py` takes the shortest way that keeps off the coast, and the panel says that it is approximate.
- A dashed line is for the voyages with few known places, Magallanes and Sarmiento. The others name a place for almost every day.
- Magallanes: the search back and forth for the San Antonio is not drawn. The Río de las Sardinas is where Martinić puts it, and others disagree. The day of the way out is from Albo; the Genoese pilot says two days before. Dates of the old calendar.
- Sarmiento: the march of March goes near the beach. The number of colonists is left out, because the sources disagree. Fights with the native peoples are left out too.
- Beagle: the dates of Darwin. FitzRoy is one day later at the end. Cape Turn and the Furies are at the positions of King, 1839.
- Ancud: the salute of 18 September was under way, so its place is a guess between the two anchorages. The log gives 10 October for Punta Arenas, a text of the museum of Ancud gives the 9th.
- Drake, 1578, is left out: almost none of his anchorages is certain.

Sources:

- Mateo Martinić, [Una travesía memorable](https://www.schhg.cl/wp-content/uploads/2019/01/Libro-Una-travesia-Memorable-Mateo-Martinic.pdf), chronology on pages 185 to 188. Albo, Pigafetta and the Genoese pilot in [The First Voyage Round the World by Magellan](https://gutenberg.org/files/74723/74723-h/74723-h.htm).
- O. H. K. Spate, [The Spanish Lake](https://press-files.anu.edu.au/downloads/press/p66561/html/ch10s03.html), chapter 10.
- Darwin, [Beagle Diary](https://darwin-online.org.uk/converted/manuscripts/Darwin_C_R_BeagleDiary_EHBeagleDiary.html). [FitzRoy](https://www.gutenberg.org/ebooks/79486) and [King](https://www.gutenberg.org/ebooks/38961), Narrative of the Surveying Voyages, 1839.
- Nicolás Anrique, [Diario de la goleta Ancud](https://www.memoriachilena.gob.cl/602/w3-article-7797.html), 1901.

## Heights filled from older models

| Zone                           | Filled | In the highest 5 % | Median height |
| ------------------------------ | ------ | ------------------ | ------------- |
| Punta Arenas                   | 0 %    | 0 %                | 122 m         |
| Eastern mouth                  | 0.1 %  | 0 %                | 57 m          |
| Isla Dawson                    | 2 %    | 17 %               | 178 m         |
| Cabo Froward                   | 5 %    | 20 %               | 255 m         |
| Gran Campo Nevado              | 8 %    | 7 %                | 355 m         |
| Pacific mouth                  | 12 %   | 39 %               | 147 m         |
| Isla Santa Inés                | 13 %   | 16 %               | 292 m         |
| Monte Sarmiento                | 17 %   | 33 %               | 429 m         |
| North of the Cordillera Darwin | 19 %   | 45 %               | 605 m         |

## Known faults

- White summits look flat: there is little shadow in the images at that brightness.
- Close to the ground the image is soft, above all outside the three boxes. Outside Punta Arenas the camera stops at 3.5 km.
- It is spring: there is more snow than in summer.

## Sources for the cards and map

- Punta Arenas and the former Spanish settlement. [Memoria Chilena](https://www.memoriachilena.gob.cl/602/w3-article-681.html), [Parque del Estrecho](https://parquedelestrecho.cl/atractivos/puerto-del-hambre/), [Ancud](https://www.memoriachilena.gob.cl/602/w3-article-714.html).
- Note 21 distinguishes installation from the official lighting dates. The crossing is next to Punta Delgada. [Lighthouse chronology](https://www.puntaarenas.cl/archivos/500/FAROS.pdf#page=26), [Crossing](https://www.puntaarenas.cl/archivos/500/FAROS.pdf#page=43).
- The three islands and Albo’s account. The log of the Ancud gives two counts, 22 and 23. [Martinić](https://www.schhg.cl/wp-content/uploads/2019/01/Libro-Una-travesia-Memorable-Mateo-Martinic.pdf#page=61), [First count](http://www.memoriachilena.gob.cl/archivos2/pdfs/MC0001189.pdf#page=12), [Second count](http://www.memoriachilena.gob.cl/archivos2/pdfs/MC0001189.pdf#page=19).
- Steamships and sailing ships used different routes. All six stops share a link to the chronology. [Shipping](https://www.puntaarenas.cl/archivos/500/FAROS.pdf#page=10), [Routes](https://www.puntaarenas.cl/archivos/500/FAROS.pdf#page=12), [Chronology](https://www.schhg.cl/wp-content/uploads/2019/01/Libro-Una-travesia-Memorable-Mateo-Martinic.pdf#page=94).
- The strait between Patagonia and Tierra del Fuego. [Chilean Navy](https://www.directemar.cl/directemar/generalidades-del-estrecho-de-magallanes).
- The regional capital, port and flights to Antarctica. [Regional logistics plan](https://programadps.gob.cl/wp-content/uploads/2025/09/4-Plan-de-Desarrollo-Logistico-Magallanes.pdf#page=17), [Chile Travel](https://chile.travel/destinos/punta-arenas-y-estrecho-de-magallanes/), [Antarctic flights](https://chile.travel/destinos/antartica-chilena/).
