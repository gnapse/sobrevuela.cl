import * as T from 'three';
import { Kit } from '../portada/kit.js';
import { col, random } from '../portada/color.js';
import { car } from '../portada/props.js';
import { monument } from './ancud.js';
import { diego, dreams } from './hoteles.js';

const steel = col('#48535b'),
  metal = col('#818884'),
  light = col('#f0e8d4'),
  ochre = col('#eaba3f');
const slab = col('#a7a197'),
  rim = col('#c0b9a8'),
  paving = col('#948b80');
function lamp(k, h, arms) {
  k.log([0, -0.53, 0], [0, h, 0], 0.104, 0.053, steel);
  k.log([0, -0.1, 0], [0, 0.69, 0], 0.17, 0.14, steel);
  for (const d of arms) {
    k.bar([0, h - 0.9, 0], [d * 1.25, h + 0.21, 0], 0.06, metal);
    k.box(d * 1.28 - 0.45, d * 1.28 + 0.45, h + 0.14, h + 0.29, -0.2, 0.2, light, 0, steel);
  }
}
function plaza(k, ground) {
  const x = 40363,
    z = -26126,
    y = 2.65;
  k.place(x, y, z);
  for (let i = 0; i < 6; i++) {
    const w = 31 - i * 0.46;
    k.box(
      -w,
      w,
      -2,
      -0.9 + 0.18 * i,
      -14.7 + i * 0.47,
      14.7 - i * 0.47,
      i === 5 ? rim : paving,
      0,
      i === 5 ? slab : rim,
    );
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i < 9; i++) {
      const u = side * (24 + i * 0.46);
      k.box(u - 0.24, u + 0.24, -0.13, 0.14 + i * 0.18, -9, 9, slab, 0, rim);
    }
    const u = side * 29.2;
    k.box(u - 1.9, u + 1.9, -1.8, 1.6, -9, 9, paving, 0, rim);
    for (const j of [-9, 9]) {
      for (let i = 0; i < 10; i++) {
        const p = side * (23 + i * 0.84);
        k.bar([p, -0.2, j], [p, 1 + Math.min(i * 0.34, 1.68), j], 0.075, steel);
      }
      k.bar([side * 23, 1, j], [side * 27.2, 2.68, j], 0.095, ochre);
      k.bar([side * 27.2, 2.68, j], [side * 31.2, 2.68, j], 0.095, ochre);
    }
  }
  for (let i = -3; i <= 3; i++) k.log([i * 3, -0.31, 11], [i * 3, 8.1, 11], 0.075, 0.041, metal);
  monument(k.place(x, y, z, -2.08));
  const rng = random(1843);
  for (const s of [-1, 1]) {
    const X = x + s * 46,
      Z = z + 2;
    k.place(X, 1.34, Z);
    k.box(-13, 13, -1, 0.105, -5.6, 5.6, steel, 0, col('#666466'));
    for (let i = -4; i < 5; i++) {
      const p = i * 2.8;
      k.box(p - 0.05, p + 0.05, 0.104, 0.13, -5.5, -0.5, light);
      if (rng() < 0.28) continue;
      car(
        k.place(X + p + 1.4, 1.46, Z - 3, Math.PI / 2),
        col(['#c44630', '#dba631', '#404d59', '#eee6dd', '#1b303f'][Math.floor(rng() * 5)]),
      );
      k.place(X, 1.34, Z);
    }
  }
}
function promenade(k, ground) {
  // Posts follow the seaward side of the cycleway, in map coordinates.
  const line = [
    [39842, -25958],
    [39940, -25975],
    [40030, -26009],
    [40110, -26051],
    [40235, -26081],
    [40319, -26121],
    [40347, -26140],
    [40392, -26140],
    [40414, -26129],
    [40478, -26136],
    [40510, -26136],
  ];
  let step = 0;
  for (let i = 1; i < line.length; i++) {
    const [x0, z0] = line[i - 1],
      [x1, z1] = line[i],
      l = Math.hypot(x1 - x0, z1 - z0),
      a = Math.atan2(z0 - z1, x1 - x0);
    for (; step < l; step += 19) {
      const x = x0 + ((x1 - x0) * step) / l,
        z = z0 + ((z1 - z0) * step) / l;
      if (Math.abs(x - 40363) < 60) continue;
      lamp(k.place(x, ground(x, z), z, a), 6, [-1, 1]);
      k.place(x + 4, ground(x + 4, z), z + 1, a);
      for (const u of [-0.78, 0.78]) k.box(u - 0.059, u + 0.059, -0.2, 0.51, -0.27, 0.27, steel);
      for (let j = 0; j < 5; j++) k.box(-1.12, 1.12, 0.47, 0.54, -0.26 + 0.112 * j, -0.17 + 0.112 * j, col('#7c543e'));
      for (const h of [0.69, 0.87]) k.box(-1.12, 1.12, h, h + 0.15, -0.28, -0.22, col('#896246'));
    }
    step -= l;
  }
  for (const x of [40300, 40336, 40390, 40445]) lamp(k.place(x, ground(x, -26154), -26154, Math.PI / 2), 12.5, [-1, 1]);
  for (const x of [40326, 40344, 40384, 40400]) {
    for (const z of [-26140, -26109]) lamp(k.place(x, ground(x, z), z), 5.8, [-1, 1]);
  }
}
export function architectureMaterial(patch) {
  return patch(new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }), {
    v: 'attribute vec2 aK; varying float kind;',
    vm: 'kind=aK.x;',
    f: 'varying float kind;',
    col: `float fleck=texture2D(uN,(vW.xz+vW.y*.67)/5.).r;
 diffuseColor.rgb*=.81+.3*fleck+.1*texture2D(uN,vW.xy/21.).r;`,
    em: `if(kind>.5 && kind<2.5){
 vec3 ray=normalize(vW-cameraPosition);
 vec3 r=reflect(ray,inverseTransformDirection(normal,viewMatrix));
 if(kind<1.5){
 float sky=smoothstep(-.32,.29,r.y);
 float cloud=texture2D(uN,r.xz*.086+r.y*.11).r;
 vec3 reflected=mix(vec3(.031,.058,.087),vec3(.11,.31,.5)+.42*cloud,sky);
 outgoingLight=outgoingLight*.57+reflected*(.54+.38*fleck);
 }else{
 float wave=texture2D(uN,vW.xz*vec2(.02,.048)+clock*.01).r;
 outgoingLight=mix(outgoingLight,vec3(.28,.46,.53),.21+.22*wave);
 }
 }`,
  });
}
export function waterfront({ ground }, mat) {
  const port = new Kit(),
    hotel = new Kit(),
    walk = new Kit(),
    square = new Kit();
  const boards = dreams(port.place(39735, ground(39735, -25872), -25872, Math.PI + 0.515));
  const panel = diego(hotel.place(40368, ground(40368, -26199), -26199, 0.36));
  const vehicles = ['#742d29', '#33383f', '#f1e9d9', '#596e7c', '#e2e1df'];
  for (const [x, z, a, i] of [
    [40336, -26148, 0.1, 3],
    [40377, -26149, 0, 0],
    [40403, -26159, Math.PI, 1],
    [40351, -26159, Math.PI, 4],
    [39719, -25900, -0.46, 2],
    [39391.5, -25734.7, 0.556, 3],
    [39414.8, -25749.7, 0.526, 0],
    [39417.8, -25737, 3.82, 2],
    [39731, -25906, -0.54, 0],
    [39749, -25913, -0.53, 3],
    [40332, -26190, 0.36, 3],
    [40348, -26167, 0.36, 1],
    [40362, -26171, 1.93, 2],
    [40366, -26172, 1.93, 0],
    [40369, -26173, 1.93, 3],
    [40381, -26178, 1.93, 4],
  ]) {
    car(walk.place(x, ground(x, z), z, a), col(vehicles[i]));
  }
  for (const [x, z] of [
    [39706, -25894],
    [39734, -25909],
    [39754, -25918],
    [40330, -26184],
    [40345, -26173],
    [40363, -26177],
    [40391, -26183],
  ]) {
    lamp(walk.place(x, ground(x, z), z), 6, [-1]);
  }
  // The avenue beside the market is outside the detailed street texture.
  walk.place(0, 0, 0);
  for (let i = -5; i <= 5; i++) {
    const at = d => {
      const x = 39405.1 + d * 0.855,
        z = -25741.3 - d * (d < 0 ? 0.53 : 0.497);
      return [x, ground(x, z) + 0.046, z];
    };
    walk.bar(at(i * 8), at(i * 8 + 3.7), 0.16, light, 0, 0.018);
  }
  promenade(walk, ground);
  plaza(square, ground);
  return [port.mesh(mat), hotel.mesh(mat), walk.mesh(mat), square.mesh(mat), ...boards, panel];
}
