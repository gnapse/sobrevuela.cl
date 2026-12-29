// Local front is +v. Heights and details are estimates for the flight distance.
export function landmarks({ height, box, beam, tri, quad, cyl, dome, lite }) {
  const ivory = 0xf3eee1,
    glass = 0x354955,
    slate = 0x465265,
    tile = 0xa34e35,
    stone = 0xc7bca7;
  function frame(x, y, z, a) {
    const c = Math.cos(a),
      s = Math.sin(a);
    const p = (u, h, v) => [x + c * u - s * v, y + h, z + s * u + c * v];
    const block = (u, h, v, w, b, d, col, t = 1) => box(...p(u, h, v), w, b, d, a, col, t);
    const panel = (u, h, v, w, b, col) =>
      quad(p(u - w / 2, h, v), p(u + w / 2, h, v), p(u + w / 2, h + b, v), p(u - w / 2, h + b, v), col);
    const arch = (u, h, v, w, b, col = glass) => {
      panel(u, h, v, w, b - w / 2, col);
      const arc = i =>
        p(u + (Math.cos((i * Math.PI) / 8) * w) / 2, h + b - w / 2 + (Math.sin((i * Math.PI) / 8) * w) / 2, v);
      for (let i = 0; i < 8; i++) tri(p(u, h + b - w / 2, v), arc(i), arc(i + 1), col);
    };
    const roof = (u, h, v, w, b, d, col) => {
      for (const side of [-1, 1]) {
        const end = v + (side * d) / 2;
        tri(p(u - w / 2, h, end), p(u + w / 2, h, end), p(u, h + b, end), ivory);
        const edge = u + (side * w) / 2;
        quad(p(edge, h, v - d / 2), p(edge, h, v + d / 2), p(u, h + b, v + d / 2), p(u, h + b, v - d / 2), col);
      }
    };
    return { p, block, panel, arch, roof };
  }
  // Primera Zona Naval. The plaza is much lower than the rear of the building.
  {
    const { p, block, panel, arch } = frame(-3569.47, 6, 1168.51, -2.07);
    const blue = 0xa4bbd1,
      trim = 0xe6e9e8;
    for (const [u, w, d, h, n] of [
      [0, 22, 40, 20, 5],
      [-17, 12, 29, 16, 3],
      [17, 12, 29, 16, 3],
      [-29.5, 13, 34, 18, 3],
      [29.5, 13, 34, 18, 3],
    ]) {
      const v = d / 2;
      block(u, -4, 0, w, h + 4, d, blue);
      block(u, h, 0, w + 0.6, u ? 5 : 7, d + 0.6, slate, 0.66);
      for (const level of [1, 7, h - 0.6, h]) block(u, level, 0, w + 1, 0.48, d + 1, trim);
      for (let i = 0; i < n; i++) {
        const f = u + w * ((i + 0.5) / n - 0.5);
        arch(f, 1, v + 0.05, 2.8, 5.6, trim);
        arch(f, 1, v + 0.1, 2.2, 5.3);
        panel(f, 8, v + 0.05, 2.65, 5.5, trim);
        panel(f, 8.3, v + 0.1, 2, 4.7, glass);
        block(f, 13.6, v, 3, 0.46, 1, trim);
        if (h >= 18) arch(f, 15, v + 0.1, 1.8, 2);
        block(f, h + 0.4, v - 1, 2.1, 2.2, 2, trim);
        arch(f, h + 0.5, v + 0.05, 1.4, 1.9);
        block(f, h + 2.6, v - 1, 2.5, 0.8, 2.4, slate, 0.3);
        if (!lite) block(f + 1.85, 7, v, 0.5, h - 7, 0.7, trim);
      }
      for (const side of [-1, 1])
        for (let j = -v + 2; j < v; j += 4)
          for (const level of [2, 9]) block(u + (side * w) / 2, level, j, 0.1, 4, 2, glass);
    }
    block(0, 6.7, 21, 14, 0.65, 3, trim);
    for (const u of [-6, -2, 2, 6]) block(u, 0, 22, 0.7, 7, 0.7, trim);
    for (let i = 0; i < 5; i++) block(0, -1 + i * 0.4, 24 - i, 15, 0.48, 3, stone);
    const [x, y, z] = p(0, 19, 17);
    cyl(x, z, y, y + 6, 3, 2, slate, 8);
    cyl(x, z, y + 6, y + 9, 1.6, 1.6, trim, 8);
    dome(x, z, y + 9, 1.9, 2.6, slate);
    beam(p(0, 29, 17), p(0, 40, 17), 0.12, trim);
    panel(2, 36, 17, 4, 1.45, 0xc52d34);
    panel(2, 37.45, 17, 4, 1.45, ivory);
    panel(0.75, 37.45, 17.04, 1.5, 1.45, 0x234787);
  }
  // La Sebastiana. Stepped floors, curved bay, red belt and rooftop lookout.
  {
    const { block, panel, p } = frame(-2911, 126, 2796, Math.PI + 0.42);
    const red = 0xc13d26;
    block(-3, -3, -6, 6, 11, 7, 0xb9b6a4);
    for (let i = 0; i < 4; i++) {
      const h = i * 3.25,
        col = i === 2 ? red : ivory;
      block(0, h - (i ? 0 : 4), 0, 10, 3.25 + (i ? 0 : 4), 9, col);
      panel(1, h + 0.6, 4.55, 7, 2.2, glass);
      for (let j = -2; j <= 4; j += 1.5) block(j, h + 0.55, 4.6, 0.11, 2.3, 0.15, ivory);
      const [x, y, z] = p(-3, h, 3.6);
      cyl(x, z, y, y + 3.25, 2.5, 2.5, col);
      cyl(x, z, y + 0.65, y + 2.8, 2.55, 2.55, glass);
      block(0, h + 3.1, 0, 10.6, 0.22, 9.6, red);
      for (const side of [-1, 1]) block(side * 5, h + 0.7, 0, 0.12, 2, 6, glass);
    }
    block(1, 13, -1, 5, 2.7, 5, ivory);
    panel(1, 13.4, 1.55, 4.6, 1.9, glass);
    block(1, 15.7, -1, 6, 0.32, 6, red);
    beam(p(-2, 13, -2), p(-2, 20, -2), 0.09, ivory);
  }
  // Cerro Castillo, sea terrace and projecting gables.
  {
    const { block, roof, arch, panel } = frame(2475, 34, -1074, Math.PI - 0.22);
    const pink = 0xe9c7ac;
    block(0, -7, 0, 45, 16, 17, pink);
    block(0, 9, 0, 47, 4, 19, tile, 0.58);
    block(0, -5, 10, 44, 5, 6, stone);
    for (let i = -20; i <= 20; i += 4) {
      arch(i, 0.6, 8.6, 2.2, 3.5);
      panel(i, 5, 8.6, 1.9, 2.7, glass);
      panel(i, 5, -8.6, 1.9, 2.7, glass);
    }
    for (const u of [-16, 2, 16]) {
      block(u, -1, 1, 9, 11, 20, pink);
      roof(u, 10, 1, 10, 3.5, 21, tile);
      arch(u, 0, 11.05, 4, 4);
      block(u, 4.4, 11, 5, 0.45, 2, ivory);
      for (const j of [-1, 1]) panel(u + j, 5, 11.1, 1.45, 3, glass);
    }
    block(9, 8, 0, 6, 7, 6, pink);
    block(9, 15, 0, 7, 2.5, 7, tile, 0.1);
    arch(9, 11, 3.1, 2, 3);
  }
  // Casino wings on either side of the curved entrance in pieces.js.
  for (const [x, z, X, Z] of [
    [2862, -1156, 2877, -1181],
    [2889, -1195, 2899, -1213],
    [2899, -1213, 2899, -1237],
    [2846, -1158, 2862, -1156],
    [2830, -1175, 2846, -1158],
  ]) {
    const w = Math.hypot(X - x, Z - z);
    const { block, panel, arch } = frame((x + X) / 2, 4, (z + Z) / 2, Math.atan2(Z - z, X - x));
    block(0, -2, -1, w + 1, 19, 5, ivory);
    for (const h of [2, 13, 16.8]) block(0, h, -1, w + 1, 0.6, 6, 0xfaf7ed);
    for (let u = 2; u < w; u += 4) {
      arch(u - w / 2, 3, 1.56, 2.3, 8);
      panel(u - w / 2, 14, 1.56, 2, 1.8, glass);
      block(u - w / 2 - 1.8, 2, 1.6, 0.6, 11, 0.8, ivory);
    }
  }
  // Cathedral facing Plaza Victoria and Nuestra Señora de los Dolores facing north.
  for (const cathedral of [true, false]) {
    const { block, arch, roof, p } = cathedral
      ? frame(-2543, 6, 1963, Math.PI / 2 + 0.21)
      : frame(3590, 6, -352, Math.PI + 0.16);
    const d = cathedral ? 66 : 40,
      w = cathedral ? 25 : 19,
      h = cathedral ? 17 : 14,
      v = d / 2;
    block(0, -3, 0, w, h + 3, d, stone);
    roof(0, h, 0, w + 1, 6, d + 1, slate);
    for (let j = -v + 3; j < v; j += 5)
      for (const side of [-1, 1]) {
        block((side * w) / 2, 3, j, 0.2, h - 6, 2, glass);
        block((side * w) / 2, 0, j - 2, 1, h, 1, ivory);
      }
    for (const u of [-6, 0, 6]) arch(u, 0, v + 0.1, 3.6, 7);
    const top = cathedral ? 38 : 24;
    for (const u of cathedral ? [9] : [-6, 6]) {
      block(u, 0, v - 2, 6, top, 7, ivory);
      for (const b of [7, top - 7, top]) block(u, b, v - 2, 7, 0.55, 8, stone);
      for (const b of [1, 9, top - 6]) arch(u, b, v + 1.6, 2.8, 5.5);
      block(u, top + 0.5, v - 2, 7, cathedral ? 5 : 4, 8, slate, 0.03);
      const peak = top + (cathedral ? 5 : 4);
      beam(p(u, peak, v - 2), p(u, peak + 3, v - 2), 0.15, slate);
      beam(p(u - 1, peak + 2, v - 2), p(u + 1, peak + 2, v - 2), 0.15, slate);
    }
    if (cathedral) {
      for (let i = 0; i < 16; i++) {
        const a = (i * Math.PI) / 8;
        const rim = t => p(2.1 * Math.cos(t), 12 + 2.1 * Math.sin(t), v + 0.1);
        tri(p(0, 12, v + 0.1), rim(a), rim(a + Math.PI / 8), glass);
        if (i % 2) continue;
        beam(p(0, 12, v + 0.2), p(2 * Math.cos(a), 12 + 2 * Math.sin(a), v + 0.2), 0.11, ivory);
      }
      const [x, y, z] = p(0, h, -13);
      cyl(x, z, y, y + 6, 8, 8, ivory);
      dome(x, z, y + 6, 8, 8, slate);
    }
  }
  // Teatro Municipal: bowed front, paired columns and fan of stairs.
  {
    const { block } = frame(3774, 6, -576, Math.PI / 2 + 0.16);
    block(0, -2, -3, 31, 21, 48, stone);
    block(0, 19, -10, 26, 4, 28, 0x827b71);
    for (let i = -2; i <= 2; i++) {
      const a = Math.PI / 2 + 0.16 + i * 0.16;
      const { block, arch, panel } = frame(3780 - Math.sin(a) * 35, 6, -575 + Math.cos(a) * 35, a);
      block(0, -1, -4, 6.5, 20, 9, 0xe4d5bb);
      arch(0, 6, 0.56, 3.3, 10);
      panel(0, 1, 0.56, 3, 4, 0x765841);
      for (const u of [-2.35, 2.35]) block(u, 1, 0.8, 0.68, 16, 1, ivory);
      for (const h of [5, 17, 19]) block(0, h, 0.65, 6.4, 0.65, 1.8, ivory);
      for (let j = 0; j < 5; j++) block(0, -1, j + 1, 7, 2 - j * 0.33, 1.3, stone);
    }
  }
  // Hotel Reina Victoria. Salmon masonry and a steep attic on both street fronts.
  for (let i = 0; i < 4; i++) {
    const { block, arch, panel } = frame(-3521, 6, 1087, -0.5 + (i * Math.PI) / 2);
    if (!i) {
      block(0, -3, 0, 25, 17, 25, 0xd48f78);
      block(0, 14, 0, 25.5, 4, 25.5, 0x974e3f, 0.8);
    }
    for (const h of [1, 5, 9, 13.7]) block(0, h, 12.5, 25, 0.42, 1, 0xf2c7a3);
    for (let u = -10; u <= 10; u += 4) {
      arch(u, 0.5, 12.6, 2.4, 4);
      for (const h of [5.6, 9.8]) panel(u, h, 12.6, 1.7, 3, glass);
      block(u, 14, 11, 2.4, 2.8, 2.7, 0xd49b7e);
      panel(u, 14.4, 12.4, 1.5, 2, glass);
      block(u + 1.8, 5, 12.6, 0.4, 9, 0.5, 0xf1c5a5);
    }
  }
  // Three matching towers facing El Sol. Follow each bent balcony line.
  for (const [x, z] of [
    [3622, -2138],
    [3649, -2206],
    [3670, -2274],
  ]) {
    const line = [
      [x, z],
      [x - 17, z - 23],
      [x - 14, z - 27],
      [x + 12, z - 31],
    ];
    for (let j = 1; j < line.length; j++) {
      const [u, v] = line[j - 1],
        [U, V] = line[j],
        w = Math.hypot(U - u, V - v);
      const { block, panel } = frame((u + U) / 2, 6.6, (v + V) / 2, Math.atan2(v - V, u - U));
      block(0, -2, -0.7, w + 0.5, 49.5, 3, ivory);
      for (let k = 0; k < 16; k++) {
        const h = k * 2.94;
        panel(0, h + 0.3, 0.85, w, 2.4, glass);
        block(0, h, 1, w + 0.65, 0.68, 2.3, ivory);
        if (!lite) panel(0, h + 0.68, 2.1, w, 0.52, 0x889da0);
      }
      for (let u = -w / 2; u <= w / 2; u += 5) block(u, 0, 0.92, 0.48, 47, 0.5, ivory);
    }
  }
  // Mall Marina. Brick cladding, glazed entrances and roof lights.
  for (const [x, z, w, d, y] of [
    [3981, -2360, 83, 85, 32.3],
    [4091, -2339, 84, 90, 32.3],
    [4186, -2212, 97, 95, 14.3],
  ]) {
    const { block } = frame(x, y, z, 0.15);
    for (const side of [-1, 1]) {
      block(0, -24, (side * d) / 2, w, 24, 4, 0xb77553);
      block(0, -1, (side * d) / 2, w + 1, 1.4, 5, ivory);
      block(0, -17, side * (d / 2 + 2), 18, 16, 2, 0x395762);
      for (let u = -8; u <= 8; u += 4) block(u, -17, side * (d / 2 + 3), 0.55, 16, 0.5, ivory);
      for (const h of [-14, -7]) block(0, h, side * (d / 2 + 2), w, 0.38, 0.6, stone);
      block((side * w) / 2, -24, 0, 4, 24, d, 0xb77553);
      block(side * (w / 2 + 2), -17, 0, 2, 16, 24, glass);
      for (const h of [-14, -7]) block(side * (w / 2 + 2), h, 0, 0.6, 0.38, d, stone);
      block((side * w) / 2, -1, 0, 5, 1.4, d, ivory);
    }
    for (let j = -1; j <= 1; j++) block(j * 17, 0, 0, 9, 2, 48, 0x84999b, 0.78);
  }
  // Larraguibel and Huaso. Bronze silhouette above the reflecting pool.
  {
    const x = 3684,
      z = -2585,
      y = height(x, z);
    const { p, block } = frame(x, y, z, 1.2),
      bronze = 0x384a41;
    cyl(x, z, y - 0.7, y + 0.45, 10, 10, stone, 32);
    cyl(x, z, y + 0.45, y + 0.52, 9.3, 9.3, 0x548987, 32);
    cyl(x, z, y + 0.52, y + 2, 3.8, 3.8, 0x606a64, 20);
    const stroke = (r, ...points) => {
      for (let i = 1; i < points.length; i++) beam(p(...points[i - 1]), p(...points[i]), r, bronze);
    };
    stroke(0.65, [0, 2, 0], [0.6, 4.6, 0], [0, 6, 0]);
    stroke(0.76, [1.8, 5.7, 0], [-1.3, 7.2, 0]);
    stroke(0.48, [-1.3, 7.2, 0], [-2.5, 8.8, 0], [-3.6, 8.1, 0]);
    stroke(0.28, [1.8, 6, 0], [3.2, 5.6, 0], [4, 4, 0]);
    for (const s of [-0.45, 0.45]) {
      stroke(0.19, [-1.4, 7, s], [-2.8, 6.7 + s, s], [-2.4, 6 + s, s]);
      stroke(0.22, [1.6, 5.8, s], [1.5 + s, 4.4, s], [2.3 + s, 3, s]);
    }
    stroke(0.4, [0.5, 7.1, 0], [-0.9, 8.4, 0]);
    stroke(0.17, [-0.9, 8.4, 0], [-2, 8, 0]);
    block(-1.1, 8.6, 0, 0.7, 0.8, 0.7, bronze);
  }
}
