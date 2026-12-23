// The promo film: one continuous flight from Estadio Nacional over La Moneda and past Costanera Center to the Bahá’í Temple, while the sun goes down.
// Each row: second, camera x, altitude, z, point looked at x, altitude, z, lens angle. Metres from Costanera Center, x east, z south.
const K = [
  [0, -640, 745, 5760, -290, 572, 5290, 38],
  [2.5, -690, 738, 5600, -310, 575, 5270, 39],
  [4.7, -830, 830, 5380, -660, 625, 4830, 41],
  [7, -1300, 1080, 4880, -2300, 800, 3650, 41],
  [9.3, -2450, 1270, 3950, -4000, 690, 3000, 39],
  [11.5, -3600, 1190, 3060, -4340, 560, 2890, 38],
  [13.8, -4080, 930, 2720, -4350, 562, 2892, 40],
  [16, -4290, 735, 2680, -4352, 580, 2892, 45],
  [18, -4365, 640, 2745, -4362, 594, 2890, 47],
  [20, -4390, 618, 2768, -4358, 596, 2888, 47],
  [22, -4365, 645, 2752, -4140, 625, 2868, 46],
  [24, -4210, 712, 2640, -3560, 680, 2520, 44],
  [26.2, -3650, 800, 2290, -1900, 715, 1590, 42],
  [29.2, -2100, 850, 1330, -300, 790, 200, 36],
  [32.2, -900, 800, 600, 0, 785, 0, 33],
  [35.2, -430, 790, 400, 60, 795, -20, 38],
  [38.2, 300, 900, 560, 1300, 790, 700, 40],
  [41.2, 2900, 1120, 1500, 5200, 760, 2300, 38],
  [44.2, 6300, 1220, 3700, 8500, 960, 5900, 36],
  [47.2, 8480, 1130, 5930, 8937, 985, 6459, 36],
  [49.7, 8790, 1075, 6210, 8937, 985, 6459, 38],
  [52.7, 9075, 1062, 6260, 8910, 985, 6470, 40],
  [55.7, 9150, 1058, 6400, 8800, 985, 6450, 40],
  [59.7, 9170, 1062, 6460, 8700, 988, 6430, 40],
];
const END = 59.7;
export const DUR = 52; // the rows above are written at a slower pace and played a little faster
// Smooth curve through the rows, then a running average so that speed changes stay soft
const raw = t => {
  t = Math.min(END, Math.max(0, t));
  let i = 0;
  while (i < K.length - 2 && t >= K[i + 1][0]) i++;
  const a = K[i],
    b = K[i + 1],
    h = b[0] - a[0],
    u = (t - a[0]) / h,
    p = K[i - 1],
    n = K[i + 2];
  return a.slice(1).map((v, k) => {
    k++;
    const m0 = p ? (b[k] - p[k]) / (b[0] - p[0]) : 0,
      m1 = n ? (n[k] - a[k]) / (n[0] - a[0]) : 0,
      u2 = u * u,
      u3 = u2 * u;
    return (2 * u3 - 3 * u2 + 1) * v + (u3 - 2 * u2 + u) * h * m0 + (3 * u2 - 2 * u3) * b[k] + (u3 - u2) * h * m1;
  });
};
export const path = u => {
  const t = u * END,
    s = new Array(7).fill(0);
  let w = 0;
  for (let j = -12; j <= 12; j++) {
    const g = Math.exp((-j * j) / 72),
      r = raw(t + j * 0.1);
    w += g;
    for (let k = 0; k < 7; k++) s[k] += g * r[k];
  }
  const v = s.map(x => x / w);
  return [v.slice(0, 3), v.slice(3, 6), v[6], [320 - 32 * u, 40 - 28 * u]];
};
