import * as T from 'three';
import { sectors } from './sectores.js';

// A ring follows the actual eaves, including any extra vertices at the ridge.
export function trimLayer(S, cam, houses, lite, workerURL) {
  if (!houses?.length) return;
  for (const house of houses) {
    const xs = house.points.map(p => p[0]),
      zs = house.points.map(p => p[1]);
    house.w = Math.max(...xs) - Math.min(...xs);
    house.d = Math.max(...zs) - Math.min(...zs);
  }
  return sectors({
    T: {
      BoxGeometry: T.BoxGeometry,
      Float32BufferAttribute: T.Float32BufferAttribute,
      Frustum: T.Frustum,
      Group: T.Group,
      InstancedBufferAttribute: T.InstancedBufferAttribute,
      InstancedMesh: T.InstancedMesh,
      Matrix4: T.Matrix4,
      PlaneGeometry: T.PlaneGeometry,
      Sphere: T.Sphere,
      Vector3: T.Vector3,
    },
    S,
    cam,
    houses,
    lite,
    workerURL,
    material: new T.MeshLambertMaterial(),
    castShadow: false,
    invalidate: () => {},
    batchSize: 4,
    limit: (lite ? 4 : 10) * 1e6,
  });
}
