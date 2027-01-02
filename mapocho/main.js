import { valley } from '../portada/valle.js';
import { PLACES, WATERS } from './places.mjs';
import { path, downstream, story } from './path.mjs';

const back = new URLSearchParams(location.search).has('bajada');
await valley(PLACES, WATERS, back ? downstream : path, { back, story: back ? story : [] });
