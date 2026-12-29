import { background, staged } from '../portada/progreso.js';
import { trimLayer } from '../portada/bordes.js';
import { detailsEnabled } from '../portada/detalle.js';
import * as T from 'three';
import { sunShadow } from '../portada/sombra.js';
import { landmarks } from './plaza.js';
import { vessels } from './navios.js';
import { sports } from './deportes.js';
import { centre } from './centro.js';
import { architectureMaterial, waterfront as buildWaterfront } from './costanera.js';
import { blocks } from './edificios.js';
import { districts } from './entorno.js';
import { oldPiers, pierMirror, distanceToPier } from './muelles.js';
import { port } from './puerto.js';
import { random } from '../portada/color.js';
const web = 'data/web/',
  base = '../estrecho-magallanes/data/web/';
async function binary(name) {
  const r = await fetch(web + name + '.bin');
  if (!r.ok) throw Error(name);
  const b = await r.blob();
  return new Response(b.stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
}
export async function createScene(canvas, lite, progress = () => {}, { deferDistricts = false } = {}) {
  const houses = detailsEnabled ? [] : null;
  let received = 0;
  progress(0, 'Descargando el mapa…');
  const R = new T.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: !!globalThis.KEEP }),
    S = new T.Scene(),
    cam = new T.PerspectiveCamera(40, 1, 1, 95000);
  R.toneMapping = T.ACESFilmicToneMapping;
  R.toneMappingExposure = 0.93;
  const resize = () => {
    R.setPixelRatio(Math.min(lite ? 1.25 : 1.6, devicePixelRatio));
    R.setSize(innerWidth, innerHeight, false);
    cam.aspect = innerWidth / innerHeight;
  };
  resize();
  const loader = new T.TextureLoader(),
    tex = async url => {
      const m = await loader.loadAsync(url);
      m.colorSpace = T.SRGBColorSpace;
      m.flipY = false;
      m.anisotropy = lite ? 4 : 12;
      return m;
    };
  const suffix = lite ? '-m' : '';
  // The citywide road map covers all three detail tiles. If a tile is
  // unavailable, leave its parent map in place at its own coordinates.
  const optional = async (promise, fallback = null) => {
    try {
      return await promise;
    } catch (error) {
      console.warn('Punta Arenas: detalle no disponible', error);
      return fallback;
    }
  };
  // The opening camera is offshore, outside the visibility range of the street props.
  const surroundings = () => binary('entorno').then(buffer => JSON.parse(new TextDecoder().decode(buffer)));
  const [h, far, buildings, props, photo, region, streets, area, core, waterfront] = await Promise.all(
    [
      binary('arenas'),
      binary('mid'),
      binary('edificios'),
      staged && deferDistricts ? null : optional(surroundings(), []),
      tex(base + 'arenas' + suffix + '.avif'),
      tex(base + 'mid-m.avif'),
      tex(web + 'calles' + suffix + '.webp'),
      staged ? null : optional(tex(web + 'barrio' + suffix + '.webp')),
      staged ? null : optional(tex(web + 'plaza' + suffix + '.webp')),
      staged ? null : optional(tex(web + 'costa' + suffix + '.webp')),
    ].map(async (task, _, all) => {
      if (!task) return null;
      const result = await task;
      progress((0.7 * ++received) / all.filter(Boolean).length);
      return result;
    }),
  );
  progress(0.72, 'Preparando la ciudad…');
  const heights = new Int16Array(h),
    horizon = new Int16Array(far);
  // Remove low shore returns from the DEM over the water under both decks.
  for (let i = 0; i < heights.length; i++) {
    if (
      heights[i] > 0 &&
      heights[i] <= 10 &&
      distanceToPier(33500 + (i % 651) * 20, -33500 + Math.floor(i / 651) * 20) < 36
    )
      heights[i] = 0;
  }
  function ground(x, z) {
    if (z < -33500 || x < 33500) {
      const u = (x + 20000) / 400,
        v = (z + 86000) / 400;
      const i = Math.floor(u),
        j = Math.floor(v),
        k = i + 301 * j;
      return (
        ((horizon[k] * (1 - u + i) + horizon[k + 1] * (u - i)) * (1 - v + j) +
          (horizon[k + 301] * (1 - u + i) + horizon[k + 302] * (u - i)) * (v - j)) *
        0.1
      );
    }
    const u = Math.max(0, Math.min(649.999, (x - 33500) / 20)),
      v = Math.max(0, Math.min(649.999, (z + 33500) / 20)),
      i = Math.floor(u),
      j = Math.floor(v),
      k = i + j * 651;
    return (
      ((heights[k] * (1 - u + i) + heights[k + 1] * (u - i)) * (1 - v + j) +
        (heights[k + 651] * (1 - u + i) + heights[k + 652] * (u - i)) * (v - j)) *
      0.1
    );
  }
  const haze = new T.Color(0xbacbd6),
    marineHaze = new T.Color(0x92a8b9);
  S.fog = new T.FogExp2(haze, 0.000047);
  const sun = new T.DirectionalLight(0xffe0b8, 3.65),
    hemi = new T.HemisphereLight(0xe2eeff, 0xa19581, 1.62);
  S.add(sun, sun.target, hemi);
  const size = lite ? 2048 : 4096;
  sunShadow(R, sun, size);
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = 26000;
  const rand = random(1984);
  const noise = new T.DataTexture(
    Uint8Array.from({ length: 256 * 256 }, () => rand() * 255),
    256,
    256,
    T.RedFormat,
  );
  noise.wrapS = noise.wrapT = T.RepeatWrapping;
  noise.magFilter = T.LinearFilter;
  noise.minFilter = T.LinearMipMapLinearFilter;
  noise.generateMipmaps = true;
  noise.needsUpdate = true;
  const uniforms = {
    uN: { value: noise },
    uPhoto: { value: photo },
    uRegion: { value: region },
    uRoad: { value: streets },
    uArea: { value: area ?? streets },
    uCore: { value: core ?? streets },
    uCoast: { value: waterfront ?? streets },
    uInsets: { value: new T.Vector3(+!!area, +!!core, +!!waterfront) },
    clock: { value: 0 },
  };
  // The citywide road image stays visible until each local inset is ready.
  const tasks = [];
  if (staged)
    for (const [key, slot, axis, x, z] of [
      ['barrio', 'uArea', 'x', 39600, -26400],
      ['plaza', 'uCore', 'y', 39600, -26200],
      ['costa', 'uCoast', 'z', 40100, -26000],
    ]) {
      const name = web + key + suffix + '.webp';
      tasks.push({
        name,
        x,
        z,
        async prepare() {
          const image = await tex(name);
          return [
            {
              texture: true,
              apply() {
                uniforms[slot].value = image;
                uniforms.uInsets.value[axis] = 1;
              },
            },
          ];
        },
      });
    }
  const patch = (m, { col = '', em = '', f = '', v = '', vm = '' } = {}) => {
    m.customProgramCacheKey = () => [v, vm, f, col, em].join('|');
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, uniforms);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;' + v).replace(
        '#include <project_vertex>',
        `
 vec4 wp=vec4(transformed,1.);
 #ifdef USE_INSTANCING
 wp=instanceMatrix*wp;
 #endif
 vW=(modelMatrix*wp).xyz;
 ${vm}
 #include <project_vertex>`,
      );
      s.fragmentShader = s.fragmentShader
        .replace(
          '#include <common>',
          '#include <common>\nvarying vec3 vW;uniform sampler2D uN;uniform float clock;' + f,
        )
        .replace('#include <color_fragment>', '#include <color_fragment>\n' + col)
        .replace('#include <opaque_fragment>', em + '\n#include <opaque_fragment>');
    };
    return m;
  };
  const historic = oldPiers(patch),
    mirror = pierMirror(R, historic, lite);
  Object.assign(uniforms, mirror.uniforms);
  const surface = patch(new T.MeshLambertMaterial(), {
    f: `uniform vec3 uInsets;uniform sampler2D uPhoto,uRegion,uRoad,uArea,uCore,uCoast,uMirror; uniform vec2 uScreen; uniform float uStrength;
 float edge(vec2 p){vec2 q=min(p,1.-p);return smoothstep(0.,.03,min(q.x,q.y));}
 float noiseAt(vec2 p){return texture2D(uN,p).r-.5;}`,
    col: `vec2 p=vW.xz,a=(p-vec2(22000.,-46000.))/vec2(30000.,36000.);
 vec4 land=mix(texture2D(uRegion,(p-vec2(-232000.,-136000.))/vec2(456000.,288000.)),texture2D(uPhoto,a),edge(a));
 vec2 b=(p-vec2(35500.,-33000.))/vec2(8000.,12000.),c=(p-vec2(38100.,-27900.))/3000.,d=(p-vec2(39200.,-26600.))/800.;
 vec4 road=texture2D(uRoad,b);
 if(uInsets.x>.5)road=mix(road,texture2D(uArea,c),edge(c));
 if(uInsets.y>.5)road=mix(road,texture2D(uCore,d),edge(d));
 vec2 shore=(p-vec2(39600.,-26500.))/1000.;
 if(uInsets.z>.5)road=mix(road,texture2D(uCoast,shore),edge(shore));
 float sea=mix(1.-smoothstep(.73,.9,land.a),step(road.r+.04,road.b)*road.a,edge(b));
 float grain=noiseAt(p/39.)*.15+noiseAt(p/270.)*.18+noiseAt(p/6.)*.11;
 vec3 soil=mix(land.rgb*1.3,vec3(.165,.147,.12),edge(c)*.67);
 vec3 paint=road.rgb;
 float grass=step(.027,paint.g-paint.r);
 paint*=1.+grass*(.4*noiseAt(p/190.)+.35*noiseAt(p/78.));
 vec2 paving=abs(fract(mat2(.842,-.54,.54,.842)*p/.86)-.5);
 paint*=1.-.19*step(.29,paint.r)*smoothstep(.467,.496,max(paving.x,paving.y))*(1.-smoothstep(30.,175.,length(vW-cameraPosition)));
 diffuseColor.rgb=mix(soil,paint,road.a*edge(b))*(1.+grain);`,
    em: `if(sea>.01){
 vec3 viewDir=normalize(cameraPosition-vW);
 vec2 sw=vec2(noiseAt(p/1250.+clock*.001),noiseAt(p.yx/330.+clock*.002));
 float ripple=noiseAt(p*vec2(.003,.017)+clock*.004)+.42*noiseAt(p*vec2(.014,.05)-clock*.005);
 float reflection=pow(1.-max(dot(normalize(vec3(sw.x*.13,1.,sw.y*.08+ripple*.11)),viewDir),0.),3.);
 vec3 water=mix(vec3(.013,.057,.086),vec3(.07,.21,.24),.22+.22*noiseAt(p/22000.)+.18*ripple);
 float light=smoothstep(.0,.014,reflectedLight.directDiffuse.b);
 outgoingLight=mix(outgoingLight,mix(water,vec3(.45,.59,.72),reflection*.84)*(.59+.41*light),sea);
 if(uStrength>0.){
 vec2 uv=gl_FragCoord.xy/uScreen;
 vec2 wave=vec2(noiseAt(p*vec2(.03,.092)+clock*.019),noiseAt(p*vec2(.022,.164)-clock*.028));
 float crests=noiseAt(p*vec2(.006,.038)+wave*.0017-clock*.003);
 float sheen=pow(max(0.,1.-viewDir.y),5.);
 outgoingLight=mix(outgoingLight,vec3(.048,.09,.137)+vec3(.33,.36,.39)*reflection+
 vec3(.13,.146,.173)*(crests+.58*wave.y+.44*ripple)*(.8+sheen),.55*uStrength);
 float near=1.-smoothstep(26.,170.,length(cameraPosition-vW));
 vec4 reflected=texture2D(uMirror,uv+(wave*.009+sw*.008)*vec2(.8,1.4)*near);
 float strength=uStrength*near;
 outgoingLight=mix(outgoingLight,vec3(.076,.127,.16)+vec3(.31,.35,.4)*reflection,.25*strength);
 outgoingLight=mix(outgoingLight,reflected.rgb+vec3(.01,.019,.022),.94*strength*reflected.a);
 }
 }`,
  });
  // Split the terrain into frustum-culled tiles. Stitch the outer grid to
  // matching samples on the city perimeter, keeping one continuous surface.
  const city = { west: 33500, east: 46500, north: -33500, south: -20500 };
  const coarse = 400;
  function border(t, lo, hi, sample) {
    const first = Math.round(lo / coarse),
      last = Math.round(hi / coarse);
    const i = Math.min(last - 1, Math.max(first, Math.floor(t / coarse)));
    const a = i === first ? lo : i * coarse,
      b = i + 1 === last ? hi : (i + 1) * coarse;
    return sample(a) + ((sample(b) - sample(a)) * (t - a)) / (b - a);
  }
  function grid(data, n, x, z, step, tile) {
    const { west, east, north, south } = city;
    const l0 = Math.round((west - x) / step),
      l1 = Math.round((east - x) / step);
    const t0 = Math.round((north - z) / step),
      t1 = Math.round((south - z) / step);
    const local = step === 20;
    for (let v = 0; v < n - 1; v += tile)
      for (let u = 0; u < n - 1; u += tile) {
        const indices = [],
          positions = [];
        for (let j = v; j <= v + tile; j++)
          for (let i = u; i <= u + tile; i++) {
            const xx = i === l0 ? west : i === l1 ? east : x + i * step,
              zz = j === t0 ? north : j === t1 ? south : z + j * step;
            let y = data[j * n + i] / 10;
            if (!local && Math.min(xx - west, east - xx, zz - north, south - zz) === 0) y = ground(xx, zz);
            if (local && (i === 0 || i === n - 1)) y = border(zz, north, south, q => ground(xx, q));
            if (local && (j === 0 || j === n - 1)) y = border(xx, west, east, q => ground(q, zz));
            const k = positions.length / 3,
              l = k + tile + 1;
            positions.push(xx, y, zz);
            if (i === u + tile || j === v + tile || (!local && i >= l0 && i < l1 && j >= t0 && j < t1)) continue;
            indices.push(k, l, k + 1, k + 1, l, l + 1);
          }
        const geo = new T.BufferGeometry();
        geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
        geo.setIndex(indices);
        geo.computeVertexNormals();
        geo.computeBoundingSphere();
        const m = new T.Mesh(geo, surface);
        m.receiveShadow = local;
        S.add(m);
      }
  }
  grid(horizon, 301, -20000, -86000, coarse, 50);
  grid(heights, 651, 33500, -33500, 20, 65);
  const sky = new T.Mesh(
    new T.SphereGeometry(85000, 48, 32),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms,
      vertexShader: `varying vec3 ray;void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec3 ray; uniform sampler2D uN; uniform float uStrength;
 void main(){vec3 d=normalize(ray);float h=max(0.,d.y);vec2 p=d.xz/(h+.035);
 float cloud=texture2D(uN,p*.008).r*.6+texture2D(uN,p*.026).r*.28+texture2D(uN,p*.072).r*.12;
 vec3 c=mix(vec3(.5,.6,.67),vec3(.072,.24,.49),1.-exp(-h*4.));
 c+=vec3(.34,.205,.088)*exp(-h*11.)*uStrength;
 gl_FragColor=vec4(mix(c,vec3(1.,.95,.88),smoothstep(.49,.78,cloud)*smoothstep(.025,.23,h)*.76),1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`,
    }),
  );
  sky.frustumCulled = false;
  sky.renderOrder = -1;
  S.add(sky);
  const ctx = { S, ground, patch, lite };
  const { update, roof } = blocks(ctx, new DataView(buildings), houses);
  let details = props ? districts(ctx, props) : null;
  if (!props)
    tasks.push({
      name: 'entorno.bin',
      priority: 0,
      async prepare() {
        const list = await surroundings();
        return [
          {
            apply() {
              details = districts(ctx, list);
            },
          },
        ];
      },
    });
  const architecture = architectureMaterial(patch);
  S.add(
    ...landmarks(ground, patch),
    ...port(patch),
    ...vessels(ctx),
    ...historic,
    ...buildWaterfront(ctx, architecture),
    ...centre(ctx, architecture),
    ...sports(ctx),
  );
  const detail = trimLayer(S, cam, houses, lite, new URL('./detail.worker.js', import.meta.url));
  let previous;
  function shot(p, t, fov, ms) {
    cam.position.set(...p);
    cam.lookAt(...t);
    cam.fov = fov;
    cam.near = Math.max(0.55, Math.min(35, (p[1] - ground(p[0], p[2])) * 0.07));
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
    sky.position.copy(cam.position);
    uniforms.clock.value = ms * 0.001;
    const dist = cam.position.distanceTo(new T.Vector3(...t)),
      r = 2 ** Math.ceil(Math.log2(Math.max(84, dist * 0.9)));
    const rebuild = update(cam.position) | details?.(cam.position);
    if (!previous || previous[0] !== r || Math.hypot(previous[1] - t[0], previous[2] - t[2]) > r * 0.24 || rebuild) {
      previous = [r, t[0], t[2]];
      Object.assign(sun.shadow.camera, { left: -r, right: r, top: r, bottom: -r });
      sun.shadow.camera.updateProjectionMatrix();
      sun.shadow.normalBias = (r * 1.7) / size;
      sun.shadow.bias = -0.000003 - r / size / 14000;
      sun.target.position.set(...t);
      sun.position.copy(sun.target.position).add(new T.Vector3(8900, 6800, -4500));
      R.shadowMap.needsUpdate = true;
    }
    detail?.update();
    mirror.render(cam);
    const strength = mirror.uniforms.uStrength.value;
    S.fog.density = 0.000047 - 0.000025 * strength;
    S.fog.color.lerpColors(haze, marineHaze, strength);
    R.render(S, cam);
  }
  progress(0.95, 'Preparando la primera vista…');
  return { background: background(tasks, lite, cam, R), detail, S, R, ground, roof, cam, resize, shot, T };
}
