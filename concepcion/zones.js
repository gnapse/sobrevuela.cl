export const zones = [
  { x: 25, z: 95, dx: 300, dz: 270, shops: 'arcade' }, // centre
  { x: 1190, z: 170, dx: 330, dz: 290, shops: 'arcade' }, // university
  { x: -1270, z: 690, dx: 300, dz: 245 }, // theatre
  { x: -5120, z: -13544, dx: 270, dz: 235 }, // Talcahuano
];
export const cutoff = (ox, oz) => (Math.hypot(ox - 100, oz) < 2600 ? 45 : 75);
