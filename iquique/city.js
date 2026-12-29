import * as T from 'three';
import { random } from '../portada/color.js';

// Each ring is followed by its triangulated roof. Five vertices per edge
// keep normals and local façade coordinates separate at corners.
export function city(buffer, ground, lite, houses, skips) {
  const data = new Int16Array(buffer);
  if (!data.length) throw Error('Empty building file');
  let edges = 0,
    indices = 0;
  for (let i = 0; i < data.length; ) {
    const n = data[i],
      m = data[i + 1];
    if (n < 3 || m < 3 || i + 3 + n * 2 + m > data.length) throw Error('Incomplete building');
    edges += n;
    indices += m + n * 6;
    i += 3 + n * 2 + m;
  }
  const pos = new Float32Array(edges * 15),
    uv = new Float32Array(edges * 10),
    color = new Uint8Array(edges * 15),
    index = new Uint32Array(indices);
  const rng = random(902),
    colors = ['#e9dec8', '#c89874', '#e7ddd3', '#beb6ad', '#d8c4a0', '#b9c7ca', '#fff3e8', '#e4ad92'].map(
      c => new T.Color(c),
    );
  // Projecting floor slabs, balcony rails and rooftop service rooms share a draw call.
  const ledges = [];
  const finishes = ['#fdf4e2', '#bf7660', '#dcd5c9', '#edf4ef', '#b2c3c5'].map(x => new T.Color(x));
  const parapet = new T.Color('#54828f');
  let ring = 0,
    vertex = 0,
    at = 0;
  function add(x, y, z, u, v, c, k) {
    const t = vertex * 3;
    pos[t] = x;
    pos[t + 1] = y;
    pos[t + 2] = z;
    uv[vertex * 2] = u;
    uv[vertex * 2 + 1] = v;
    color[t] = Math.min(255, c.r * k);
    color[t + 1] = Math.min(255, c.g * k);
    color[t + 2] = Math.min(255, c.b * k);
    vertex++;
  }
  for (let i = 0; i < data.length; ) {
    const n = data[i++],
      m = data[i++],
      h = data[i++] / 10;
    const x = j => 4000 + data[i + 2 * j] / 5,
      z = j => 2500 + data[i + 2 * j + 1] / 4;
    let a = 0,
      b = 0;
    for (let j = 0; j < n; j++) {
      a += x(j);
      b += z(j);
    }
    if (skips) for (let k = skips[ring++]; k > 0; k--) rng();
    const y = ground(a / n, b / n),
      wall = colors[h > 20 ? 6 : Math.floor(rng() * colors.length)],
      roof = colors[Math.floor(rng() * colors.length)];
    // Consume the same palette draws even for the roofs replaced in coastal.js.
    const shade = 115 + 110 * rng();
    const east = a / n,
      south = b / n;
    if (
      (east > -745 && east < -700 && south > -1947 && south < -1927) ||
      (Math.abs(east - 151) < 2 && Math.abs(south + 76) < 2) ||
      (Math.abs(east + 397) < 2 && Math.abs(south + 2787) < 2) ||
      (Math.abs(east + 415) < 2 && Math.abs(south + 2795) < 2) ||
      (Math.abs(east + 450) < 2 && Math.abs(south + 2789) < 2)
    ) {
      i += 2 * n + m;
      continue;
    }
    if (
      houses &&
      h >= 3 &&
      h <= 18 &&
      n <= 16 &&
      ((Math.abs(east + 350) < 235 && Math.abs(south + 2290) < 550) || Math.hypot(east - 4811, south - 3437) < 210)
    ) {
      houses.push({ points: Array.from({ length: n }, (_, j) => [x(j), z(j), y + h]), base: y, h, style: 'dry' });
    }
    const tower = h > 23,
      floors = Math.round(h / 3);
    const style = Math.abs(Math.round(a + b)) % finishes.length;
    const finish = finishes[style];
    if (tower) {
      const size = Math.min(7, Math.sqrt(h) * 0.65);
      ledges.push([a / n, y + h + 1.55, b / n, size, 3.1, size * 0.86, 0, finish]);
    }
    const base = vertex;
    for (let j = 0; j < n; j++) add(x(j), y + h, z(j), 0, -10, roof, shade);
    for (let j = 0; j < m; j += 3) {
      const q = i + n * 2 + j;
      index[at++] = base + data[q + 2];
      index[at++] = base + data[q + 1];
      index[at++] = base + data[q];
    }
    for (let j = 0; j < n; j++) {
      const k = (j + 1) % n,
        w = Math.max(1, Math.round(Math.hypot(x(j) - x(k), z(j) - z(k)) / 3)),
        t = vertex;
      if (tower) {
        const dx = x(k) - x(j),
          dz = z(k) - z(j),
          span = Math.hypot(dx, dz);
        const cx = (x(j) + x(k)) / 2,
          cz = (z(j) + z(k)) / 2;
        if (span > 5) {
          const side = Math.sign((cx - a / n) * dz - (cz - b / n) * dx);
          const nx = (side * dz) / span,
            nz = (-side * dx) / span;
          const balcony = (nx < -0.24 || nz < -0.58 || style === 0) && span > 7;
          const depth = balcony ? 1.42 : 0.32,
            angle = Math.atan2(-dz, dx);
          const band = (level, offset, thickness, width, c) =>
            ledges.push([cx + nx * offset, level, cz + nz * offset, span + 0.09, thickness, width, angle, c]);
          for (let f = lite ? 2 : 1; f <= floors; f += lite ? 2 : 1) {
            const level = y + (f * h) / floors;
            band(level, depth * 0.44, 0.29, depth * 1.15, finish);
            if (balcony && f < floors && !lite) band(level + 0.66, depth - 0.07, 0.86, 0.1, parapet);
          }
          band(y + h + 0.38, 0, 0.82, 0.26, finish);
        }
      }
      for (const p of [j, k]) {
        const u = (p === j ? 0 : w) + (tower ? 256 : 0);
        add(x(p), y - 4, z(p), u, 0, wall, 100);
        add(x(p), y + h, z(p), u, tower ? floors * (1 + 4 / h) : (h + 4) / 3, tower ? finish : wall, 255);
      }
      index.set([t, t + 1, t + 2, t + 2, t + 1, t + 3], at);
      at += 6;
    }
    i += 2 * n + m;
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.BufferAttribute(pos, 3));
  g.setAttribute('uv', new T.BufferAttribute(uv, 2));
  g.setAttribute('color', new T.BufferAttribute(color, 3, true));
  g.setIndex(new T.BufferAttribute(index.subarray(0, at), 1));
  g.computeVertexNormals();
  const mat = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
  mat.onBeforeCompile = s => {
    s.vertexShader =
      'varying vec2 facade;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n facade=uv;');
    s.fragmentShader =
      'varying vec2 facade;\n' +
      s.fragmentShader.replace(
        '#include <color_fragment>',
        `#include <color_fragment>
 vec2 cell=fract(facade);
 float detail=1.-smoothstep(.32,1.2,fwidth(facade.x)+fwidth(facade.y));
 if(facade.x>=256.){
   float column=step(.095,cell.x)*step(cell.x,.905);
   float windowPane=column*step(.12,cell.y)*step(cell.y,.9);
   vec3 sky=mix(vec3(.028,.075,.104),vec3(.25,.45,.51),cell.y);
   float curtains=step(.75,fract(sin(dot(floor(facade),vec2(3.6,2.9)))*331.));
   sky=mix(sky,vec3(.6,.56,.48),curtains*.68);
   float frame=1.-step(.024,abs(cell.x-.5));
   diffuseColor.rgb=mix(diffuseColor.rgb,sky,mix(.52,windowPane*(1.-frame*.75),detail));
   diffuseColor.rgb*=1.-detail*.41*smoothstep(.71,1.,cell.y);
 }else if(facade.y>0.){
 float glass=step(.19,cell.x)*step(cell.x,.81)*step(.24,cell.y)*step(cell.y,.83);
 float pane=fract(sin(dot(floor(facade),vec2(12.7,3.1)))*443.1);
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.042,.088,.123)+.09*pane,glass*detail*.89);
 diffuseColor.rgb*=1.-.16*step(.79,cell.y)*step(cell.y,.85)*detail;
 diffuseColor.rgb*=1.-.34*step(.92,cell.y)*detail;
 }`,
      );
  };
  const mesh = new T.Mesh(g, mat);
  const balconies = new T.InstancedMesh(new T.BoxGeometry(), new T.MeshLambertMaterial(), ledges.length);
  const transform = new T.Object3D();
  ledges.forEach(([x, y, z, w, h, d, a, c], i) => {
    transform.position.set(x, y, z);
    transform.rotation.y = a;
    transform.scale.set(w, h, d);
    transform.updateMatrix();
    balconies.setMatrixAt(i, transform.matrix);
    balconies.setColorAt(i, c);
  });
  balconies.receiveShadow = true;
  mesh.add(balconies);
  return mesh;
}
