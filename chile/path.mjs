// The flight, north to south. Each row: second, latitude and longitude looked at, distance (km), direction of view (degrees, 180 = south), angle of the camera above the horizon
// The camera flies near the coast, so that the Pacific stays on the right and the Andes on the left
const K = [
  [0, -18.8, -69.95, 270, 174, 28],
  [7, -20.2, -69.5, 260, 171, 24],
  [13, -22.0, -69.2, 250, 167, 22],
  [20, -23.9, -69.6, 230, 166, 22],
  [28, -26.6, -69.9, 215, 168, 21],
  [35, -29.4, -70.6, 205, 173, 21],
  [42, -32.5, -70.9, 205, 178, 21],
  [49, -35.4, -71.6, 205, 184, 22],
  [56, -38.6, -72.7, 200, 180, 22],
  [63, -41.2, -73.0, 195, 176, 23],
  [70, -43.5, -73.5, 200, 176, 23],
  [77, -46.4, -74.1, 215, 177, 23],
  [85, -49.0, -74.4, 215, 172, 24],
  [92, -51.0, -74.1, 205, 165, 24],
  [99, -53.2, -72.9, 215, 156, 24],
  [106, -54.8, -70.8, 240, 154, 24],
  [115, -55.5, -67.9, 560, 172, 24],
];
export const DUR = K.at(-1)[0];
const n = K.length,
  D = K.map((r, i) =>
    r.map((v, k) => {
      const y = j => (k === 3 ? Math.log(K[j][3]) : K[j][k]);
      if (!i || i === n - 1) return 0;
      const h0 = K[i][0] - K[i - 1][0],
        h1 = K[i + 1][0] - K[i][0],
        a = (y(i) - y(i - 1)) / h0,
        b = (y(i + 1) - y(i)) / h1;
      return k === 3 ? (a * b <= 0 ? 0 : (2 * a * b) / (a + b)) : (a * h1 + b * h0) / (h0 + h1);
    }),
  );
// A tall screen sees less to the sides: a wider lens, higher, looking further west in the north to keep the coast in view
const tall = () => globalThis.innerHeight > globalThis.innerWidth;
export const at = t => {
  t = Math.min(DUR, Math.max(0, t));
  let i = 0;
  while (i < n - 2 && t > K[i + 1][0]) i++;
  const h = K[i + 1][0] - K[i][0],
    u = (t - K[i][0]) / h,
    g = k => {
      const a = k === 3 ? Math.log(K[i][3]) : K[i][k],
        b = k === 3 ? Math.log(K[i + 1][3]) : K[i + 1][k];
      return (
        (2 * u ** 3 - 3 * u * u + 1) * a +
        (u ** 3 - 2 * u * u + u) * h * D[i][k] +
        (3 * u * u - 2 * u ** 3) * b +
        (u ** 3 - u * u) * h * D[i + 1][k]
      );
    };
  return tall()
    ? {
        lat: g(1),
        lon: g(2) - 0.8 * Math.min(1, Math.max(0, (g(1) + 46) / 6)),
        d: Math.exp(g(3)),
        a: g(4),
        p: g(5) + 7,
        f: 58,
      }
    : { lat: g(1), lon: g(2), d: Math.exp(g(3)), a: g(4), p: g(5), f: 40 };
};
// The second at which the flight looks at a latitude
export const when = lat => {
  let a = 0,
    b = DUR;
  for (let i = 0; i < 30; i++) {
    const m = (a + b) / 2;
    at(m).lat > lat ? (a = m) : (b = m);
  }
  return a;
};
