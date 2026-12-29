// The worker writes transforms and linear RGB. Each tile shares two unit geometries on the GPU.
export function instances() {
  const boxes = [],
    planes = [];
  const linear = v => {
    const n = (v & 255) / 255;
    return n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4;
  };
  const write = (out, x, y, z, a, b, c, col) => {
    out.push(...a, 0, ...b, 0, ...c, 0, x, y, z, 1, linear(col >> 16), linear(col >> 8), linear(col));
  };
  const box = (x, y, z, w, h, d, t, col) => {
    const c = Math.cos(t),
      s = Math.sin(t);
    write(boxes, x, y + h / 2, z, [c * w, 0, s * w], [0, h, 0], [-s * d, 0, c * d], col);
  };
  const quad = ([x, y, z], [X, , Z], _corner, [, Y], col) => {
    const a = X - x,
      b = Z - z,
      l = Math.hypot(a, b);
    if (l) write(planes, x + a / 2, (y + Y) / 2, z + b / 2, [a, 0, b], [0, Y - y, 0], [-b / l, 0, a / l], col);
  };
  const beam = ([x, y, z], [X, Y, Z], r, col) => {
    const a = X - x,
      b = Y - y,
      c = Z - z,
      l = Math.hypot(a, c),
      d = Math.hypot(l, b);
    if (!l) return;
    const k = (2 * r) / l;
    write(
      boxes,
      x + a / 2,
      y + b / 2,
      z + c / 2,
      [a, b, c],
      [(-a * b * k) / d, (l * l * k) / d, (-c * b * k) / d],
      [-c * k, 0, a * k],
      col,
    );
  };
  const pack = data => {
    const count = data.length / 19,
      matrices = new Float32Array(count * 16),
      colors = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      for (let j = 0; j < 16; j++) matrices[i * 16 + j] = data[i * 19 + j];
      for (let j = 0; j < 3; j++) colors[i * 3 + j] = data[i * 19 + 16 + j];
    }
    return { matrices, colors };
  };
  return { box, quad, beam, finish: () => [pack(boxes), pack(planes)] };
}

// Keep the mesh builders out of the initial page bundle. Each worker only imports the styles it uses.
export function detailWorker(build) {
  self.onmessage = ({ data: { houses, lite, fine } }) => {
    const kit = instances();
    build(kit, houses, lite, fine);
    const layers = kit.finish();
    self.postMessage(
      layers,
      layers.flatMap(({ matrices, colors }) => [matrices.buffer, colors.buffer]),
    );
  };
}
