// Low earthen buildings in the cityBlocks format. Use unglazed skin 0 for enclosure walls.
// A little variation in the earth render, with a darker band where the wall meets the ground.
export const earthen = {
  v: 'attribute vec2 fuv;attribute vec4 bc;varying vec4 vB;varying vec2 vF;',
  vm: 'vB=bc;vF=fuv*.02-vec2(0.,100.);',
  f: 'varying vec4 vB;varying vec2 vF;',
  col: `float grain=texture2D(uN,vF/13.).r-.5;
    float wear=texture2D(uN,vF/3.7).r-.5;
    float foot=vB.a>.2 ? smoothstep(.08,.86,vF.y+grain*.35) : 1.;
    diffuseColor.rgb=pow(vB.rgb,vec3(2.2))*(.73+.27*foot+grain*.32+wear*.18);`,
};

// Clockwise rings in x,z. The +z side of each local box points outside.
export function adobe({ box, quad }, houses, lite, fine) {
  const clay = [0xb4825e, 0xc89c74, 0xac7955, 0xd4b38c];
  for (const { points, base, h, seed, style } of houses) {
    const cap = clay[seed % 4],
      wood = [0x65412c, 0x52382b, 0x794833][seed % 3];
    for (let j = 0; j < points.length; j++) {
      const [x, z] = points[j],
        [X, Z] = points[(j + 1) % points.length],
        l = Math.hypot(X - x, Z - z);
      if (l < 0.55) continue;
      const a = Math.atan2(Z - z, X - x),
        c = Math.cos(a),
        s = Math.sin(a);
      const at = (u, y, v) => [x + u * c - v * s, base + y, z + u * s + v * c];
      const bar = (u, y, v, w, b, d, color) => box(...at(u, y, v), w, b, d, a, color);
      if (style !== 'adobe-shed') bar(l / 2, h - 0.11, -0.08, l + 0.12, 0.29, 0.39, cap);
      if (l < 3.4) continue;
      // Short exposed beam ends and a timber shade above some entrances.
      if (fine && !lite && l > 6 && (seed + j) % 4 === 0)
        for (let u = 0.6; u < l - 0.35; u += 1.2) bar(u, h - 0.36, 0.17, 0.13, 0.16, 0.48, wood);
      const bays = Math.max(1, Math.floor(l / 4.3));
      for (let i = 0; i < bays; i++) {
        const u = (l * (i + 0.5)) / bays,
          door = i === seed % bays && (seed + j) % 2 === 0;
        if (!door && (i + j + seed) % 3 === 0) continue;
        const w = door ? 1.48 : 0.78,
          bottom = door ? -0.25 : 1.16,
          top = door ? 2.31 : 2.08;
        const panel = (width, v, color) =>
          quad(
            at(u - width / 2, bottom, v),
            at(u + width / 2, bottom, v),
            at(u + width / 2, top, v),
            at(u - width / 2, top, v),
            color,
          );
        if (fine) panel(w + 0.18, 0.045, 0x382a22);
        panel(w, 0.07, door ? wood : 0x293031);
        if (!fine) continue;
        bar(u, top, 0.1, w + 0.53, 0.16, 0.31, wood);
        if (door && l > 5 && seed % 3 === 1) {
          bar(u, 2.57, 0.63, 2.85, 0.11, 1.27, 0x9a724c);
          for (const side of [-1, 1]) bar(u + side * 1.14, 2.42, 0.67, 0.13, 0.15, 1.43, wood);
        }
        if (!lite) {
          bar(u, bottom, 0.09, 0.064, top - bottom, 0.084, door ? 0x362620 : wood);
          if (!door) bar(u, bottom - 0.12, 0.12, w + 0.29, 0.12, 0.36, cap);
        }
      }
    }
  }
}
