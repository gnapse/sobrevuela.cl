// Metres east and south of Costanera Center. The same centre line cuts the ground and locates the retaining walls.
const slope = 0.132;
const axis = z => -4954 + (z - 2034) * slope;
export const trench = `if(vW.z>1880. && vW.z<2650. && abs(vW.x-(${axis(2034)}.+(vW.z-2034.)*${slope}))<22.) discard;`;
export const overRoad = (x, z) => z > 1880 && z < 2650 && Math.abs(x - axis(z)) < 22;

// Batch the coloured faces of each site in one mesh.
export function central(T, scene, patch, ground) {
  const material = patch(new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }));
  const stone = 0xb9b6ae,
    metal = 0x899197,
    glass = 0x425864,
    asphalt = 0x48484a,
    white = 0xdcdad2;
  const pos = [],
    colors = [],
    indices = [],
    color = new T.Color();
  function face(c, a, b, d, e) {
    const n = pos.length / 3;
    pos.push(...a, ...b, ...d, ...e);
    color.setHex(c);
    for (let i = 0; i < 4; i++) colors.push(color.r, color.g, color.b);
    indices.push(n, n + 1, n + 2, n, n + 2, n + 3);
  }
  function finish() {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
    g.setIndex(indices.slice());
    g.computeVertexNormals();
    const mesh = new T.Mesh(g, material);
    mesh.castShadow = mesh.receiveShadow = true;
    scene.add(mesh);
    pos.length = colors.length = indices.length = 0;
  }
  function block(at, c, x, z, w, d, y, h) {
    const corners = [
      [x - w / 2, z - d / 2],
      [x + w / 2, z - d / 2],
      [x + w / 2, z + d / 2],
      [x - w / 2, z + d / 2],
    ];
    const low = corners.map(([u, v]) => at(u, v, y)),
      high = corners.map(([u, v]) => at(u, v, h));
    face(c, ...high);
    face(c, ...low);
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      face(c, low[i], low[j], high[j], high[i]);
    }
  }
  function site(x, z, a) {
    const y = ground(x, z),
      s = Math.sin(a),
      c = Math.cos(a);
    return (u, v, h) => [x + c * u + s * v, y + h, z - s * u + c * v];
  }
  // Arena. The shallow cap is made up of radial panels above a clerestory.
  const arena = site(-5032, 5160, 0.069);
  const polar = (i, r, h) => arena(r * Math.cos((i * Math.PI) / 48), r * Math.sin((i * Math.PI) / 48), h);
  for (let i = 0; i < 96; i++) {
    function band(c, r, y, R, Y) {
      face(c, polar(i, r, y), polar(i + 1, r, y), polar(i + 1, R, Y), polar(i, R, Y));
    }
    band(0x807f79, 54, -3, 54, 5);
    band(glass, 54, 5, 54, 14);
    for (const h of [5, 9, 13]) band(stone, 54.5, h, 54.5, h + 0.8);
    band(stone, 54, 14, 56, 16);
    band(0x51575c, 56, 16, 56, 18);
    band(white, 56, 18, 57, 18.8);
    for (let k = 0; k < 12; k++) {
      const h = j => 18.8 + 12 * (1 - (j / 12) ** 2);
      band([0xc3c6c5, 0xbec2c2, 0xb8bdbd, 0xbec2c2][i % 4], (57 * k) / 12, h(k), (57 * (k + 1)) / 12, h(k + 1));
    }
    if (i % 2 === 0) face(stone, polar(i, 53, 0), polar(i, 56, 0), polar(i, 55, 15), polar(i, 53, 15));
  }
  for (const side of [-1, 1]) {
    block(arena, stone, 0, side * 56, 40, 16, -2, 9);
    block(arena, metal, 0, side * 56, 41, 17, 9, 9.6);
  }
  block(arena, stone, -78, 0, 55, 15, -2, 6);
  block(arena, metal, -78, 0, 56, 16, 6, 6.5);
  for (const side of [-1, 1]) {
    block(arena, glass, -78, side * 7.55, 54, 0.16, 1, 5);
    for (let x = -103; x < -52; x += 5) block(arena, stone, x, side * 7.65, 0.5, 0.4, 0, 6);
  }
  finish();

  // Pedro Montt entrance at the north end of the court. A high canopy spans the opening.
  const court = site(-4541.5, 6431.5, 0.086),
    box = (...args) => block(court, ...args);
  box(0x96938b, 0, 0, 155, 184, -3, 0.55);
  for (let z = -72; z < 65; z += 8) box(0x797a77, 0, z, 100, 0.22, 0.55, 0.59);
  for (let x = -40; x <= 40; x += 8) box(0x797a77, x, 0, 0.22, 160, 0.55, 0.59);
  box(stone, 0, -18, 11, 77, 0.55, 0.74);
  box(0x55747b, 0, -18, 9, 75, 0.74, 0.79);
  for (const side of [-1, 1]) {
    const x = side * 63;
    box(glass, x, 0, 26, 180, 0, 30);
    for (const u of [x - 13, x + 13]) {
      for (let z = -90; z <= 90; z += 6) box(stone, u, z, 2.6, 0.52, 0, 30.5);
      for (let y = 6; y <= 30; y += 4) box(white, u, 0, 2, 181, y - 0.4, y);
    }
    for (const z of [-90, 90]) {
      for (let j = -12; j <= 12; j += 6) box(stone, x + j, z, 0.65, 2, 0, 30);
      for (let y = 6; y <= 30; y += 4) box(stone, x, z, 27, 2, y - 0.5, y);
    }
    for (const z of [-60, 0, 60]) box(stone, x + side * 13, z, 4, 8, 0, 31);
    box(0x898681, x, 0, 27, 180, 30, 30.6);
    for (let z = -80; z <= 80; z += 20) box(stone, x, z, 7, 11, 30.6, 33);
    box(0x99452e, x, 0, 30, 184, 33, 33.8);
    box(0xbdbdb8, x, 0, 30, 184, 33.8, 34.4);
    for (let j = -12; j <= 12; j += 3) box(0xa8a8a3, x + j, 0, 0.18, 184, 34.4, 34.54);
    for (let j = -70; j <= 70; j += 28) box(metal, x, j, 4, 12, 34.4, 34.9);
  }
  box(glass, 0, 78, 100, 26, 0, 30);
  for (const z of [65, 91]) {
    for (let x = -48; x <= 48; x += 6) box(stone, x, z, 0.6, 2, 0, 30);
    for (let y = 6; y <= 30; y += 4) box(white, 0, z, 100, 2, y - 0.4, y);
  }
  box(stone, 0, 78, 100, 28, 30, 31);
  box(0x99452e, 0, -81, 100, 22, 32.5, 33.8);
  box(0xbdbdb8, 0, -81, 100, 22, 33.8, 34.4);
  for (let x = -48; x <= 48; x += 6) box(metal, x, -82, 0.3, 9, 0.5, 5.3);
  box(0x83969b, 0, -82, 99, 10, 5.3, 5.6);
  finish();

  // Each row describes a cross-section. Join adjacent rows without gaps on curves.
  function road(rows, half, lanes, below = false) {
    for (let i = 1; i < rows.length; i++) {
      const a = rows[i - 1],
        b = rows[i];
      const strip = (c, l, r, h = 0, H = h) => face(c, a(l, h), b(l, h), b(r, H), a(r, H));
      strip(asphalt, -half, half);
      for (const sign of [-1, 1]) {
        const edge = sign * half;
        if (!below) strip(stone, edge, edge, -1.25, 0.85);
        strip(white, edge - sign * 0.85, edge - sign * 0.68, 0.05);
        if (!below) strip(stone, edge, edge - sign * 0.36, 0.85);
      }
      if (!below) strip(0x777470, -half, half, -1.25);
      if (i % 2)
        for (let k = 1; k < lanes; k++) {
          const u = half * ((2 * k) / lanes - 1);
          strip(white, u - 0.095, u + 0.095, 0.055);
        }
    }
  }
  const depthAt = z => Math.min(6.7, (z - 1880) * 0.07, (2650 - z) * 0.085);
  const rows = [];
  for (let z = 1880; z <= 2650; z += 5) {
    const x = axis(z),
      depth = depthAt(z);
    const row = (u, h) => [x + u, ground(x + u, z) - depth + h, z];
    rows.push(row);
    if (rows.length > 1) {
      const prev = rows.at(-2);
      face(0x756e62, prev(-8, 0), row(-8, 0), row(8, 0), prev(8, 0));
      for (const sign of [-1, 1]) {
        const at = (u, h) => row(sign * u, h),
          before = (u, h) => prev(sign * u, h);
        // Santa Ana platforms in the median. North of the station the tracks go underground.
        if (z >= 2335 && z <= 2560) {
          for (const u of [2.1, 3.6])
            face(metal, before(u, 0.16), at(u, 0.16), at(u + 0.18, 0.16), before(u + 0.18, 0.16));
          face(stone, before(4.6, 0.8), at(4.6, 0.8), at(7.9, 0.8), before(7.9, 0.8));
          if (z % 15 === 0) block(site(x + sign * 6, z, 0), stone, 0, 0, 0.55, 0.55, -depth, -depth + 5);
          if (z < 2440 || z > 2455) {
            face(0x90999b, before(0, 5.4), at(0, 5.4), at(8, 4.8), before(8, 4.8));
            face(white, before(8, 4.8), at(8, 4.8), at(8, 4.45), before(8, 4.45));
          }
        }
        const top = depth + 0.9,
          last = depthAt(z - 5) + 0.9;
        face(stone, before(22, 0), at(22, 0), at(22, top), before(22, last));
        face(white, before(22, last), at(22, top), at(22.55, top), before(22.55, last));
        face(stone, before(22.55, last), at(22.55, top), at(22.55, top - 1.4), before(22.55, last - 1.4));
        face(stone, before(8, 0), at(8, 0), at(8, 0.85), before(8, 0.85));
      }
    }
  }
  // Service structure south of San Pablo.
  block(site(axis(2093), 2093, Math.atan(slope)), stone, 0, 0, 10, 35, -7, -2);
  for (const side of [-1, 1])
    road(
      rows.map(row => (u, h) => row(side * 15 + u, h)),
      7,
      3,
      true,
    );
  finish();
  // San Pablo, Rosas, Santo Domingo, Catedral and Compañía.
  for (const [z, slope, width] of [
    [2034, -0.061, 9],
    [2182, -0.094, 6],
    [2320, -0.16, 6],
    [2446, -0.138, 8],
    [2562, -0.136, 7],
  ]) {
    const x = axis(z);
    const deck = Array.from({ length: 13 }, (_, i) => {
      const u = (i - 6) * 4.5;
      return (v, h) => [x + u, ground(x + u, z + u * slope) + 0.16 + 0.48 * (1 - (u / 27) ** 2) + h, z + u * slope + v];
    });
    road(deck, width, z === 2034 ? 4 : 2);
    for (const side of [-1, 1]) {
      const pier = site(x + side * 6, z + side * 6 * slope, 0);
      block(pier, stone, 0, 0, 1.4, width * 1.65, -8, -0.55);
      for (let i = 1; i < deck.length; i++) {
        const a = deck[i - 1],
          b = deck[i],
          v = side * width;
        face(stone, a(v, 0.2), b(v, 0.2), b(v - side * 2, 0.2), a(v - side * 2, 0.2));
        face(metal, a(v, 1.25), b(v, 1.25), b(v, 1.42), a(v, 1.42));
        const post = site(a(v, 0)[0], a(v, 0)[2], 0);
        block(post, metal, 0, 0, 0.16, 0.16, 0.7, 1.5 + a(v, 0)[1] - post(0, 0, 0)[1]);
        if (z === 2034) {
          face(0x77818a, a(v, -1.18), b(v, -1.18), b(v, -0.4), a(v, -0.4));
          if (i % 3 === 2) {
            block(post, metal, 0, 0, 0.2, 0.2, 0, 7);
            block(post, white, 0, -side, 0.32, 2.3, 6.85, 7.15);
          }
        }
      }
    }
  }
  finish();
  // Costanera Norte over Ruta 5. Follow both mapped carriageways.
  for (const points of [
    [
      [-5432, 1335],
      [-5358, 1370],
      [-5304, 1391],
      [-5266, 1401],
      [-5170, 1413],
      [-5134, 1420],
      [-5104, 1428],
      [-5074, 1440],
      [-5018, 1467],
      [-4923, 1485],
    ],
    [
      [-5440, 1317],
      [-5333, 1367],
      [-5303, 1378],
      [-5259, 1389],
      [-5151, 1403],
      [-5116, 1412],
      [-5074, 1426],
      [-5002, 1457],
      [-4923, 1480],
    ],
  ]) {
    const curve = new T.CatmullRomCurve3(points.map(([x, z]) => new T.Vector3(x, 0, z)));
    const deck = curve.getSpacedPoints(100).map(({ x, z }, i) => {
      const t = curve.getTangentAt(i / 100),
        height = 0.1 + 8 * Math.min(1, i / 32, (100 - i) / 32);
      const y = ground(x, z) + height;
      if (i % 8 === 0 && height > 3 && Math.abs(x + 5158) > 29) {
        const pier = site(x, z, -Math.atan2(t.z, t.x));
        block(pier, stone, 0, 0, 2, 4, -2, height - 1);
        block(pier, stone, 0, 0, 2.6, 10, height - 2, height - 1);
      }
      return (u, h) => [x - u * t.z, y + h, z + u * t.x];
    });
    road(deck, 6, 3);
  }
  finish();
}
