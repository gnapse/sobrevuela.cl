// Full replacements in landmarks.js, keyed by the first vertex of the packed outline.
export const custom = new Map(
  [
    [2088.1, -915.9], // Miramar
    [3228.4, -1720.25], // Tierra de Fuego
    [-436.35, 666.9], // UTFSM A
    [2708.45, -872.7], // Brunet
    [-3525.9, 1104],
    [3677.95, -2584.4],
    [-3586.6, 1161.15],
    [-2907.6, 2802.85],
    [2455.45, -1060.8],
    [-2513.75, 1983],
    [3580.55, -335.4],
    [3798.05, -555.85],
  ].map(([x, z]) => [Math.round(x * 20), Math.round(z * 20)]),
);
