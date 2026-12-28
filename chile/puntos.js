// Points on the map that open a card: volcanoes and observatories, from puntos.mjs, and the epicentres that terremotos.js adds. Loaded when asked for
import * as T from 'three';
import { point } from './geo.mjs';
import { createCard } from '../portada/ficha.js';
import { VOLCANES, OBSERVATORIOS } from './puntos.mjs';
const ICONS = {
  volcano: '<path d="M2.5 20.5 9 5.5l3 2.2 3-2.2 6.5 15z"/>',
  quake:
    '<circle class=back cx=12 cy=12 r=9 /><circle class=slit cx=12 cy=12 r=9 /><circle class=mid cx=12 cy=12 r=4 />',
  observatory: '<path d="M4 20.5V13a8 8 0 0 1 16 0v7.5z"/><path class=slit d="M12 5v8"/>',
};
export const createPoints = s => {
  const box = document.getElementById('points'),
    card = createCard(),
    all = [];
  let frame = 0,
    open = null;
  // Each point is also a dot of the 3D scene that is never painted: the graphics card only tells if the ground leaves any of it in sight.
  // It counts as a little nearer than it is, because the ground is drawn from points 500 m apart, or 5 km far away
  const mat = new T.ShaderMaterial({
      colorWrite: false,
      depthWrite: false,
      transparent: true, // after the ground
      vertexShader: `void main(){vec4 p=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_PointSize=5.;float w=p.w,k=max(w-min(1.+.01*w,5.),.5*w);
 if(w>0.)p.z=(projectionMatrix[3][2]-projectionMatrix[2][2]*k)/k*w;gl_Position=p;}`,
      fragmentShader: 'void main(){gl_FragColor=vec4(1.);}',
    }),
    dot = new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(new Float32Array(3), 3));
  const probe = q => {
    const o = new T.Points(dot, mat);
    let gl, query;
    o.onBeforeRender = r => {
      if (q.asked) return;
      gl ??= r.getContext();
      query ??= gl.createQuery();
      gl.beginQuery(gl.ANY_SAMPLES_PASSED, query);
      q.asked = frame;
      q.now = true;
    };
    o.onAfterRender = () => {
      if (q.now) gl.endQuery(gl.ANY_SAMPLES_PASSED);
      q.now = false;
    };
    // The answer comes a frame or two later
    q.read = () => {
      if (!q.asked || !gl.getQueryParameter(query, gl.QUERY_RESULT_AVAILABLE)) return;
      q.seen = !!gl.getQueryParameter(query, gl.QUERY_RESULT);
      q.known = q.asked;
      q.asked = 0;
    };
    o.frustumCulled = false;
    o.visible = false;
    o.renderOrder = 9;
    o.userData.c = q.v;
    s.S.add(o);
    return o;
  };
  const show = (q, focus) => {
    card.show(q.data, {
      at: q.on && [q.x, q.y],
      focus,
      onclose: inside => {
        open = null;
        q.el.setAttribute('aria-expanded', false);
        if (inside) q.el.focus();
      },
    });
    open = q;
    q.el.setAttribute('aria-expanded', true);
    q.onshow?.(q.data);
  };
  // title: the name on the map, if it is not that of the card. onshow: called with the data when the card opens
  const layer = ({ points, kind, title, onshow, ...common }) => {
    const list = points.map(p => {
      const v = point(p.lat, p.lon, ((p.z ?? p.ele) * s.X.lift) / 1000 + 0.1),
        q = { v, onshow, data: { ...common, ...p }, seen: false, known: 0, asked: 0 };
      q.o = probe(q);
      // For the keyboard and screen readers. A finger or the mouse goes through it to the map, which calls tap(), so that a drag can start on a point
      const b = (q.el = document.createElement('button'));
      b.className = `pt ${kind} ${p.look ?? ''}`;
      b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden=true>${ICONS[kind]}</svg>`;
      b.setAttribute('aria-label', p.name);
      b.setAttribute('aria-expanded', false);
      b.style.visibility = 'hidden';
      b.onclick = () => show(q, true);
      box.append(b);
      all.push(q);
      q.name = {
        name: title?.(p) ?? p.name,
        kind: kind + ' go',
        rank: 0.4,
        far: kind === 'quake' ? 2100 : 900,
        spots: [v],
        point: q,
        open: () => show(q),
      };
      return q;
    });
    return { objects: list.map(q => q.o), names: list.map(q => q.name) };
  };
  const v = layer(VOLCANES),
    o = layer(OBSERVATORIOS);
  const near = (x, y, r) => {
    let best = null;
    for (const q of all) {
      const d = q.on ? Math.hypot(q.x - x, q.y - y) : r;
      if (d < r) {
        r = d;
        best = q;
      }
    }
    return best;
  };
  return {
    volcanes: v.objects,
    observatorios: o.objects,
    names: { volcanes: v.names, observatorios: o.names },
    all,
    // More points of the same kind as above
    add: layer,
    // Opens the card of a point that has an id
    open: id => show(all.find(q => q.data.id === id)),
    isOpen: id => card.open && open?.data.id === id,
    close: card.close,
    near,
    // Opens the card of the point there, or closes the open one
    tap: (x, y, r) => {
      const q = near(x, y, r);
      if (q && q !== open) show(q);
      else card.close();
    },
    // Before each picture
    next: () => frame++,
    // After it: puts the points on the screen
    place: () => {
      for (const q of all) {
        q.read();
        const p = q.o.visible && q.seen && s.project(q.v);
        q.on = !!p && Math.abs(p[0]) < 1 && Math.abs(p[1]) < 1;
        if (q.on) {
          q.x = ((p[0] + 1) / 2) * innerWidth;
          q.y = ((1 - p[1]) / 2) * innerHeight;
          q.el.style.transform = `translate(${q.x}px,${q.y}px) translate(-50%,-50%) scale(${Math.min(1, Math.max(0.55, 1.1 - p[2] / 2500)).toFixed(2)})`;
        }
        q.el.style.visibility = q.on ? '' : 'hidden';
      }
      if (open && !open.o.visible) card.close();
    },
    // While the camera rests. Returns true if there is something new to paint: an answer arrived, or belongs to an older picture
    waiting: () => {
      let more = false;
      for (const q of all) {
        if (!q.o.visible) continue;
        const was = q.seen;
        q.read();
        if (q.seen !== was || (!q.asked && q.known < frame)) more = true;
      }
      return more;
    },
  };
};
