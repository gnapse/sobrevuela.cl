// Local axes: +z along the piles out to sea, +x to the left from shore.
import * as T from 'three';
import { Kit } from '../portada/kit.js';
import { col, random } from '../portada/color.js';

const piers = [
  { x: 39888, z: -25954, angle: 0.201, bays: 54, span: 4.5, width: 4.4, head: 44 },
  { x: 40057, z: -25999, angle: 0.45, bays: 36, span: 4.5, width: 6, head: 32 },
];

export function distanceToPier(x, z) {
  let d = Infinity;
  for (const p of piers) {
    const dx = x - p.x,
      dz = z - p.z,
      c = Math.cos(p.angle),
      s = Math.sin(p.angle);
    const along = dx * s + dz * c;
    d = Math.min(d, Math.hypot(dx * c - dz * s, Math.max(0, -along, along - p.bays * p.span)));
  }
  return d;
}

const rust = col('#88492b'),
  iron = col('#452f27'),
  salt = col('#d3cebd'),
  stone = col('#958b78');
const black = col('#17222a'),
  white = col('#dfdfd6'),
  bill = col('#b78742');
function bird(k, x, h, z, side, r) {
  const s = 0.76 + r() * 0.35;
  for (const i of [-1, 1]) k.bar([x, h, z + i * 0.055], [x, h + 0.19 * s, z + i * 0.055], 0.027, iron);
  k.turn(
    x,
    z,
    [
      [0.055, h + 0.09 * s, black],
      [0.145, h + 0.27 * s, black],
      [0.125, h + 0.39 * s, black],
      [0.053, h + 0.49 * s, black],
      [0, h + 0.5 * s],
    ],
    7,
  );
  k.log([x + 0.08 * side, h + 0.2 * s, z], [x + 0.11 * side, h + 0.427 * s, z], 0.088, 0.058, white);
  k.log([x, h + 0.26 * s, z], [x - 0.34 * side, h + 0.14 * s, z], 0.113, 0.023, black);
  k.log([x + 0.045 * side, h + 0.38 * s, z], [x + 0.118 * side, h + 0.64 * s, z], 0.07, 0.055, black);
  k.turn(
    x + 0.12 * side,
    z,
    [
      [0.054, h + 0.58 * s, black],
      [0.078, h + 0.658 * s, black],
      [0.05, h + 0.716 * s, black],
      [0, h + 0.73 * s],
    ],
    7,
  );
  k.log([x + 0.18 * side, h + 0.646 * s, z], [x + 0.32 * side, h + 0.63 * s, z], 0.025, 0.008, bill);
}

