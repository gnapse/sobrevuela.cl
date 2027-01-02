import * as T from 'three';
import { cityBlocks } from '../portada/manzanas.js';
import { unpack } from '../portada/unpack.js';
import { openCrown, leaves, valley, vegetation } from '../portada/vegetacion.js';

export async function pueblo({ scene, cam, ground, lite, file, step, loader }) {
  const [plan, trees, map] = await Promise.all([
    file('buildings.bin')
      .then(r => r.blob())
      .then(unpack),
    file('trees.json').then(r => r.json()),
    loader.loadAsync('data/web/pueblo.webp'),
  ]);
  const S = new T.Group();
  scene.add(S);
  const sun = new T.DirectionalLight(0xfff0d7, 2.2);
  sun.position.set(6, 8, -5);
  scene.add(sun, new T.HemisphereLight(0xfff6ed, 0xb0ad9c, 1.7));
  // Match the terrain triangles, including on the coarse phone grid.
  const floor = new T.PlaneGeometry(1600, 3200, 1600 / step, 3200 / step)
    .rotateX(-Math.PI / 2)
    .translate(-480, 0, 22560);
  const p = floor.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, ground(p.getX(i), p.getZ(i)) + 0.16);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  const mat = new T.MeshBasicMaterial({ map, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
  S.add(new T.Mesh(floor, mat));
  const facade = new T.MeshLambertMaterial();
  facade.onBeforeCompile = s => {
    s.vertexShader =
      'attribute vec4 bc;attribute vec2 fuv; varying vec4 tint;varying vec2 wall;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n tint=bc;wall=fuv*.02-vec2(0.,100.);',
      );
    s.fragmentShader =
      'varying vec4 tint; varying vec2 wall;\n' +
      s.fragmentShader.replace(
        '#include <color_fragment>',
        `
 vec3 paint=pow(tint.rgb,vec3(2.2));
 vec2 cell=wall/vec2(2.8,3.1),u=fract(cell);
 vec2 edge=fwidth(cell)*.6+.004;
 vec2 w=smoothstep(vec2(.23,.27)-edge,vec2(.23,.27)+edge,u)*(1.-smoothstep(vec2(.75,.79)-edge,vec2(.75,.79)+edge,u));
 if(tint.a>.5)paint=mix(paint,vec3(.044,.061,.068),w.x*w.y*(1.-smoothstep(.12,.65,edge.x))*step(0.,wall.y));
 diffuseColor.rgb=paint;
 `,
      );
  };
  await cityBlocks({
    T,
    S,
    cam,
    lite,
    plan,
    facade,
    ground,
    buildURL: new URL('./pueblo.worker.js', import.meta.url),
    free() {
      this.array = null;
    },
    cutoff: () => 28,
  });
  const crowns = new T.InstancedMesh(
    vegetation ? openCrown(T, 1.08) : new T.IcosahedronGeometry(1, 1),
    new T.MeshLambertMaterial(),
    trees.length,
  );
  const o = new T.Object3D(),
    color = new T.Color();
  trees.forEach(([x, z, h], i) => {
    const seed = (i * 0.61803) % 1;
    o.position.set(x, ground(x, z) + h * 0.49, z);
    o.rotation.y = i;
    o.scale.set(h * 0.34, h * 0.54, h * (0.3 + seed * 0.16));
    o.updateMatrix();
    crowns.setMatrixAt(i, o.matrix);
    crowns.setColorAt(i, leaves(color, valley, x, z, seed));
  });
  S.add(crowns);
  // Church nave and bell tower at the north-east corner of the square.
  const church = new T.Group();
  S.add(church);
  church.position.set(-423, ground(-423, 23029), 23029);
  church.rotation.y = -0.07;
  function part(geo, x, y, z, color) {
    const mesh = new T.Mesh(geo, new T.MeshLambertMaterial({ color }));
    mesh.position.set(x, y, z);
    church.add(mesh);
    return mesh;
  }
  const box = (x, y, z, w, h, d, c) => part(new T.BoxGeometry(w, h, d), x, y, z, c);
  const lime = 0xf4e9cd,
    tile = 0xa14b31;
  box(0, 3, 0, 10, 9, 43, lime);
  for (const side of [-1, 1]) {
    box(2.6 * side, 8.3, 0, 6, 0.55, 44, tile).rotation.z = -side * 0.36;
    for (let z = -15; z <= 15; z += 6) box(side * 5, 4, z, 0.3, 3, 1.5, 0x453932);
  }
  box(-8, 2.5, 14, 11, 7, 9, lime);
  box(-8, 6.1, 14, 12, 0.65, 10, tile);
  box(0, 10, 18, 5, 8, 5, lime);
  box(0, 14, 18, 5.7, 0.5, 5.7, 0x804830);
  for (const side of [-1, 1]) {
    box(0, 11.8, 18 + side * 2.53, 1.7, 2.7, 0.2, 0x46372a);
    box(side * 2.53, 11.8, 18, 0.2, 2.7, 1.7, 0x46372a);
  }
  part(new T.ConeGeometry(4.1, 6, 4), 0, 17, 18, 0x63564c).rotation.y = Math.PI / 4;
  box(0, 20.7, 18, 0.2, 2, 0.2, 0x453932);
  box(0, 21, 18, 1.1, 0.22, 0.2, 0x453932);
  box(0, 2, 21.6, 3, 5, 0.4, 0x62432c);
  const center = new T.Vector3(-465, 960, 23103);
  return () => {
    S.visible = cam.position.distanceTo(center) < 8500;
  };
}
