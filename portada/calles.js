// Each sample gives a map position in metres and the direction of the street
// in degrees. Project both ends of the tangent so the text follows the street
// through turns and changes in perspective.
export function streetPoints(s, a) {
  const pts = [];
  for (let i = 0; i < a.length; i += 3) {
    const t = (a[i + 2] * Math.PI) / 180;
    pts.push({ x: a[i], y: s.ground(a[i], a[i + 1]) + 3, z: a[i + 1], dx: Math.cos(t) * 60, dz: Math.sin(t) * 60 });
  }
  return pts;
}

export function streetNames(s, streets, { boxes, free, hit, clear, show, near, room, enabled = () => true }) {
  const cam = s.cam.position,
    q = new s.T.Vector3(),
    W = innerWidth,
    H = innerHeight,
    px = v => [((v.x + 1) / 2) * W, ((1 - v.y) / 2) * H];
  for (const w of streets) {
    let C = null;
    for (const t of w.tags) {
      let ok = null;
      if (room > 0 && enabled(w)) {
        C ??= w.pts
          .map(p => [p, Math.hypot(p.x - cam.x, p.y - cam.y, p.z - cam.z)])
          .filter(c => c[1] < Math.min(w.far, near));
        const other = t !== w.tags[0] && w.tags[0].now,
          l = [];
        for (const [p, d] of C) {
          if (other && Math.hypot(p.x - other.x, p.z - other.z) < 1200) continue;
          q.set(p.x, p.y, p.z).project(s.cam);
          if (q.z > 1 || Math.abs(q.x) > 1 || Math.abs(q.y) > 1) continue;
          const [x, y] = px(q);
          if (other && Math.hypot(x - w.at[0], y - w.at[1]) < 350) continue;
          q.set(p.x - p.dx, p.y, p.z - p.dz).project(s.cam);
          if (q.z > 1) continue;
          const a = px(q);
          q.set(p.x + p.dx, p.y, p.z + p.dz).project(s.cam);
          if (q.z > 1) continue;
          const b = px(q);
          let X = b[0] - a[0],
            Y = b[1] - a[1];
          const n = Math.hypot(X, Y);
          // Too small on screen: 120 m of street must be a fair part of the length of the name
          if (n < t.w / (w.rank < 2 ? 7 : 4)) continue;
          if (X < 0 || (X < 1e-3 && Y > 0)) {
            X = -X;
            Y = -Y;
          }
          l.push({
            p,
            x,
            y,
            X: X / n,
            Y: Y / n,
            k: d * (t.now === p ? 0.5 : 1) * (1 + Math.abs(Y / n) * 0.8) * (1 + Math.hypot(x / W - 0.5, y / H - 0.5)),
          });
        }
        l.sort((a, b) => a.k - b.k);
        let tries = 6;
        for (const c of l) {
          const n = Math.max(1, Math.round(t.w / 22)),
            B = [];
          for (let i = 0; i <= n; i++) {
            const o = (i / n - 0.5) * t.w;
            B.push([c.x + c.X * o, c.y + c.Y * o + 10, 22, 24]);
          }
          if (!B.every(b => free(...b) && !hit(...b))) continue;
          if (!tries--) break;
          if (!clear(c.p.x, c.p.y, c.p.z, 28)) continue;
          ok = c;
          boxes.push(...B);
          break;
        }
      }
      t.now = ok?.p;
      show(t, !!ok, ok?.x, ok?.y);
      if (ok) {
        if (t === w.tags[0]) w.at = [ok.x, ok.y];
        room--;
        t.el.style.transform = `translate(${ok.x}px,${ok.y}px) translate(-50%,-50%) rotate(${Math.atan2(ok.Y, ok.X)}rad)`;
      }
    }
  }
}


// Draw after landmarks and water. The other labels reserve boxes at their bottom edge.
export function cityStreets(s, ways) {
  const layer = document.getElementById('labels');
  const streets = ways.map(([name, rank, samples]) => {
    const el = document.createElement('span');
    el.className = 'avenue';
    el.textContent = name;
    el.style.visibility = 'hidden';
    layer.append(el);
    return { rank, pts: streetPoints(s, samples), far: [0, 4500, 2400, 1000][rank], tags: [{ el }] };
  });
  return (boxes, under, distance, moving) => {
    if (!moving) {
      for (const street of streets) street.tags[0].w ||= street.tags[0].el.offsetWidth;
    }
    streetNames(s, streets, {
      boxes,
      free: (x, y, w) => x > 14 && x < innerWidth - 14 && y > 64 && y < innerHeight - 55 && !under(x, y, w),
      hit: (x, y, w) =>
        boxes.some(
          ([a, b, width, h]) => Math.abs(x - a) < (width + w) / 2 + 8 && Math.abs(y - b) < Math.max(30, h || 0),
        ),
      clear: s.seen,
      show: ({ el }, on) => {
        el.style.visibility = on ? '' : 'hidden';
      },
      near: distance < 300 ? 900 : Infinity,
      room: moving ? 0 : Math.min(innerWidth, innerHeight) < 600 ? 6 : 16,
    });
  };
}