function frame(k, p, first) {
  const r = random(first ? 341 : 975),
    pick = a => a[Math.floor(r() * a.length)];
  const wood = () => col(pick(['#948879', '#988c78', '#776c5b', '#a39a86', '#837b70', '#928674']), 0.72 + 0.48 * r());
  const w = p.width / 2;
  // Concrete abutment, steps and cable railing on the promenade.
  k.box(-w - 1, w + 1, -0.6, 2.38, -2.7, 0.16, stone, 4);
  for (let j = 0; j < 13; j++)
    k.box(-w - 0.65, w + 0.65, -0.5, 2.38 - (j + 1) * 0.174, -3.01 - 0.31 * j, -2.7 - 0.31 * j, stone, 4);
  for (const side of [-1, 1]) {
    const x = side * (w + 0.83);
    for (let j = 0; j < 4; j++) {
      const z = -2.56 + j * 0.86;
      k.bar([x, 2.36, z], [x + side * 0.11, 3.05, z], 0.104, salt, 4);
      k.bar([x + side * 0.11, 3.05, z], [x + side * 0.31, 3.44, z], 0.104, salt, 4);
    }
    for (const dy of [0.41, 0.74, 1.04])
      k.bar([x + side * dy * dy * 0.27, 2.38 + dy, -2.56], [x + side * dy * dy * 0.27, 2.38 + dy, 0.03], 0.024, iron);
  }
  // Grain direction is stored per board. Heights at each bent are shared
  // by adjacent spans, so the longitudinal beams sit on the crossheads.
  const heights = Array.from({ length: p.bays + 1 }, (_, i) => 1.96 + 0.045 * Math.sin(i * 1.2) + 0.045 * r());
  const plank = (a, b, y, z, width, thick) => {
    k.seed = r();
    const c = wood(),
      skew = (r() - 0.5) * 0.042;
    if (z < 27) {
      // Split ends and the two nail heads where the plank meets its joists.
      for (const x of [-1.58, -0.57]) {
        k.turn(
          x,
          z,
          [
            [0.016, y + thick * 0.5 + (skew * (x - a)) / (b - a) - 0.008, iron],
            [0.013, y + thick * 0.5 + (skew * (x - a)) / (b - a) + 0.005, rust],
            [0, y + thick * 0.5 + (skew * (x - a)) / (b - a) + 0.009],
          ],
          6,
        );
      }
      k.box(a + 0.03, b + 0.04, y + 0.005, y + 0.038, z - width * 0.54, z - width * 0.41, c, 2);
    }
    k.bar([a, y, z], [b, y + skew, z + 0.065 * (r() - 0.5)], width, c, 2, thick);
  };
  for (let i = 0; i <= p.bays; i++) {
    const z = i * p.span,
      y = heights[i],
      end = i >= p.head,
      b = end ? w + 2.14 : w;
    const broken = !first && !end && i > 3 && i % 7 === 4;
    for (const side of [-1, 1]) {
      const x = side * (b - 0.74);
      const low = broken && side === 1;
      const top = low ? 0.28 + r() * 0.54 : y - 0.37;
      k.seed = r();
      k.log([x + (r() - 0.5) * 0.23, -1, z], [x, top, z], 0.118, 0.095, iron, 3, 10);
      k.turn(
        x,
        z,
        [
          [0.1, top - 0.22, rust, 3],
          [0.166, top - 0.15, rust, 3],
          [0.166, top - 0.05, iron, 3],
          [0.209, top - 0.05, rust, 3],
          [0.209, top, iron, 3],
          [0, top],
        ],
        10,
      );
      if (low) continue;
      if (end) k.log([side * 1.5, -0.5, z], [side * 1.5, y - 0.35, z], 0.16, 0.14, iron, 3);
      if (i < p.bays && i % 4 === 1) k.bar([x, 0.22, z], [x, y - 0.38, z + p.span], 0.025, rust, 3);
      k.box(x - 0.105, x + 0.105, y - 0.395, y + 0.018, z - 0.21, z + 0.21, rust, 3);
      if (r() > 0.55)
        k.bar([side * (b - 0.24), y - 0.25, z], [side * (b - 0.24), y - 0.56 - r() * 0.21, z], 0.022, iron, 3);
    }
    k.seed = r();
    k.box(-b - r() * 0.18, broken ? 0.12 : b + r() * 0.24, y - 0.38, y, z - 0.176, z + 0.176, wood(), 2);
    if (!broken && (end ? r() > 0.24 : i === 4 || i % 7 === 2)) bird(k, b - 0.21, y, z, r() > 0.5 ? 1 : -1, r);
    if (i === p.bays) break;
    const h = heights[i + 1],
      at = t => y + (h - y) * t;
    const lanes = first ? [-1.58, -0.57, 0.51, 1.58] : [-2.32, -1.16, 0, 1.16, 2.32];
    if (end) lanes.push(-b + 0.5, b - 0.5);
    for (const [j, x] of lanes.entries()) {
      const missing = first
        ? (j === 3 && [0, 2, 4, 5, 11, 16, 24, 27].includes(i)) || (j === 2 && i === 3)
        : broken || (i % 7 === 3 && i >= 3 && i + 1 < p.head) || r() < 0.37;
      if (missing) continue;
      k.seed = r();
      const c = wood(),
        shift = (r() - 0.5) * 0.085;
      const beam = (t, height) => [x + shift * t, at(t) + height, z + p.span * t];
      k.bar(beam(0, 0.184), beam(1, 0.184), 0.32, c, 1, 0.37);
      if (i < 12 || end) {
        k.bar(beam(0, 0.371), beam(1, 0.371), 0.285, wood(), 1, 0.033);
        if (i < 8) {
          // Narrow weathered strips break the silhouette of the top edges.
          for (const side of [-1, 1]) {
            const a = beam(0.012, 0.361),
              b = beam(0.985, 0.367);
            a[0] += 0.143 * side;
            b[0] += 0.146 * side;
            k.bar(a, b, 0.026, c, 1, 0.043);
          }
        }
        if (r() < 0.53) {
          const u = z + 0.24;
          k.box(x - 0.17, x + 0.17, y + 0.382, y + 0.405, u - 0.055, u + 0.055, iron, 3);
          for (const d of [-0.108, 0.108])
            k.turn(
              x + d,
              u,
              [
                [0.024, y + 0.404, rust, 3],
                [0.021, y + 0.424, iron, 3],
                [0, y + 0.424],
              ],
              6,
            );
        }
      }
    }
    // A narrow strip survives on the seaward right. At the head the deck
    // flares out into the former landing, with gaps between the remaining planks.
    for (let j = 0; j < 18; j++) {
      const t = (j + 0.5) / 18,
        u = z + p.span * t;
      if (!first && !end) continue;
      if (end) {
        const hasBoard = r() > 0.49;
        if (hasBoard) plank(-b + 0.22, b - 0.22, at(t) + 0.446, u, 0.226, 0.112);
        if (j === 4 && r() < 0.82) bird(k, lanes[0], at(t) + (hasBoard ? 0.5 : 0.388), u, 1, r);
      } else if (u < 29 && !(u > 8 && u < 9.1) && !(u > 17 && u < 19.8) && r() > 0.105) {
        const wide = u < 5.2 || (u > 10.3 && u < 11.1);
        plank(-1.95 - r() * 0.19, (wide ? 0.86 : -0.26) + r() * 0.19, at(t) + 0.452, u, 0.225 + r() * 0.018, 0.114);
      }
    }
  }
  if (first) {
    for (const [x, z, h] of [
      [2.5, 2, 0.56],
      [3.8, 4.2, 0.84],
      [5.5, 6, 0.68],
      [3.3, 8.3, 0.73],
      [5.7, 11, 0.59],
      [4.4, 14, 0.63],
    ]) {
      if (x < 4) k.log([x, -0.8, z], [x, h, z], 0.22, 0.18, rust, 3, 12);
      else k.box(x - 0.19, x + 0.19, -0.8, h, z - 0.2, z + 0.2, stone, 4);
      k.turn(
        x,
        z,
        [
          [0.085, h, iron, 3],
          [0.077, h + 0.06, rust, 3],
          [0, h + 0.07],
        ],
        7,
      );
    }
    for (const z of [7, 13.4]) k.bar([-1.76, 2, z], [-1.77, 3.28, z + 0.08], 0.036, rust, 3);
  }
}

