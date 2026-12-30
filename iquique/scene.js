import { cityStreets } from '../portada/calles.js';
import { ways } from './calles.js';
import { localMaps, mapBlob } from '../portada/cercania.js';
import { background, staged } from '../portada/progreso.js';
import { mapSizes } from '../portada/mapas.js';
import { unpack } from '../portada/unpack.js';
import { trimLayer } from '../portada/bordes.js';
import { detailsEnabled } from '../portada/detalle.js';
import { highway } from './highway.js';
import { names } from './names.mjs';
import { city } from './city.js';
import { heritage } from './heritage.js';
import * as T from 'three';

export async function createScene(canvas, lite, progress = () => {}, { first: destination, defer = false } = {}) {
  const tasks = [];
  const first = lite ? 'stages/first-m.bin' : 'stages/first.bin';
  const split = staged && !!(await mapSizes('data/web/'))[first];
  async function load(name) {
    const response = await fetch('data/web/' + name);
    if (!response.ok) throw Error(name + ': ' + response.status);
    if (!split) return { buffer: await response.arrayBuffer() };
    const { head, r } = await unpack(await response.blob());
    return { rest: head.rest, skips: r.raw(head.count, 4), buffer: r.raw(head.length, 2).buffer };
  }
  const houses = detailsEnabled ? [] : null;
  let received = 0;
  progress(0, 'Descargando el mapa…');
  const R = new T.WebGLRenderer({ canvas, antialias: !lite, preserveDrawingBuffer: !!window.KEEP });
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(44, 1, 5, 45000);
  const resize = () => {
    R.setPixelRatio(Math.min(devicePixelRatio || 1, lite ? 1.25 : 1.75));
    R.setSize(innerWidth, innerHeight);
    camera.aspect = innerWidth / innerHeight;
  };
  resize();
  // The flight starts over the plateau. Close links on the coast can skip it.
  const eager = !staged || !defer;
  const plateauNow = eager || !destination || destination.x > 1200 || destination.d > 2000;
  const frontNow = eager || !!destination;
  const file = k => k + (lite ? '-lite' : '') + '.webp';
  const image = k => new T.TextureLoader().loadAsync('data/web/' + file(k));
  const [map, heights, coast, buildings, roads, route, markings, pampa, waterfront, rocks] = await Promise.all(
    [
      new T.TextureLoader().loadAsync('data/web/' + (lite ? 'lite' : 'ground') + '.webp'),
      fetch('data/web/height.bin').then(async r => {
        const a = new Int16Array(await r.arrayBuffer());
        if (a.length !== 1200000) throw Error('Incomplete terrain');
        return a;
      }),
      new T.TextureLoader().loadAsync('data/web/' + (lite ? 'shore' : 'coast') + '.webp'),
      load(split ? first : lite ? 'town.bin' : 'city.bin'),
      new T.TextureLoader().loadAsync('data/web/roads.png'),
      fetch('data/web/route.json').then(r => r.json()),
      fetch('data/web/markings.bin').then(async r => {
        if (!r.ok) throw Error('Missing road markings');
        return new Float32Array(await r.arrayBuffer());
      }),
      plateauNow ? image('pampa') : null,
      frontNow ? image('waterfront') : null,
      fetch('data/web/rock.json').then(r => r.json()),
    ].map(async (task, _, all) => {
      if (!task) return null;
      const result = await task;
      progress((0.7 * ++received) / all.filter(Boolean).length);
      return result;
    }),
  );
  progress(0.72, 'Preparando la ciudad…');
  function configure(texture) {
    texture.colorSpace = T.SRGBColorSpace;
    texture.anisotropy = lite ? 2 : 8;
    return texture;
  }
  const maps = localMaps(
    R,
    async k => {
      const bitmap = await createImageBitmap(await mapBlob(file(k)), {
        imageOrientation: 'flipY',
        premultiplyAlpha: 'none',
      });
      const texture = configure(new T.Texture(bitmap));
      texture.flipY = false;
      return texture;
    },
    map,
  );
  const front = maps.add(
    'waterfront',
    waterfront && configure(waterfront),
    { x0: -650, z0: -1600, w: 1440, h: 1600 },
    3000,
  );
  const plateau = maps.add('pampa', pampa && configure(pampa), { x0: 3400, z0: 0, w: 5000, h: 8000 }, 2000);
  roads.anisotropy = lite ? 2 : 8;
  roads.format = T.RedFormat;
  coast.colorSpace = T.SRGBColorSpace;
  coast.anisotropy = lite ? 2 : 8;
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = lite ? 2 : 8;
  function ground(x, z) {
    const u = Math.max(0, Math.min(998.999, (x + 9985) / 30)),
      v = Math.max(0, Math.min(1198.999, (z + 17985) / 30)),
      i = Math.floor(u),
      j = Math.floor(v),
      k = i + j * 1000;
    const row = t => T.MathUtils.lerp(heights[t], heights[t + 1], u - i);
    return T.MathUtils.lerp(row(k), row(k + 1000), v - j) * 0.1;
  }
  const terrain = new T.PlaneGeometry(29970, 35970, lite ? 333 : 999, lite ? 400 : 1199);
  terrain.rotateX(-Math.PI / 2).translate(5000, 0, 0);
  const pos = terrain.attributes.position;
  for (let i = 0; i < pos.count; i++) pos.setY(i, ground(pos.getX(i), pos.getZ(i)));
  terrain.computeVertexNormals();
  const soil = new T.MeshLambertMaterial({ map });
  soil.onBeforeCompile = s => {
    s.uniforms.waterfront = front.map;
    s.uniforms.uFront = front.blend;
    s.uniforms.pampa = plateau.map;
    s.uniforms.uPlateau = plateau.blend;
    s.uniforms.roads = { value: roads };
    s.uniforms.coast = { value: coast };
    s.fragmentShader =
      'uniform float uFront,uPlateau;uniform sampler2D coast,roads,pampa,waterfront;\n' +
      s.fragmentShader.replace(
        '#include <map_fragment>',
        `
    vec2 cityUV=(vMapUv*vec2(29970.,35970.)-vec2(8085.,12885.))/vec2(4700.,9800.);
    vec2 edge=smoothstep(vec2(0.),vec2(.045),min(cityUV,1.-cityUV));
    diffuseColor*=mix(texture2D(map,vMapUv),texture2D(coast,cityUV),edge.x*edge.y);
    vec2 plateau=(vMapUv*vec2(29970.,35970.)-vec2(13385.,9985.))/vec2(5000.,8000.);
    vec2 blend=smoothstep(vec2(0.),vec2(.05),min(plateau,1.-plateau));
    diffuseColor=mix(diffuseColor,texture2D(pampa,plateau),uPlateau*blend.x*blend.y);
    // Signed distance, not alpha: linear filtering reconstructs the subpixel edge.
    vec2 metres=vMapUv*vec2(29970.,35970.)-vec2(9985.,17985.);
    vec2 frontUV=(metres+vec2(650.,0.))/vec2(1440.,1600.);
    vec4 front=texture2D(waterfront,frontUV);
    vec2 ends=smoothstep(vec2(0.),vec2(.012),min(frontUV,1.-frontUV));
    diffuseColor.rgb=mix(diffuseColor.rgb,front.rgb,uFront*front.a*ends.x*ends.y);
    vec2 roadUV=(metres+vec2(1800.,10200.))/vec2(10800.,15600.);
    float px=max(length(dFdx(metres)),length(dFdy(metres)));
    float dist=texture2D(roads,roadUV).r*31.875-6.;
    vec2 margin=smoothstep(vec2(0.),vec2(.009),min(roadUV,1.-roadUV));
    float aa=clamp(px*.42,.09,2.5);
    float pavement=1.-smoothstep(1.85-aa,1.85+aa,dist);
    float asphalt=1.-smoothstep(-aa,aa,dist);
    float curb=1.-smoothstep(.08,.18+aa,abs(dist-.16));
    vec3 sidewalk=mix(vec3(.39,.365,.335),vec3(.59,.565,.53),curb);
    vec3 tar=mix(vec3(.122,.128,.136),vec3(.088,.093,.103),smoothstep(-.65,0.,dist));
    diffuseColor.rgb=mix(diffuseColor.rgb,mix(sidewalk,tar,asphalt),pavement*margin.x*margin.y);`,
      );
  };
  const land = new T.Mesh(terrain, soil);
  land.receiveShadow = true;
  scene.add(land, highway(route, terrain, markings));
  const sun = new T.DirectionalLight(0xfff1da, 2.6);

  scene.add(sun, new T.HemisphereLight(0xfffaff, 0xffdfcc, 1.68));
  scene.background = new T.Color(0xcbe1ed);
  scene.fog = new T.Fog(0xcbe1ed, 3900, 15600);
  const ocean = new T.Mesh(new T.PlaneGeometry(80000, 80000), new T.MeshBasicMaterial({ color: 0x10486a }));
  ocean.rotateX(-Math.PI / 2);
  ocean.position.y = -2;
  scene.add(ocean);
  function district({ buffer, skips }, trim) {
    const mesh = city(buffer, ground, lite, trim, skips);
    mesh.castShadow = mesh.receiveShadow = true;
    return mesh;
  }
  const buildingsMesh = district(buildings, houses);
  for (const [name, x, z] of buildings.rest ?? [])
    tasks.push({
      name,
      x,
      z,
      async prepare() {
        const mesh = district(await load(name));
        return [
          {
            apply() {
              scene.add(mesh);
              sun.shadow.needsUpdate = true;
            },
          },
        ];
      },
    });
  const detail = trimLayer(scene, camera, houses, lite, new URL('./detail.worker.js', import.meta.url));

  scene.add(buildingsMesh, heritage(ground, lite, rocks));
  R.shadowMap.enabled = true;
  R.shadowMap.type = T.PCFShadowMap;
  sun.castShadow = true;
  sun.position.set(390, 620, -3140);
  sun.target.position.set(-300, 0, -2610);
  scene.add(sun.target);
  sun.shadow.mapSize.setScalar(lite ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -460, right: 460, top: 460, bottom: -460, near: 50, far: 1650 });
  sun.shadow.normalBias = 0.3;
  sun.shadow.bias = -0.00018;
  sun.shadow.autoUpdate = false;
  sun.shadow.needsUpdate = true;
  // Reuse the shadow map while moving within one area.
  let focus = '';
  function shadowZone(x, z) {
    if (Math.hypot(x - 1511, z + 156) < 330) return 'villanueva';
    if (Math.hypot(x + 270, z + 1350) < 445) return 'gavina';
    if (Math.hypot(x - 540, z + 352) < 390) return 'cavancha';
    if (Math.hypot(x - 1080, z + 3330) < 420) return 'mall';
    if (x > 4000) return z > 5500 ? 'hospital' : x > 5310 ? 'field' : 'plaza';
    if (Math.hypot(x - 1644, z - 709) < 450) return 'stadium';
    if (z < -3100 && x < -650) return 'port';
    return z > -1300 ? 'beach' : z > -2210 ? 'street' : 'square';
  }
  function shot(eye, target, f) {
    const [x, , z] = target;
    maps.approach(x, z);
    maps.approach(eye[0], eye[2]);
    const zone = shadowZone(x, z);
    if (zone !== focus) {
      focus = zone;
      const [u, w] = {
        gavina: [-267, -1330],
        cavancha: [520, -352],
        villanueva: [1511, -156],
        mall: [1080, -3330],
        plaza: [4860, 3500],
        field: [5566, 3990],
        hospital: [5444, 6535],
        stadium: [1644, 709],
        port: [-1050, -3490],
        beach: [0, -235],
        street: [-350, -1910],
        square: [-300, -2610],
      }[zone];
      const altitude = zone === 'stadium' || u > 4000 ? ground(u, w) : 0;
      sun.position.set(u + 690, altitude + 620, w - 530);
      sun.target.position.set(u, altitude, w);
      sun.shadow.needsUpdate = true;
    }
    camera.fov = f;
    const d = Math.hypot(...eye.map((x, i) => x - target[i]));
    scene.fog.near = Math.min(3900, d * 0.68);
    scene.fog.far = Math.min(15600, 3600 + d * 2.65);
    camera.updateProjectionMatrix();
    camera.position.set(...eye);
    camera.lookAt(...target);
    camera.updateMatrixWorld();
    detail?.update();
    R.render(scene, camera);
  }
  function labels(places, go) {
    const visible = point => {
      const ray = point.clone().sub(camera.position);
      for (let i = 1; i < 60; i++) {
        const t = camera.position.clone().addScaledVector(ray, i / 60);
        if (ground(t.x, t.z) > t.y) return false;
      }
      return true;
    };
    const streets = cityStreets({ T, cam: camera, ground, seen: (x, y, z) => visible(new T.Vector3(x, y, z)) }, ways);
    const measure = document.createElement('canvas').getContext('2d');
    const items = [...places, ...names].map(p => {
      const el = document.createElement('span');
      el.className = p.id ? 'go' : 'mark';
      el.textContent = p.name;
      if (p.id) el.onclick = () => go(p);
      document.getElementById('labels').append(el);
      measure.font = getComputedStyle(el).font;
      const half = Math.ceil(measure.measureText(p.name).width / 2) + 11;
      el.hidden = true;
      return {
        el,
        p,
        half,
        point: new T.Vector3(p.x, ground(p.x, p.z) + (p.lift ?? (p.near ? p.h * 2 + 5 : 65)), p.z),
      };
    });
    return (now, chosen, moving) => {
      const seen = [];
      const reserved = moving
        ? []
        : ['mini', 'card', 'pad']
            .map(id => document.getElementById(id))
            .filter(el => el && !el.hidden)
            .map(el => el.getBoundingClientRect());
      const under = (x, y, w) =>
        reserved.some(r => x + w / 2 > r.left - 4 && x - w / 2 < r.right + 4 && y + 18 > r.top && y - 26 < r.bottom);
      for (const { el, p, point, half } of items) {
        const v = point.clone().project(camera),
          x = ((1 + v.x) * innerWidth) / 2,
          y = ((1 - v.y) * innerHeight) / 2;
        el.hidden = true;
        if (
          moving ||
          chosen === p ||
          point.distanceTo(camera.position) > (p.near ?? (now.d < 300 ? 800 : Infinity)) ||
          v.z > 1 ||
          v.z < 0 ||
          x < half + 8 ||
          x > innerWidth - half - 8 ||
          y < 100 ||
          y > innerHeight - 80 ||
          under(x, y, half * 2) ||
          seen.some(([a, b, w]) => Math.abs(x - a) < half + w / 2 + 8 && Math.abs(y - b) < 40)
        )
          continue;
        if (!visible(point)) continue;
        seen.push([x, y, half * 2]);
        el.hidden = false;
        el.style.transform = 'translate(' + x + 'px,' + y + 'px) translate(-50%,-100%)';
      }
      streets(seen, (x, y, w) => y < 100 || y > innerHeight - 80 || under(x, y, w), now.d, moving);
    };
  }
  progress(0.95, 'Preparando la primera vista…');
  return { maps, background: background(tasks, lite, camera, R), detail, R, resize, ground, shot, labels };
}
