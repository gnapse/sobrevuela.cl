// Bearings increase clockwise from north. Place signs last, in gaps between names.
const compass = ['N', 'E', 'S', 'O'].map((name, i) => ({ name, a: i * 90 }));
export function horizon(s, names, bearings = compass) {
  const q = new s.T.Vector3();
  const signs = bearings.map(({ name, a, city, text }) => {
    const el = document.createElement('span'),
      b = document.createElement('b'),
      angle = (a * Math.PI) / 180;
    b.textContent = name;
    el.className = city ? 'sign city' : 'sign';
    el.append(b);
    if (text) el.append(' ' + text);
    document.getElementById('labels').append(el);
    return { el, city, at: new s.T.Vector3(Math.sin(angle), 0, -Math.cos(angle)) };
  });
  return (boxes, under) => {
    const c = s.cam.position;
    for (const g of signs) {
      q.copy(g.at).multiplyScalar(60000).add(c);
      q.y -= 240;
      q.project(s.cam);
      const w = (g.w ||= g.el.offsetWidth),
        x = ((q.x + 1) / 2) * innerWidth,
        y0 = ((1 - q.y) / 2) * innerHeight - 22;
      let y;
      if (
        q.z < 1 &&
        x > w / 2 + 4 &&
        x < innerWidth - w / 2 - 4 &&
        y0 > (g.city ? 40 : -innerHeight * 0.35) &&
        y0 < innerHeight - 60 &&
        // Compass letters indicate a bearing, even when mountains hide the horizon.
        (!g.city || names.clear(g, s.seen(c.x + g.at.x * 25000, c.y + 200, c.z + g.at.z * 25000)))
      ) {
        const top = Math.max(y0, 44);
        // A row of summits can fill the entire horizon. Keep the exact
        // bearing and look for room in the sky above their names.
        y = [top, top - 34, top + 34, top - 68, top + 68, top - 102, top - 136].find(
          y =>
            y > 40 &&
            y < innerHeight - 60 &&
            !under(x, y, w) &&
            !boxes.some(b => Math.abs(b[0] - x) < (b[2] + w) / 2 + 8 && Math.abs(b[1] - y) < 34),
        );
      }
      names.show(g, y !== undefined, x, y);
      if (y === undefined) continue;
      boxes.push([x, y, w]);
      g.el.style.transform = `translate(${x}px,${y}px) translate(-50%,-100%)`;
    }
  };
}
