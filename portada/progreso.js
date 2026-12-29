import { stages } from './etapas.js';

export const staged =
  !globalThis.KEEP && !globalThis.FILM && new URLSearchParams(location.search).get('etapas') !== '0';

export function woodFile(sizes) {
  return staged && sizes['stages/woods.bin'] ? 'stages/woods.bin' : 'woods.bin';
}

export function buildingFile(sizes, lite) {
  const first = lite ? 'stages/first-m.bin' : 'stages/first.bin';
  return staged && sizes[first] ? first : 'buildings.bin';
}

// Let the first frame render before any optional request. A stopped flight
// only redraws when a group is ready or the final shadow map is due.
export function background(tasks, lite, cam, R) {
  const queue = stages(tasks, lite ? 2 : 3);
  if (queue.done) return queue;
  const notice = document.createElement('div'),
    label = document.createElement('span'),
    retry = document.createElement('button');
  notice.id = 'stage';
  notice.hidden = true;
  label.setAttribute('role', 'status');
  retry.textContent = 'Reintentar';
  retry.hidden = true;
  notice.append(label, retry);
  document.body.append(notice);
  let started = false,
    finished = false,
    refresh = 0;
  function show() {
    const failed = queue.done && queue.failed > 0;
    notice.hidden = queue.done && !failed;
    retry.hidden = !failed;
    label.textContent = failed ? 'Faltan detalles del mapa.' : 'Completando el mapa…';
  }
  retry.onclick = () => {
    queue.retry();
    finished = false;
    show();
  };
  const advance = queue.step;
  queue.step = target => {
    if (finished) return false;
    if (!started) {
      started = true;
      setTimeout(show, 900);
      return false;
    }
    const changed = advance(target?.x ?? cam.position.x, target?.z ?? cam.position.z);
    if (queue.done) {
      finished = true;
      show();
    }
    if (finished || (changed && performance.now() > refresh)) {
      R.shadowMap.needsUpdate = true;
      refresh = performance.now() + 350;
    }
    return changed || finished;
  };
  return queue;
}
