import { pueblo } from './pueblo.js';
import { valley } from '../portada/valle.js';
import { PLACES, WATERS } from './places.mjs';
import { path, downstream } from './path.mjs';
const back = new URLSearchParams(location.search).has('bajada');
await valley(PLACES, WATERS, back ? downstream : path, { back, town: pueblo });
