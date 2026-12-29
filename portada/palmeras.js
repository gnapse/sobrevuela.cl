// Normalised frond for the two detailed palm meshes. Coconut fronds are
// longer and more pendulous than the compact fans along the promenade.
export function frond(i, count, coconut = false) {
  const age = i / count;
  return {
    angle: i * 2.39996 + 0.13 * Math.sin(i * 4.2),
    length: (coconut ? 0.395 : 0.32) + 0.055 * Math.sin(i * 7.2),
    lift: (coconut ? 1 : 1.19) - age * (coconut ? 1.5 : 1.62) + 0.09 * Math.sin(i * 5.2),
  };
}

// Fold each blade along the rib. Both local builders supply their own
// triangle writer and colour format. Trunk bases remain on the local ground.
export function palmFan(x, y, z, radius, count, colors, triangle) {
  for (let i = 0; i < count; i++) {
    const { angle, length, lift } = frond(i, count);
    const a = angle + x * 0.73 + z * 0.18,
      c = Math.cos(a),
      s = Math.sin(a),
      r = (radius * length) / 0.32;
    const at = (t, w = 0) => [
      x + r * (t * c - w * s),
      y + r * (lift * t * 0.87 - 0.59 * t * t - Math.abs(w) * 0.38),
      z + r * (t * s + w * c),
    ];
    const base = at(0),
      mid = at(0.53),
      tip = at(1),
      left = at(0.48, -0.15),
      right = at(0.48, 0.15);
    const color = colors[i % colors.length];
    triangle(base, right, mid, color);
    triangle(mid, right, tip, color);
    triangle(base, mid, left, color);
    triangle(mid, tip, left, color);
  }
}
