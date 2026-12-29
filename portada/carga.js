// The scene reports weighted milestones, not an estimate of remaining time.
export function loading() {
  const screen = document.getElementById('load'),
    status = screen.querySelector('[role=status]'),
    meter = screen.querySelector('progress'),
    number = screen.querySelector('b');
  let last = -1;
  function update(value, label) {
    if (!screen.contains(meter)) return;
    const percent = Math.floor(value * 100);
    if (percent < last) return;
    if (label && status.textContent !== label) status.textContent = label;
    if (!percent || percent === last) return;
    last = percent;
    meter.value = percent;
    number.textContent = percent + '%';
  }
  function finish() {
    update(1, 'Vuelo listo');
    screen.className = 'off';
    screen.setAttribute('aria-hidden', 'true');
  }
  return { update, finish };
}

// Flights with a byte manifest reserve the last 40% for geometry and the first view.
export async function mapFiles(dir, files, progress, sizes) {
  progress(0, 'Descargando el mapa…');
  if (!sizes) {
    const index = await fetch(dir + 'index.json');
    if (!index.ok) throw Error('index.json: ' + index.status);
    sizes = await index.json();
  }
  const total = files.reduce((sum, name) => sum + sizes[name], 0);
  let received = 0;
  return async name => {
    const response = await fetch(dir + name);
    if (!response.ok) throw Error(name + ': ' + response.status);
    const chunks = [],
      reader = response.body.getReader();
    let remaining = sizes[name];
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      chunks.push(value);
      // A host can decompress a file before the browser sees its bytes.
      const bytes = Math.min(value.length, remaining);
      remaining -= bytes;
      received += bytes;
      progress((0.6 * received) / total, received >= total ? 'Preparando el relieve…' : 'Descargando el mapa…');
    }
    return new Blob(chunks);
  };
}
