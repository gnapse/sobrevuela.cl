// Roof ridges follow the long axis of each footprint. Work in neighbourhood
// batches so distant buildings can be culled before drawing their shadows.
import * as T from 'three';
import { replacesBlock } from './centro.js';
import { Kit } from '../portada/kit.js';
import { random } from '../portada/color.js';
const colors = s => s.split(' ').map(c => new T.Color('#' + c).toArray());
const walls = colors('ddd5c6 c6c3b1 97a8a1 bf8e68 cfb58a 92a8b7 bbafa0 b07863 f0e2c6 87908d b8ab94');
const roofs = colors('647579 8c949a 8f9997 708187 4b5a5a 778788 854137 994838 813931 2f6274 516c83 386067');
export function blocks({ S, ground, patch, lite }, data, houses) {
  const rand = random(1881),
    bins = new Map(),
    fixtures = new Kit(),
    detail = random(23);
  // A coarse roof map for sight lines to street names. Keep the footprints
  // even when a custom model replaces the building.
  const roofsAboveGround = new Uint8Array(1000 * 1500);
  const column = x => Math.floor((x - 35500) / 8);
  const row = z => Math.floor((z + 33000) / 8);
  function roof(x, z) {
    const i = column(x),
      j = row(z);
    return i >= 0 && i < 1000 && j >= 0 && j < 1500 ? roofsAboveGround[j * 1000 + i] : 0;
  }
  for (let i = 0; i < data.byteLength; ) {
    const n = data.getUint8(i++),
      h = data.getUint8(i++) / 5,
      flags = data.getUint8(i++),
      tone = flags & 3,
      a = (data.getUint8(i++) * Math.PI) / 255;
    const read = n => {
      const p = [];
      for (let j = 0; j < n; j++, i += 4) {
        const v = new T.Vector2(data.getUint16(i, true) * 0.2 + 35000, data.getUint16(i + 2, true) * 0.2 - 34000);
        p.push(v);
      }
      return p;
    };
    const p = read(n),
      holes = Array.from({ length: flags >> 2 }, () => read(data.getUint8(i++)));
    let x = 0,
      z = 0,
      left = 1000,
      right = -1,
      north = 1500,
      south = -1;
    for (const v of p) {
      x += v.x / n;
      z += v.y / n;
      left = Math.min(left, column(v.x));
      right = Math.max(right, column(v.x));
      north = Math.min(north, row(v.y));
      south = Math.max(south, row(v.y));
    }
    for (let j = Math.max(0, north); j <= Math.min(1499, south); j++)
      for (let i = Math.max(0, left); i <= Math.min(999, right); i++) {
        const k = j * 1000 + i;
        roofsAboveGround[k] = Math.max(roofsAboveGround[k], Math.ceil(h));
      }
    const key = Math.floor(x / 480) * 100 + Math.floor(-z / 480);
    if (!bins.has(key)) bins.set(key, []);
    bins.get(key).push({ p, holes, h, tone, a, x, z });
  }
  const mat = patch(new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }), {
    v: 'attribute vec4 surface; varying vec4 panel;',
    vm: 'panel=surface;',
    f: 'varying vec4 panel;',
    col: `float range=length(cameraPosition-vW);
 float lod=1.-smoothstep(150.,1050.,range);
 vec3 paint=diffuseColor.rgb;
 if(panel.z<0.){
 float unit=panel.w;
 float style=fract(unit*37.);
 vec2 f=fract(panel.xy/vec2(unit,3.08));
 float storey=floor(panel.y/3.08);
 float shutter=fract(sin(floor(panel.x/unit)*17.+storey*21.+unit)*512.);
 float u=abs(f.x-.5),v=abs(f.y-.565);
 float mask=1.-smoothstep(.209,.225,max(u,v*.88));
 float trim=1.-smoothstep(.24,.27,max(u,v*.88));
 vec3 glass=mix(vec3(.035,.053,.068),vec3(.14,.21,.25),shutter);
 glass+=.24*step(.89,shutter);
 paint*=1.-.15*step(.925,fract(panel.y/.165))*(1.-smoothstep(60.,190.,range));
 vec3 wall=mix(paint,vec3(.72,.68,.57),trim);
 wall=mix(wall,glass,mask*step(.016,u)*step(.018,abs(f.y-.65)));
 if(panel.y<2.4&&abs(panel.x-unit*.5)<.59)wall=vec3(.1,.076,.058);
 if(style<.24&&panel.y<2.83){
 if(panel.y> .35 && panel.y<2.31 && u<.43)wall=glass*vec3(.74,.84,.9);
 if(panel.y>2.31)wall=mix(paint*.44,vec3(.055,.127,.113),style*4.);
 }
 if(style>.75 && f.y>.79&&f.y<.86&&u<.3)wall=vec3(.79,.73,.58);
 if(panel.y<.38)wall*=.54;
 wall*=1.-.22*smoothstep(.923,.97,f.y);
 diffuseColor.rgb=mix(paint*.77,wall,lod)*(.68+.32*smoothstep(0.,2.4,panel.y));
 }else{
 float r=fract(panel.x/.55);
 diffuseColor.rgb*=1.-.24*lod*smoothstep(.86,.95,r)*(1.-smoothstep(.2,.95,fwidth(panel.x)/.55));
 diffuseColor.rgb*=.9+.2*texture2D(uN,vW.xz/66.).r;
 }`,
  });
  const tiles = [];
  for (const batch of bins.values()) {
    const P = [],
      C = [],
      U = [],
      I = [];
    for (const { p, holes, h, tone, a, x, z } of batch) {
      const y = ground(x, z),
        cs = Math.cos(a),
        sn = Math.sin(a),
        wall = walls[Math.floor(rand() * walls.length)];
      const roof = roofs[(tone ? 3 + tone * 3 : 0) + Math.floor(rand() * (tone ? 3 : 6))];
      const n = p.length,
        across = p.map(v => -(v.x - x) * sn + (v.y - z) * cs),
        spread = Math.max(...across) - Math.min(...across);
      const ridge =
        !holes.length && spread > 1 && spread < 19 && h < 10 ? Math.min(3.2, spread * (0.12 + 0.14 * rand())) : 0;
      // The surveyed outlines also include the fountain and viewing platforms.
      if (Math.abs(x - 40363) < 60 && Math.abs(z + 26126) < 20) continue;
      if (replacesBlock(x, z)) continue;
      // Custom models replace the two hotel footprints and a small annex.
      if (
        Math.hypot(x - 39750, z + 25875) < 4 ||
        Math.hypot(x - 40369, z + 26214) < 4 ||
        Math.hypot(x - 40343, z + 26212) < 3
      )
        continue;
      const top = across.map(s => y + h + (ridge ? ridge * Math.max(0, 1 - (Math.abs(s) * 2) / spread) : 0));
      // Chimneys on gables, roof access and vents on larger flat roofs.
      if (Math.hypot(x - 39592, z + 26250) < 950 && n === 4 && spread > 5 && detail() < 0.57) {
        fixtures.place(x, y + h, z, -a);
        const zinc = [0.29, 0.29, 0.255],
          cap = [0.082, 0.09, 0.093];
        if (ridge) {
          const u = spread * 0.21,
            base = ridge * 0.6 + 0.85;
          fixtures.box(-0.34, 0.34, -0.3, base, u - 0.32, u + 0.32, zinc);
          fixtures.box(-0.43, 0.43, base, base + 0.16, u - 0.39, u + 0.39, cap);
        } else if (spread > 11) {
          fixtures.box(-3, 1, 0, 1.64, -1.8, 1.8, zinc);
          fixtures.box(-3.15, 1.15, 1.64, 1.8, -1.93, 1.93, cap);
          for (const j of [-2, 0, 2]) fixtures.box(2, 3.3, 0, 0.76, j - 0.65, j + 0.65, zinc);
        }
      }
      const add = (point, height, c, ...uv) => {
        P.push(point.x, height, point.y);
        C.push(...c);
        U.push(...uv);
      };
      const addRoof = (v, b) => add(v, b, roof, v.x * cs + v.y * sn, 0, 1, 0);
      const rect = n === 4 && ridge > 0;
      const start = P.length / 3;
      const ring = [];
      for (let j = 0; j < n; j++) {
        const k = (j + 1) % n,
          u = p[j],
          v = p[k],
          len = u.distanceTo(v);
        if (len < 0.05) continue;
        const unit = len / Math.max(1, Math.round(len / (2.3 + rand() * 0.88)));
        const o = P.length / 3;
        add(u, y - 3, wall, 0, -3, -1, unit);
        add(v, y - 3, wall, len, -3, -1, unit);
        add(v, top[k], wall, len, top[k] - y, -1, unit);
        add(u, top[j], wall, 0, top[j] - y, -1, unit);
        I.push(o, o + 1, o + 2, o, o + 2, o + 3);
        ring.push([u, top[j]]);
        if (rect && across[j] * across[k] < 0) {
          const mid = u.clone().lerp(v, 0.5);
          add(mid, y + h + ridge, wall, len / 2, h + ridge, -1, unit);
          I.push(o + 3, o + 2, o + 4);
          ring.push([mid, y + h + ridge]);
        }
      }
      if (P.length / 3 === start) continue;
      if (
        houses &&
        !holes.length &&
        n <= 16 &&
        h >= 3 &&
        h <= 20 &&
        (Math.hypot(x - 39592, z + 26250) < 440 || Math.hypot(x - 40328, z + 26129) < 310)
      ) {
        houses.push({ points: ring.map(([v, y]) => [v.x, v.y, y]), base: y, h, style: 'patagonia' });
      }
      for (const hole of holes)
        for (let j = 0; j < hole.length; j++) {
          const u = hole[j],
            v = hole[(j + 1) % hole.length],
            len = u.distanceTo(v),
            o = P.length / 3;
          add(u, y - 3, wall, 0, -3, -1, 3);
          add(v, y - 3, wall, len, -3, -1, 3);
          add(v, y + h, wall, len, h, -1, 3);
          add(u, y + h, wall, 0, h, -1, 3);
          I.push(o, o + 1, o + 2, o, o + 2, o + 3);
        }
      const first = P.length / 3;
      for (const [v, b] of ring) addRoof(v, b);
      for (const hole of holes) for (const v of hole) addRoof(v, y + h);
      if (ring.length === 6 && rect) {
        const k = ring[1][1] === y + h + ridge ? 1 : 2;
        for (let j = 0; j < 6; j += 3) {
          const [a, b, c, d] = [0, 1, 2, 3].map(i => first + ((k + j + i) % 6));
          I.push(a, b, c, a, c, d);
        }
      } else {
        for (const t of T.ShapeUtils.triangulateShape(
          ring.map(r => r[0]),
          holes,
        ))
          I.push(...t.map(u => u + first));
      }
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
    g.setAttribute('surface', new T.Float32BufferAttribute(U, 4));
    g.setAttribute(
      'color',
      new T.Uint8BufferAttribute(
        C.map(v => Math.round(v * 255)),
        3,
        true,
      ),
    );
    g.setIndex(I);
    g.computeVertexNormals();
    g.computeBoundingSphere();
    const mesh = new T.Mesh(g, mat);
    mesh.castShadow = mesh.receiveShadow = true;
    S.add(mesh);
    tiles.push(mesh);
  }
  const equipment = fixtures.mesh(new T.MeshLambertMaterial({ vertexColors: true }));
  S.add(equipment);
  const update = p => {
    let changed = false;
    equipment.visible = p.y < 580;
    for (const m of tiles) {
      const ball = m.geometry.boundingSphere,
        d = ball.center.distanceTo(p) - ball.radius;
      m.visible = d < (lite ? 4600 : 8300);
      const shadow = d < (lite ? 710 : 1500);
      if (m.castShadow !== shadow) {
        m.castShadow = shadow;
        changed = true;
      }
    }
    return changed;
  };
  return { update, roof };
}
