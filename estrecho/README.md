# The Strait of Magellan: a test of the terrain

Not a finished flyover: no menu, cards, flight, phone version or home panel. Do not merge it to `main` as it is, because the build publishes every folder with an `index.html`.

`PORT=5191 pnpm run view`, then open http://localhost:5191/estrecho/. `?movil` shows the lighter scene.

## Rebuild

`fetch`, `far`, `border`, `stack`, `export`, all with `heavy`. `far` goes before `export`. `filled.py` prints how much of the heights is filler. After a change to the colour or to `water` in `export.py`, delete `data/work/w_*.npy`.

## The frame

- From Cabo Pilar to Punta Dungeness, 456 by 288 km, and the horizon, 860 by 660 km. Metres from 53.4° S 71.5° W on a projection of its own, because the strait crosses two UTM zones (`grid.py`).
- Image: 40 m. 20 m in `sur` (Froward, Dawson, Sarmiento) and `oeste` (Santa Inés, Gran Campo Nevado). Heights: 150 m and 50 m between points. No exaggeration.
- Days: 27 October 2025, which alone has 84 % of the land clear. Under its clouds, 31 October 2021 and 23 October 2026. Where the three fail, the mosaic of ESA WorldCover. Chosen from all the scenes of 2017 to 2026 with less than 55 % cloud.

## Heights filled from older models

| Zone                           | Filled | In the highest 5 % | Median height |
| ------------------------------ | ------ | ------------------ | ------------- |
| Punta Arenas                   | 0 %    | 0 %                | 122 m         |
| Eastern mouth                  | 0.1 %  | 0 %                | 57 m          |
| Cabo Froward                   | 2 %    | 13 %               | 232 m         |
| Isla Dawson                    | 2 %    | 17 %               | 178 m         |
| Gran Campo Nevado              | 8 %    | 7 %                | 355 m         |
| Pacific mouth                  | 12 %   | 39 %               | 147 m         |
| Isla Santa Inés                | 13 %   | 16 %               | 292 m         |
| Monte Sarmiento                | 14 %   | 28 %               | 435 m         |
| North of the Cordillera Darwin | 19 %   | 45 %               | 605 m         |

## Known faults

- The outer coast of Isla Santa Inés has clouds in the three days: it needs a fourth one.
- Punta Arenas has 40 m for each pixel: enough from 10 km up, not nearer.
- White summits look flat: there is little shadow in the images at that brightness.
