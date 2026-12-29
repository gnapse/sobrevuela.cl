# The Canal Beagle from the sky

The channel from the glaciers of the Cordillera Darwin to Cabo de Hornos, with Puerto Williams, the Dientes de Navarino and Puerto Toro. It opens from the home page, and from Puerto Williams and Canal Beagle in the map of Chile.

- `pnpm run view`: open http://localhost:5180/canal-beagle/. Add `?movil` for the phone scene.

## Scripts

| File                   | What it does                                                          |
| ---------------------- | --------------------------------------------------------------------- |
| `fetch.py`             | Copernicus heights, the list of Sentinel-2 images, OpenStreetMap      |
| `stack.py`             | Ground colour from two clear days, 6 and 8 February 2020              |
| `far.py`               | The horizon                                                           |
| `border.py`            | The border with Argentina, and the outline of Chile for the small map |
| `town.py`              | The buildings of Puerto Williams and Puerto Toro                      |
| `export.py`, `pack.py` | Write `data/web/`. `../portada/unpack.js` reads it                               |

Order: `fetch`, `stack`, `far`, `border`, `town`, `export`. Everything runs on the processor, in about 5 minutes. `border` needs `countries.geojson` in `chile/data/raw/`. After a change to the colour or to `water` in `export.py`, delete `data/work/w_*.npy`.

## The place

- Metres from 540,000 E 3,880,000 N, UTM zone 19S (`grid.py`).
- Terrain: points 30 m apart around the glaciers, Navarino and Hornos, 10 m in Puerto Williams, 80 m elsewhere, 400 m to the horizon. The image has 10 m and 25 m.
- The sun is that of the images, from the north-east. Both days have the same one.
- The water of Copernicus is of 2011 to 2015. Near sea level the image decides, because the glaciers went back.

## Decisions

- Cabo de Hornos is «often said» to be the southern end of the continent; Águila, in the Diego Ramírez Islands of Chile, is further south ([Wikipedia](https://en.wikipedia.org/wiki/Extreme_points_of_South_America)).
- The opening flight goes from the glaciers to Puerto Williams, stops there with Navarino behind and opens its card: the user wants the page to be about the south of the world and its southernmost city.
- «The southernmost city in the world»: the INE of Chile made it a city in 2019 ([CNN Chile](https://www.cnnchile.com/pais/por-que-puerto-williams-pasara-a-ser-la-ciudad-mas-austral-de-chile/)). Ushuaia uses the title too; the user chose to leave that out of the card.
- What Puerto Williams lives from: [Emol, 2026](https://www.emol.com/noticias/Nacional/2026/08/02/1207121/puerto-williams-potencian-turismo-hotel.html) (the Navy, Antarctica), [El Mostrador, 2016](https://www.elmostrador.cl/agenda-pais/vida-en-linea/2016/09/26/puerto-williams-el-pueblo-del-fin-del-mundo-que-nacio-hace-medio-siglo/) (tourism, king crab), [Revista de Marina, 2017](https://revistamarina.cl/revistas/2017/2/smilesis.pdf) (its origin).
- The border is on from the start and has its own button, apart from the names.
- Ushuaia is only a name and the satellite image, with no buildings and no view in the menu.
- Yagán names of places are left out until somebody from the community or the Museo Yagan Usi can check them.
- The story of Orundellico (Jemmy Button) in Wulaia is left out for the same reason: the user removed it.
- The cards say only what a source says. Left out: the prow of the Yelcho (it may be in Punta Arenas now), the heights of Shipton and Darwin (sources give from 2,438 to 2,580 m) and the population of the villages.
- The Cormorant is «the southernmost hotel in the world»: in OpenStreetMap no other hotel is further south, only a hostel on the same latitude. The camps of Antarctica are not hotels, so the card does not name them.

## Limits

- Near the summits of the Cordillera Darwin most heights come from older and coarser models inside Copernicus.
- There is no open image finer than 10 m. The streets, the runway and the piers of Puerto Williams are drawn from OpenStreetMap.
- Made up: the heights and colours of the houses, the grain of forest, rock and ice near the camera. The hotel is by hand, from its outline and press photos.

## Phones

Images at half size, half the points of the ground and a smaller shadow map: about 0.26 GB of graphics memory, measured in Chrome. Not tried on a real iPhone.

See [CREDITS.md](CREDITS.md) for sources and licences.

## Sources for the cards and map

- Retreat of the glacier from 1913 to 2011. [Glacier inventory](https://investigadores.anid.cl/en/public_search/work?id=405478).
- Sailing routes and the memorial. [Revista de Marina](https://revistamarina.cl/revistas/2015/6/temadeportada.pdf#page=4), [Cap Horniers](https://caphorniers.cl/wp-content/uploads/2024/05/Monumento-_Cabo-de-Hornos_.pdf#page=2).
- The hotel claim is dated January 2027. The position of Lakutaia Lodge comes from a single booking site. [AFAR](https://www.afar.com/magazine/now-open-cormorant-at-55-south-worlds-southernmost-hotel), [Lakutaia Lodge](https://destinia.com/en/hotels/south-america/chile/magallanes-y-antartica/puerto-williams/lodge-lakutaia/ho-297848).

## Vegetation

The austral ground shader varies the tint and grain of green land. This page does not add individual tree meshes or change the ice and water masks. Compare `?v=williams` with `?v=williams&vegetacion=0`.

## Local ground maps

The opening flight needs Darwin immediately. Keep the Puerto Williams town texture too. Start Navarino and Hornos within 45 km of the camera, its aim or a selected stop. Short direct views east of the glaciers can skip Darwin.

Use `?etapas=0` to load all maps at startup. Run `node tools/cercania.mjs canal-beagle` from the repository root to check the menu, direct links, interrupted trips and retry.
