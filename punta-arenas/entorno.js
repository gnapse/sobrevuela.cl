import { vegetation, leaves as tint, austral } from '../portada/vegetacion.js';
import * as T from 'three';
import { Kit, round } from '../portada/kit.js';
import { col, random } from '../portada/color.js';
import { car } from '../portada/props.js';

const metal = col('#343638'),
  cream = col('#e1daca'),
  stone = col('#b7ada0'),
  gold = col('#b89955');
function gate(k) {
  for (const x of [-8.8, -3.8, 3.8, 8.8]) {
    k.square(x, 0, [
      [0.78, -1.2, stone],
      [0.78, 1.3, cream],
      [0.63, 1.58, cream],
      [0.63, 6, stone],
      [0.85, 6.2, cream],
      [0.85, 6.5, cream],
      [0, 6.52],
    ]);
    k.turn(
      x,
      0,
      [
        [0.37, 6.5, cream],
        [0.68, 6.85, cream],
        [0.31, 7.35, stone],
        [0.06, 7.9, stone],
        [0, 8.1],
      ],
      10,
    );
  }
  for (const [x, w, top] of [
    [0, 6.3, 7.2],
    [-6.35, 3.62, 5.56],
    [6.35, 3.62, 5.56],
  ]) {
    for (const a of [0, 180]) {
      const f = k.face([0, 0, 0], a);
      const arch = round(x, w, 0, top - w / 2, 18);
      f.frame(arch, 0.44, -0.62, 0.62, cream);
      f.frame(arch, 0.13, 0.62, 0.76, stone);
      f.block(x - w / 2 - 0.64, x + w / 2 + 0.64, top + 0.29, top + 0.91, -0.6, 0.6, cream);
      f.block(x - w / 2 - 0.85, x + w / 2 + 0.85, top + 0.87, top + 1.1, -0.72, 0.72, stone);
    }
    for (let u = -w * 0.5; u <= w * 0.5; u += 0.19)
      k.bar([x + u, -0.5, 0], [x + u, top * 0.62 - u * u * 0.078, 0], 0.045, metal);
    for (const y of [0.4, 2.1]) k.box(x - w / 2, x + w / 2, y, y + 0.08, -0.09, 0.09, metal);
  }
  k.bar([0, 7.95, 0], [0, 10.3, 0], 0.23, cream);
  k.bar([-0.76, 9.62, 0], [0.76, 9.62, 0], 0.21, cream);
  for (const i of [-1, 1]) {
    for (let j = 0; j < 7; j++) {
      const x = i * (10 + j * 4);
      k.box(x - 0.23, x + 0.23, -2, 2.65, -0.28, 0.28, cream);
      k.bar([x, 2.18, 0], [x + 4 * i, 2.18, 0], 0.11, metal);
      k.bar([x, 0.12, 0], [x + 4 * i, 0.12, 0], 0.4, stone);
      for (let v = 0; v < 4; v += 0.23) k.bar([x + i * v, 0, 0], [x + i * v, 2.33, 0], 0.044, metal);
    }
  }
}

