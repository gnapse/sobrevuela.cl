import { instances } from '../portada/instancias.js';
import { architecture } from '../portada/arquitectura.js';
onmessage = ({ data: { houses, lite, fine } }) => {
  const kit = instances();
  architecture(kit, houses, lite, fine);
  const layers = kit.finish();
  postMessage(
    layers,
    layers.flatMap(({ matrices, colors }) => [matrices.buffer, colors.buffer]),
  );
};
