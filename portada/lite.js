// Phones and tablets: the lighter 3D scene, chosen in each page's index.html. See "Phones and tablets" in README.md
// Safari closes a page that runs out of memory, without warning. So the page notes "try" while it is open, and "ok" when it is left or hidden.
// A "try" or "fail" found on the next visit sends the phone to the recorded flight (movil.js), which offers to try again
const me = document.querySelector('script[data-page]'),
  KEY = '3d-' + me.dataset.page,
  note = v => {
    try {
      localStorage.setItem(KEY, v);
    } catch {}
  };
export const lite = 'lite' in me.dataset;
let failed = false;
export const fail = () => {
  if (failed) return;
  failed = true;
  note('fail');
  location.reload();
};
export const guard = canvas => {
  if (!lite) return;
  note('try');
  addEventListener('pagehide', () => failed || note('ok'));
  document.addEventListener('visibilitychange', () => failed || note(document.hidden ? 'ok' : 'try'));
  canvas.addEventListener('webglcontextlost', fail);
};
// The help describes touch instead of mouse and keyboard
export const touchHelp = () => {
  if (!matchMedia('(hover:none) and (pointer:coarse)').matches) return;
  const p = document.getElementById('panel'),
    h = [...p.querySelectorAll('h2')].find(e => e.textContent === 'Cómo usarlo');
  h.nextElementSibling.textContent =
    'Arrastra con un dedo para girar. Pellizca para acercarte y mueve dos dedos para desplazarte. Toca un nombre en el mapa, o usa «Explorar», para volar ahí.';
  p.querySelector('div[lang=en]').lastElementChild.textContent =
    'Drag with one finger to turn. Pinch to zoom, and move two fingers to pan. Tap a name on the map, or use «Explorar», to fly there.';
};
