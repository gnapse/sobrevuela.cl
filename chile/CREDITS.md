# Data sources and licences: Chile

| Used for | Source | Licence | Required credit |
|---|---|---|---|
| Ground colour of Chile and its surroundings | [ESA WorldCover Sentinel-2 annual composites](https://registry.opendata.aws/esa-worldcover-vito-composites/), 10 m, 2021, with 2020 in the gaps | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | © ESA WorldCover project / Contains modified Copernicus Sentinel data (2020, 2021) processed by ESA WorldCover consortium. Say that it was changed |
| Ground colour of the Antarctic | [Sentinel-2 Level-2A scenes](https://registry.opendata.aws/sentinel-2-l2a-cogs/), 2017 to 2026, found with [Earth Search](https://earth-search.aws.element84.com/v1) | Copernicus Sentinel data, free use with notice | Contains modified Copernicus Sentinel data (2017 to 2026) |
| Terrain | [Copernicus DEM GLO-90](https://registry.opendata.aws/copernicus-dem/), and GLO-30 for Juan Fernández and part of the Antarctic | Copernicus DEM licence, free use with notice | Notice below |
| Rest of the planet | [NASA Blue Marble: Next Generation](https://science.nasa.gov/earth/earth-observatory/blue-marble-next-generation/), January 2004 | [NASA media guidelines](https://www.nasa.gov/nasa-brand-center/images-and-media/), no copyright | NASA Earth Observatory (asked for, not required) |
| Border, regions, provinces, Ruta 5 and rivers | [OpenStreetMap](https://www.openstreetmap.org/copyright) | [ODbL 1.0](https://opendatacommons.org/licenses/odbl/) | © OpenStreetMap contributors |
| Which tiles to make, and where lines between regions stop at the sea | [Natural Earth](https://www.naturalearthdata.com/about/terms-of-use/) 5.1.2 | Public domain | None |
| Names, positions and heights of the labels | General knowledge. Summits checked against the terrain data, cities against Natural Earth, towns, Juan Fernández and the Antarctic bases against OpenStreetMap | Facts only | None |
| Rendering | [three.js](https://threejs.org) | MIT | © three.js authors |

Terrain notice: Produced using Copernicus WorldDEM-90 and WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved. The organisations in charge of the Copernicus programme by law or by delegation do not incur any liability for any use of the Copernicus WorldDEM-90.

The credits appear in the help panel on the page, in Spanish. None of these licences forbids commercial use or requires the page to use the same licence. `lineas.json`, `rios.json` and `divisiones.json` are databases derived from OpenStreetMap, so they are under the ODbL.

## Looked at and not used

[EOxCloudless](https://cloudless.eox.at/license-non-commercial) (Sentinel-2 cloudless). The 2016 mosaic is CC BY 4.0 but has clouds over the Altiplano and Patagonia. The 2018-2025 mosaics are clean, but they are CC BY-NC-SA 4.0 and very dark in the south.
