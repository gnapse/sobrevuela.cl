// The coastline is open. For a polygon pass the first point again at the end.
export function distanceToLine(points) {
  const segments = points.slice(1).map(([x, y], i) => {
    const [a, b] = points[i],
      dx = x - a,
      dy = y - b;
    return { a, b, dx, dy, length2: dx * dx + dy * dy };
  });
  return (x, y) => {
    let best = Infinity;
    for (const { a, b, dx, dy, length2 } of segments) {
      const u = x - a,
        v = y - b;
      const t = length2 ? Math.min(1, Math.max(0, (u * dx + v * dy) / length2)) : 0;
      const rx = u - dx * t,
        ry = v - dy * t;
      best = Math.min(best, rx * rx + ry * ry);
    }
    return Math.sqrt(best);
  };
}
