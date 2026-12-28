// The ground of the port: one paved deck with straight walls, over the outline read in the image (muelles.mjs). The slabs, the stains and the lines are drawn by the shader, so they are sharp at any distance. On top, by hand from photos: the wall and the blocks of the breakwater, bollards, fenders and lamps
import * as T from 'three';
import { col } from '../portada/palafitos.js';
import PORT from './muelles.mjs';
export const TOP = 3.2;
const n1 = v => v.toFixed(1);
export const createDeck = ({ S, patch }) => {
  const P = PORT.deck.map(([x, n]) => new T.Vector2(x, n)),
    pos = [],
    nor = [];
  for (const t of T.ShapeUtils.triangulateShape(P, [])) {
    const [a, b, c] = t.map(i => P[i]),
      up = (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x) > 0;
    for (const q of up ? [a, b, c] : [a, c, b]) (pos.push(q.x, TOP, -q.y), nor.push(0, 1, 0));
  }
  const wind = T.ShapeUtils.area(P) > 0;
  P.forEach((p, i) => {
    let a = p,
      b = P[(i + 1) % P.length];
    if (!wind) [a, b] = [b, a];
    const l = a.distanceTo(b),
      n = [(b.y - a.y) / l, 0, (b.x - a.x) / l];
    for (const [q, y] of [[a, -3], [b, -3], [b, TOP], [a, -3], [b, TOP], [a, TOP]]) pos.push(q.x, y, -q.y), nor.push(...n); // prettier-ignore
  });
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3));
  // The nearest berth gives the direction of the slabs. e: metres from its edge, s: metres along it
  const seg = PORT.berths.map(([a, b]) => {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    return `B(vec2(${n1(a[0])},${n1(-a[1])}),vec2(${((b[0] - a[0]) / l).toFixed(5)},${(-(b[1] - a[1]) / l).toFixed(5)}),${n1(l)});`;
  });
  const m = patch(new T.MeshLambertMaterial(), {
    v: 'varying vec3 vN2;',
    vm: 'vN2=normal;',
    f: `varying vec3 vN2;float qe,qs,qd;vec2 qp;
void B(vec2 a,vec2 u,float l){vec2 p=qp-a;float s=dot(p,u),t=clamp(s,0.,l),d=length(p-u*t);if(d<qd){qd=d;qs=s;qe=abs(dot(p,vec2(-u.y,u.x)));if(s<0.||s>l)qe=max(qe,d*.72);}}
float h2(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*43.7);}
float ln(float d,float w,float px){return clamp((w-abs(d))/px+.5,0.,1.)*min(1.,2.*w/px);}`,
    col: `vec3 c;float dc=length(vW-cameraPosition),near=1.-smoothstep(150.,900.,dc),mid=1.-smoothstep(900.,4000.,dc);
if(vN2.y>.5){qp=vW.xz;qd=1e9;${seg.join('')}
float px=max(length(dFdx(qp)),length(dFdy(qp)))*1.1,n1=texture2D(uN,qp/71.).r,n2=texture2D(uN,qp.yx/13.).r,n3=texture2D(uN,vec2(qe/7.3,qs/190.)).r;
float mole=step(qp.x,-1143.)*step(qp.y,322.),apron=smoothstep(20.2+px*.5,20.2-px*.5,qe)*(1.-mole);
// Slabs of concrete at the berths, asphalt behind them, old pale concrete on the breakwater
vec2 z=mix(vec2(9.,7.),vec2(6.,5.),max(apron,mole)),q=vec2(qs,qe)/z,i=floor(q),f=(fract(q)-.5)*z;float k=h2(i+7.),j=max(ln(abs(f.x)-z.x*.5,.05,px),ln(abs(f.y)-z.y*.5,.05,px));
vec2 pq=vec2(qs,qe)/vec2(37.,16.);float pk=h2(floor(pq)+91.);
c=mix(vec3(.128,.124,.118)*mix(1.,mix(.80,1.22,pk),.8),vec3(.255,.243,.222),apron);c=mix(c,vec3(.42,.39,.34),mole);
c*=mix(1.,.94+.12*k,mix(.35,1.,max(apron,mole))*mid);c*=1.-.42*j*max(max(apron,mole),.4)*mid;
// Wear: large stains, oil, and the marks of the wheels along the berth
c*=.84+.32*n1;c*=1.-.20*smoothstep(.55,.85,n2)*near;c*=1.-.10*smoothstep(.40,.80,n3)*mid*(1.-mole);
float M=1.-mole;
// Rails of the cranes, a yellow line by the edge, a white one behind the apron, and bays for the containers
float r=max(max(ln(qe-4.2,.09,px),ln(qe-14.8,.09,px)),0.)*M*step(-1100.,qp.x+0.*qe);c=mix(c,vec3(.05,.045,.04),r*.85*mid);
c=mix(c,vec3(.50,.34,.04),ln(qe-2.2,.12,px)*M*.8*mid*step(.25,texture2D(uN,qp/5.).r));
c=mix(c,vec3(.52,.52,.49),ln(qe-20.8,.10,px)*M*.75*mid);
{float a=mod(qs,15.),b=mod(qe,30.);float bay=step(26.,qe)*step(qe,62.)*M;float w=max(ln(a-7.5,.07,px)*step(b,24.),ln(b-24.,.07,px))*bay;c=mix(c,vec3(.48,.48,.45),w*.45*near);}
// The coping, paler
c=mix(c,vec3(.36,.345,.31),smoothstep(1.0+px*.5,1.0-px*.5,qd)*.8);
}else{float a=vW.x*vN2.z-vW.z*vN2.x,n=texture2D(uN,vec2(a/19.,vW.y/9.)).r,px=max(length(dFdx(vW)),.03);
c=vec3(.27,.255,.23)*(.75+.5*n);c*=1.-.35*ln(fract(a/6.)*6.-3.,.05,px)*mid;c=mix(c,vec3(.035,.045,.035),smoothstep(1.5,.7,vW.y+n*.5));}
diffuseColor.rgb=c;`,
  });
  const o = new T.Mesh(g, m);
  o.receiveShadow = true;
  S.add(o);
};
// What stands on the edges. k: big pieces, f: small ones
export const edges = (k, f, r, lite) => {
  const D = PORT.deck,
    C = col('#c9c1b0'),
    DARK = col('#20262b'),
    along = (a, b, step, fn) => {
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]),
        u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
      for (let s = step / 2; s < l; s += step) fn(a[0] + u[0] * s, a[1] + u[1] * s, u, s);
    };
  k.seed = 0.6;
  // The wall towards the open sea
  for (let i = 0; i < PORT.outer; i++) {
    const [a, b] = [D[i], D[i + 1]],
      l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    k.place(a[0], TOP, -a[1], Math.atan2(b[1] - a[1], b[0] - a[0]));
    k.box(-0.5, l + 0.5, -0.4, 1.9, -1.9, -0.3, C);
  }
  // Blocks of rock and concrete at its foot, and round the thin part of the breakwater
  const rock = (x, n, y, s) => {
    k.place(x, y, -n, r() * 6.3);
    const g = 0.62 + 0.36 * r(),
      c = r() < 0.45 ? col('#8d8578', g + 0.1) : col('#6d655a', g),
      t = () => (r() - 0.5) * s * 0.55,
      P = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => [i * s * 0.5 + t() * 0.4, j * s * 0.5 + t() * 0.4]), // prettier-ignore
      lo = P.map(([i, j]) => new T.Vector3(i * 1.25, -s * 0.7, -j * 1.25)),
      hi = P.map(([i, j]) => new T.Vector3(i * 0.8 + t() * 0.3, s * 0.45 + t() * 0.6, -j * 0.8));
    k.quad(hi[0], hi[1], hi[2], hi[3], c);
    for (let i = 0; i < 4; i++) k.quad(lo[i], lo[(i + 1) % 4], hi[(i + 1) % 4], hi[i], c);
  };
  const bank = (a, b, w) => {
    const d = lite ? 3.3 : 2.3;
    along(a, b, d, (x, n, [ux, un]) => {
      // to the right of the way: out
      for (let o = 0.3; o < w; o += d * 0.82)
        rock(x + un * -o * -1 + (r() - 0.5) * 1.4, n - ux * o + (r() - 0.5) * 1.4, 2.2 - (o / w) * 2.9 + 0.5 * r(), d * (0.85 + 0.5 * r())); // prettier-ignore
    });
  };
  const n = D.length;
  // The outline goes round with the land on the left, or on the right: out is the other side
  const flip = T.ShapeUtils.area(D.map(p => new T.Vector2(...p))) < 0,
    B = (i, w) => (flip ? bank(D[(i + 1) % n], D[i], w) : bank(D[i], D[(i + 1) % n], w));
  for (let i = 0; i < PORT.outer; i++) B(i, 7.5);
  for (const i of [n - 1, n - 2, n - 3, n - 4, n - 5]) B(i, 4);
  const R = PORT.rocks,
    turn = T.ShapeUtils.area(R.map(p => new T.Vector2(...p))) < 0;
  R.forEach((p, i) => {
    if (i === 2) return;
    const q = R[(i + 1) % 4];
    turn ? bank(q, p, 5) : bank(p, q, 5);
  });
  // The berths: bollards, and rubber on the wall
  for (const [a, b] of PORT.berths) {
    along(a, b, 24, (x, m, [ux, un]) => {
      for (const s of [1, -1]) {
        // the side that is paved
        k.place(x + un * 1.1 * s, TOP, -(m - ux * 1.1 * s));
        if (inside(x + un * 1.1 * s, m - ux * 1.1 * s)) k.turn(0, 0, [[0.42, 0, DARK], [0.32, 0.5, DARK], [0.55, 0.62, DARK], [0.5, 0.85, DARK], [0, 0.95, DARK]], 8); // prettier-ignore
      }
    });
    along(a, b, 12, (x, m, [ux, un]) => {
      const s = inside(x + un, m - ux) ? -1 : 1;
      k.place(x + un * 0.3 * s, 0, -(m - ux * 0.3 * s), Math.atan2(un, ux));
      k.box(-0.35, 0.35, 0.4, 2.9, -0.35, 0.35, DARK);
    });
  }
  // Lamps on tall masts, as in the photos
  for (const [x, m] of [
    [-1141, -430],
    [-1128, -590],
    [-930, -845],
    [-820, -900],
    [-690, -290],
    [-690, -470],
    [-690, -640],
    [-700, -820],
  ]) {
    // prettier-ignore
    k.place(x, TOP, -m);
    k.log([0, 0, 0], [0, 27, 0], 0.32, 0.16, col('#a9adad'), 0, 6);
    k.box(-1.6, 1.6, 26.6, 27.2, -1.6, 1.6, col('#8c9090'));
  }
};
const inside = (x, n) => {
  let q = false;
  const D = PORT.deck;
  for (let i = 0, j = D.length - 1; i < D.length; j = i++) {
    const [a, b] = D[i],
      [c, d] = D[j];
    if (b > n !== d > n && x < ((c - a) * (n - b)) / (d - b) + a) q = !q;
  }
  return q;
};
