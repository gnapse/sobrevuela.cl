// Phones and tablets: a recorded flight in the place of the 3D scene, inside the same page. Made by movil.sh
import { search } from './buscar.js';
const $ = i => document.getElementById(i),
  page = document.querySelector('script[data-page]').dataset.page,
  src = new URL(`data/web/movil-${page}`, import.meta.url).href;
// The recording is the same for every place. Keep the link for sharing and retrying 3D.
const url = new URL(location.href);
url.searchParams.delete('no-contar');
url.searchParams.delete('contar');
if (url.href !== location.href) history.replaceState(history.state, '', url);
const place = page === 'valle-del-elqui' && url.searchParams.has('noche') ? 'noche' : url.searchParams.get('v');
if (place && /^[a-z0-9-]+$/i.test(place)) {
  const link = document.querySelector('link[rel=canonical]');
  link.href = new URL('?v=' + place.toLowerCase(), link.href);
}
const st = document.createElement('style');
st.textContent = `#v{position:fixed;inset:0;width:100%;height:100%;object-fit:cover;background:#10161f}@media(orientation:landscape){#v{object-fit:contain}}#load{background:linear-gradient(#0b142066,#0b142066),url(${src}.webp) center/cover}#sun,#lab,#metro,#legend,#go,#layers,#at,#labels,#viajes,#c{display:none!important}#ui{bottom:calc(18px + env(safe-area-inset-bottom))}#ui,#home,#src{z-index:1}.ic:after{display:none}#tip{position:fixed;z-index:1;left:68px;right:68px;bottom:calc(18px + env(safe-area-inset-bottom));min-height:38px;display:grid;place-items:center;text-align:center;white-space:pre-line;text-wrap:balance;font-size:12.5px;line-height:1.25;border-radius:6px;background:#0b1420c4}`;
document.head.append(st);
const v = document.createElement('video');
v.id = 'v';
v.muted = v.playsInline = true;
v.setAttribute('playsinline', '');
v.setAttribute('aria-label', 'Vuelo grabado');
$('c').after(v);
$('top').append($('cr'));
if (!$('search')) search();
const tip = document.createElement('div');
tip.id = 'tip';
tip.hidden = true;
tip.textContent = 'Vuelo grabado';
$('ui').after(tip);
// The 3D scene for phones failed or closed the page on an earlier visit (see rapa-nui/main.js). A way to try it again
if ('fallback' in document.querySelector('script[data-page]').dataset) {
  tip.textContent = 'Falló el 3D. ';
  const b = document.createElement('button');
  b.textContent = 'Probar de nuevo';
  b.style.cssText = 'padding:2px 8px;text-decoration:underline;background:none';
  b.onclick = () => {
    try {
      localStorage.removeItem('3d-' + page);
    } catch {}
    location.reload();
  };
  tip.append(b);
}
// The help is about the 3D controls, which are not here
const h = [...$('panel').querySelectorAll('h2')].find(e => e.textContent === 'Cómo usarlo');
h.nextElementSibling.textContent =
  'Este vuelo está grabado. Toca el video para pausarlo o reanudarlo. Solo en 3D puedes mover la cámara y elegir lugares.';
const en = $('panel').querySelector('div[lang=en]');
for (const p of $('panel').querySelectorAll('.layers-help')) p.remove();
en.querySelector('p').textContent =
  'This is a recorded flight. Tap the video to pause or resume. Moving the camera and choosing places requires 3D.';
const show = () => {
    const on = !v.paused && !v.ended;
    $('play').classList.toggle('on', on);
    $('play').setAttribute('aria-label', on ? 'Pausar el vuelo' : 'Ver el vuelo');
  },
  toggle = () => (v.paused || v.ended ? v.play().catch(() => {}) : v.pause());
for (const e of ['play', 'pause', 'ended']) v.addEventListener(e, show);
$('play').onclick = toggle;
v.onclick = () => {
  $('cr').open ? ($('cr').open = false) : toggle();
};
// Downloaded whole: Safari does not play video straight from a host that cannot send part of a file
try {
  const r = await fetch(src + '.mp4');
  if (!r.ok) throw Error(r.status);
  const size = +r.headers.get('content-length'),
    P = [];
  let n = 0;
  for (const rd = r.body.getReader(); ; ) {
    const { done, value } = await rd.read();
    if (done) break;
    P.push(value);
    n += value.length;
    if (size) $('load').textContent = `Cargando… ${Math.min(100, Math.floor((n / size) * 100))}%`;
  }
  v.src = URL.createObjectURL(new Blob(P, { type: 'video/mp4' }));
} catch (e) {
  $('retry').hidden = false;
  throw e;
}
if (matchMedia('(prefers-reduced-motion:reduce)').matches) v.poster = src + '.webp';
else await v.play().catch(() => {});
$('src').onclick = () => {
  $('cr').open = true;
  $('credits').scrollIntoView({ block: 'start' });
};
for (const i of ['ui', 'cr', 'tip']) $(i).hidden = false;
show();
$('load').className = 'off';
