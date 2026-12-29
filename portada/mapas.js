export async function mapSizes(dir) {
  if (import.meta.mapSizes) return JSON.parse(import.meta.mapSizes);
  const index = await fetch(dir + 'index.json');
  if (!index.ok) throw Error('index.json: ' + index.status);
  return index.json();
}

// Flights with a byte manifest reserve the last 40% for geometry and the first view.
async function mapFiles(dir, files, progress, sizes) {
  progress(0, 'Descargando el mapa…');
  sizes ??= await mapSizes(dir);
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

export async function startMap(dir, files, progress, sizes) {
  const download = await mapFiles(dir, files, progress, sizes);
  // Start the terrain transfer before WebGL setup. Release each promise
  // as soon as its consumer takes ownership of the blob.
  const pending = new Map();
  for (const name of files) {
    const task = download(name);
    task.catch(() => {}); // get() propagates the original rejection, even for a later stage.
    pending.set(name, task);
  }
  return name => {
    const task = pending.get(name);
    pending.delete(name);
    return task;
  };
}
