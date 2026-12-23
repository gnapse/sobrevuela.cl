// The Earth as a sphere, in kilometres round its centre: y to the north pole, x to longitude 0
export const R = 6371,
  RAD = Math.PI / 180;
export const point = (lat, lon, h = 0) => {
  const a = lat * RAD,
    o = lon * RAD,
    r = R + h;
  return [r * Math.cos(a) * Math.cos(o), r * Math.sin(a), -r * Math.cos(a) * Math.sin(o)];
};
export const axes = (lat, lon) => {
  const a = lat * RAD,
    o = lon * RAD,
    s = Math.sin(a),
    c = Math.cos(a);
  return {
    east: [-Math.sin(o), 0, -Math.cos(o)],
    north: [-s * Math.cos(o), c, s * Math.sin(o)],
    up: [c * Math.cos(o), s, -c * Math.sin(o)],
  };
};
export const latlon = ([x, y, z]) => [Math.asin(y / Math.hypot(x, y, z)) / RAD, Math.atan2(-z, x) / RAD];
// Heights written by prep.py: two byte planes of differences, gzip. Returns metres
export const heights = async (blob, rows, cols, unit) => {
  let b = new Uint8Array(await blob.arrayBuffer());
  if (b[0] === 31 && b[1] === 139)
    b = new Uint8Array(await new Response(blob.stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
  const n = rows * cols,
    q = new Int32Array(n),
    z = new Float32Array(n);
  for (let r = 0, i = 0; r < rows; r++)
    for (let c = 0; c < cols; c++, i++) {
      const v = b[i] | (b[n + i] << 8),
        l = c ? q[i - 1] : 0,
        u = r ? q[i - cols] : 0,
        d = r && c ? q[i - cols - 1] : 0;
      q[i] = ((v >>> 1) ^ -(v & 1)) + l + u - d;
      z[i] = Math.max(0, q[i] * unit);
    }
  return z;
};
// A patch of ground: positions round its centre, map position, and how far each point must drop or rise to match the coarse layer. The border ring is a skirt that hides gaps
export const patch = (z, rows, cols, west, north, dx, dy, lift, base, skirt) => {
  const g = skirt ? 1 : 0,
    H = rows + 2 * g,
    W = cols + 2 * g,
    n = H * W,
    P = new Float32Array(n * 3),
    U = new Float32Array(n * 2),
    B = new Float32Array(n),
    I = new Uint32Array((H - 1) * (W - 1) * 6),
    c = point(north - (dy * (rows - 1)) / 2, west + (dx * (cols - 1)) / 2);
  let k = 0,
    rad = 0;
  for (let r = 0, i = 0; r < H; r++)
    for (let q = 0; q < W; q++, i++) {
      const a = Math.min(rows - 1, Math.max(0, r - g)),
        b = Math.min(cols - 1, Math.max(0, q - g)),
        edge = g && (r === 0 || q === 0 || r === H - 1 || q === W - 1),
        lat = north - a * dy,
        lon = west + b * dx,
        h = (z[a * cols + b] * lift) / 1000,
        p = point(lat, lon, h - (edge ? skirt : 0));
      for (let j = 0; j < 3; j++) P[i * 3 + j] = p[j] - c[j];
      rad = Math.max(rad, Math.hypot(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]));
      U[i * 2] = b / (cols - 1);
      U[i * 2 + 1] = 1 - a / (rows - 1);
      B[i] = base ? (base(lat, lon) * lift) / 1000 - h : 0;
      if (r < H - 1 && q < W - 1) {
        I[k++] = i;
        I[k++] = i + W;
        I[k++] = i + 1;
        I[k++] = i + 1;
        I[k++] = i + W;
        I[k++] = i + W + 1;
      }
    }
  return { P, U, B, I, c, rad };
};
export const sampler = (z, w) => {
  const dx = (w.east - w.west) / (w.cols - 1),
    dy = (w.north - w.south) / (w.rows - 1);
  return (lat, lon) => {
    const x = (lon - w.west) / dx,
      y = (w.north - lat) / dy,
      c = Math.min(w.cols - 2, Math.max(0, Math.floor(x))),
      r = Math.min(w.rows - 2, Math.max(0, Math.floor(y))),
      a = Math.min(1, Math.max(0, x - c)),
      b = Math.min(1, Math.max(0, y - r)),
      i = r * w.cols + c;
    return (z[i] * (1 - a) + z[i + 1] * a) * (1 - b) + (z[i + w.cols] * (1 - a) + z[i + w.cols + 1] * a) * b;
  };
};