export function oldPiers(patch) {
  const mat = patch(new T.MeshLambertMaterial({ vertexColors: true }), {
    v: 'attribute vec2 aK; varying vec2 part; varying vec3 localP;',
    vm: 'part=aK;localP=position;',
    f: 'varying vec2 part; varying vec3 localP; float grainAt(vec2 q){return texture2D(uN,q/256.).r;}',
    col: `if(part.x>.5){
 vec3 pos=localP;float seed=part.y*137.;
 if(part.x<2.5){
 vec2 q=part.x<1.5?vec2(pos.z,pos.x+pos.y):vec2(pos.x,pos.z+pos.y);
 q+=seed;
 float knots=grainAt(q*vec2(1.7,7.));
 q.y+=.023*knots+.003*sin(q.x*16.);
 float fibres=grainAt(q*vec2(4.,95.));
 float chip=grainAt(q*vec2(55.,124.));
 float splinters=grainAt(q*vec2(13.,218.));
 float grit=grainAt(q*197.);
 float flake=smoothstep(.59,.73,.4*chip+.3*fibres+.3*grit);
 float lines=grainAt(q*vec2(1.1,39.));
 float wet=grainAt(q*vec2(2.,3.));
 float cracks=1.-smoothstep(.22,.34,lines*.52+fibres*.28+splinters*.2);
 vec3 base=mix(diffuseColor.rgb*.55,vec3(.37,.35,.31),smoothstep(.23,.82,.46*wet+.3*knots+.24*lines));
 base=mix(base,vec3(.59,.57,.52),flake*.85);
 base*=.06+.42*fibres+.22*lines+.55*splinters+.65*chip;
 base=mix(base,vec3(.044,.031,.021),.6*(1.-smoothstep(.28,.5,splinters*.54+chip*.46)));
 base*=1.-.81*cracks;
 diffuseColor.rgb=mix(base,vec3(.13,.084,.042),.45*smoothstep(.65,.96,knots));
 }else{
 vec2 q=vec2(pos.x+pos.z,pos.y)+seed;
 float speckle=grainAt(q*44.);
 float wear=grainAt(q*8.)*.7+.3*speckle;
 if(part.x<3.5)diffuseColor.rgb=mix(vec3(.037,.023,.02),vec3(.295,.086,.023),smoothstep(.35,.82,wear));
 diffuseColor.rgb*=(.58+.8*speckle)*(.34+.66*smoothstep(.09,.51,pos.y));
 }
 }`,
  });
  return piers.map((p, i) => {
    const k = new Kit();
    frame(k, p, i === 0);
    const mesh = k.mesh(mat);
    mesh.rotation.y = p.angle;
    mesh.position.set(p.x, 0, p.z);
    return mesh;
  });
}

