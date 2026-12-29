// Live tile cache. The budget covers retained instance arrays, not textures or the base scene.
export function sectors({
  T,
  S,
  cam,
  material,
  houses,
  lite,
  workerURL,
  invalidate,
  limit,
  batchSize = 1,
  castShadow = true,
  cell = 85,
}) {
  const tiles = new Map(),
    shapes = [new T.BoxGeometry(), new T.PlaneGeometry()];
  // The material also draws vertex-coloured street furniture. White leaves instance colours intact.
  for (const g of shapes)
    g.setAttribute('color', new T.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(1), 3));
  for (const h of houses) {
    const [x, z] = h.points[0],
      cx = Math.floor(x / cell) * cell + cell / 2,
      cz = Math.floor(z / cell) * cell + cell / 2,
      reach = h.reach ?? 1,
      key = cx + ',' + cz + ',' + reach;
    if (!tiles.has(key))
      tiles.set(key, { center: new T.Vector3(cx, h.base + h.h / 2, cz), houses: [], size: 0, range: 0, reach });
    const tile = tiles.get(key);
    tile.houses.push(h);
    tile.size = Math.max(tile.size, h.h, h.w, h.d);
  }
  const frustum = new T.Frustum(),
    matrix = new T.Matrix4(),
    sphere = new T.Sphere();
  const jobs = [],
    queue = [];
  let worker,
    used = 0,
    peak = 0,
    failed = false,
    dirty = false;
  function remove(t) {
    if (!t.group) return;
    S.remove(t.group);
    t.group.children.forEach(m => m.dispose());
    used -= t.bytes;
    if (t.group.visible) invalidate();
    t.group = null;
  }
  function clear() {
    worker?.terminate();
    worker = null;
    jobs.length = queue.length = 0;
    dirty = false;
    for (const t of tiles.values()) {
      remove(t);
      t.need = t.range = 0;
      t.blocked = false;
    }
  }
  function fail() {
    failed = true;
    clear();
    dirty = true;
    console.warn('Optional building detail unavailable');
  }
  function receive({ data }) {
    const { tile: t, level } = jobs.shift();
    dirty = true;
    if (!t.need || t.need !== level) return;
    const bytes = data.reduce((n, v) => n + v.matrices.byteLength + v.colors.byteLength, 0);
    if (bytes > limit) {
      t.blocked = true;
      t.blockedAt = 0;
      return;
    }
    if (used + bytes - (t.group ? t.bytes : 0) > limit) {
      const victims = [...tiles.values()]
        .filter(v => v.group && v.priority > t.priority)
        .sort((a, b) => b.priority - a.priority);
      for (const v of victims) {
        remove(v);
        if (used + bytes - (t.group ? t.bytes : 0) <= limit) break;
      }
      if (used + bytes - (t.group ? t.bytes : 0) > limit) {
        t.blocked = true;
        t.blockedAt = used;
        return;
      }
    }
    const group = new T.Group();
    data.forEach(({ matrices, colors }, i) => {
      if (!matrices.length) return;
      const m = new T.InstancedMesh(shapes[i], material, 0);
      m.count = matrices.length / 16;
      m.instanceMatrix = new T.InstancedBufferAttribute(matrices, 16);
      m.instanceColor = new T.InstancedBufferAttribute(colors, 3);
      m.castShadow = castShadow;
      m.receiveShadow = true;
      group.add(m);
    });
    remove(t);
    t.bytes = bytes;
    t.group = group;
    t.level = level;
    used += bytes;
    peak = Math.max(used, peak);
    group.visible = false;
    S.add(group);
  }
  const level = (d, prev = 0) =>
    d < (lite ? 250 : 320) + (prev === 2 ? 22 : 0) ? 2 : d < 540 + (prev ? 22 : 0) ? 1 : 0;
  const destination = new T.Vector3();
  function update(target) {
    dirty = false;
    if (failed) return;
    if (target) destination.fromArray(target);
    frustum.setFromProjectionMatrix(matrix.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    const zoom = Math.tan(Math.PI / 8) / Math.tan((cam.fov * Math.PI) / 360);
    queue.length = 0;
    for (const t of tiles.values()) {
      const distance = cam.position.distanceTo(t.center),
        d = distance / t.reach,
        next = target ? destination.distanceTo(t.center) / t.reach : Infinity;
      if (Math.min(d, next) > 730) {
        remove(t);
        t.need = t.range = 0;
        t.blocked = false;
        continue;
      }
      const visible = frustum.intersectsSphere(sphere.set(t.center, cell * 0.82 + t.size));
      t.range = level(d, t.range);
      // Approximate projected span. Prefer the screen, then the landing point, then surroundings.
      const span = (t.size * zoom) / Math.max(1, distance);
      t.priority = visible && t.range ? 1 / span : next < 540 ? 100 + next / t.size : 200 + d / t.size;
      const need = t.range || level(next);
      if (t.need !== need || t.priority < t.lastPriority * 0.8 || used < t.blockedAt) t.blocked = false;
      t.need = need;
      if (t.group && t.group.visible !== Boolean(t.range)) {
        t.group.visible = !!t.range;
        invalidate();
      }
      if (!jobs.length && need && (!t.group || need !== t.level) && !t.blocked) queue.push(t);
    }
    if (!queue.length) return;
    queue.sort((a, b) => a.priority - b.priority);
    try {
      if (!worker) {
        worker = new Worker(workerURL, { type: 'module' });
        worker.onmessage = receive;
        worker.onerror = worker.onmessageerror = fail;
      }
      // A single synchronous worker answers in order. Group light tiles so they can share a shadow refresh.
      for (let i = 0; i < Math.min(batchSize, queue.length); i++) {
        const tile = queue[i];
        jobs.push({ tile, level: tile.need });
        tile.lastPriority = tile.priority;
        worker.postMessage({ houses: tile.houses, lite, fine: tile.need === 2 });
      }
    } catch {
      fail();
    }
  }
  return {
    update,
    clear,
    get pending() {
      return jobs.length > 0 || dirty;
    },
    get stats() {
      return { used, peak, limit, failed, houses: houses.length };
    },
  };
}
