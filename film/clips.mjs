// The shots of the film for the whole site. dur: seconds; fade: how the shot starts [seconds, ffmpeg xfade name]; cam(u, tall): camera at u = 0..1; text: [start, end, name, line below, 'title' for the big one]
import { path as city } from '../santiago/promo.mjs';
const lerp = (a, b, t) => a + (b - a) * t,
  mix = (A, B, t) =>
    Array.isArray(A)
      ? A.map((v, i) => lerp(v, B[i], t))
      : Object.fromEntries(Object.keys(A).map(k => [k, k == 'd' ? A.d * (B.d / A.d) ** t : lerp(A[k], B[k], t)]));
const soft = (t, k = 0.6) => (1 - k) * t + k * t * t * (3 - 2 * t),
  sm = (a, b, t) => {
    t = Math.min(1, Math.max(0, (t - a) / (b - a)));
    return t * t * t * (t * (6 * t - 15) + 10);
  };
// Smooth curve through equally spaced rows
const curve = (K, u) => {
  const n = K.length - 1,
    i = Math.min(n - 1, Math.floor(u * n)),
    t = u * n - i,
    g = j => (j < 0 ? K[0].map((v, k) => 2 * v - K[1][k]) : j > n ? K[n].map((v, k) => 2 * v - K[n - 1][k]) : K[j]);
  return K[0].map((_, k) => {
    const [a, b, c, d] = [-1, 0, 1, 2].map(j => g(i + j)[k]);
    return 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
  });
};
const wide = (f, tall, k = 1.5) => (tall ? (2 * Math.atan(k * Math.tan((f * Math.PI) / 360)) * 180) / Math.PI : f);
const orbit = o => {
  const r = (o.a * Math.PI) / 180;
  return [[o.x + Math.sin(r) * o.d, o.y, o.z + Math.cos(r) * o.d], [o.x, o.t, o.z], o.f];
};
export const CLIPS = [
  // From space down to the desert, looking north, so that the map does not turn
  {
    id: 'espacio',
    page: 'chile',
    dur: 7,
    text: [
      [0.6, 4, 'Sobrevuela', 'Chile desde el aire', 'title'],
      [5, 6.9, 'Desierto de Atacama', 'Antofagasta'],
    ],
    cam: (u, tall) => {
      const e = sm(0.18, 1.04, u),
        q = sm(0.45, 1.05, u);
      return {
        lat: lerp(-38, -23.6, e),
        lon: lerp(-70.5, -69.9, e),
        d: (tall ? 6800 : 6300) * ((tall ? 300 : 270) / (tall ? 6800 : 6300)) ** e * (1 - 0.05 * u),
        a: lerp(0, 8, q),
        p: lerp(87, tall ? 30 : 24, q),
        f: tall ? 50 : 40,
      };
    },
  },
  {
    id: 'lagos',
    page: 'chile',
    dur: 4.2,
    fade: [0.5, 'fade'],
    text: [[0.6, 3.7, 'Los lagos del sur', 'Volcán Osorno']],
    cam: (u, tall) => ({
      ...mix(
        { lat: -40.65, lon: -72.6, d: 165, a: 160, p: 26 },
        { lat: -41.02, lon: -72.5, d: 118, a: 146, p: 20 },
        soft(u),
      ),
      f: tall ? 56 : 40,
    }),
  },
  {
    id: 'hielo',
    page: 'chile',
    dur: 4.6,
    fade: [0.5, 'fade'],
    text: [[0.6, 4, 'Campo de Hielo Sur', 'Patagonia']],
    cam: (u, tall) => ({
      ...mix(
        { lat: -48.9, lon: -73.4, d: 270, a: 176, p: 30 },
        { lat: -50, lon: -73.35, d: 225, a: 168, p: 25 },
        soft(u),
      ),
      f: tall ? 56 : 40,
    }),
  },
  {
    id: 'moneda',
    page: 'santiago',
    dur: 7.2,
    fade: [0.6, 'fadewhite'],
    sun: [312, 33],
    text: [[2.6, 6.6, 'La Moneda', 'Santiago']],
    cam: (u, tall) => {
      const [p, t, f] = city(lerp(10.4, 18.7, soft(u, 0.5)) / 59.7);
      return [p, t, wide(f, tall, 1.35)];
    },
  },
  {
    id: 'costanera',
    page: 'santiago',
    dur: 6.2,
    fade: [0.5, 'fade'],
    sun: [304, 26],
    text: [[1, 5.6, 'Costanera Center', 'y la cordillera de los Andes']],
    cam: (u, tall) => {
      const [p, t, f] = city(lerp(26.6, 32.6, u) / 59.7);
      return [p, t, wide(f, tall, 1.4)];
    },
  },
  {
    id: 'oceano',
    page: 'rapa-nui',
    dur: 7.2,
    fade: [0.6, 'fadewhite'],
    text: [
      [0.9, 3.4, 'Rapa Nui', 'Isla de Pascua'],
      [4, 6.7, 'Rano Kau', ''],
    ],
    cam: (u, tall) => {
      const e = soft(u, 0.5);
      return [
        curve(
          [
            [-14600, 420, 13700],
            [-13300, 640, 12100],
            [-12100, 1150, 10900],
            [-11500, 2000, 10500],
          ],
          e,
        ),
        curve(
          [
            [-9600, 230, 7300],
            [-9200, 230, 6900],
            [-8700, 150, 6500],
            [-7600, 50, 5600],
          ],
          e,
        ),
        wide(38, tall, 1.4),
      ];
    },
  },
  {
    id: 'moai',
    page: 'rapa-nui',
    dur: 7,
    fade: [0.5, 'fade'],
    text: [[0.9, 6.2, 'Ahu Tongariki', 'quince moai junto al mar']],
    cam: (u, tall) =>
      orbit({
        ...mix(
          { x: 6771, z: 538, a: -44, d: 98, y: 23, t: 11 },
          { x: 6776, z: 549, a: -63, d: 60, y: 14, t: 10 },
          soft(u),
        ),
        f: tall ? 47 : 36,
      }),
  },
  { id: 'final', page: null, dur: 5.6, fade: [0.6, 'fade'] },
];