// Mirror only the timbers above the water. Camera motion changes the
// projection. Ripple distortion runs in the sea shader on every frame.
export function pierMirror(renderer, meshes, lite) {
  const image = new T.WebGLRenderTarget(1, 1);
  const scene = new T.Scene(),
    prev = new T.Matrix4();
  const mat = new T.ShaderMaterial({
    vertexColors: true,
    vertexShader: `varying vec3 tint; varying float height;
 void main(){
 height=position.y;
 tint=color;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
 }`,
    fragmentShader: `varying vec3 tint; varying float height;
 void main(){if(height<0.)discard;gl_FragColor=vec4(tint*.24,1.);}`,
  });
  for (const pier of meshes) {
    const m = new T.Mesh(pier.geometry, mat);
    m.position.copy(pier.position);
    m.rotation.copy(pier.rotation);
    m.scale.y = -1;
    scene.add(m);
  }
  const uniforms = { uMirror: { value: image.texture }, uScreen: { value: new T.Vector2() }, uStrength: { value: 0 } };
  return {
    uniforms,
    render(cam) {
      const d = distanceToPier(cam.position.x, cam.position.z);
      uniforms.uStrength.value = 1 - T.MathUtils.smoothstep(Math.hypot(d, cam.position.y), 75, 270);
      if (uniforms.uStrength.value <= 0) return;
      const screen = renderer.getDrawingBufferSize(uniforms.uScreen.value);
      const scale = Math.min(1, (lite ? 640 : 1280) / Math.max(screen.x, screen.y));
      const w = Math.ceil(screen.x * scale),
        h = Math.ceil(screen.y * scale);
      const vp = new T.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
      if (w === image.width && h === image.height && prev.equals(vp)) return;
      prev.copy(vp);
      image.setSize(w, h);
      const alpha = renderer.getClearAlpha();
      renderer.setRenderTarget(image);
      renderer.setClearAlpha(0);
      renderer.render(scene, cam);
      renderer.setClearAlpha(alpha);
      renderer.setRenderTarget(null);
    },
  };
}
