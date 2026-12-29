// Cerro Concepción, from Gervasoni to Atkinson. Coordinates and roof pitch follow build.worker.js.
import { masonry } from './pieces.js';

export function collectHouse(houses, { id: [ox, oz], b, x, z, cut }, i, q) {
  const n = b.n[i],
    kind = b.k[i] >> 2;
  if (n !== 4 || kind === 2 || b.h[i] > 300) return;
  const points = Array.from({ length: n }, (_, j) => [ox + x[q + j] / 20, oz + z[q + j] / 20]);
  const length = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const w = length(points[0], points[1]),
    d = length(points[1], points[2]);
  if (w * d < Math.max(cut, 46) || Math.min(w, d) < 4) return;
  houses.push({
    points,
    base: (b.z[i] + b.d[i]) / 20 - 2,
    h: b.h[i] / 20,
    seed: b.s[i],
    shed: kind === 3,
    pitch: kind === 3 ? (0.2 + (b.s[i] % 16) / 80) * 0.62 : kind ? 0.32 + (b.s[i] % 16) / 80 : 0,
    w,
    d,
  });
}

function* neighbourhood(T, patch, houses, lite, material, fine) {
  const { box, quad, beam, mesh } = masonry(T, patch);
  const iron = 0x3d4443;
  for (const { points, base, h, seed, pitch, shed, w, d } of houses) {
    const trim = [0xded4bb, 0xbfb399, 0x6b4d39, 0xe4ddca, 0xcabfaa][seed % 5],
      top = base + h,
      floors = Math.max(1, Math.round(h / 3)),
      level = h / floors;
    for (let j = 0; j < 4; j++) {
      const [x, z] = points[j],
        [X, Z] = points[(j + 1) % 4],
        l = Math.hypot(X - x, Z - z);
      const a = Math.atan2(Z - z, X - x),
        c = Math.cos(a),
        s = Math.sin(a);
      const at = (u, y, v) => [x + c * u - s * v, y, z + s * u + c * v];
      const bar = (u, y, v, width, height, depth, col) => box(...at(u, y, v), width, height, depth, a, col);
      const panel = (u, y, v, width, height, col) =>
        quad(
          at(u - width / 2, y, v),
          at(u + width / 2, y, v),
          at(u + width / 2, y + height, v),
          at(u - width / 2, y + height, v),
          col,
        );
      // Trim all sides so orbiting the block does not reveal the unpainted shell.
      const style = seed % 3,
        front = l >= 7 && c < 0.45 && s > -0.85;
      const cornice = style === 1 ? 0x694f42 : trim;
      panel(l / 2, base - 16, 0.045, l, 16, 0x716354);
      if (fine) for (let u = 0.2; u < l; u += 3.6) bar(u, base - 14, 0.13, 0.36, 14, 0.35, 0x948570);
      const bays = Math.max(1, Math.round(l / (2.55 + (seed % 6) * 0.21))),
        step = l / bays;
      const paint = [0xc47951, 0x8ba68c, 0xcfab67, 0x9ab2b7, 0xb75b48, 0xe0d0ad, 0x709d9a][seed % 7];
      panel(l / 2, base, 0.055, l, h, paint);
      if (fine) for (const u of [0.12, l - 0.12]) bar(u, base, 0.1, 0.23, h, 0.16, trim);
      for (let f = 0; f < floors; f++) {
        const y = base + f * level;
        if (fine && (style !== 2 || !f)) bar(l / 2, y, 0.13, l + 0.15, 0.16, 0.26, cornice);
        for (let i = 0; i < bays; i++) {
          const u = (i + 0.5) * step,
            sill = y + 0.49,
            width = Math.min(step * 0.52, 1.04 + (seed % 4) * 0.13);
          if (front && !f && i === seed % bays) {
            panel(u, y, 0.11, width + 0.29, level - 0.26, trim);
            panel(u, y, 0.14, width, level - 0.4, 0x553e31);
            if (fine) bar(u, y + level - 0.41, 0.21, width + 0.48, 0.11, 0.46, cornice);
            continue;
          }
          panel(u, sill - 0.09, 0.09, width + 0.24, level - 0.73, trim);
          panel(u, sill, 0.13, width, level - 0.98, (seed + i + f) % 4 ? 0x364049 : 0x687478);
          if (!fine) continue;
          if (style === 2 && step > 2.8)
            for (const side of [-1, 1]) panel(u + side * (width / 2 + 0.32), sill, 0.1, 0.35, level - 0.96, 0x43605c);
          if (seed % 3) panel(u, sill, 0.15, 0.075, level - 0.98, trim);
          panel(u, y + level - 0.99, 0.16, width, 0.075, trim);
          bar(u, sill - 0.14, 0.2, width + 0.34, 0.13, 0.29, trim);
        }
        if (fine && front && f === floors - 1 && f && l > 9 && (seed + j) % 3 !== 0) {
          const span = l * 0.69,
            start = (l - span) / 2;
          bar(l / 2, y - 0.17, 0.6, span, 0.22, 1.34, 0x59483c);
          bar(l / 2, y + 0.92, 1.23, span, 0.09, 0.09, iron);
          for (let u = start; u <= start + span; u += lite ? 0.58 : 0.32) bar(u, y, 1.23, 0.055, 0.94, 0.055, iron);
          for (const u of [start, start + span]) bar(u, y + 0.91, 0.65, 0.09, 0.09, 1.18, iron);
        }
      }
      if (fine) bar(l / 2, top - 0.37, 0.12, l + 0.15, 0.17, 0.3, 0x70503e);
      bar(l / 2, top - 0.2, 0.16, l + 0.38, 0.18, 0.4, trim);
      if (pitch && !shed && j % 2) {
        const peak = at(l / 2, top + (pitch * d) / 2, 0.36);
        for (const u of [-0.3, l + 0.3]) beam(at(u, top - 0.1, 0.36), peak, 0.105, trim);
      }
    }
    const [x, z] = points[0],
      a = Math.atan2(points[1][1] - z, points[1][0] - x);
    const roof = (u, v) => [
      x + Math.cos(a) * u + Math.sin(a) * v,
      top + (shed ? v : Math.min(v, d - v)) * pitch + 0.06,
      z + Math.sin(a) * u - Math.cos(a) * v,
    ];
    if (shed) {
      beam(roof(-0.3, d), roof(w + 0.3, d), 0.11, trim);
      for (const u of [-0.3, w + 0.3]) beam(roof(u, -0.3), roof(u, d + 0.3), 0.1, trim);
      if (fine) for (let u = 0.4; u < w; u += 1.2) beam(roof(u, -0.24), roof(u, d + 0.24), 0.04, 0x887a6b);
    } else if (pitch) {
      beam(roof(-0.32, d / 2), roof(w + 0.32, d / 2), 0.13, 0x7b6250);
      if (fine)
        for (let u = 0.3; u < w; u += lite ? 1.5 : 0.85)
          for (const v of [-0.27, d + 0.27]) beam(roof(u, v), roof(u, d / 2), 0.035, 0x8d8174);
    } else
      for (let i = 0; i < 4; i++) {
        const [x, z] = points[i],
          [X, Z] = points[(i + 1) % 4];
        beam([x, top + 0.13, z], [X, top + 0.13, Z], 0.18, 0xb6a78e);
      }
    if (fine && w > 8 && seed % 4) {
      const [cx, cy, cz] = roof(w * (0.2 + 0.12 * (seed % 5)), d * 0.35);
      box(cx, cy - 0.45, cz, 0.82, 1.9, 0.88, a, 0x974f38);
      box(cx, cy + 1.45, cz, 1.04, 0.18, 1.09, a, 0xc5b9a5);
      box(cx, cy + 1.64, cz, 0.6, 0.08, 0.64, a, 0x493b35);
    }
    yield;
  }
  return mesh(material);
}

