# The Strait of Magellan

A 64 s flight from the Atlantic to the Pacific, 570 km, at a height of 5 to 17 km. Not connected yet: no panel on the home page, no recorded flight for phones that cannot draw the scene, no picture for shared links.

`PORT=5191 pnpm run view`, then open http://localhost:5191/estrecho/. `?movil` shows the lighter scene of the phones.

## Rebuild

`fetch`, `far`, `border`, `stack`, `export`, all with `heavy`. `far` goes before `export`. `stack.py` and `export.py` take the names of the boxes to do only those. A change of a box in `grid.py` needs its `stack`, its image and then `export.py terrain`. `filled.py` prints how much of the heights is filler. After a change to `water` in `export.py`, delete `data/work/w_*.npy`.

Menu pictures: `node tools/thumbs.mjs estrecho`, again after a change to the scene or to a view.

## The frame

- From Cabo Pilar to Punta Dungeness, 456 by 288 km, and the horizon, 860 by 660 km. Metres from 53.4° S 71.5° W on a projection of its own, because the strait crosses two UTM zones (`grid.py`).
- Image: 40 m. 20 m in `sur` (Froward, Clarence, Dawson, Sarmiento) and `oeste` (Santa Inés, Gran Campo Nevado). 10 m in `arenas` (Punta Arenas and its airport). Heights: 150 m between points, and 50 m in the three boxes. No exaggeration.
- Days: 27 October 2025, which alone has 84 % of the land clear. Under its clouds, 31 October 2021, 23 October 2026 and 28 September 2026. Where the four fail, the mosaic of ESA WorldCover. Chosen from all the scenes of 2017 to 2026 with less than 55 % cloud.
- Size: 27 MB to download and 1.5 GB of graphics memory; on phones 9 MB and 0.3 GB. Measured in Chrome on a Mac, not on an iPhone.

## Decisions

- Punta Arenas is seen from afar, with no buildings, so its box has only the image.
- The border shows from the start, and Argentina has its name. Ushuaia is not named.
- The strait does not fit across a tall screen: there «Estrecho completo» turns, with the Atlantic below and the Pacific above, and the flight looks a little more to the right near Punta Arenas and Froward.
- The camera looks along angles, not at points (`path.mjs`): it turns at most 10° in a second.
- The cards say only what the page they link to says, or `Faros del Estrecho de Magallanes`. Left out because the sources disagree: the number of colonists of Sarmiento de Gamboa, the height of Monte Sarmiento, the year in which the Ambassador became a monument. Also left out: the number of penguins of Isla Magdalena, the stories of the native peoples, and the history of Isla Dawson.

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
- Close to the ground the image is soft, above all outside the three boxes. The camera stops at 3.5 km.
- It is spring: there is more snow than in summer.
