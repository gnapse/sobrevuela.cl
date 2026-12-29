// Use the same corners, spring line and pitch as the base mesh. The ridge
// intersects the two short sides of a gable, but none of a hipped roof.
export function eaves(houses, corners, base, h, rise, style, reach = 1) {
  const points = [];
  for (let i = 0; i < corners.length; i++) {
    const [x, z] = corners[i];
    points.push([x, z, base + h]);
    if (rise && i % 2) {
      const [X, Z] = corners[(i + 1) % 4];
      points.push([(x + X) / 2, (z + Z) / 2, base + h + rise]);
    }
  }
  houses.push({ points, base, h, style, reach });
}
