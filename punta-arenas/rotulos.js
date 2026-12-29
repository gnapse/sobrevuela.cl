import { horizon } from '../portada/horizonte.js';
import { flightNames } from '../portada/firme.js';
import { streetNames, streetPoints } from '../portada/calles.js';
import { ways } from './trazados.mjs';
import { underCard } from '../portada/ficha.js';
const labelHeight = {
  catedral: 31,
  'sara-braun': 17,
  dreams: 44,
  'diego-de-almagro': 29,
  gobierno: 17,
  'jose-menendez': 18,
  'cabo-de-hornos': 29,
  inach: 17,
  montes: 22,
  'braun-menendez': 15,
  santuario: 22,
  'estadio-fiscal': 5,
  'tres-puentes': 4,
  aeropuerto: 6,
  teatro: 16,
  mercado: 17,
};
const anchors = {
  'cerro-cruz': [39075, -26538],
  muelles: [39914, -25827],
  santuario: [39975.5, -26999],
  aeropuerto: [44000, -43748],
};
const short = { aeropuerto: 'Aeropuerto Carlos Ibáñez del Campo', muelles: 'Muelle Stubenrauch' };
const colors = {
  'Ríos y lagunas': '#acf1ff',
  Salud: '#ff9999',
  Transporte: '#8ce5fe',
  'Puerto y navegación': '#8ce5fe',
  Deportes: '#94e3ad',
  'Parques y paseos': '#94e3ad',
  'Patrimonio y turismo': '#ffce81',
  'Educación y servicios': '#c8b8ff',
};

