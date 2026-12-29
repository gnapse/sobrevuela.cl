import { detailWorker } from '../portada/instancias.js';
import { wood } from '../portada/madera.js';
detailWorker((kit, houses, lite, fine) => {
  for (const house of houses) wood(kit, house, lite, fine);
});
