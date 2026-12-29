// Run after the first draw. A task prepares a group off-screen, then hands
// back small operations for the render loop. Broken groups can retry alone.
export function stages(tasks, parallel) {
  const waiting = tasks.slice(),
    failed = [],
    ready = [];
  let active = 0;
  function run(task) {
    active++;
    task
      .prepare()
      .then(operations => ready.push(...operations))
      .catch(error => {
        console.warn('Map detail:', task.name, error);
        failed.push(task);
      })
      .finally(() => active--);
  }
  return {
    step(x, z) {
      const distance = t => (t.x == null ? t.priority : (x - t.x) ** 2 + (z - t.z) ** 2);
      if (waiting.length && active < parallel && ready.length < 12) {
        waiting.sort((a, b) => distance(a) - distance(b));
        run(waiting.shift());
      }
      if (!ready.length) return false;
      const end = performance.now() + 3;
      for (let i = 0; i < 5 && ready.length && performance.now() < end; i++) {
        const { apply, texture } = ready.shift();
        apply();
        if (texture) break;
      }
      return true;
    },
    get done() {
      return !waiting.length && !active && !ready.length;
    },
    get failed() {
      return failed.length;
    },
    retry() {
      waiting.push(...failed.splice(0));
    },
  };
}