export function labels(s, places, go, hands, layers) {
  const layer = document.getElementById('labels');
  let moving = false;
  const visibility = flightNames(() => moving);
  const signs = horizon(s, visibility);
  const streets = ways.map(([name, rank, a]) => {
    const el = document.createElement('span');
    el.className = rank ? 'street' : 'street river';
    el.textContent = name;
    layer.append(el);
    // Selected avenues and rivers get a pin at the search destination instead.
    const point = places.find(p => p.name === name.replace('Av.', 'Avenida'));
    return { rank, point, pts: streetPoints(s, a), far: [2800, 1850, 1050, 540][rank], tags: [{ el }] };
  });
  const linear = new Set(streets.map(w => w.point).filter(Boolean));
  const clear = (x, y, z, skip) => {
    const c = s.cam.position,
      dx = c.x - x,
      dz = c.z - z;
    const length = Math.hypot(dx, dz);
    for (let d = skip; d < length; d += d < 150 ? 6 : 32) {
      const k = d / length,
        u = x + dx * k,
        v = z + dz * k;
      if (s.ground(u, v) + s.roof(u, v) > y + (c.y - y) * k) return false;
    }
    return true;
  };
  const list = places
    .filter(p => p.far)
    .map(p => {
      const b = document.createElement('span');
      b.className = p.group ? 'go point' : 'go';
      if (p.group) b.style.setProperty('--dot', colors[p.group] ?? '#fff2cb');
      b.role = 'button';
      b.tabIndex = 0;
      b.style.visibility = 'hidden';
      b.textContent = short[p.id] ?? p.name;
      b.onclick = e => go(p, e.detail === 0);
      b.onkeydown = e => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          go(p, true);
        }
      };
      layer.append(b);
      const [x, z] = anchors[p.id] ?? [p.x, p.z];
      const pos = new s.T.Vector3(x, s.ground(x, z) + (p.height ?? labelHeight[p.id] ?? 11), z);
      const category = p.group === 'Ríos y lagunas' ? 'water' : linear.has(p) ? 'streets' : 'sites';
      return { p, b, pos, category, shown: false };
    });
  const v = new s.T.Vector3();
  let measure = true;
  addEventListener('resize', () => (measure = true));
  return (now, chosen, flying) => {
    moving = flying;
    visibility.begin();
    if (measure) {
      for (const w of streets) for (const t of w.tags) t.w = t.el.offsetWidth;
      for (const t of list) t.w = t.b.offsetWidth;
      measure = false;
    }
    const W = innerWidth,
      H = innerHeight,
      rect = chosen && document.getElementById('card').getBoundingClientRect(),
      top = document.getElementById('top').getBoundingClientRect(),
      mini = document.getElementById('mini').getBoundingClientRect();
    const under = (x, y, w) =>
      (x - w / 2 < top.right + 6 && y < top.bottom + 30) ||
      (x + w / 2 > mini.left - 6 && y < mini.bottom + 28) ||
      !hands.room(x, y, w) ||
      underCard(rect, x, y, w);
    // Framing exceptions belong to the selected view, not the whole time
    // its card remains open while exploring a different part of town.
    const framed = chosen && now.d < 220 && Math.hypot(now.x - chosen.x, now.z - chosen.z) < 65 ? chosen : null;
    const candidates = [];
    for (const t of list) {
      t.visible = false;
      const { p, pos, w } = t;
      if (!layers[t.category] || (linear.has(p) && p !== chosen)) continue;
      const dist = pos.distanceTo(s.cam.position);
      if (dist > p.far || (p.id === 'aeropuerto' && s.cam.position.y < 330)) continue;
      if (p.id === 'laguna-lynch') {
        if (now.d < 950 || !clear(pos.x, pos.y, pos.z, 80)) continue;
      } else if (p.group) {
        // Keep the horizon clear, even when looking down a long street.
        if (flying || dist > now.d * 2.15 + 65) continue;
      } else if (
        p === chosen ||
        (framed?.cat === 'centro' && framed.d < 120 && p.cat !== 'centro') ||
        (framed?.id === 'dreams' && p.id === 'muelles') ||
        (framed?.id === 'colon' && p.id === 'ancud')
      )
        continue;
      v.copy(pos).project(s.cam);
      if (v.z <= 0 || v.z >= 1) continue;
      const x = ((1 + v.x) * W) / 2,
        y = ((1 - v.y) * H) / 2 - 15;
      if (
        x < w / 2 + 5 ||
        x > W - w / 2 - 5 ||
        y < (p.id === 'aeropuerto' || p.id === 'laguna-lynch' ? 29 : 94) ||
        y > H - 79 ||
        under(x, y, w)
      )
        continue;
      t.x = x;
      t.y = y;
      // Preserve familiar labels through small camera movements. Give the
      // selected point priority over all neighbours, even in the plaza.
      t.score =
        (p === chosen ? -5 : p.group ? 1 : 0) + dist / p.far + 0.7 * (v.x * v.x + v.y * v.y) - (t.shown ? 0.19 : 0);
      candidates.push(t);
    }
    candidates.sort((a, b) => a.score - b.score);
    const screen = [];
    const cap = Math.min(14, Math.max(5, Math.floor((W * H) / 61000)));
    for (const t of candidates) {
      if (screen.some(u => Math.abs(u.x - t.x) < (u.w + t.w) / 2 + 22 && Math.abs(u.y - t.y) < 49)) continue;
      t.visible = true;
      screen.push(t);
      if (screen.length >= cap) break;
    }
    for (const t of list) {
      if (t.visible !== t.shown) {
        t.shown = t.visible;
        if (!t.visible) t.b.classList.remove('current');
        t.b.style.visibility = t.visible ? '' : 'hidden';
      }
      if (!t.visible) continue;
      t.b.classList.toggle('current', t.p === chosen);
      t.b.style.transform = 'translate(' + t.x + 'px,' + t.y + 'px) translate(-50%,-100%)';
    }
    const boxes = screen.map(t => [t.x, t.y, t.w, 36]);
    signs(boxes, under);
    streetNames(s, streets, {
      boxes,
      clear: (x, y, z) => clear(x, y, z, 10),
      show: visibility.show,
      near: now.d * 2.2 + 60,
      room: flying ? 0 : Math.min(8, Math.ceil(cap / 2)),
      enabled: w => layers[w.rank ? 'streets' : 'water'] && (!chosen || w.point !== chosen),
      free: (x, y, w) => x > w / 2 + 5 && x < W - w / 2 - 5 && y > 40 && y < H - 72 && !under(x, y, w),
      hit: (x, y, w, h) =>
        boxes.some(b => Math.abs(b[0] - x) < (b[2] + w) / 2 + 8 && Math.abs(b[1] - y) < Math.max(h, b[3] || 34)),
    });
  };
}
