# Data sources and licences: Chile

| Used for | Source | Licence | Required credit |
|---|---|---|---|
| Ground colour of Chile and its surroundings | [ESA WorldCover Sentinel-2 annual composites](https://registry.opendata.aws/esa-worldcover-vito-composites/), 10 m, 2021, with 2020 in the gaps | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | © ESA WorldCover project / Contains modified Copernicus Sentinel data (2020, 2021) processed by ESA WorldCover consortium. Say that it was changed |
| Ground colour of the Antarctic | [Sentinel-2 Level-2A scenes](https://registry.opendata.aws/sentinel-2-l2a-cogs/), 2017 to 2026, found with [Earth Search](https://earth-search.aws.element84.com/v1) | Copernicus Sentinel data, free use with notice | Contains modified Copernicus Sentinel data (2017 to 2026) |
| Terrain | [Copernicus DEM GLO-90](https://registry.opendata.aws/copernicus-dem/), and GLO-30 for Juan Fernández and part of the Antarctic | Copernicus DEM licence, free use with notice | Notice below |
| Rest of the planet | [NASA Blue Marble: Next Generation](https://science.nasa.gov/earth/earth-observatory/blue-marble-next-generation/), January 2004 | [NASA media guidelines](https://www.nasa.gov/nasa-brand-center/images-and-media/), no copyright | NASA Earth Observatory (asked for, not required) |
| Border, regions, provinces, Ruta 5, rivers, national parks and Ruta de los Parques | [OpenStreetMap](https://www.openstreetmap.org/copyright) | [ODbL 1.0](https://opendatacommons.org/licenses/odbl/) | © OpenStreetMap contributors |
| Which tiles to make, and where lines between regions stop at the sea | [Natural Earth](https://www.naturalearthdata.com/about/terms-of-use/) 5.1.2 | Public domain | None |
| Names, positions and heights of the labels | General knowledge. Summits checked against the terrain data, cities against Natural Earth, towns, Juan Fernández and the Antarctic bases against OpenStreetMap | Facts only | None |
| Volcanoes: eruptions, and heights not given by Sernageomin | [Global Volcanism Program](https://volcano.si.edu/), Smithsonian Institution. [Volcanoes of the World](https://volcano.si.edu/gvp_votw.cfm) (v. 5.4, 2026), compiled by E. Venzke, doi 10.5479/si.GVP.VOTW5-2026.5.4, read on 25 December 2026 | [Smithsonian terms](https://www.si.edu/termsofuse): non-commercial use. Only facts are used, no text | Citation asked for |
| Volcanoes: ranking of risk, heights and some facts | [Sernageomin](https://rnvv.sernageomin.cl/volcanes), and its book «Chile: territorio volcánico» (2018) | All rights reserved. Only facts are used, no text or pictures | None |
| Observatories | [ESO](https://www.eso.org/), [NOIRLab](https://noirlab.edu/), [Rubin](https://rubinobservatory.org/), [NSF](https://www.nsf.gov/), [Carnegie Science](https://carnegiescience.edu/), [Giant Magellan Telescope](https://giantmagellan.org/), [Pesquisa FAPESP](https://revistapesquisa.fapesp.br/es/inauguran-el-telescopio-gemini/) and Wikipedia | Facts only | None |
| National parks: list, areas, years and facts | [CONAF](https://www.conaf.cl/), the page of each park, read on 25 December 2026. The Diario Oficial and Wikipedia for some years | Facts only, no text or pictures | None |
| Ruta de los Parques: which parks, its length and its course | [Ruta de los Parques](https://www.rutadelosparques.org/), Rewilding Chile | Facts only | None |
| Earthquakes: measured zones of 2010, 2014 and 2015 | Finite fault models of the [USGS](https://earthquake.usgs.gov/data/finitefault/), changed to one outline each | Public domain | U.S. Geological Survey (asked for, not required) |
| Earthquakes: shape of the contact between the plates, for the estimated zones | [Slab2](https://doi.org/10.5066/F7PV6JNV), Hayes and others, 2018, USGS | Public domain | Citation asked for |
| Earthquakes: dates, places, magnitudes, tsunamis and victims | [USGS catalogue](https://earthquake.usgs.gov/earthquakes/search/), [NOAA NCEI](https://www.ngdc.noaa.gov/hazel/view/hazards/earthquake/search) (doi 10.7289/V5TD9V7K and 10.7289/V5PN93H7), [CSN](https://www.csn.uchile.cl/sismologia/grandes-terremotos-en-chile/), Memoria Chilena and the Subsecretaría del Interior (victims of 2010) | USGS and NOAA public domain. Of the others, facts only | Citation asked for by NOAA |
| Earthquakes: length and ends of the older ruptures | Papers listed in the [README](README.md#historical-earthquakes) | All rights reserved. Only lengths and latitudes are used, no text, and no figure was traced | None |
| Rendering | [three.js](https://threejs.org) | MIT | © three.js authors |

Terrain notice: Produced using Copernicus WorldDEM-90 and WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved. The organisations in charge of the Copernicus programme by law or by delegation do not incur any liability for any use of the Copernicus WorldDEM-90.

The credits appear in the help panel on the page, in Spanish. Apart from the terms of the Smithsonian and Sernageomin, from which only facts are taken, none of these licences forbids commercial use or requires the page to use the same licence. `lineas.json`, `rios.json`, `divisiones.json`, `parques.json` and `parques*.webp` are databases derived from OpenStreetMap, so they are under the ODbL.

## Looked at and not used

[EOxCloudless](https://cloudless.eox.at/license-non-commercial) (Sentinel-2 cloudless). The 2016 mosaic is CC BY 4.0 but has clouds over the Altiplano and Patagonia. The 2018-2025 mosaics are clean, but they are CC BY-NC-SA 4.0 and very dark in the south.

For the limits of the national parks:

- [Protected Planet (WDPA)](https://www.protectedplanet.net/en/legal): forbids commercial use and passing the data on without permission.
- [Biblioteca del Congreso Nacional](https://www.bcn.cl/siit/mapas_vectoriales/index_html), layer SNASPE: free with its name, but it is of 2019. It lacks seven parks and is less precise. Used only to compare.
- SIMBIO, the official register of the Ministry of the Environment: did not answer on 25 December 2026.
