// One fixed centre and direction per reach. The text keeps its size as the
// camera moves, as in portada/nombresmar.js, but each name lies at the height of its lake or river. If the reach is too short or narrow on screen, leave it blank.
import * as T from 'three';

export function createNames(sites, layer, scene) {
  const labels = sites.map(([name, x, z, dx, dz, half, width, far]) => {
    const el = document.createElement('i'),
      length = Math.hypot(dx, dz);
    el.textContent = name;
    el.style.visibility = 'hidden';
    layer.append(el);
    return { el, x, z, y: scene.ground(x, z), u: dx / length, v: dz / length, half, width, far };
  });
  const point = new T.Vector3(),
    project = (x, z, y) => {
      const cam = scene.cam.position,
        d2 = (x - cam.x) ** 2 + (z - cam.z) ** 2;
      point.set(x, y - d2 * 6.7e-8, z).project(scene.cam);
      return [((1 + point.x) * innerWidth) / 2, ((1 - point.y) * innerHeight) / 2];
    };

  const draw = (label, boxes, free) => {
    const { x, y, z, u, v, half, width, far, el } = label,
      cam = scene.cam.position,
      distance = Math.hypot(x - cam.x, cam.y - y, z - cam.z);
    // At grazing angles, the far bank and the roofs can hide part of the water.
    if (distance > far || cam.y - y < 0.08 * distance) return false;
    const [cx, cy] = project(x, z, y);
    if (point.z > 1 || !free(cx, cy, 14)) return false;
    // Project one metre along and across the water at this point.
    const [ax, ay] = project(x + u, z + v, y),
      [bx, by] = project(x - v, z + u, y),
      dx = ax - cx,
      dy = ay - cy,
      scale = Math.hypot(dx, dy),
      radius = (label.w ||= el.offsetWidth) / 2;
    if (scale * half < radius || width * Math.abs(dx * (by - cy) - dy * (bx - cx)) < 14 * scale) return false;

    // Test the whole name against controls and other labels, without sliding it.
    const X = dx / scale,
      Y = dy / scale,
      steps = Math.ceil(radius / 7);
    for (let i = -steps; i <= steps; i++) {
      const d = (radius * i) / steps,
        a = cx + d * X,
        b = cy + d * Y;
      if (
        !free(a, b, 14) ||
        boxes.some(([l, t, w, h = 13]) => Math.abs(l - a) < w / 2 + 10 && Math.abs(t - 11 - b) < h + 9)
      )
        return false;
    }
    if (!scene.seen(x, y + 3, z, 10)) return false;
    // Keep the reading direction stable as the river passes through vertical.
    if (!label.sign || Math.abs(X) > 0.15) label.sign = X < 0 ? -1 : 1;
    const angle = Math.atan2(Y * label.sign, X * label.sign);
    el.style.transform = `translate(${cx}px,${cy}px) translate(-50%,-50%) rotate(${angle}rad)`;
    boxes.push([cx, cy + 11, 2 * radius * Math.abs(X) + 14, radius * Math.abs(Y) + 7]);
    return true;
  };

  return (boxes, free) => {
    for (const l of labels) l.el.style.visibility = draw(l, boxes, free) ? '' : 'hidden';
  };
}
