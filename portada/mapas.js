import { mapFiles } from './carga.js';

export async function startMap(D, files, progress, sizes) {
  const download = await mapFiles(D, files, progress, sizes);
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
