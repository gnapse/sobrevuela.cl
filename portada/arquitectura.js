// All dimensions are metres. Outward normals point to the left of each directed edge in x,z.
const painted = [0xc47951, 0x8ba68c, 0xcfab67, 0x9ab2b7, 0xb75b48, 0xe0d0ad, 0x709d9a];
const stone = [0xc9b9a4, 0xe8ddcc, 0xb99f83, 0x9ba4a2, 0xc09c85];
export function architecture(kit, houses, lite, fine) {
  const { box, quad, beam } = kit;
  const iron = 0x3d4443;
  for (const house of houses) {
    if (house.style === 'apartments' || house.style === 'glass' || house.style === 'warehouse') {
      modern(kit, house, lite, fine);
      continue;
    }
    const { points, base, h, seed, pitch, shed, w, d } = house;
    const palette = house.style === 'civic' ? stone : painted;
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
      const paint = palette[seed % palette.length];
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
  }
}

// Apartment slabs, curtain walls and low industrial sheds share the outline, never the roof.
function modern({ box, quad }, { points, base, h, style, seed }, lite, fine) {
  const glass = style === 'glass',
    shed = style === 'warehouse';
  const floors = shed ? 1 : Math.max(2, Math.round(h / 3.05)),
    dy = h / floors;
  const trim = [0xe0dcd1, 0xeae6dd, 0xbab8b2, 0xded2be][seed % 4];
  for (let i = 0; i < points.length; i++) {
    const [x, z] = points[i],
      [X, Z] = points[(i + 1) % points.length];
    const l = Math.hypot(X - x, Z - z);
    if (l < 2) continue;
    const a = Math.atan2(Z - z, X - x),
      c = Math.cos(a),
      s = Math.sin(a);
    const at = (u, y, v) => [x + c * u - s * v, y, z + s * u + c * v];
    const strip = (u, y, v, w, b, color) =>
      quad(at(u, y, v), at(u + w, y, v), at(u + w, y + b, v), at(u, y + b, v), color);
    const bar = (u, y, v, w, b, d, color) => box(...at(u, y, v), w, b, d, a, color);
    if (shed) {
      strip(0, base, 0.07, l, h, seed % 2 ? 0x978e81 : 0x859398);
      strip(0, base + h * 0.67, 0.12, l, h * 0.2, 0x46545c);
      for (let u = 1; u < l; u += 5) bar(u, base, 0.16, 0.18, h, 0.25, 0x524b42);
      if (l > 10) strip(2, base, 0.19, 4, h * 0.6, 0x464443);
    } else {
      const sea = x > 0 ? s > 0.45 : c < -0.45,
        balcony = sea && !glass && l > 6;
      strip(0, base, 0.08, l, h, glass ? 0x476579 : [0x555b5e, 0x4d5359, 0x46545a, 0x6b6963][seed % 4]);
      for (let f = 0; f < floors; f++) {
        const y = base + f * dy;
        strip(0, y, 0.12, l, glass ? 0.21 : 0.75 + (seed % 4) * 0.19, glass ? 0x8298a1 : trim);
        if (fine && balcony && f) {
          bar(l / 2, y, 0.58, l - 0.2, 0.18, 1.22, trim);
          strip(0.13, y + 0.18, 1.13, l - 0.26, 0.82, 0x81969b);
          bar(l / 2, y + 1, 1.13, l - 0.25, 0.07, 0.08, trim);
        }
      }
      const bays = Math.ceil(l / (glass ? 2.6 : 4.1));
      for (let j = 0; j < bays; j++) {
        const u = (l * j) / bays;
        strip(
          u,
          base,
          0.15,
          glass ? 0.11 : Math.min(0.65 + (seed % 4) * 0.23, (l / bays) * 0.49),
          h,
          glass ? 0x859ba8 : trim,
        );
        if (fine && !lite && balcony) bar(u, base + dy, 1.13, 0.08, h - dy, 0.1, trim);
      }
    }
    bar(l / 2, base + h - 0.22, 0.05, l, 0.42, 0.32, trim);
  }
}
