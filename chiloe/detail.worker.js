import { instances } from '../portada/instancias.js';
import { wood } from '../portada/madera.js';
onmessage = ({ data: { houses, lite, fine } }) => {
  const kit = instances();
  for (const house of houses) wood(kit, house, lite, fine);
  const layers = kit.finish();
  postMessage(
    layers,
    layers.flatMap(({ matrices, colors }) => [matrices.buffer, colors.buffer]),
  );
};
