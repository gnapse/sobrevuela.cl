// Camera for the Santiago panel: a slow glide towards Costanera Center. Used by santiago/render.mjs
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
export const path = t => [
  mix([-3330, 800, 2640], [-3090, 790, 2440], t),
  mix([190, 330, -150], [230, 335, -150], t),
  32,
];
