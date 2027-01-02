// Metres above sea level at the marker from GLO-30, independent of the camera and mesh resolution.
export function stop(id, name, x, z, elevation, a, d, y, type, text, link) {
  const metres = elevation.toLocaleString('es-CL', { useGrouping: 'always' });
  const rows = [['Altitud en este punto', '≈ ' + metres + ' m s. n. m.']];
  return { id, elevation, name, x, z, a, d, y, h: 70, f: 49, data: { name, type, rows, text, link } };
}

export function summit(id, name, x, z, elevation, a, d, y, type, text, slug) {
  const p = stop(id, name, x, z, elevation, a, d, y, type, text, [
    'Andeshandbook',
    'https://www.andeshandbook.org/montanismo/cerro/' + slug,
  ]);
  p.data.rows = [
    ['Altitud de la cumbre', elevation.toLocaleString('es-CL', { useGrouping: 'always' }) + ' m s. n. m.'],
  ];
  return { ...p, summit: true, far: 26000 };
}
