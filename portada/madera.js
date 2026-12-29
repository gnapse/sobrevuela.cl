// Fascias, corner boards and narrow bargeboards. The house underneath supplies its own shingles and openings.
export function wood({ box, beam }, { points, base, h, w, d, seed, rise, overhang }, lite, fine) {
  const trim = [0xf0e3ca, 0xe2e3db, 0xbab8ac, 0x7b5941][seed % 4];
  const peakHeight = rise ?? Math.min(w * d > 260 ? 3.4 : 2.6, d * (w * d > 260 ? 0.13 : 0.23));
  for (let i = 0; i < 4; i++) {
    const [x, z] = points[i],
      [X, Z] = points[(i + 1) % 4],
      a = Math.atan2(Z - z, X - x);
    box(x, base, z, 0.18, h, 0.18, a, trim);
    if (i % 2 === 0) {
      const offset = overhang ?? (w * d > 260 ? 0.24 : 0.39);
      box(
        (x + X) / 2 - Math.sin(a) * offset,
        base + h - 0.24,
        (z + Z) / 2 + Math.cos(a) * offset,
        w + 0.6,
        0.19,
        0.13,
        a,
        trim,
      );
      if (fine && !lite) box(x - Math.sin(a) * 0.13, base, z + Math.cos(a) * 0.13, 0.08, h - 0.1, 0.1, a, 0x525657);
    } else if (fine) {
      const peak = [(x + X) / 2, base + h + peakHeight, (z + Z) / 2];
      for (const [u, v] of [
        [x, z],
        [X, Z],
      ])
        beam([u, base + h, v], peak, 0.1, trim);
    }
  }
}
