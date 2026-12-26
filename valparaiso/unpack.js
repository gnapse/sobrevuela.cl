// Reads the files written by pack.py
export const unpackRaw = async blob => {
  let b = new Uint8Array(await blob.arrayBuffer());
  // Some servers undo the gzip themselves
  if (b[0] === 31 && b[1] === 139)
    b = new Uint8Array(await new Response(blob.stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
  return b;
};
export const unpack = async blob => {
  const b = await unpackRaw(blob),
    n = new DataView(b.buffer).getUint32(0, true);
  return { head: JSON.parse(new TextDecoder().decode(b.subarray(4, 4 + n))), r: reader(b, 4 + n) };
};
const un = v => (v >>> 1) ^ -(v & 1);
export const reader = (b, p = 0) => {
  const raw = (n, k) => {
    const o = k > 2 ? new Uint32Array(n) : new Uint16Array(n);
    for (let j = 0; j < k; j++, p += n) for (let i = 0; i < n; i++) o[i] |= b[p + i] << (8 * j);
    return o;
  };
  return {
    raw,
    // running sum of differences; two-byte numbers wrap at 65536
    diff: (n, k) => {
      const a = raw(n, k),
        o = k > 2 ? new Int32Array(n) : a;
      let s = 0;
      for (let i = 0; i < n; i++) o[i] = s += un(a[i]);
      return o;
    },
    grid: (rows, cols, unit) => {
      const a = raw(rows * cols, 2),
        q = new Int32Array(a.length),
        z = new Float32Array(a.length);
      for (let r = 0, i = 0; r < rows; r++)
        for (let c = 0; c < cols; c++, i++) {
          const l = c ? q[i - 1] : 0,
            u = r ? q[i - cols] : 0,
            d = r && c ? q[i - cols - 1] : 0;
          q[i] = ((un(a[i]) << 16) >> 16) + l + u - d;
          z[i] = q[i] * unit;
        }
      return z;
    },
  };
};
