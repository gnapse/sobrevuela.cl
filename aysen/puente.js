// The narrow red suspension bridge at the outlet, and piers at the six shore insets.
import * as T from 'three';
import { PIERS } from './muelles.mjs';
export function shore({ S, patch }) {
  const red = 0xc13920,
    iron = 0x51443f,
    unit = new T.BoxGeometry(),
    mat = patch(new T.MeshLambertMaterial({ side: T.DoubleSide }), {}),
    bridge = new T.Group(),
    bars = [],
    axis = new T.Vector3(0, 0, 1);
  bridge.position.set(-27474.5, 213, 20306);
  bridge.rotation.y = Math.atan2(13, 148);
  S.add(bridge);
  function beam(x, y, z, X, Y, Z, w, h, color = red) {
    const a = new T.Vector3(x, y, z),
      b = new T.Vector3(X, Y, Z),
      o = new T.Object3D();
    o.position.lerpVectors(a, b, 0.5);
    o.scale.set(w, h, a.distanceTo(b));
    o.quaternion.setFromUnitVectors(axis, b.sub(a).normalize());
    o.updateMatrix();
    bars.push([o.matrix, color]);
  }
  beam(0, -0.45, -90, 0, -0.45, 102, 5.1, 0.85, 0x8b847a);
  for (const k of [-1, 1]) {
    const z = k * 59;
    beam(0, -4, k * 81, 0, -4, k * 92, 5.4, 7.25, 0x66594c);
    for (const x of [-2.38, 2.38]) {
      beam(x, 0.84, z, x, 0.84, k * 88, 0.16, 0.18, 0xbcbab2);
      for (let a = 62; a < 90; a += 4) beam(x, 0, k * a, x, 0.87, k * a, 0.13, 0.13, iron);
    }
    beam(-3.4, 11, z, 3.4, 11, z, 0.58, 0.52);
    beam(-3.4, 7, z, 3.4, 7, z, 0.42, 0.42);
    beam(-3.4, 7, z, 3.4, 11, z, 0.19, 0.19);
    beam(-3.4, 11, z, 3.4, 7, z, 0.19, 0.19);
    for (const x of [-3, 3]) {
      beam(x, -8, z, x, 0, z, 2.3, 2.3, 0x71665c);
      beam(x, 0, z, x, 11.7, z, 0.56, 0.56);
      beam(x, 11.4, z, x, 1, k * 91, 0.19, 0.19);
    }
    const x = k * 2.4;
    beam(x, 0, -60, x, 0, 60, 0.38, 0.55);
    beam(x, 1.8, -60, x, 1.8, 60, 0.24, 0.21);
    const cable = s => 2.2 + 9.2 * (s / 59) ** 2;
    for (let i = 0; i < 40; i++) {
      const t = -59 + i * 2.95,
        u = t + 2.95;
      beam(x, 0, t, x, 1.8, u, 0.16, 0.16);
      beam(x, 0, t, x, cable(t), t, 0.09, 0.09, iron);
      beam(x, cable(t), t, x, cable(u), u, 0.18, 0.18);
    }
  }
  const mesh = new T.InstancedMesh(unit, mat, bars.length);
  bars.forEach(([m, c], i) => {
    mesh.setMatrixAt(i, m);
    mesh.setColorAt(i, new T.Color(c));
  });
  mesh.castShadow = mesh.receiveShadow = true;
  bridge.add(mesh);
  for (const points of PIERS) {
    const shape = new T.Shape(points.map(([x, z]) => new T.Vector2(x, -z)));
    const g = new T.ExtrudeGeometry(shape, { depth: 1.15, bevelEnabled: false });
    g.rotateX(-Math.PI / 2);
    const o = new T.Mesh(g, patch(new T.MeshLambertMaterial({ color: 0x978474 }), {}));
    o.position.y = 206.45;
    o.castShadow = o.receiveShadow = true;
    S.add(o);
    for (const [x, z] of points) {
      const leg = new T.Mesh(unit, o.material);
      leg.scale.set(0.52, 2.6, 0.52);
      leg.position.set(x, 205.5, z);
      S.add(leg);
    }
  }
}