function walks(T, patch, height, lite, material) {
  const { box, beam, mesh } = masonry(T, patch),
    iron = 0x363b39;
  // Outer edge of the path on the street mask. Sample the DEM at each post.
  const gervasoni = [
    [-3268, 1432.2],
    [-3275.3, 1426.7],
    [-3280.6, 1421.9],
    [-3290.5, 1413.1],
    [-3308.7, 1415.5],
    [-3315.7, 1418.2],
    [-3322, 1422.2],
  ];
  const railing = edge => {
    for (let j = 1; j < edge.length; j++) {
      const [x, z] = edge[j - 1],
        [X, Z] = edge[j];
      const n = Math.ceil(Math.hypot(X - x, Z - z) / 1.65);
      const point = (i, h) => {
        const u = x + ((X - x) * i) / n,
          v = z + ((Z - z) * i) / n;
        return [u, height(u, v) + h, v];
      };
      for (let i = 0; i < n; i++) {
        beam(point(i, -0.15), point(i + 1, -0.15), 0.37, 0x9c8b75);
        beam(point(i, 0.23), point(i, 1.27), 0.065, iron);
        for (const h of [0.67, 1.27]) beam(point(i, h), point(i + 1, h), 0.055, iron);
        if (!lite) for (let k = 1; k < 5; k++) beam(point(i + k / 5, 0.2), point(i + k / 5, 1.27), 0.023, iron);
      }
    }
  };
  railing(gervasoni);
  railing([
    [-3210, 1500],
    [-3153, 1569],
    [-3149, 1577],
    [-3148, 1583],
    [-3157, 1591],
  ]);
  // Atkinson benches and lanterns on the seaward edge.
  for (let i = 0; i < 7; i++) {
    const x = -3207 + 8 * i,
      z = 1505 + 9.65 * i,
      y = height(x, z);
    beam([x, y - 0.6, z], [x, y + 3.2, z], 0.075, iron);
    box(x, y + 3.1, z, 0.42, 0.5, 0.42, 0.88, 0xeadbb8, 0.8);
    box(x, y + 3.6, z, 0.58, 0.26, 0.58, 0.88, iron, 0.2);
    const u = x + 1.65,
      v = z + 3.1,
      b = height(u, v);
    box(u, b + 0.38, v, 2, 0.15, 0.6, 0.88, 0x906347);
    box(u + 0.2, b + 0.5, v - 0.16, 2, 0.44, 0.1, 0.88, 0x81583c);
    for (const sign of [-1, 1]) box(u + sign * 0.5, b - 0.46, v + sign * 0.6, 0.12, 0.88, 0.53, 0.88, iron);
  }
  // Overture steps. Each tread follows the sampled grade, even on the softened terrain.
  const stairs = (x, z, X, Z, width, piano = false) => {
    const angle = Math.atan2(Z - z, X - x),
      length = Math.hypot(X - x, Z - z),
      n = Math.ceil(length / 0.43);
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n,
        u = x + (X - x) * t,
        v = z + (Z - z) * t,
        y = height(u, v);
      box(u, y - 0.49, v, length / n + 0.01, 0.74, width, angle, piano ? 0xe3ddcd : 0xac9c87);
      if (piano && ![2, 6].includes(i % 7))
        box(
          u + 0.46 * Math.sin(angle),
          y + 0.25,
          v - 0.46 * Math.cos(angle),
          0.22,
          0.035,
          width * 0.54,
          angle,
          0x27262a,
        );
    }
  };
  stairs(-3252.8, 1597.2, -3248.1, 1604.2, 2.45, true);
  stairs(-3193, 1517.4, -3155.1, 1570, 1.75);
  // Church joinery in the same local frame as pieces.js.
  const y = height(-3239, 1586);
  const board = (u, v, h, w, b, d, color) =>
    box(-3243 + 0.98877 * u + 0.14944 * v, y + h, 1577 - 0.14944 * u + 0.98877 * v, w, b, d, -0.15, color);
  for (const u of [-10, -7, 5.4, 8.2, 11]) {
    for (const dx of [-0.84, 0, 0.84]) board(u + dx, 7.8, 3.4, 0.1, 5.85, 0.14, 0xe2dcca);
    for (const h of [3.4, 7.5, 9.1]) board(u, 7.8, h, 1.83, 0.13, 0.16, 0xe2dcca);
  }
  for (const side of [-1, 1]) {
    for (const v of [-5, -1.7, 1.7, 5]) {
      board(side * 11.58, v, 3, 0.21, 6, 1.9, 0xd7d5c7);
      board(side * 11.7, v, 3.2, 0.12, 5.6, 1.55, 0x394047);
      board(side * 11.8, v, 3.2, 0.1, 5.6, 0.09, 0xceccbd);
    }
    for (const u of [-7.5, 6]) board(u, side * 7.66, 10.3, 9, 0.18, 0.22, 0xd7d5c7);
    for (let i = 0; i < 8; i++) board(-1, 8.5 + side * 3.05, 15.1 + i * 0.43, 3.6, 0.12, 0.17, 0x676e6e);
  }
  for (const u of [-2.8, 0.8]) board(u, 11.4, 0, 0.25, 6, 0.2, 0xe2dcca);
  board(-1, 11.38, 0, 3.4, 5.6, 0.14, 0x563628);
  board(-1, 11.5, 5.6, 4, 0.3, 0.6, 0xe2dcca);
  return mesh(material);
}

