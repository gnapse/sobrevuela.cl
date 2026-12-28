// The paint on the streets. Squares of 1 km are downloaded when the camera comes near, and drawn from above into two pictures
// that follow it: one sharp and small, one four times wider. The ground takes the paint from them, so nothing has to be laid over the slopes.
import * as T from 'three';
import { unpackRaw } from '../portada/unpackraw.js';
const D = 'data/web/',
  KEEP = 40; // squares in memory
export const createLanes = async (R, { lite }) => {
  const q = await fetch(D + 'lanes.json').catch(() => null);
  if (!q?.ok) return null;
  const { x: X0, z: Z0, size, tiles } = await q.json(),
    all = new Map(tiles.map(([i, j]) => [i + '_' + j, { i, j }])),
    N = lite ? 2048 : 4096,
    levels = [1, 4].map(k => {
      const t = new T.WebGLRenderTarget(N, N, {
        format: T.RedFormat,
        depthBuffer: false,
        generateMipmaps: true,
        minFilter: T.LinearMipmapLinearFilter,
      });
      t.texture.anisotropy = Math.min(16, R.capabilities.getMaxAnisotropy());
      return { k, t, at: new T.Vector3(1e9, 1e9, 1) }; // at: centre x, z, and width in metres
    }),
    U = {
      uPaint: { value: levels[0].t.texture },
      uPaint4: { value: levels[1].t.texture },
      uAt: { value: levels[0].at },
      uAt4: { value: levels[1].at },
    };
  const S = new T.Scene(),
    cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 2),
    view = { value: new T.Vector3() },
    texel = { value: 1 };
  S.matrixWorldAutoUpdate = false;
  const mat = new T.ShaderMaterial({
    uniforms: { view, texel, corner: { value: new T.Vector2() } },
    depthTest: false,
    depthWrite: false,
    side: T.DoubleSide,
    blending: T.CustomBlending,
    blendEquation: T.MaxEquation,
    vertexShader: `attribute vec4 ends;attribute vec3 kind;uniform vec3 view;uniform vec2 corner;uniform float texel;varying vec2 p;varying vec2 h;varying vec2 k;
 void main(){vec4 e=ends/25.+corner.xyxy;vec2 d=e.zw-e.xy;float l=max(length(d),.01);d/=l;vec2 n=vec2(-d.y,d.x);
 h=vec2(l,kind.x/50.)*.5;k=vec2(kind.y,kind.z/30.);p=position.xy*(h+texel);vec2 w=(e.xy+e.zw)*.5+d*p.x+n*p.y;gl_Position=vec4((w-view.xy)/view.z*2.,0.,1.);}`,
    // The share of each point that the paint covers
    fragmentShader: `uniform float texel;varying vec2 p;varying vec2 h;varying vec2 k;
 float in1(float x,float a){return clamp((min(x+texel*.5,a)-max(x-texel*.5,-a))/texel,0.,1.);}
 float bars(float x,float per,float on,float r){float m=mod(x,per)-on*.5;m-=per*step(per*.5,m);return mix(in1(m,on*.5),on/per,smoothstep(.4,.8,texel/per));}
 void main(){float c=in1(p.x,h.x)*in1(p.y,h.y),s=p.x+h.x;if(k.x>1.5)c*=bars(s,1.,.5,0.);else if(k.x>.5)c*=bars(s+k.y,8.,3.,0.);gl_FragColor=vec4(c,0.,0.,1.);}`,
  });
  let used = 0,
    fresh = false;
  const load = async t => {
    t.state = 1;
    try {
      const r = await fetch(`${D}lanes/${t.i}_${t.j}.bin`);
      if (!r.ok) throw Error(r.status);
      const b = await unpackRaw(await r.blob()),
        n = new DataView(b.buffer, b.byteOffset).getUint32(0, true),
        e = new Uint16Array(n * 4),
        k = new Uint8Array(n * 3);
      for (let c = 0, o = 4; c < 4; c++) for (let i = 0; i < n; i++, o += 2) e[i * 4 + c] = b[o] | (b[o + 1] << 8);
      for (let c = 0, o = 4 + n * 8; c < 3; c++) for (let i = 0; i < n; i++, o++) k[i * 3 + c] = b[o];
      const g = new T.InstancedBufferGeometry(),
        quad = new T.PlaneGeometry(2, 2); // not shared: dropping a square frees its buffers
      g.index = quad.index;
      g.setAttribute('position', quad.attributes.position);
      g.setAttribute('ends', new T.InstancedBufferAttribute(e, 4));
      g.setAttribute('kind', new T.InstancedBufferAttribute(k, 3));
      g.instanceCount = n;
      t.mesh = new T.Mesh(g, mat);
      t.mesh.frustumCulled = false;
      t.mesh.onBeforeRender = () => {
        mat.uniforms.corner.value.set(X0 + t.i * size - 500, Z0 + t.j * size - 500);
        mat.uniformsNeedUpdate = true;
      };
      S.add(t.mesh);
      t.state = 2;
      fresh = true;
    } catch {
      t.state = 0;
      t.wait = performance.now() + 5000;
    }
  };
  const need = (x, z, r) => {
    const f = (v, o) => Math.floor((v - o) / size);
    for (let i = f(x - r, X0); i <= f(x + r, X0); i++)
      for (let j = f(z - r, Z0); j <= f(z + r, Z0); j++) {
        const t = all.get(i + '_' + j);
        if (!t) continue;
        t.used = used;
        if (!t.state && !(t.wait > performance.now())) load(t);
      }
  };
  const drop = () => {
    const l = [...all.values()].filter(t => t.state === 2);
    if (l.length <= KEEP) return;
    l.sort((a, b) => a.used - b.used);
    for (const t of l.slice(0, l.length - KEEP)) {
      if (t.used === used) break;
      S.remove(t.mesh);
      t.mesh.geometry.dispose();
      t.mesh = null;
      t.state = 0;
    }
  };
  // p: camera, t: the point it looks at
  const update = (p, t, high) => {
    // From high up no paint shows. The pictures keep what they had
    if (high > 1600) {
      fresh = false;
      return;
    }
    used++;
    const d = Math.hypot(t[0] - p[0], t[2] - p[2], high),
      w = 400 * 2 ** Math.min(1, Math.max(0, Math.ceil(Math.log2(d / 330))));
    const want = levels.map(l => {
      // The middle lies between the camera and what it looks at, but near enough to the camera to cover what is close
      const W = w * l.k,
        far = Math.hypot(t[0] - p[0], t[2] - p[2]) || 1,
        k = Math.min(1, (W * 0.42) / far),
        x = p[0] + (t[0] - p[0]) * k,
        z = p[2] + (t[2] - p[2]) * k;
      need(x, z, W / 2);
      return { l, W, x, z };
    });
    for (const { l, W, x, z } of want) {
      if (!fresh && l.at.z === W && Math.hypot(l.at.x - x, l.at.y - z) < W * 0.06) continue;
      const s = W / N;
      l.at.set(Math.round(x / s) * s, Math.round(z / s) * s, W);
      view.value.copy(l.at);
      texel.value = s;
      const old = R.getRenderTarget(),
        c = R.getClearColor(new T.Color()),
        a = R.getClearAlpha(),
        auto = R.shadowMap.needsUpdate;
      R.shadowMap.needsUpdate = false;
      R.setRenderTarget(l.t);
      R.setClearColor(0, 1);
      R.clear();
      R.render(S, cam);
      R.setRenderTarget(old);
      R.setClearColor(c, a);
      R.shadowMap.needsUpdate = auto;
    }
    fresh = false;
    drop();
  };
  return { U, update, fresh: () => fresh }; // fresh: a square has arrived and is not drawn yet
};
