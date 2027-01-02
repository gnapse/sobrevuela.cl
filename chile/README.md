# Chile from the sky

A prototype of one flight over the whole country, from Arica to Cape Horn, on a curved Earth. It takes 115 seconds and starts 130 km up, stays about 80 to 100 km up, and climbs to 250 km at the end. The Pacific coast stays in the picture all the way.

- `pnpm run view`, then open `/chile/`. The play button pauses and continues the flight from the place you are looking at. The [main README](../README.md#controls) lists the controls. `agarre.js` keeps the ground under the cursor on a round Earth.
- The menu «Explorar» shows places with pictures in six groups: 15 landscapes, the 46 national parks, the 10 earthquakes of the layer, 4 islands, 5 of the Antarctic and the 28 cities of `CITIES`, from north to south under four headings. The parks are always in the list, also with their layer off, and have the same headings plus one for the islands of the Pacific. Choosing a park or an earthquake flies there, turns on its layer and opens the card. The layer then stays on until it is turned off in «Vista». The name of a city on the map also opens its view. The menu «Vista» shows or hides the border, the regions with their provinces, Ruta 5, the rivers, the volcanoes, the observatories, the national parks with the Ruta de los Parques, the historical earthquakes, and the names. The border is on from the start, except in the pictures and recordings made by scripts. Regions turn the border on, and turning it off hides them.
- **Places with their own flyover** (`fly`, from `FLYOVERS` in `places.mjs`): choosing one, in the menu or on the map, always moves the camera on this page, as with any other place. On arrival a card offers the flyover, and only its button «Ver de cerca ↗» leaves the page. The menu marks these places with «De cerca ↗» and the map with «↗» after the name. The cards of the parks Villarrica, Torres del Paine and Rapa Nui have the same button. Rapa Nui and Glaciar Unión have no ground here, so their view is from far away, with the arcs of the distances.
- «Chile completo» shows the whole country from space, with arcs to Rapa Nui, Juan Fernández, the Antarctic Peninsula and Glaciar Unión and their distances. The dashed line is the length of the mainland, to compare. The arcs stay while the camera moves freely, and go with the next view or the flight. The names Rapa Nui and Glaciar Unión open their flyovers. Arcs, distances and names are in `ARCS` and `ENDS` in `places.mjs`.
- The route is in `path.mjs`. Menu views, names and cities are in `places.mjs`. Neighbouring cities share one label. Smaller towns (`TOWNS`) show only within 330 km of the camera, where the other names leave room.

## How it works

- `scene.js` draws a sphere in kilometres. The camera stays at the origin and the Earth moves round it, which avoids shaking from rounded numbers.
- Three layers: a world map (10 km per pixel), southern South America (0.9 km) and 88 fine tiles of 2° by 1.5° over Chile (81 m north to south). Only the fine tiles near the camera are loaded, at most 33 at once.
- The islands Robinson Crusoe and Alejandro Selkirk have a tile each, of 13 m per pixel, made by `islas.py`. They load within 500 km of the camera, which may go as near as 12 km there. They count among the fine tiles.
- The Antarctic is a second region, with its own coarse layer (74° to 54° W, 69° to 60.5° S) and fine tiles of 2° by 1° (about 50 m per pixel) over the north of the peninsula and the South Shetland Islands. The tile with the bases Frei, Escudero and Prat has twice the detail, except on phones. All of it downloads only when the camera goes south of 52° S or far into space.
- `tile.worker.js` turns each fine image into plain pixels, and `scene.js` gives the graphics card 256 rows per frame. A whole image at once stopped the picture for about 40 ms.
- `lineas.js` draws the border, the regions and provinces, Ruta 5 and the rivers, downloaded when first needed. They count as a little nearer than they are, so that only large mountains and the horizon hide them.
- `puntos.js` draws the volcanoes and observatories of `puntos.mjs`. A layer is a list of points with the data of their cards. Each point also is a dot in the scene that is never painted: the graphics card only tells if any of it is in sight (an occlusion query), so mountains and the horizon hide the points. More than 300 km away, where the ground is coarse, a point may show although a ridge is in front of it.
- `../portada/ficha.js` is the card with the data of a point, the same for every layer: `show({ name, type, rows, text, note, link })`. It closes with its button, with Escape or with a click on the map. A click or touch goes to the map and opens the nearest point, so that a drag can start on a point. The keyboard reaches the points with Tab.
- `parques.js` draws the national parks and the Ruta de los Parques. The outline and the route are lines like the others. The colour inside is painted by the ground itself, in `scene.js`, from a picture with the distance to the edge of the nearest park (`parques.webp`, and one per island). It is stronger near the edge, keeps the light and shade, and leaves out water. With the layer off, the ground is the same as without it.
- `terremotos.js` draws the historical earthquakes of `terremotos.mjs`. The zones that broke overlap, so only one is painted at a time: the chosen one, or else one near the middle of the view, which changes as the camera moves. Every earthquake also has a bar out at sea, side by side with the others, as long as its zone. The solid part of a bar is the length that the studies agree on, the dashed part goes to the longest one proposed.
- The colour of a zone is painted by the ground, like the parks, from a picture that the browser makes out of its outline. A measured zone has a sharp edge. An estimated one has no outline, and fades over the stretch that is in doubt.
- A chosen zone stays after its card closes. A click on empty ground, playing the flight or going to another place lets go of it.
- A click or touch opens the nearest volcano, observatory or epicentre. If there is none, it opens the park there, and if there is no park, the earthquake whose zone or bar is there. All layers share the one card.
- While «Parques nacionales» is on, the names given in `over` of a park in `parques.mjs` hide.
- While «Volcanes» is on, a volcano that already has a name in `places.mjs` shows only the one of the layer. Both must have the same name.
- Sunlight and shadows are painted into the ground images by `shade.py`. The sun therefore cannot move without running `prep.py` again.
- The air, the blue edge and the glitter on the sea are computed in the browser.

## Phones

Phones keep at most 14 fine tiles at once instead of 30: about 0.6 GB of graphics memory at most during the flight, instead of 1 GB. The parks add 10 MB, and all layers together 12 MB. On a tall screen the flight has a wider lens, flies higher, and looks further west in the north to keep the coast in view (`path.mjs`).

## Rebuild the data

Only needed to change the scene itself. To run the page, `pnpm data:get` is enough (see the [main README](../README.md#get-started)).

`data/` is not in Git: about 6 GB in `data/raw/`, and 42 MB in `data/web/`, which is what the page loads. From the repository root:

```sh
.venv/bin/python chile/fetch.py && .venv/bin/python chile/prep.py && .venv/bin/python chile/islas.py && .venv/bin/python chile/globe.py && .venv/bin/python chile/lineas.py && .venv/bin/python chile/parques.py && .venv/bin/python chile/terremotos.py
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
- **Volcanoes:** 27, not all of them: the 14 systems of highest risk in Sernageomin's [ranking of 2023](https://www.sernageomin.cl/wp-content/uploads/2026/04/Ranking-2023_tabloide_20231012.pdf) (Descabezados counts as one there and has two points here), and 12 more that are known, high or have erupted since 1900. The alert level is left out on purpose, because it changes from day to day. See below for sources and doubts.
- **National parks:** the 46 on CONAF's site, without reserves, natural monuments or marine parks. The outlines are from OpenStreetMap and are not a legal limit. See below.
- **Historical earthquakes:** 10, chosen by a rule, with zones that are measured for three of them and estimated for six. An estimated zone is not a map of what broke. See below.
- **Regions and provinces:** 16 regions and 55 provinces, all but Isla de Pascua. Dashed lines between regions and dotted ones between provinces, so that they do not look like rivers. Only the lines between them are drawn, not the coast or the border with other countries. Lines stop near the coast. With the whole country in view, only the names of regions show, over the sea, where there is room.
- **Not shown:** cities have a name but no buildings. Rapa Nui, Juan Fernández and the Antarctic are outside the flight. «Chile completo» marks where they are: the islands are too small to see there, and have views of their own. The Antarctic claim is not drawn, because it overlaps those of Argentina and the United Kingdom and the Antarctic Treaty holds all of them in suspense. Only Chilean bases are marked, though other countries have bases there too.
- **Antarctic:** each pixel is the median of the clear summer scenes of 2017 to 2026, so it is no single day. The sea has no ice, icebergs or ice floes. The ice cap of Nelson Island is smoothed, because the terrain source has a false step there. The heights are 1.6 times too, and the sun is as invented as in the rest.
- **Weak spots:** thin towers such as Torres del Paine and Fitz Roy come out rounded, because ground points are about 500 m apart. Below about 25 km the image turns soft.

## Volcanoes and observatories

The data in `puntos.mjs` was checked on 25 December 2026. Whatever ages carries its year in the card. To renew it, check Villarrica and Nevados de Chillán first (both were erupting in November 2026), then the ELT and the Giant Magellan Telescope.

- **Last eruption:** the [Global Volcanism Program](https://volcano.si.edu/) (GVP), confirmed eruptions only. The GVP gives 1913 for Isluga. Sernageomin reports activity in 1960 but is uncertain about its nature. The sources also differ on Osorno (1835 or 1869), Tupungatito (1986 or 1987), San José (the 1960 report is uncertain) and Mocho-Choshuenco (1864 or 1937). Years such as 290 or 750 are datings of rock, not records.
- **Position:** the highest point near the volcano in Copernicus DEM GLO-30. Carrán-Los Venados, Chaitén, Hudson and Tupungatito have no single summit there, so their points mark the middle of the group or caldera.
- **Height:** the page of each volcano at [Sernageomin](https://rnvv.sernageomin.cl/volcanes), all within about 30 m of the terrain data. The GVP and Sernageomin's book of 2018 differ by up to 57 m on eight of them, and by 214 m on San José, where the terrain data agrees with the page. Exceptions:
  - Puyehue, Chaitén, Descabezado Grande and Cerro Azul: the book of 2018, because the page gives a rounded number, the height of another place or one for the whole group.
  - Lanín uses the Smithsonian elevation of 3,776 m.
  - Licancabur and Llullaillaco: the GVP, because Sernageomin has no page for them.
  - Ojos del Salado: 6,893 m, the number used in Chile. The GVP says 6,879, the book 6,887, and a measurement with GPS in 2007 6,891.
  - Lautaro: «unos 3.600 m». The GVP says 3,542, the terrain data at least 3,587, other sources 3,607.
- **Left out for doubtful heights:** Corcovado (1,826, 2,300 or 2,960 m), Maipo (5,264 or 5,323 m) and Monte Burney (1,758 m, but 1,483 m in the terrain data). The first two keep their plain names on the map.
- **Labels in `places.mjs`:** a volcano with a name on the map and a point in the layer must have the same height in both.
- **Observatories:** ESO for Paranal, La Silla, the ELT and ALMA; NOIRLab for Cerro Tololo; the NSF and Rubin for Rubin; Pesquisa FAPESP for the opening of Gemini South; Carnegie Science for Las Campanas; Wikipedia for most coordinates, all checked against the terrain data. Rubin and Gemini South are 1.3 km apart and share a point. So do Las Campanas and the Giant Magellan Telescope, 4 km apart. ESO gives 3,046 m and 3,060 m for the ELT; the card has the first.

## National parks

The cards are in `parques.mjs`, the shapes come from `parques.py`. Checked on 25 December 2026.

- **List, area and year:** the page of each park at CONAF. Areas are in the card as CONAF gives them, not as measured on the map.
- **The links may break:** the parks pass from CONAF to the new Servicio de Biodiversidad y Áreas Protegidas, at the latest in March 2027. Check the 46 links then.
- **Desierto Florido:** CONAF lists it, so it is here. Its decree is [in court](https://estadodiario.com/noticias/segundo-tribunal-ambiental-ordena-retrotraer-procedimiento-de-creacion-del-parque-nacional-desierto-florido/) (case R-547-2025). The card leaves that out on purpose, because it changes with time.
- **Left out:** parks announced whose decrees were withdrawn in March 2026 (Salar de Gorbea, Las Parinas, Lagunas Bravas and others), and Cabo Froward, which does not exist yet.
- **Alerce Costero:** CONAF and the decree say 13,975 ha. The outline in OpenStreetMap and that of the Biblioteca del Congreso have about 24,850 ha. The card has the first, the map the second.
- **Outlines over the sea:** Laguna San Rafael, Bernardo O'Higgins, Kawésqar, Alberto de Agostini and Cabo de Hornos. In Kawésqar the water is a national reserve, not the park.
- **Years in doubt:** Conguillío (1950 at CONAF, 1987 in other sources), Morro Moreno (2010, from the decree), Río Clarillo (decree of 2019, published in 2020), Corcovado (the area is 400,011 or 293,986 ha on the same page).
- **Rapa Nui:** no outline, because this flight has only the world map there, at 10 km per pixel. Its name with a card shows in «Chile completo».
- **Ruta de los Parques:** Rewilding Chile gives 2,800 km and 18 parks, from Puerto Montt to Cape Horn. The line here is 2,650 km: Ruta 7, the ferry from Puerto Yungay to Puerto Natales, Ruta 9, and the ferry from Punta Arenas to Puerto Williams. The official map goes through Tierra del Fuego to Yendegaia instead, on a road that is not finished. No regular boat goes on to Cape Horn. Side roads to each park are left out.

## Historical earthquakes

The cards are in `terremotos.mjs`, the zones come from `terremotos.py`. Checked on 25 December 2026. The layer has no recent or live earthquakes and no forecasts, on purpose.

- **Which ones:** those of magnitude 8.2 or more where the two plates meet, since 1877, with a published length: 1877, 1906, 1922, 1960, 2010, 2014 and 2015. Added by hand: 1730 (the greatest known in the centre), 1939 (the deadliest) and 1985 (the strongest near Santiago that many people remember).
- **Left out:** 1868 (it broke mostly in Peru), 1835, 1918, 1943, 1950 (deep, inside the plate), 21 May 1960, 1995 and 2016.
- **Measured zones (2010, 2014, 2015):** where the USGS slip model gives 1 m or more, smoothed. Another model or another limit gives another shape. With this rule 2010 comes out about 600 km long; other studies say 500.
- **Estimated zones (1730, 1877, 1906, 1922, 1960, 1985):** no outline exists. `ESTIMATED` in `terremotos.py` holds the latitudes of the two ends, once as agreed and once at their furthest, and a range of depth. The zone is the part of the contact between the plates (Slab2) inside them. Its width is therefore an assumption. No figure of a paper was traced. South of 44.5° S Slab2 has no deep part, and the width at that point is kept.
- **1939 has only a point:** it broke inside the sinking plate, not at the contact, and there was no outline to use.
- **Epicentres before 1960** are approximate and have a dashed ring. That of 1922 is from Engdahl and Villaseñor, through NOAA; the USGS has it far inland. For 1877 the CSN gives 19.6° S, NOAA a point further south.

| Year | Length in km, and where it comes from |
|---|---|
| 1730 | 600 to 800, Carvajal and others 2017; 350 to 550 in older studies. The latitudes are our reading of the damage, 30° to 36° S |
| 1877 | About 225, Vigny and Klein 2022; about 500, Kausel 1986 and Comte and Pardo 1991 |
| 1906 | About 200, Okal 2005; up to 365 in others (Kelleher, Nishenko, Comte) |
| 1922 | 200, Vigny and others 2024; 450, older studies (see Kanamori and others 2019) |
| 1960 | About 950, Moreno and others 2009; 850, Barrientos and Ward 1990; almost 1,000, Ruiz and Madariaga 2018 |
| 1985 | About 200, Mendoza and others 1994 |
| 2010 | About 500, Ruiz and Madariaga 2018 |
| 2014 | Compact, about 100 to 200, Hayes and others 2014, Lay and others 2014 |
| 2015 | 200 to 250, CSN |

- **Magnitudes:** USGS and CSN. They differ on 2015 (8.3 and 8.4), and those before 1960 are estimates.
- **Victims:** sources differ, so most cards have a range or «unos». For 1877, hundreds died on the South American coast. NOAA lists 2,385 in total, including an uncertain report from Fiji. 1906 goes from 2,000 to 4,000, 1922 from 500 to 700, 1939 from 24,000 to 30,000 (5,648 were identified) and 1960 from 490 to 5,700. 2010 has the government's final count of January 2011: 525 dead and 25 missing.
- **Tsunami heights:** the greatest at any one place, from NOAA.

See [CREDITS.md](CREDITS.md) for sources and licences.

## Sources for the cards and map

- The collapse at Parinacota and the two dates for activity at Isluga. [Parinacota, GVP](https://volcano.si.edu/volcano.cfm?vn=355012&vtab=Eruptions), [Parinacota, Sernageomin](https://rnvv.sernageomin.cl/volcanes/parinacota), [Isluga, GVP](https://volcano.si.edu/volcano.cfm?vn=355030), [Isluga, Sernageomin](https://rnvv.sernageomin.cl/volcanes/isluga).
- Eruption dates and the three volcanoes in the Planchón group. [Tupungatito, GVP](https://volcano.si.edu/volcano.cfm?vn=357010), [Tupungatito, Sernageomin](https://rnvv.sernageomin.cl/volcanes/tupungatito), [San José](https://rnvv.sernageomin.cl/volcanes/san-jose), [Planchón-Peteroa](https://rnvv.sernageomin.cl/volcanes/planchon-peteroa), [Puyehue-Cordón Caulle](https://rnvv.sernageomin.cl/volcanes/puyehue-cordon-caulle).
- The height of Lanín and the eruptions at Mocho-Choshuenco and Osorno. [Lanín](https://volcano.si.edu/volcano.cfm?vn=357122), [Mocho-Choshuenco](https://volcano.si.edu/volcano.cfm?vn=357130), [Osorno](https://volcano.si.edu/volcano.cfm?vn=358010), [Ski area](https://chile.travel/atractivos/centro-de-montana-volcan-osorno/), [Darwin](https://darwinproject.ac.uk/commentary/geology/darwin-s-earthquakes).
- The military march at Antuco and the evacuation and damage in Chaitén. [BCN](https://obtienearchivo.bcn.cl/obtienearchivo?id=repositorio%2F10221%2F27234%2F1%2FTragedia_de_Antuco._Medidas_adoptadas_en_el_ambito_de_la_Defensa_Nacional.pdf#page=2), [Memoria Chilena](https://www.memoriachilena.gob.cl/602/w3-article-92768.html), [Ministry of Education](https://emergenciaydesastres.mineduc.cl/erupcion-volcan-chaiten/).
- Tololo and the telescopes on Cerro Pachón. [Blanco telescope](https://noirlab.edu/public/blog/anniversary-ctio), [Site selection](https://www.environmentandsociety.org/arcadia/stars-mules-and-interferometers-early-transnational-astronomy-1960s-chile), [Rubin and Gemini South](https://noirlab.edu/public/media/archives/presskits/pdf/presskit002.pdf#page=15).
- Palms south of Cocalán and the earlier reserve at Radal Siete Tazas. [Environment Ministry](https://clasificacionespecies.mma.gob.cl/wp-content/uploads/2019/12/Jubaea_chilensis_16RCE_PAC.pdf#page=5), [Decree 15](https://www.bcn.cl/leychile/navegar?i=275464).
- Darwin on La Campana, Selkirk on Robinson Crusoe and the hot springs in Puyehue. [MOP](https://proactiva.subdere.gov.cl/bitstream/handle/123456789/188/PLAN_REGIONAL_MOP_VALPARAISO_2012.PDF?isAllowed=y&sequence=1#page=65), [Chile Travel, La Campana](https://chile.travel/atractivos/parque-nacional-la-campana/), [Robinson Crusoe](https://chile.travel/destinos/isla-robinson-crusoe/), [Puyehue](https://chile.travel/blog/parque-nacional-puyehue-la-aventura-de-tu-vida-en-un-lugar-magico/).
- The 1877 record gives Ms 8.3 and separates deaths in the earthquake from total deaths. The USGS catalogue gives 7.85 for 1939. [NOAA record](https://www.ngdc.noaa.gov/hazel/hazard-service/api/v1/earthquakes/2248), [USGS catalogue](https://earthquake.usgs.gov/earthquakes/feed/v1.0/detail/iscgem901785.geojson).

## Mountain flights

The Paisajes menu and the map offer the three flights. The cameras frame the valleys, with labels near Portillo, Farellones and Embalse El Yeso. The Portillo inset links back to the national map. Global search includes the three flights. The home panels stay unchanged.
