import * as T from 'three';

// Sample the actual rendered triangles. On the cliff the coarser mobile mesh
// can be metres away from a bilinear sample of the full DEM.
export function highway(route, terrain, markings) {
  const { widthSegments: n, heightSegments: m } = terrain.parameters;
  const pos = terrain.attributes.position;
  function height(x, z) {
    const u = ((x + 9985) * n) / 29970,
      v = ((z + 17985) * m) / 35970;
    const i = Math.floor(u),
      j = Math.floor(v),
      a = u - i,
      b = v - j;
    const h = (dx, dz) => pos.getY((j + dz) * (n + 1) + i + dx);
    return a + b <= 1
      ? h(0, 0) * (1 - a - b) + h(1, 0) * a + h(0, 1) * b
      : h(1, 1) * (a + b - 1) + h(0, 1) * (1 - a) + h(1, 0) * (1 - b);
  }
  const xyz = [],
    uv = [],
    indices = [];
  for (const line of route) {
    const path = new T.CurvePath();
    for (let i = 1; i < line.length; i++)
      path.add(new T.LineCurve(new T.Vector2(...line[i - 1]), new T.Vector2(...line[i])));
    const length = path.getLength();
    const samples = [];
    for (let s = 0; s < length; s += 4) {
      const p = path.getPoint(s / length);
      const t = path
        .getPoint(Math.min(1, (s + 5) / length))
        .sub(path.getPoint(Math.max(0, (s - 5) / length)))
        .normalize();
      const side = new T.Vector2(-t.y, t.x);
      const at = d => p.clone().addScaledVector(side, d);
      const y = Math.max(
        ...[-5.5, 0, 5.5].map(d => {
          const q = at(d);
          return height(q.x, q.y);
        }),
      );
      samples.push({ s, at, y });
    }
    // A short smooth upper envelope keeps the deck clear of the mountainside.
    const base = xyz.length / 3;
    const section = [
      [-5.3, -23],
      [-5.3, 0.82],
      [-4.94, 0.82],
      [-4.94, 0],
      [4.94, 0],
      [4.94, 0.82],
      [5.3, 0.82],
      [5.3, -23],
    ];
    samples.forEach(({ s, at, y }, i) => {
      const neighbours = samples.slice(Math.max(0, i - 5), i + 6);
      const grade = Math.max(y, neighbours.reduce((h, q) => h + q.y, 0) / neighbours.length);
      const fade = Math.min(1, s / 60, (length - s) / 60);
      for (const [j, [d, h]] of section.entries()) {
        const q = at(d);
        xyz.push(q.x, grade + 0.36 + h - 6 * (1 - fade), q.y);
        uv.push(d, s);
        if (i && j) {
          const a = base + i * section.length + j,
            b = a - section.length;
          indices.push(a - 1, b - 1, b, a - 1, b, a);
        }
      }
    });
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(xyz, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  g.setIndex(indices);
  g.computeVertexNormals();
  const mat = new T.MeshLambertMaterial({ side: T.DoubleSide });
  mat.onBeforeCompile = s => {
    s.vertexShader =
      'varying vec2 lane;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n lane=uv;');
    s.fragmentShader =
      'varying vec2 lane;\n' +
      s.fragmentShader.replace(
        '#include <color_fragment>',
        `
      float w=abs(lane.x);
      float aa=clamp(fwidth(lane.x)*.6,.03,1.2);
      float mark=min(abs(w-4.),max(w,abs(mod(lane.y,12.)-6.)-2.4));
      float stripe=(1.-smoothstep(.075,.115+aa,mark))*.16/(.16+aa);
      diffuseColor.rgb=w>=4.939?vec3(.45,.421,.37):mix(vec3(.089,.097,.105),vec3(.94,.92,.82),stripe);
    `,
      );
  };
  const group = new T.Group();
  group.add(new T.Mesh(g, mat));
  // One batch of broken white lines, laid on the same triangles as the asphalt.
  const lines = [];
  for (let i = 0; i < markings.length; i += 4) {
    const [x, z, u, v] = markings.subarray(i, i + 4);
    if (Math.max(Math.abs(x), Math.abs(z), Math.abs(u), Math.abs(v)) > 9800) continue;
    const dx = (v - z) * 0.032,
      dz = (x - u) * 0.032;
    const at = (a, b) => [a, height(a, b) + 0.045, b];
    const a = at(x + dx, z + dz),
      b = at(x - dx, z - dz),
      c = at(u - dx, v - dz),
      d = at(u + dx, v + dz);
    lines.push(...a, ...b, ...c, ...a, ...c, ...d);
  }
  const paint = new T.BufferGeometry();
  paint.setAttribute('position', new T.Float32BufferAttribute(lines, 3));
  const white = new T.MeshBasicMaterial({
    color: 0xe5e2d4,
    side: T.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  white.onBeforeCompile = s => {
    s.fragmentShader = s.fragmentShader.replace(
      '#include <color_fragment>',
      `
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.105,.116,.128),smoothstep(250.,850.,1./gl_FragCoord.w));
      if(gl_FragCoord.w<1./850.)discard;
    `,
    );
  };
  group.add(new T.Mesh(paint, white));
  return group;
}
