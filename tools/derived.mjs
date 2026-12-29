// Files made from the published archive, shared by the local viewer and static build.
import { stages } from '../valparaiso/stages.mjs';

import { blockStages } from './block-stages.mjs';
import { PLACES as antofagasta } from '../antofagasta/places.mjs';
import { zones as antofagastaZones } from '../antofagasta/zones.js';
import { PLACES as concepcion } from '../concepcion/places.mjs';
import { zones as concepcionZones, cutoff } from '../concepcion/zones.js';
import { PLACES as valdivia } from '../valdivia/places.mjs';
import { zones as valdiviaZones } from '../valdivia/zones.js';
import { PLACES as lagovillarrica } from '../lago-villarrica/places.mjs';
import { PLACES as valledelelqui } from '../valle-del-elqui/places.mjs';
import { stages as iquique } from '../iquique/stages.mjs';
const generators = new Map([
  ['iquique', iquique],
  ['valparaiso', stages],
  ['antofagasta', blockStages('antofagasta', { places: antofagasta, zones: antofagastaZones })],
  ['concepcion', blockStages('concepcion', { places: concepcion, cutoff, zones: concepcionZones })],
  ['valdivia', blockStages('valdivia', { places: valdivia, zones: valdiviaZones, grids: ['city', 'bay'] })],
  ['lago-villarrica', blockStages('lago-villarrica', { places: lagovillarrica, grids: ['villa', 'pucon'] })],
  ['valle-del-elqui', blockStages('valle-del-elqui', { places: valledelelqui, grids: [] })],
]);
export const derived = page => generators.get(page)?.();
