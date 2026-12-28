import * as T from 'three';

// PCF samples the depth texture. Keep three.js's depth and filtering, but use R8
// for the unused colour attachment (64 MiB instead of 256 at 8192 × 8192).
export function sunShadow(renderer, light, size) {
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  light.castShadow = true;

  const shadow = light.shadow,
    n = Math.min(size, renderer.capabilities.maxTextureSize),
    depth = new T.DepthTexture(n, n, T.UnsignedIntType);
  depth.compareFunction = T.LessEqualCompare;
  depth.minFilter = depth.magFilter = T.LinearFilter;
  shadow.mapSize.setScalar(n);
  shadow.map = new T.WebGLRenderTarget(n, n, { format: T.RedFormat, depthTexture: depth });
  // WebGLShadowMap only does this on first use if it creates the target itself.
  shadow.camera.updateProjectionMatrix();
}
