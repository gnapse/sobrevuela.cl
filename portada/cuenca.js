import * as T from 'three';
import { LineSegmentsGeometry } from '../node_modules/three/examples/jsm/lines/LineSegmentsGeometry.js';
import { LineSegments2 } from '../node_modules/three/examples/jsm/lines/LineSegments2.js';
import { Line2 } from '../node_modules/three/examples/jsm/lines/Line2.js';
import { LineGeometry } from '../node_modules/three/examples/jsm/lines/LineGeometry.js';
import { LineMaterial } from '../node_modules/three/examples/jsm/lines/LineMaterial.js';

export async function terrain(canvas, lite, town) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: !lite, preserveDrawingBuffer: !!window.KEEP }),
    scene = new T.Scene(),
    cam = new T.PerspectiveCamera(50, 1, 8, 65000),
    water = new T.Group(),
    step = lite ? 80 : 40,
    n = 8000 / step,
    stride = 11 * n + 1,
    suffix = lite ? '-lite' : '',
    loader = new T.TextureLoader();
  const file = async name => {
    const r = await fetch('data/web/' + name);
    if (!r.ok) throw Error(name);
    return r;
  };
  const [info, data] = await Promise.all([
    file('valle.json').then(r => r.json()),
    file('height' + suffix + '.bin').then(r => r.arrayBuffer()),
  ]);
  const { bounds, lines } = info;
  const heights = new Uint16Array(data);
  if (heights.length !== stride * (7 * n + 1)) throw Error('Incomplete terrain');
  const [left, top] = bounds;
  const patch = info.detail;
  const local = patch && new Uint16Array(await file('shore.bin').then(r => r.arrayBuffer()));
  function ground(x, z) {
    if (patch) {
      const [x0, z0, w, d] = patch;
      const edge = Math.min(x - x0, z - z0, x0 + w - x, z0 + d - z);
      if (edge > 0) {
        const u = (x - x0) / 5,
          v = (z - z0) / 5,
          i = Math.floor(u),
          j = Math.floor(v),
          stride = w / 5 + 1;
        const row = k => T.MathUtils.lerp(local[k * stride + i], local[k * stride + i + 1], u - i);
        return T.MathUtils.lerp(coarse(x, z), T.MathUtils.lerp(row(j), row(j + 1), v - j), Math.min(edge / 100, 1));
      }
    }
    return coarse(x, z);
  }
  function coarse(x, z) {
    const u = T.MathUtils.clamp((x - left) / step, 0, 11 * n - 0.001),
      v = T.MathUtils.clamp((z - top) / step, 0, 7 * n - 0.001),
      i = Math.floor(u),
      j = Math.floor(v),
      k = i + j * stride,
      mix = r => T.MathUtils.lerp(heights[r], heights[r + 1], u - i);
    return T.MathUtils.lerp(mix(k), mix(k + stride), v - j);
  }
  const sky = document.createElement('canvas');
  sky.width = 1;
  sky.height = 256;
  const ctx = sky.getContext('2d'),
    gradient = ctx.createLinearGradient(0, 0, 0, 256);
  gradient.addColorStop(0, '#80afd4');
  gradient.addColorStop(0.48, '#e0e6e8');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 1, 256);
  scene.background = new T.CanvasTexture(sky);
  scene.background.colorSpace = T.SRGBColorSpace;
  scene.fog = new T.FogExp2(0xc8dbea, 0.000042);
  // Blend the last kilometres into the sky, including when looking out of the grid.
  const screen = new T.Vector2();
  const haze = shader => {
    shader.uniforms.skyMap = { value: scene.background };
    shader.uniforms.screen = { value: screen };
    shader.uniforms.extent = { value: new T.Vector4(...bounds) };
    shader.vertexShader =
      'varying vec2 terrainXZ;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nterrainXZ=position.xz+modelMatrix[3].xz;',
      );
    shader.fragmentShader =
      'varying vec2 terrainXZ; uniform vec4 extent; uniform sampler2D skyMap; uniform vec2 screen;\n' +
      shader.fragmentShader.replace(
        '#include <fog_fragment>',
        `
 #include <fog_fragment>
 vec3 skyColor = linearToOutputTexel(texture2D(skyMap,vec2(.5,gl_FragCoord.y/screen.y))).rgb;
 vec2 edge=min(terrainXZ-extent.xy,extent.zw-terrainXZ);
 float fade=1.-smoothstep(0.,4100.,min(edge.x,edge.y));
 gl_FragColor.rgb = mix(gl_FragColor.rgb,skyColor,max(fade,smoothstep(23500.,43500.,vFogDepth)));
 `,
      );
  };
  const tiles = Array.from({ length: 77 }, (_, i) => i);
  let count = 0;
  async function load() {
    while (tiles.length) {
      const id = tiles.shift(),
        i = id % 11,
        j = Math.floor(id / 11),
        map = await loader.loadAsync('data/web/' + i + '-' + j + suffix + '.webp');
      map.colorSpace = T.SRGBColorSpace;
      map.anisotropy = lite ? 2 : 6;
      const geo = new T.PlaneGeometry(8000, 8000, n, n);
      geo.rotateX(-Math.PI / 2);
      const pos = geo.attributes.position;
      for (let k = 0; k < pos.count; k++)
        pos.setY(k, heights[(j * n + Math.floor(k / (n + 1))) * stride + i * n + (k % (n + 1))]);
      // The photograph already contains shadows. Darken sheltered slopes slightly.
      // Use the adjacent tile to calculate the slope at the seams.
      const colors = [];
      for (let k = 0; k < pos.count; k++) {
        const x = left + i * 8000 + pos.getX(k) + 4000,
          z = top + j * 8000 + pos.getZ(k) + 4000,
          slope = (ground(x + step, z + step) - ground(x - step, z - step)) / (2 * step),
          light = T.MathUtils.clamp(0.91 + 0.24 * slope, 0.58, 1.09);
        colors.push(light, light, light + 0.024);
      }
      if (patch) {
        const [x0, z0, w, d] = patch,
          ox = left + i * 8000,
          oz = top + j * 8000;
        if (x0 >= ox && x0 < ox + 8000 && z0 >= oz && z0 < oz + 8000) {
          const index = [];
          for (let k = 0; k < geo.index.count; k += 6) {
            const id = geo.index.array[k],
              x = ox + pos.getX(id) + 4000,
              z = oz + pos.getZ(id) + 4000;
            if (x < x0 || x >= x0 + w || z < z0 || z >= z0 + d) index.push(...geo.index.array.subarray(k, k + 6));
          }
          geo.setIndex(index);
          const cell = lite ? 10 : 5,
            inset = new T.PlaneGeometry(w, d, w / cell, d / cell)
              .rotateX(-Math.PI / 2)
              .translate(x0 + w / 2, 0, z0 + d / 2);
          const vertices = inset.attributes.position;
          for (let k = 0; k < vertices.count; k++) vertices.setY(k, ground(vertices.getX(k), vertices.getZ(k)));
          const texture = await loader.loadAsync('data/web/shore.webp');
          texture.colorSpace = T.SRGBColorSpace;
          texture.anisotropy = 4;
          const surface = new T.Mesh(inset, new T.MeshBasicMaterial({ map: texture }));
          surface.material.onBeforeCompile = haze;
          scene.add(surface);
        }
      }
      geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
      geo.deleteAttribute('normal');
      const tile = new T.Mesh(geo, new T.MeshBasicMaterial({ map, vertexColors: true }));
      tile.material.onBeforeCompile = haze;
      tile.position.set(left + 4000 + i * 8000, 0, top + 4000 + j * 8000);
      scene.add(tile);
      $('load').textContent = 'Cargando la cordillera… ' + Math.round((++count / 77) * 100) + '%';
    }
  }
  const $ = id => document.getElementById(id);
  await Promise.all(Array.from({ length: 6 }, load));
  const blue = new LineMaterial({
      color: 0x49cfe6,
      linewidth: 3.4,
      transparent: true,
      opacity: 0.91,
      depthWrite: false,
    }),
    white = new LineMaterial({
      color: 0xffffff,
      linewidth: 2,
      dashed: true,
      dashSize: 90,
      gapSize: 460,
      transparent: true,
      depthWrite: false,
    });
  // Fade the overlay before it reaches the skyline.
  for (const material of [blue, white]) {
    material.fog = true;
    material.fragmentShader = material.fragmentShader.replace(
      'float alpha = opacity;',
      'float alpha = opacity * (1.0 - smoothstep(9500., 18000., vFogDepth));',
    );
  }
  for (const line of lines) {
    const points = line.flatMap(([x, z]) => [x, ground(x, z) + step * 0.26, z]),
      geometry = new LineGeometry().setPositions(points),
      base = new Line2(geometry, blue),
      flow = new Line2(geometry, white);
    flow.computeLineDistances();
    flow.renderOrder = 1;
    water.add(base, flow);
  }
  scene.add(water);
  const roads = new T.Group(),
    border = new T.Group();
  scene.add(roads, border);
  // One draw per style. Breaks between OSM ways are not joined.
  function traces(group, paths, style, lift) {
    const material = new LineMaterial({ ...style, transparent: true, depthWrite: false, fog: true });
    material.fragmentShader = material.fragmentShader.replace(
      'float alpha = opacity;',
      'float alpha = opacity * (1.0 - smoothstep(10500.,30000.,vFogDepth));',
    );
    const positions = [];
    for (const line of paths) {
      let prev;
      for (const [x, z] of line) {
        const next = [x, ground(x, z) + (info.streets.length && Math.hypot(x + 465, z - 23103) < 1200 ? 1 : lift), z];
        if (prev) positions.push(...prev, ...next);
        prev = next;
      }
    }
    const g = new LineSegmentsGeometry().setPositions(positions),
      mesh = new LineSegments2(g, material);
    if (style.dashed) mesh.computeLineDistances();
    mesh.renderOrder = 2 + group.children.length;
    group.add(mesh);
  }
  if (info.tunnels) {
    traces(roads, Object.values(info.roads).flat(), { color: 0x231c17, linewidth: 5, opacity: 0.83 }, step * 0.1);
    traces(
      roads,
      info.tunnels,
      { color: 0xffde98, linewidth: 3, opacity: 0.95, dashed: true, dashSize: 48, gapSize: 35 },
      step * 0.18,
    );
  }
  traces(
    roads,
    Object.values(info.roads).flat(),
    { color: 0xffc55a, linewidth: 2.3, opacity: 0.93 },
    info.tunnels ? step * 0.1 : step * 0.14,
  );
  traces(
    border,
    info.border,
    {
      color: 0xfff7ed,
      linewidth: 2.8,
      opacity: 0.94,
      dashed: true,
      dashSize: info.tunnels ? 90 : 250,
      gapSize: info.tunnels ? 45 : 125,
    },
    step * 0.42,
  );
  const updateTown = await town?.({ scene, cam, ground, lite, file, step, loader, info, roads });
  function resize() {
    renderer.setPixelRatio(Math.min(devicePixelRatio, lite ? 1.25 : 1.5));
    renderer.setSize(innerWidth, innerHeight, false);
    cam.aspect = innerWidth / innerHeight;
    renderer.getDrawingBufferSize(screen);
  }
  resize();
  return {
    bounds,
    T,
    info,
    roads,
    border,
    ground,
    water,
    cam,
    resize,
    seen(x, y, z) {
      const p = new T.Vector3(x, y, z);
      const e = cam.position,
        steps = Math.ceil(e.distanceTo(p) / 80);
      for (let i = 1; i < steps; i++) {
        const u = i / steps;
        if (ground(T.MathUtils.lerp(e.x, p.x, u), T.MathUtils.lerp(e.z, p.z, u)) > T.MathUtils.lerp(e.y, p.y, u))
          return false;
      }
      return true;
    },
    draw(t) {
      updateTown?.();
      white.dashOffset = -t * 0.16;
      renderer.render(scene, cam);
    },
  };
}
