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
  Salud: '#ff9999',
  Transporte: '#8ce5fe',
  'Puerto y navegación': '#8ce5fe',
  Deportes: '#94e3ad',
  'Parques y paseos': '#94e3ad',
  'Patrimonio y turismo': '#ffce81',
  'Educación y servicios': '#c8b8ff',
};

export function labels(s, places, go, hands) {
  const layer = document.getElementById('labels');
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
      b.onclick = () => go(p);
      b.onkeydown = e => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          go(p);
        }
      };
      layer.append(b);
      const [x, z] = anchors[p.id] ?? [p.x, p.z];
      const pos = new s.T.Vector3(x, s.ground(x, z) + (p.height ?? labelHeight[p.id] ?? 11), z);
      return { p, b, pos, shown: false };
    });
  const v = new s.T.Vector3();
  let measure = true;
  addEventListener('resize', () => (measure = true));
  return (now, chosen, flying) => {
    if (measure) {
      for (const t of list) t.w = t.b.offsetWidth;
      measure = false;
    }
    const W = innerWidth,
      H = innerHeight,
      rect = chosen && document.getElementById('card').getBoundingClientRect();
    // Framing exceptions belong to the selected view, not the whole time
    // its card remains open while exploring a different part of town.
    const framed = chosen && now.d < 220 && Math.hypot(now.x - chosen.x, now.z - chosen.z) < 65 ? chosen : null;
    const candidates = [];
    for (const t of list) {
      t.visible = false;
      const { p, pos, w } = t;
      const dist = pos.distanceTo(s.cam.position);
      if (dist > p.far || (p.id === 'aeropuerto' && s.cam.position.y < 330)) continue;
      if (p.group) {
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
        y < 29 ||
        (y < 94 &&
          (p.id !== 'aeropuerto' || x - w / 2 < document.getElementById('top').getBoundingClientRect().right + 10)) ||
        y > H - 79 ||
        !hands.room(x, y, w) ||
        underCard(rect, x, y, w) ||
        (x + w / 2 > W - 100 && y < 224)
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
  };
}
