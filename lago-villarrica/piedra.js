// Broken basalt, 15 m that repeat: r 0 in the joints and 1 on the blocks, gb: slope, a: a tone for each block
export const stones = (T, anisotropy) => {
  const n = 512,
    c = 38,
    rnd = (i, j, s) => {
      const v = Math.sin((((i % c) + c) % c) * 127.1 + (((j % c) + c) % c) * 311.7 + s * 74.7) * 43758.5453;
      return v - Math.floor(v);
    },
    h = new Float32Array(n * n),
    d = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      // Bent, so that no two joints are alike
      const w = (2 * Math.PI) / n,
        u = (x / n) * c + 0.5 * Math.sin(3 * w * x + 5 * w * y) + 0.22 * Math.sin(9 * w * y - 4 * w * x + 1),
        v = (y / n) * c + 0.5 * Math.sin(4 * w * x - 3 * w * y + 2) + 0.22 * Math.sin(8 * w * x + 6 * w * y),
        I = Math.floor(u),
        J = Math.floor(v);
      let a = 9,
        b = 9,
        k;
      for (let j = J - 1; j <= J + 1; j++)
        for (let i = I - 1; i <= I + 1; i++) {
          const p = u - i - 0.08 - 0.84 * rnd(i, j, 1),
            q = v - j - 0.08 - 0.84 * rnd(i, j, 2),
            e = Math.hypot(p, q) * (0.55 + 0.9 * rnd(i, j, 6));
          if (e < a) {
            b = a;
            a = e;
            k = [i, j, p, q];
          } else if (e < b) b = e;
        }
      const t = Math.min(1, (b - a) / (0.12 + 0.35 * rnd(k[0] + 3, k[1], 8))),
        s = t * t * (3 - 2 * t),
        [i, j, p, q] = k;
      // Each block has its own height and leans its own way
      h[y * n + x] = s * 0.45 + 0.5 * rnd(i, j, 3) + (rnd(i, j, 4) - 0.5) * p * 1.5 + (rnd(i, j, 5) - 0.5) * q * 1.5;
      d[(y * n + x) * 4] = s * 255;
      d[(y * n + x) * 4 + 3] = rnd(i, j, 7) * 255;
    }
  const at = (x, y) => h[(y & 511) * n + (x & 511)],
    by = v => 128 + Math.max(-127, Math.min(127, v * 420));
  for (let y = 0, i = 0; y < n; y++)
    for (let x = 0; x < n; x++, i += 4) {
      d[i + 1] = by(at(x + 1, y) - at(x - 1, y));
      d[i + 2] = by(at(x, y + 1) - at(x, y - 1));
    }
  const t = new T.DataTexture(d, n, n);
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.magFilter = T.LinearFilter;
  t.minFilter = T.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = anisotropy;
  t.needsUpdate = true;
  return t;
};
