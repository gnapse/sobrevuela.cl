// Safari can close a page without warning. Only leave "try" while the light scene is active.
// On the next visit "try" or "fail" selects the recorded flight (movil.js).
const me = document.querySelector('script[data-page]'),
  KEY = '3d-' + me.dataset.page,
  note = v => {
    try {
      localStorage.setItem(KEY, v);
      return localStorage.getItem(KEY) === v;
    } catch {
      return false;
    }
  };
export const lite = 'lite' in me.dataset;
let stopped = false;

// Treat a failed download, decode or worker as retryable. Only a WebGL failure selects video.
export function fail(error) {
  if (stopped) return;
  stopped = true;
  const graphics =
    error.type === 'webglcontextlost' ||
    error.type === 'webglcontextcreationerror' ||
    error.message?.startsWith('THREE.WebGLRenderer: Error creating WebGL context');
  if (lite) {
    if (!graphics) note('ok');
    else if (note('fail')) return location.reload();
    // With storage disabled a reload would start 3D again. Show video in this document.
    else {
      me.dataset.fallback = '';
      const script = document.createElement('script');
      script.type = 'module';
      script.src = '../portada/movil.js';
      script.onerror = me.onerror;
      document.body.append(script);
      return;
    }
  }
  // Other downloads may still update #load.
  const retry = document.getElementById('retry');
  if (graphics) {
    retry.querySelector('span').textContent = 'El navegador no pudo mantener los gráficos en 3D.';
    retry.querySelector('button').textContent = 'Recargar';
  }
  retry.hidden = false;
  retry.querySelector('button').focus();
}

export const guard = canvas => {
  canvas.addEventListener('webglcontextlost', fail);
  canvas.addEventListener('webglcontextcreationerror', fail);
  if (!lite) return;
  const active = () => stopped || note(document.hidden ? 'ok' : 'try');
  active();
  addEventListener('pageshow', active);
  addEventListener('pagehide', () => stopped || note('ok'));
  document.addEventListener('visibilitychange', active);
};
