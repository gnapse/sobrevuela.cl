import { blockStages } from '../tools/block-stages.mjs';
import { PLACES } from './places.mjs';
import { zones } from './zones.js';

export const stages = blockStages('valparaiso', {
  places: PLACES,
  grids: ['bay'],
  radius: 900,
  zones: zones.map(([x, z, dx, dz]) => ({ x, z, dx, dz })),
});
