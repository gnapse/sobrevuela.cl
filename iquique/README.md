# Iquique and Alto Hospicio

[Iquique](https://sobrevuela.cl/iquique/) opens with a 48-second flight to Plaza Prat. The [coastal cliff](https://sobrevuela.cl/iquique/?v=farellon) shows the two elevations. The locator returns to the Iquique view in Todo Chile. The only overlay is place names.

Explorar groups the 26 stops by city and landscape. The beach and peninsula also appear under Paisajes alongside Cerro Dragón, Ruta 16 and the coastal cliff. The other map labels serve as landmarks without their own stops.

## Rebuild

Use the project Python environment and requirements. From this directory run `for step in prep cbers cells route waterfront towers streets; do ../.venv/bin/python "$step.py" || break; done`. The last two scripts need DuckDB httpfs and spatial. Keep the cached inputs because Overture retires releases. From the project root run `node tools/thumbs.mjs iquique`. Run `PORT=5198 pnpm run view`. With the viewer running, export PORT=5198 and CHROMIUM pointing to a Chrome executable. Run `sh portada/media.sh iquique`, `sh portada/movil.sh iquique` and `node portada/share.mjs home-17 iquique` for the Cavancha cover, hover loop, phone fallback and share images. Run `node iquique/test.mjs` for search, menus, links and fallback checks.

## Scale and sources

EPSG:32719, metres east and south from 380000 E, 7762000 N. No vertical exaggeration. The 30 by 36 km image uses Sentinel-2 tile 19KCT from 21 December 2026 with part of 1 December over cloud north of the centre. The shore colour follows distance from land, not measured depth. The mesh samples smoothed Copernicus heights every 30 m. The light version uses a coarser mesh, half-size image and a subset of the buildings outside the historic centre and central Alto Hospicio.

The coastal inset blends a 2 m panchromatic CBERS-4A image from 6 March 2026 with the Sentinel colour. The measured shift is 8 m west and 6 m south. The desktop texture is resampled to 2.4 m. Street widths, waterfront paving and shadows are illustrative. The surface model is smoothed below 75 m and levelled around the landmarks.

The desktop mesh has 65,764 simplified exterior footprints. Only 267 of 81,346 input features had a height or floor count. We use those when present (3 m per floor), otherwise a 3 by 3 pixel neighbourhood around the centroid in Google Open Buildings Temporal. Missing heights fall back to 3.3, 5.5 or 7 m by area. Tall predictions on small footprints are capped at 9 m. Outlines and heights come from different years. Courtyards, balconies, roofs and individual windows are approximate or omitted.

## Historic centre

Coordinates checked against the [OSM map](https://www.openstreetmap.org/#map=17/-20.212/-70.150) and imagery. The plaza was chosen for the sightline from the clock to the theatre, the cathedral for the bell tower and the museum for the silhouette of its three masts. The models use the mapped footprints and photo estimates for proportions. The flag, planting, furniture and colours are illustrative. No external photographs are served.

- [Clock tower](https://www.openstreetmap.org/way/729202379) and [plaza](https://www.openstreetmap.org/way/148156724). The [CMN record, p. 31](https://www.monumentos.gob.cl/sites/default/files/20201125_acta_env_def_f.pdf#page=31) gives the 25 m height and move in 1889.
- [Theatre](https://www.openstreetmap.org/way/187068198). [Restoration and photographs, MOP](https://arquitectura.mop.gob.cl/ministra-lopez-entrego-nuevo-teatro-municipal-a-la-municipalidad-de-iquique/).
- [Cathedral](https://www.openstreetmap.org/way/620516809). [Facade and parish history, Ministerio de Educación](https://www.curriculumnacional.cl/estudiante/621/w3-article-258671.html).
- [Museum](https://www.openstreetmap.org/way/148157708). [Museum guide, p. 2](https://www.museoesmeralda.cl/wp-content/uploads/2019/11/Diptico-2017.pdf#page=2). The replica sits in a basin on land.

## Port, towers and Baquedano

- [Port outline](https://www.openstreetmap.org/way/604791601) and [EPI master plan, pp. 8, 30–31](https://epi.cl/wp-content/uploads/2026/01/Plan-Maestro-EPI-2025-DICIEMBRE-2025-20.01.26.pdf#page=30). Terminal 1 is the long western breakwater. Terminal 2 is the eastern pier. Its outer berth 4 is 294 m long. [ITI describes mobile cranes and container handlers](https://www.iti.cl/con-nuevos-portacontenedores-iti-refuerza-transferencias-de-carga-y-completa-renovacion-de-flota/). The vessel, cranes, stacks and sheds are illustrative. The basin replaces hulls and shadows from the aerial photo.
- [Cavancha coast](https://www.openstreetmap.org/way/601411843), [beach promenade](https://www.openstreetmap.org/way/550516288) and [local description](https://iquiqueturismo.com/playas-de-iquique/playa-cavancha/). The 340 buildings over 23 m use procedural glazing, slab edges, parapets and service rooms. Balcony placement depends on orientation and edge length. The light mesh skips alternate slabs and railings.
- [Baquedano](https://www.openstreetmap.org/way/30736393) and [Palacio Astoreca](https://www.openstreetmap.org/way/599061991). The [CMN record, p. 30](https://www.monumentos.gob.cl/sites/default/files/20201125_acta_env_def_f.pdf#page=30) describes timber construction, continuous frontages and verandas. [Palacio Astoreca](https://iquiqueturismo.com/que-hacer/palacio-astoreca/) has a separate model based on the building outline and front elevation. Other houses represent the character of each block. The individual façades, cafés, surviving rails and palm positions are estimates.

## Other views

The [Consejo de Monumentos Nacionales, pp. 9–12](https://www.monumentos.gob.cl/sites/default/files/cerro_dragon_vf.pdf#page=9) describes the former shoreline, dune and cliff. The approximate 500 m change also appears in a terrain transect at 7759500 N from the coast to 384500 E. The [port master plan, p. 7](https://epi.cl/wp-content/uploads/2026/01/Plan-Maestro-EPI-2025-DICIEMBRE-2025-20.01.26.pdf#page=7) describes Serrano. [Chile Travel](https://chile.travel/blog/dia-mundial-del-agua-3/) describes Cavancha. The peninsula and camera positions were checked against the satellite image. [Law 19.943](https://www.bcn.cl/leychile/Navegar?idNorma=224104) created the municipality of Alto Hospicio.

## Alto Hospicio and orientation

The 26 menu destinations have cards and shareable links. The 67 secondary names in `names.mjs` are orientation labels only. They use the same layer switch. Labels are prioritised in list order, filtered by eye distance, terrain and available screen space. A label marks the point or middle of the grounds, not a public entrance. The visibility thresholds and clearance above the terrain are visual estimates. This is not a directory of businesses or medical services.

Positions come from [OpenStreetMap in Iquique](https://www.openstreetmap.org/#map=15/-20.219/-70.143) and [Alto Hospicio](https://www.openstreetmap.org/#map=16/-20.266/-70.102), December 2026. For the source inventory use Overpass `nwr["name"](-20.32,-70.17,-20.18,-70.06);out center;` and project the coordinates to the local frame above. The civic building on [Ramón Pérez Opazo](https://www.openstreetmap.org/way/1241718622) agrees with the [municipal address, p. 2](https://maho.cl/pdfmaho/concurso2026/07-2026%20BASES%20ADMINISTRATIVO%2015%C2%BA.pdf#page=2). The separate node near [Agro Hospicio](https://www.openstreetmap.org/node/6017752159) was omitted. No operating mall was verified in Alto Hospicio. [Las Américas was a proposal](https://vilasradio.cl/maho-aprobo-anteproyecto-para-la-contruccion-de-un-mall-en-alto-hospicio/).

The new CBERS inset covers x 3400–8400, z 0–8000, registered 10 m west and 10 m south, at 2 m per pixel (4 m on mobile). Ground levels are smoothed at the plaza and both fields. The building files encode signed offsets from (4000, 2500) in 0.2 m east and 0.25 m south units. This includes the warehouses north of the [Mall Zofri](https://www.openstreetmap.org/way/89637265). For large sheds there, inferred heights are capped at 15 m. The light version keeps 20,356 buildings.

- [Plaza](https://www.openstreetmap.org/way/255907930) and [amphitheatre](https://www.openstreetmap.org/way/599443461). The [municipality describes events on the stage](https://maho.cl/web/madres-de-victimas-del-sicopata-y-trabajadoras-reciben-reconocimientos/). Seating, paving, lighting, planting and colours are illustrative.
- [Museo de la Plata](https://www.openstreetmap.org/way/1238678569) at the [Centro Cultural](https://www.registromuseoschile.cl/663/w3-article-118714.html). The overview also shows the plaza and municipal offices. The museum uses the mapped building, without a bespoke façade.
- [Hospital grounds](https://www.openstreetmap.org/way/781911364), [Minsal](https://plandeinversionesensalud.minsal.cl/hospital-de-alto-hospicio/) and [opening photograph](https://www.gob.cl/noticias/inauguracion-hospital-alto-hospicio-teleferico-presidente-boric/). The wings follow the aerial image. The entrance screens, floor distribution and rooftop equipment are estimates. The helipad is not modelled.
- [Estadio Municipal de Alto Hospicio](https://www.openstreetmap.org/way/628392446) and [Tierra de Campeones](https://www.openstreetmap.org/way/38341486). The fields follow their mapped axes. Pitch markings, track, stands, floodlights and canopies are approximate.

## Streets, Ruta 16 and Mall Zofri

As in Antofagasta and Valparaíso, the terrain shader draws the road from signed distance to its edge. A single 2 m grid spans x −1800 to 9000 and z −5400 to 10200 on both devices. Each pixel stores 48 plus eight times the distance in metres. The sidewalk follows the curb. Road widths come from the Overture class. The broken lines on larger streets are illustrative, as are parking spaces and sidewalks. Tracks and footpaths do not get asphalt. The satellite insets no longer contain painted road lines.

[The MOP describes Ruta 16](https://concesiones.mop.gob.cl/project/concesion-alternativas-de-acceso-a-iquique/). The 3D section follows OSM ways [32718174](https://www.openstreetmap.org/way/32718174), [110782289](https://www.openstreetmap.org/way/110782289), [187298844](https://www.openstreetmap.org/way/187298844) and [348681663](https://www.openstreetmap.org/way/348681663). The viewpoint looks downhill. The two decks sample the rendered terrain every four metres. The profile, retaining walls, widths, markings and barriers are approximations. The other roads, including the switchbacks nearby, use the terrain shader.

The red cladding and glazed entrances of [Mall Zofri](https://www.openstreetmap.org/way/89637265) face the [west](https://www.openstreetmap.org/way/266842686) and [south](https://www.openstreetmap.org/way/381945736) parking decks. [Exterior photograph](https://www.df.cl/noticias/site/artic/20230116/imag/foto_0000000220230116180759/zofri.jpg) and [aerial reference](https://media.eldinamo.cl/2026/02/criticas-Zofri.jpg). Heights, panel sizes, sign, roof details and parked vehicles are illustrative.

## Cavancha and Parque Balmaceda

The local overlay spans x −650 to 790 and z −1600 to 0, at 0.5 m per pixel (1 m on mobile). This is the drawing grid, not a claim of more accurate satellite photography. The [beach outline](https://www.openstreetmap.org/relation/8406870), [rocky coast](https://www.openstreetmap.org/way/601411837), [Cavancha park](https://www.openstreetmap.org/way/115782008), [Parque Balmaceda](https://www.openstreetmap.org/way/566739725) and mapped footways guide the drawing. The shader lays the streets over it. Sand, foam, turf, stone shapes, shore facilities and landscaping are illustrative. The nearby tennis courts follow [mapped pitches](https://www.openstreetmap.org/way/619495972). The green patch west of them is left unmarked because its use is unclear.

- [Estadio Cavancha](https://www.openstreetmap.org/way/498882875). The remaining stand and grass follow the [CMN photograph](https://www.monumentos.gob.cl/sites/default/files/noticias-galeria/2025-08/28082025-DJI_20250828160830_0018_V.jpg). [CMN minutes, p. 66](https://www.monumentos.gob.cl/sites/default/files/2025-06/20230125_acta_sesion_ord_env_def_f.pdf#page=66) describe the protection boundary.
- [Hernán Villanueva complex](https://www.openstreetmap.org/way/782380250), [main pitch](https://www.openstreetmap.org/way/38340161) and [secondary](https://www.openstreetmap.org/way/619291608) [courts](https://www.openstreetmap.org/way/619291568). Both stadium models use approximate seats, lights, markings and enclosures. The playing surfaces are levelled locally.
- [Gavina Costa Mar](https://www.gavina.cl/es/hoteles.html). The [building](https://www.openstreetmap.org/way/599937509) and [pool](https://www.openstreetmap.org/way/545904534) replace generic roofs. Storeys, blue trim and the terrace follow the hotel's exterior photograph. The revetment is approximate.
- [Mallplaza Iquique](https://corporativo.mallplaza.com/portfolio/mallplaza-iquique/) and [footprint](https://www.openstreetmap.org/way/114876945). The cladding, high glazing and cinema sign follow the [entrance photograph](https://cdn-sites-assets.mziq.com/wp-content/uploads/sites/1436/2025/12/FOTOS-MALLPLAZA_IQUIQUE-52.jpg). The elevation is adapted to the opposite side too. Roof, signs and entrance spacing are estimates.

## Coastal landmarks

The models in `coastal.js` use the local Overture outlines and the existing label coordinates. The city mesh skips the overlapping outlines after sampling the palette to preserve other buildings' colours. Heights, details on unseen elevations, paving and planting are estimates. The three names remain orientation labels.

- [Gobierno Regional](https://www.soychile.cl/iquique/sociedad/2025/05/23/906989/gobierno-regional-dia-patrimonios.html). Four storeys, continuous white bands, a projecting stair tower and flag facing the street.
- [Casino de Iquique](https://www.soychile.cl/Iquique/Sociedad/2015/09/09/345312/). The recessed glazed entrance, pediment and arcades follow photographs of the existing building. The model uses the footprint by the beach.
- [Caleta Riquelme, aerial photograph](https://www.soychile.cl/Iquique/Sociedad/2022/12/04/788937/dragado-caleta-riquelme-iquique.html). The patterned roof, three diagonal strips, apron and pier follow this view. The fishing boats are illustrative, with fixed positions for repeatable views.

## Optional roof details

Low buildings near Plaza Prat, Baquedano and Plaza de Armas in Alto Hospicio use cornices and set-back roof fixtures. Towers keep their existing balconies. Colours, trim and fixtures are illustrative. They use the existing building data. Compare `?v=plaza-prat`, `?v=baquedano`, `?v=plaza-hospicio` with the same links plus `&detalle=0`. The shared cache limits instance buffers to 4 MB on mobile and 10 MB on desktop.

## Staged loading

`stages.mjs` splits the desktop and mobile rings separately. Tall buildings, the heritage area and the stops load first. Each group records how many palette draws to skip between rings to keep the original colours. Use `?etapas=0` to compare with a single load.

## Vegetation

The promenade and plaza use the shared folded palm fans on their existing trunks. Compare `?v=plaza-prat` with `?v=plaza-prat&vegetacion=0`.

## Local ground maps

Keep the plateau at the start of the flight. Load the waterfront when the camera or its aim comes within 3 km. A close link on the coast starts with the waterfront and can skip the plateau until the camera comes within 2 km. Keep the road and shoreline data in both cases.

Use `?etapas=0` to load all maps at startup. Run `node tools/cercania.mjs iquique` from the repository root to check the menu, direct links, interrupted trips and retry.

## Street names

`calles.js` selects label positions and directions from OpenStreetMap ways in the local Iquique and Alto Hospicio extracts, in UTM 19S relative to (380000, 7762000). The names layer shows main avenues first, then connecting roads and central streets. The distance ranks are editorial choices.