// Clumps along the banks, in metres up and across the line from the lower station.
export function banks(T, geometry, material, height, lite) {
  const count = lite ? 190 : 320;
  const terrace = lite ? 60 : 135;
  const shrubs = new T.InstancedMesh(geometry, material, count + terrace);
  const m = new T.Matrix4(),
    color = new T.Color();
  let seed = 71;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < count; i++) {
    const side = i % 2 ? 1 : -1,
      along = 6 + random() * 35;
    const radius = 0.42 + random() ** 2 * (lite ? 2.05 : 1.62);
    const across = side * (5.05 + radius + random() * (side > 0 ? 6 : 10) * (0.68 + 0.32 * Math.sin(along * 0.55)));
    const x = -3278 + 0.398 * along - 0.917 * across,
      z = 1392.3 + 0.917 * along + 0.398 * across;
    const light = 0.55 + random() * 0.9;
    m.makeScale(radius, radius * (0.7 + random() * 0.8), radius * 0.95);
    m.setPosition(x, height(x, z) + radius * 0.56, z);
    shrubs.setMatrixAt(i, m);
    shrubs.setColorAt(i, color.setRGB(0.043 + 0.031 * random(), 0.065 + random() * 0.037, 0.026).multiplyScalar(light));
  }
  // Mixed crowns on the slope below Atkinson.
  for (let i = 0; i < terrace; i++) {
    const t = random(),
      offset = 6 + random() * 10;
    const x = -3205 + 45 * t + 0.77 * offset,
      z = 1508 + 54 * t - 0.64 * offset;
    const r = 0.65 + random() * 1.65;
    m.makeScale(r, r * (0.9 + random() * 0.75), r);
    m.setPosition(x, height(x, z) + r * 0.7, z);
    shrubs.setMatrixAt(count + i, m);
    shrubs.setColorAt(count + i, color.setRGB(0.05 + random() * 0.05, 0.09 + random() * 0.06, 0.035));
  }
  shrubs.castShadow = shrubs.receiveShadow = true;
  return shrubs;
}

