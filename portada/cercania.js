import * as T from 'three';

// Keep the base map in the shader until a complete, filtered image is ready.
// Each region owns its uniforms, even when a trip changes mid-download.
export function localMaps(renderer, load, fallback) {
  const regions = new Map(),
    ready = [],
    failed = new Set();
  let pending = 0,
    notice;
  function add(key, initial, box, reach) {
    const map = { value: initial ?? fallback },
      blend = { value: initial ? 1 : 0 };
    regions.set(key, { key, map, blend, box, reach, requested: !!initial });
    return { map, blend };
  }
  // Coast distance and road markings share the same grid. Both textures
  // must be ready before the shader can use either one.
  function inset(key, images, box, reach) {
    const color = add(key, images[key], box, reach);
    const roads = add(key + '-r', images[key + '-r'], box, reach);
    return { uIn: color.map, uInR: roads.map, uColorMix: color.blend, uRoadMix: roads.blend };
  }
  function retry() {
    notice.hidden = true;
    for (const region of failed) {
      region.requested = false;
      request(region.key);
    }
    failed.clear();
  }
  async function request(key) {
    const region = regions.get(key);
    if (!region || region.requested) return;
    region.requested = true;
    pending++;
    try {
      const source = await load(key);
      const target = source.clone();
      target.source = new T.Source({ width: source.image.width, height: source.image.height });
      target.source.dataReady = false;
      target.needsUpdate = true;
      ready.push({ region, source, target, row: 0 });
    } catch (error) {
      console.warn('Map detail:', key, error);
      failed.add(region);
      if (!notice) {
        notice = document.createElement('div');
        notice.id = 'map-retry';
        notice.setAttribute('role', 'status');
        const button = document.createElement('button');
        button.textContent = 'Reintentar';
        button.onclick = retry;
        notice.append('Faltan detalles del mapa. ', button);
        document.body.append(notice);
      }
      notice.hidden = false;
    } finally {
      pending--;
    }
  }
  function approach(x, z) {
    for (const { key, requested, box, reach } of regions.values()) {
      if (requested || !box) continue;
      const { x0, z0, w, h } = box;
      if (Math.hypot(Math.max(0, x0 - x, x - x0 - w), Math.max(0, z0 - z, z - z0 - h)) < reach) request(key);
    }
  }
  function step(dt) {
    // Transfer about a megapixel per frame. Generate mipmaps only once.
    if (ready.length) {
      const job = ready[ready.length - 1];
      const { region, source, target, row } = job;
      const { width, height } = source.image;
      const end = Math.min(height, row + Math.floor(1000000 / width));
      target.mipmapsAutoUpdate = end === height;
      renderer.copyTextureToTexture(
        source,
        target,
        new T.Box2(new T.Vector2(0, row), new T.Vector2(width, end)),
        new T.Vector2(0, row),
      );
      job.row = end;
      if (end === height) {
        ready.pop();
        source.image.close();
        region.map.value = target;
        region.fading = true;
      }
    }
    let changed = false;
    for (const region of regions.values())
      if (region.fading) {
        region.blend.value = Math.min(1, region.blend.value + dt / 350);
        region.fading = region.blend.value < 1;
        changed = true;
      }
    return changed;
  }
  return {
    add,
    inset,
    request,
    approach,
    step,
    get done() {
      if (pending || ready.length) return false;
      for (const region of regions.values()) if (region.fading) return false;
      return true;
    },
  };
}

export async function mapBlob(name) {
  const response = await fetch('data/web/' + name);
  if (!response.ok) throw Error(name + ': ' + response.status);
  return response.blob();
}
