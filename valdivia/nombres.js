// Names that lie on the water, letter by letter along the river. The letters lean and shrink with the view, as if painted on it, but never so much that they are hard to read.
import * as T from 'three';
const SIZE = 24, // px of a letter as the page draws it; on screen it is scaled down from there
  GAP = 0.13,
  clamp = (v, a, b) => Math.min(b, Math.max(a, v)),
  q = new T.Vector3();
export function createNames(list, layer, scene) {
  const pen = document.createElement('canvas').getContext('2d');
  pen.font = `italic 600 ${SIZE}px system-ui,sans-serif`;
  const rivers = list.map(({ name, far, runs, two }) => {
    const n = [...name].map(c => pen.measureText(c).width + SIZE * GAP),
      wide = n.reduce((a, b) => a + b);
    let x = -wide / 2;
    const at = n.map(w => (x += w) - w / 2);
    return {
      far,
      wide,
      at,
      // px, pz: a metre along the river
      runs: runs.map(a => {
        const P = [];
        for (let i = 0; i < a.length; i += 3) P.push({ x: a[i], z: a[i + 1], w: a[i + 2] });
        P.forEach((p, i) => {
          const b = P[Math.min(P.length - 1, i + 1)],
            c = P[Math.max(0, i - 1)],
            l = Math.hypot(b.x - c.x, b.z - c.z) || 1;
          p.px = (b.x - c.x) / l;
          p.pz = (b.z - c.z) / l;
        });
        return P;
      }),
      tags: Array.from({ length: two === false ? 1 : 2 }, () => ({
        was: null,
        el: [...name].map(c => {
          const s = document.createElement('i');
          s.textContent = c;
          s.style.visibility = 'hidden';
          layer.append(s);
          return s;
        }),
      })),
    };
  });
  // boxes: labels already on screen. free(x, y, w): nothing of the page is there
  return (boxes, free) => {
    const W = innerWidth,
      H = innerHeight,
      cam = scene.cam.position,
      most = Math.min(W, H) < 600 ? 17 : 23,
      px = (x, z) => {
        const f = Math.hypot(x - cam.x, z - cam.z);
        q.set(x, -f * f * 6.7e-8, z).project(scene.cam);
        return q.z > 1 ? null : [((q.x + 1) / 2) * W, ((1 - q.y) / 2) * H];
      },
      hit = (x, y, w) =>
        boxes.some(b => Math.abs(b[0] - x) < (b[2] + w) / 2 + 6 && Math.abs(b[1] - 11 - y) < (b[3] ?? 13) + w / 2 + 3);
    for (const r of rivers) {
      // Where each point is on screen
      const C = [];
      for (const P of r.runs)
        P.forEach((p, i) => {
          p.s = Math.hypot(p.x - cam.x, cam.y, p.z - cam.z) < r.far * 1.3 ? px(p.x, p.z) : null;
          if (p.s && p.s[0] > 0 && p.s[0] < W && p.s[1] > 40 && p.s[1] < H) C.push([P, i, p]);
        });
      let other = null;
      for (const t of r.tags) {
        const L = [];
        for (const [P, i, p] of C) {
          const d = Math.hypot(p.x - cam.x, cam.y, p.z - cam.z);
          if (d > r.far || (other && Math.hypot(p.s[0] - other[0], p.s[1] - other[1]) < Math.max(W, H) * 0.42))
            continue;
          const e = clamp(d * 0.01, 1, 60),
            a = px(p.x + p.px * e, p.z + p.pz * e),
            b = px(p.x - p.pz * e, p.z + p.px * e);
          if (!a || !b) continue;
          let u = [(a[0] - p.s[0]) / e, (a[1] - p.s[1]) / e],
            v = [(b[0] - p.s[0]) / e, (b[1] - p.s[1]) / e];
          const l = Math.hypot(...u),
            m = Math.hypot(...v),
            // height of the water on screen, across the river
            high = (Math.abs(u[0] * v[1] - u[1] * v[0]) / l) * p.w;
          if (high < 8) continue;
          const size = clamp(high * 0.6, most * 0.56, most),
            up = Math.abs(u[1]) / l,
            k =
              (1 + Math.abs(p.s[0] / W - 0.5) * 1.6 + Math.abs(p.s[1] / H - 0.55) * 1.3) *
              (1 + 0.7 * up) *
              (most / size) ** 0.8 *
              (t.was?.p === p ? 0.5 : 1);
          L.push({ P, i, p, u: [u[0] / l, u[1] / l], v: [v[0] / m, v[1] / m], flat: m / l, size, k });
        }
        L.sort((a, b) => a.k - b.k);
        let done = null,
          tries = 14;
        for (const c of L) {
          if (!tries--) break;
          const s = c.size / SIZE;
          // Read from left to right. Near the vertical it stays as it was
          let way = Math.sign(c.u[0]) || 1;
          if (t.was?.p === c.p && Math.abs(c.u[0]) < 0.2) way = t.was.way;
          // Walk along the river on screen
          const walk = dir => {
              const o = [[0, c.p.s, c.p]];
              for (let j = c.i + dir, g = 0; g < r.wide * s && c.P[j]?.s; j += dir) {
                const a = o.at(-1)[1],
                  b = c.P[j].s;
                g += Math.hypot(b[0] - a[0], b[1] - a[1]);
                o.push([g, b, c.P[j]]);
              }
              return o;
            },
            walk1 = (o, g) => (o.find(e => e[0] >= g) ?? o.at(-1))[2],
            F = walk(way),
            B = walk(-way),
            pos = g => {
              const o = g < 0 ? B : F,
                w = Math.abs(g);
              let j = 1;
              while (j < o.length && o[j][0] < w) j++;
              if (j >= o.length) return null;
              const f = (w - o[j - 1][0]) / (o[j][0] - o[j - 1][0] || 1);
              return [
                o[j - 1][1][0] + (o[j][1][0] - o[j - 1][1][0]) * f,
                o[j - 1][1][1] + (o[j][1][1] - o[j - 1][1][1]) * f,
              ];
            },
            // A little smoother than the river itself: far away, its bends are steps of a few pixels
            soft = g => {
              const o = [-1.4, -0.7, 0, 0.7, 1.4].map(k => pos(g + k * c.size * 1.3));
              return o.every(Boolean) ? [0, 1].map(j => o.reduce((a, b) => a + b[j], 0) / 5) : null;
            },
            M = [];
          let last = null,
            bend = 0;
          for (const g of r.at) {
            const e = c.size * 1.6,
              p = soft(g * s),
              a = p && soft(g * s - e),
              b = a && soft(g * s + e);
            if (!b || !free(...p, 16) || hit(...p, c.size * 0.8)) break;
            const X = b[0] - a[0],
              Y = b[1] - a[1],
              l = Math.hypot(X, Y),
              h = Math.atan2(Y, X);
            // Not around a sharp bend: the letters would open like a fan
            let turn = last == null ? 0 : h - last;
            turn -= Math.round(turn / 2 / Math.PI) * 2 * Math.PI;
            bend += turn;
            if (l < e || Math.abs(turn) > 0.3 || Math.abs(bend) > 1.5) break;
            last = h;
            M.push([p[0], p[1], X / l, Y / l]);
          }
          if (M.length < r.at.length) continue;
          // Whole: no house or hill in front of its middle or its ends
          const E = [walk1(F, r.wide * s * 0.45), c.p, walk1(B, r.wide * s * 0.45)];
          if (!E.every(e => scene.seen(e.x, 3, e.z, 10))) continue;
          // The way down of a letter is across the river, but not too slanted
          let v = c.v;
          const tall = clamp(c.flat, 0.68, 1.05);
          M.forEach(([x, y, X, Y], i) => {
            let sx = v[0],
              sy = v[1];
            if (sx * -Y + sy * X < 0) {
              sx = -sx;
              sy = -sy;
            }
            sx = sx * 0.45 - Y * 0.55;
            sy = sy * 0.45 + X * 0.55;
            const l = Math.hypot(sx, sy) / (tall * s);
            t.el[i].style.transform = `matrix(${X * s},${Y * s},${sx / l},${sy / l},${x},${y}) translate(-50%,-50%)`;
          });
          done = c;
          t.was = { p: c.p, way };
          other = c.p.s;
          for (const [x, y] of M) boxes.push([x, y + 11, c.size, c.size * 0.55]);
          break;
        }
        if (!done) t.was = null;
        if (t.on !== !!done) {
          t.on = !!done;
          for (const e of t.el) e.style.visibility = done ? '' : 'hidden';
        }
        if (!done && !other) other = null;
      }
    }
  };
}