// One material across blocks and levels. Geometry can leave memory without recompiling shaders.
export function district({ T, S, patch, houses, height, lite, makeBanks, station, invalidate }) {
  const material = patch(
    new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide, shadowSide: T.BackSide }),
    {
      col: `vec2 face=vec2(vW.x+vW.z,vW.y);
 float grain=texture2D(uN,face/7.).r;
 float seam=abs(fract(vW.y*4.)-.5);
 float siding=(1.-smoothstep(.03,.09,seam))*(1.-smoothstep(.08,.23,fwidth(vW.y)));
 diffuseColor.rgb*=.81+.22*grain+.13*texture2D(uN,vW.xz/17.).r-.14*siding;`,
    },
  );
  const tiles = new Map();
  for (const house of houses) {
    const [x, z] = house.points[0],
      cx = Math.floor(x / 85) * 85 + 42.5,
      cz = Math.floor(z / 85) * 85 + 42.5,
      key = cx + ',' + cz;
    if (!tiles.has(key)) tiles.set(key, { cx, cz, houses: [], levels: [], active: 0 });
    tiles.get(key).houses.push(house);
  }
  let enabled = true,
    street,
    shrubs,
    pending = false;
  // Different entry and exit distances keep the level stable while orbiting a boundary.
  const level = (r, active = 0) =>
    r < (lite ? 250 : 320) + (active === 2 ? 22 : 0) ? 2 : r < 540 + (active ? 22 : 0) ? 1 : 0;
  function update(p, target) {
    const distance = (x, z, pos) => Math.hypot(pos[0] - x, pos[1] - 55, pos[2] - z);
    const jobs = [];
    for (const tile of tiles.values()) {
      const { cx, cz, levels } = tile,
        d = distance(cx, cz, p),
        next = target ? distance(cx, cz, target) : Infinity;

      tile.range = level(d, tile.range);
      const wanted = enabled ? tile.range : 0,
        preload = enabled ? level(next) : 0;
      tile.wanted = wanted;
      if ((levels.length || tile.build) && Math.min(d, next) > 730) {
        for (const m of levels)
          if (m) {
            S.remove(m);
            m.geometry.dispose();
          }
        levels.length = 0;
        tile.build = null;
      }
      const need = wanted && !levels[wanted] ? wanted : preload && !levels[preload] ? preload : 0;
      if (need) jobs.push({ tile, need, priority: wanted && !levels[wanted] ? d : next + 600 });
    }
    jobs.sort((a, b) => a.priority - b.priority);
    const deadline = performance.now() + 3;
    while (jobs.length && performance.now() < deadline) {
      const { tile, need } = jobs[0];
      if (tile.build?.level !== need)
        tile.build = { level: need, source: neighbourhood(T, patch, tile.houses, lite, material, need === 2) };
      const step = tile.build.source.next();
      if (!step.done) continue;
      step.value.visible = false;
      S.add(step.value);
      tile.levels[need] = step.value;
      tile.build = null;
      jobs.shift();
    }
    pending = jobs.length > 0;
    for (const tile of tiles.values()) {
      const { levels, wanted } = tile;
      const active = wanted && (levels[wanted] ? wanted : levels[1] ? 1 : levels[2] ? 2 : 0);
      if (active !== tile.active) {
        if (levels[tile.active]) levels[tile.active].visible = false;
        if (active) levels[active].visible = true;
        tile.active = active;
        invalidate();
      }
    }
    const d = distance(-3220, 1510, p),
      show = enabled && d < 460;
    if (show && !street) {
      street = walks(T, patch, height, lite, material);
      shrubs = makeBanks();
      street.visible = shrubs.visible = false;
      S.add(street, shrubs);
    }
    if (street && street.visible !== show) {
      street.visible = shrubs.visible = show;
      invalidate();
    }
    if (street && d > 730) {
      S.remove(street, shrubs);
      street.geometry.dispose();
      shrubs.dispose();
      street = shrubs = null;
    }
  }
  return {
    update,
    get pending() {
      return pending;
    },
    setEnabled(value) {
      enabled = value;
      station(value);
      invalidate();
    },
  };
}