function gardens(k, ground) {
  // An octagonal arcade around the information kiosk.
  k.place(39571, ground(39571, -26218), -26218, -0.57);
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4,
      b = a + Math.PI / 4;
    const point = (r, h, t) => [r * Math.sin(t), h, r * Math.cos(t)];
    k.bar(point(4.03, 0, a), point(4.03, 3.87, a), 0.22, cream);
    for (const y of [0.97, 3.48, 3.75]) k.bar(point(4.1, y, a), point(4.1, y, b), 0.16, cream);
    for (const j of [0.33, 0.67]) {
      const pos = y => point(4.09, y, a).map((p, i) => p * (1 - j) + point(4.09, y, b)[i] * j);
      k.bar(pos(0.97), pos(3.4), 0.071, gold);
    }
    k.bar(point(4.7, 4.05, a), point(1.2, 6.04, a), 0.074, metal);
  }
  k.turn(
    0,
    0,
    [
      [0.18, 6.1, gold],
      [0.13, 7, gold],
      [0, 7.4],
    ],
    8,
  );
  const bloom = [col('#dca32d'), col('#b14339'), col('#e2dfc5')],
    green = col('#455323');
  const r = random(79);
  for (let i = 0; i < 8; i++) {
    const a = -0.57 + ((i + 0.5) * Math.PI) / 4;
    const x = 39592 + 10.35 * Math.sin(a),
      z = -26250 + 10.35 * Math.cos(a);
    k.place(x, ground(x, z), z, a);
    k.box(-2.1, 2.1, -0.21, 0.29, -0.68, 0.68, stone);
    k.box(-2, 2, 0.28, 0.42, -0.58, 0.58, green);
    for (let j = 0; j < 17; j++) {
      const u = r() * 3.75 - 1.875,
        v = r() * 0.84 - 0.42;
      k.turn(
        u,
        v,
        [
          [0.21, 0.35, green],
          [0.17, 0.57, bloom[(i + (j % 2)) % 3]],
          [0.11, 0.69, bloom[(i + (j % 2)) % 3]],
          [0, 0.72],
        ],
        5,
      );
    }
  }
}
function lookout(k) {
  k.box(-8, 8, -1.9, 0.3, -3, 3, stone);
  for (const x of [-7, -3, 3, 7]) k.box(x - 0.24, x + 0.24, 0.3, 1.4, 2.5, 3, cream);
  for (const y of [0.59, 0.93, 1.37]) k.bar([-8, y, 2.7], [8, y, 2.7], 0.07, metal);
  for (let x = -8; x <= 8; x += 0.48) k.bar([x, 0.3, 2.7], [x, 1.36, 2.7], 0.04, metal);
  k.log([-4, 0.3, 0], [-4, 5.6, 0], 0.11, 0.09, metal);
  for (let i = 0; i < 7; i++) {
    const a = i * 1.84,
      w = 1.94 + 0.25 * Math.sin(i),
      y = 2.7 + 0.38 * i;
    const f = k.face([-4, y, 0], (a * 180) / Math.PI);
    f.block(-0.4, w, -0.14, 0.14, -0.04, 0.04, i % 2 ? gold : cream);
    f.fill(
      [
        [w, -0.23],
        [w + 0.34, 0],
        [w, 0.23],
      ],
      0.04,
      i % 2 ? gold : cream,
    );
  }
}
function make(k, key, r) {
  if (key === 'v') car(k, [1, 1, 1]);
  if (key === 'sedan') {
    k.box(-2, 2, 0.18, 0.94, -0.85, 0.85, cream);
    k.box(-1.45, 0.84, 0.94, 1.4, -0.74, 0.74, metal);
    k.box(-1.35, 0.76, 1.4, 1.51, -0.75, 0.75, cream);
  }
  if (key === 'tree') {
    k.box(-0.026, 0.026, -0.1, 0.55, -0.026, 0.026, metal);
    k.turn(
      0,
      0,
      [
        [0, 0.37, cream],
        [0.33, 0.48, cream],
        [0.34, 0.76, cream],
        [0.2, 0.97, cream],
        [0, 1],
      ],
      6,
    );
  }
  if (key === 'l') {
    k.log([0, -0.38, 0], [0, 7, 0], 0.12, 0.063, metal);
    k.bar([0, 6.9, 0], [0, 7.48, 1.45], 0.07, metal);
    k.box(-0.17, 0.17, 7.39, 7.56, 1.28, 2.16, stone);
  }
  if (key === 'c')
    k.turn(
      0,
      0,
      [
        [0.055, -0.1, metal],
        [0.055, 0.08, metal],
        [0.21, 0.1, cream],
        [0.224, 0.58, cream],
        [0.19, 0.86, cream],
        [0.108, 0.99, cream],
        [0, 1],
      ],
      10,
    );
  if (key === 't') {
    k.box(-1.32, 1.32, -0.45, 0.47, -1.55, 1.55, stone);
    k.box(-1.14, 1.14, 0.47, 2.23, -1.35, 1.35, cream);
    k.box(-1.27, 1.27, 2.23, 2.47, -1.48, 1.48, stone);
    k.box(-0.48, 0.48, 0.45, 2.06, 1.35, 1.4, metal);
    k.square(0, 0, [
      [1.29, 2.47, cream],
      [0.86, 2.9, cream],
      [0, 2.9],
    ]);
    k.bar([0, 2.9, 0], [0, 3.78, 0], 0.09, cream);
    k.bar([-0.28, 3.53, 0], [0.28, 3.53, 0], 0.085, cream);
  }
  if (key === 'a') {
    k.log([0, -0.06, 0], [0.02, 0.66, 0], 0.032, 0.014, col('#574938'));
    for (let i = 0; i < 6; i++) {
      const s = i * 0.043,
        x = Math.cos(2.4 * i) * s,
        z = Math.sin(2.4 * i) * s,
        h = 0.86 - s + r() * 0.1;
      k.turn(
        x,
        z,
        [
          [0, h - 0.3, cream],
          [0.18, h - 0.23, cream],
          [0.21, h - 0.09, cream],
          [0.12, h + 0.064, cream],
          [0, h + 0.12],
        ],
        6,
        i,
      );
    }
  }
}
export function districts({ S, ground, patch, lite }, list) {
  const rng = random(53);
  const mat = patch(new T.MeshLambertMaterial({ vertexColors: true }), {
    col: `diffuseColor.rgb*=.88+.24*texture2D(uN,vW.xz/4.+vW.y*.11).r;`,
  });
  const leaves = patch(new T.MeshLambertMaterial({ vertexColors: true }), {
    col: `float grain=texture2D(uN,(vW.xz+vW.y*.66)/33.).r;
 diffuseColor.rgb*=.55+grain*.88+.25*texture2D(uN,(vW.zy+vW.x*.35)/8.).r;`,
  });
  const objects = new Kit();
  gardens(objects, ground);
  gate(objects.place(40249, ground(40249, -27378), -27378, -2.06));
  lookout(objects.place(39075, ground(39075, -26538), -26538, 1.01));
  S.add(objects.mesh(mat));
  const tiles = new Map(),
    models = {},
    all = [];
  for (let [key, x, z, a, h] of list) {
    // The generated lamp falls on the theatre steps. Move it along the curb.
    if (key === 'l' && Math.hypot(x - 39792.7, z + 26441) < 1) {
      x += 3.77;
      z -= 5.89;
    }
    if (Math.abs(x - 40363) < 62 && z > -26165 && z < -26102) continue;
    if (key === 'v' && x > 39680 && x < 39780 && Math.abs(z + 25931 + (x - 39746) * 0.53) < 6) continue;
    if (Math.abs(x - 39735) < 39 && Math.abs(z + 25872) < 27) continue;
    if (key === 'c' && rng() > 0.405) continue;
    if (key === 't' && Math.hypot(x - 40249, z + 27378) < 19) continue;
    const size = key === 'v' ? 160 : 350;
    const id = key + Math.floor(x / size) + '/' + Math.floor(-z / size);
    if (!tiles.has(id)) tiles.set(id, []);
    tiles.get(id).push([key, x, z, a, h]);
  }
  const dummy = new T.Object3D();
  const geometry = key => {
    if (!models[key]) {
      const kit = new Kit();
      make(kit, key, rng);
      models[key] = kit.mesh(mat).geometry;
    }
    return models[key];
  };
  const fleet = ['#ebeae6', '#677784', '#9b3a31', '#343b41', '#bab9b7', '#dad9d2', '#425a74', '#dedad4'];
  for (const entries of tiles.values()) {
    const key = entries[0][0],
      tree = key === 'a' || key === 'c';
    const proxy = key === 'v' ? 'sedan' : key === 'a' ? 'tree' : null;
    const mesh = new T.InstancedMesh(geometry(proxy ?? key), tree ? leaves : mat, entries.length);
    for (const [i, [, x, z, a, h]] of entries.entries()) {
      dummy.position.set(x, ground(x, z), z);
      dummy.rotation.y = a;
      if (tree && vegetation) {
        dummy.scale.set(h * (0.82 + 0.12 * Math.sin(x)), h * (0.85 + 0.09 * Math.cos(z)), h * 0.84);
        dummy.rotation.z = 0.09 + 0.05 * Math.sin(x + z);
      } else if (tree) dummy.scale.set(h * 0.9, h, h * 0.88);
      else if (key === 't') dummy.scale.set(1, h, 1);
      else dummy.scale.setScalar(1);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      const rgb =
        key === 'v'
          ? new T.Color(fleet[Math.floor(rng() * fleet.length)])
          : key === 'c'
            ? new T.Color('#354b29')
            : key === 'a'
              ? new T.Color(['#556833', '#435d39', '#77863e', '#486134'][i % 4])
              : new T.Color(0xffffff);
      if (vegetation && tree) tint(rgb, austral, x, z, 0.5 + 0.5 * Math.sin(x * 7 + z));
      mesh.setColorAt(i, rgb.multiplyScalar(0.8 + rng() * 0.42));
    }
    mesh.computeBoundingSphere();
    mesh.castShadow = mesh.receiveShadow = true;
    S.add(mesh);
    all.push([
      mesh,
      proxy && geometry(key),
      mesh.geometry,
      (key === 'a' ? 1700 : key === 'c' ? 2400 : key === 'l' ? 520 : key === 'v' ? 700 : 1100) * (lite ? 0.72 : 1),
    ]);
  }
  return p => {
    let changed = false;
    for (const [m, detail, proxy, max] of all) {
      const b = m.boundingSphere,
        d = p.distanceTo(b.center) - b.radius,
        visible = d < max;
      const selected = detail && d < (lite ? 85 : 155) ? detail : proxy;
      if (m.geometry !== selected) {
        m.geometry = selected;
        changed = true;
      }
      if (visible !== m.visible) {
        changed = true;
        m.visible = visible;
      }
    }
    return changed;
  };
}
