// Low houses with metal roofs. One instanced mesh per kilometre square.
// The same transformation puts the walls and their shadows on the ground.
import * as T from 'three';
import { random } from '../portada/color.js';
import { unpack } from '../portada/unpack.js';
import { landmarks } from './plaza.js';

function houses({ head, r }, ground, patch) {
  const count = head.tiles.reduce((s, [n]) => s + n, 0);
  const [X, Z, L, W, A, H] = [2, 2, 2, 2, 1, 1].map(b => r.raw(count, b));
  const g = new T.BufferGeometry(),
    points = [],
    uv = [],
    indices = [];
  // Long axis along X. UV marks the roof and the height on the walls.
  for (let i = 0; i < 2; i++) {
    const s = i ? 1 : -1;
    const face = (roof, ...p) => {
      const j = points.length / 3;
      for (const [x, y, z] of p) {
        points.push(x, y, z);
        uv.push(roof, y);
      }
      indices.push(j, j + 1, j + 2);
      if (p.length === 4) indices.push(j, j + 2, j + 3);
    };
    face(0, [-s, -1, s], [s, -1, s], [s, 1, s], [-s, 1, s]);
    face(0, [s, -1, s], [s, -1, -s], [s, 1, -s], [s, 1, s]);
    face(0, [s, 1, s], [s, 1, -s], [s, 1.42, 0]);
    face(1, [-s, 1, s], [s, 1, s], [s, 1.42, 0], [-s, 1.42, 0]);
  }
  g.setAttribute('position', new T.Float32BufferAttribute(points, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  g.setIndex(indices);
  g.computeVertexNormals();
  // Warehouses and larger blocks have shallower roofs.
  const low = g.clone(),
    pos = low.attributes.position;
  for (let i = 0; i < pos.count; i++) if (pos.getY(i) > 1) pos.setY(i, 1.1);
  low.computeVertexNormals();
  const m = patch(new T.MeshLambertMaterial(), {
    v: 'varying vec3 facade;',
    vm: 'facade=vec3(uv.x,uv.y*length(instanceMatrix[1].xyz),dot(position.xz,abs(normal.zx)*vec2(length(instanceMatrix[0].xyz),length(instanceMatrix[2].xyz))));',
    f: 'varying vec3 facade;',
    col: `float nearHouse=1.-smoothstep(400.,1700.,distance(vW,cameraPosition));
 if(facade.x<.5){
 vec2 p=fract(facade.zy/vec2(2.65,3.));
 float glass=step(.24,p.x)*step(p.x,.77)*step(.3,p.y)*step(p.y,.79);
 vec3 wall=mix(diffuseColor.rgb,vec3(.52,.47,.40),.64);
 float border=step(.19,p.x)*step(p.x,.82)*step(.25,p.y)*step(p.y,.84);
 wall=mix(wall,vec3(.76,.7,.61),border*nearHouse*.6);
 glass*=1.-.4*step(.46,p.x)*step(p.x,.54);
 wall*=1.-.15*nearHouse*step(.95,p.y);
 diffuseColor.rgb=mix(wall,vec3(.061,.084,.096),mix(.18,glass,nearHouse)*.91)*(.68+.32*smoothstep(0.,2.,facade.y));
 }else diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.16,.16,.16),.22)*(1.-.17*step(.81,fract(facade.z/.82))*nearHouse);`,
  });
  const palette = [
    '#954639',
    '#914436',
    '#67777c',
    '#92999a',
    '#788b8d',
    '#90918a',
    '#535e64',
    '#527577',
    '#9e5b4a',
    '#537284',
    '#996558',
    '#798179',
    '#4d6858',
    '#a9aaa2',
  ].map(c => new T.Color(c));
  const rng = random(53),
    dummy = new T.Object3D(),
    tiles = [];
  let j = 0;
  for (const [n, x0, z0] of head.tiles) {
    const indices = [[], []];
    for (let i = j; i < j + n; i++) indices[W[i] > 142 || H[i] > 42 ? 1 : 0].push(i);
    j += n;
    for (const [type, ids] of indices.entries()) {
      if (!ids.length) continue;
      const mesh = new T.InstancedMesh(type ? low : g, m, ids.length);
      for (const [i, j] of ids.entries()) {
        const x = x0 + X[j] / 10,
          z = z0 + Z[j] / 10,
          h = H[j] / 5;
        dummy.position.set(x, ground(x, z), z);
        dummy.rotation.y = (-A[j] * Math.PI) / 255;
        dummy.scale.set(L[j] / 20, h, W[j] / 20);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
        mesh.setColorAt(i, palette[Math.floor(rng() * palette.length)]);
      }
      mesh.computeBoundingSphere();
      mesh.castShadow = mesh.receiveShadow = true;
      tiles.push(mesh);
    }
  }
  return tiles;
}

export async function city({ ground, patch, lite, tex }) {
  const file = async name => {
    const res = await fetch('data/web/' + name);
    if (!res.ok) throw Error(name + ': ' + res.status);
    return res.blob();
  };
  const street = name => tex(name, true, file(name + (lite ? '-m' : '') + '.webp'));
  const [data, roads, centre] = await Promise.all([
    file('ciudad.bin').then(unpack),
    street('calles'),
    street('centro'),
  ]);
  const group = new T.Group(),
    tiles = houses(data, ground, patch);
  group.add(...tiles, ...landmarks(ground, patch));
  return {
    group,
    roads,
    centre,
    show(p) {
      for (const mesh of tiles) {
        const s = mesh.boundingSphere;
        mesh.visible = s.center.distanceTo(p) - s.radius < (lite ? 6900 : 8800);
      }
    },
  };
}
