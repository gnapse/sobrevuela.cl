// The help for the controls, shared by the flyovers: a short line during the first flight, a small card with the gestures after it, and the text of the help panel. Used by controles.js, styles in controles.css.
// Who has already used the controls does not see the line or the card again, in any flyover: localStorage "controles". Add ?ayuda to the address to see them as on a first visit. The card also opens from the help panel.
// Scripts that take pictures (navigator.webdriver) never see them, unless they ask with ?ayuda
const $ = i => document.getElementById(i),
  KEY = 'controles',
  forced = /[?&]ayuda\b/.test(location.search),
  known = () => {
    try {
      return !!localStorage.getItem(KEY);
    } catch {
      return false;
    }
  },
  learn = () => {
    try {
      localStorage.setItem(KEY, 1);
    } catch {}
  };
const svg = d => `<svg viewBox="0 0 48 32" aria-hidden=true>${d}</svg>`,
  mouse = d => `<rect x="16" y="3" width="16" height="26" rx="8"/>${d}`,
  dot = (x, y) => `<circle class=f cx="${x}" cy="${y}" r="4"/>`,
  // Arrowheads at the end of a line
  tip = { left: 'l3.5-3.5m-3.5 3.5 3.5 3.5', right: 'l-3.5-3.5m3.5 3.5-3.5 3.5', up: 'l-3.5 3.5m3.5-3.5 3.5 3.5' },
  down = 'l-3.5-3.5m3.5 3.5 3.5-3.5';
const HOW = {
  mouse: {
    line: 'No es un video. Arrastra para explorar',
    move: [
      mouse(`<path class=f d="M24 3v10h-8v-2a8 8 0 0 1 8-8z"/><path d="M10 16H3${tip.left}M38 16h7${tip.right}"/>`),
      'Arrastra',
    ],
    turn: [
      mouse(
        `<path class=f d="M24 3v10h8v-2a8 8 0 0 0-8-8z"/><path d="M11 9a13 13 0 0 0 0 14m0 0-4.6-1M11 23l1-4.6M37 9a13 13 0 0 1 0 14m0 0 4.6-1M37 23l-1-4.6"/>`,
      ),
      'Arrastra con el botón derecho, o con Shift',
    ],
    zoom: [
      mouse(`<path class=w d="M24 9v5"/><path d="M41 13V5${tip.up}M41 19v8${down}"/>`),
      'Rueda del mouse o trackpad',
    ],
  },
  touch: {
    line: 'No es un video. Arrastra con un dedo',
    move: [
      `${dot(24, 16)}<path d="M15 16H6${tip.left}M33 16h9${tip.right}M24 8V3m-2.6 2.6L24 3l2.6 2.6M24 24v5m-2.6-2.6L24 29l2.6-2.6"/>`,
      'Arrastra con un dedo',
    ],
    turn: [
      `${dot(15, 21)}${dot(33, 11)}<path d="M12 12a13 13 0 0 1 11-9m0 0-4.4-.6M23 3l-3 3.4M36 20a13 13 0 0 1-11 9m0 0 4.4.6M25 29l3-3.4"/>`,
      'Rota dos dedos, o súbelos y bájalos juntos',
    ],
    zoom: [
      `${dot(18, 20)}${dot(30, 12)}<path d="M12 24l-7 4.5m0 0 1-4.6m-1 4.6 4.7.6M36 8l7-4.500m0 0-1 4.6m1-4.6-4.700-.6"/>`,
      'Separa o junta dos dedos',
    ],
  },
};
const ROWS = { move: 'Moverse', turn: 'Girar e inclinar', zoom: 'Acercar' };
export const guide = () => {
  let kind = matchMedia('(hover:none) and (pointer:coarse)').matches ? 'touch' : 'mouse',
    fresh = forced || (!known() && !navigator.webdriver),
    // null, 'line' during the first flight, or 'card'
    stage = null,
    drags = 0,
    last = null,
    rest = 0,
    bye = 0;
  const line = document.createElement('div'),
    card = document.createElement('section'),
    used = new Set();
  line.id = 'hint';
  line.setAttribute('role', 'status');
  card.id = 'gestures';
  card.hidden = true;
  card.setAttribute('aria-label', 'Cómo moverse por el mapa');
  $('ui').after(line, card);
  const close = () => {
    clearTimeout(bye);
    bye = 0;
    stage = null;
    card.hidden = true;
  };
  const show = () => {
    stage = 'card';
    used.clear();
    drags = 0;
    last = null;
    clearTimeout(bye);
    bye = 0;
    const l = document.createElement('ul');
    for (const [k, name] of Object.entries(ROWS)) {
      const li = document.createElement('li'),
        [icon, how] = HOW[kind][k];
      li.dataset.k = k;
      li.innerHTML = `${svg(icon)}<b>${name}</b><span>${how}</span>`;
      l.append(li);
    }
    const b = document.createElement('button');
    b.textContent = 'Entendido';
    b.onclick = () => {
      learn();
      close();
    };
    card.replaceChildren(l, b);
    card.hidden = false;
  };
  $('lab').after($('cr'));
  const credit = $('src');
  const shrink = () => credit?.classList.add('off');
  if (credit)
    credit.onclick = () => {
      $('cr').open = true;
      $('credits').scrollIntoView({ block: 'start' });
    };
  // The panel
  const p = $('panel').querySelector('h2').nextElementSibling;
  if (kind === 'touch') {
    p.textContent =
      'Arrastra con un dedo para moverte. Con dos dedos: sepáralos o júntalos para acercarte o alejarte, rótalos para girar, y súbelos o bájalos juntos para inclinar. La brújula vuelve al norte. Toca el nombre de un lugar de «Explorar» en el mapa o elígelo en el menú.';
    $('panel').querySelector('div[lang=en] p').textContent =
      'Drag with one finger to move. With two fingers: pinch to zoom, twist to turn, and slide both up or down to tilt. The compass goes back to north. Choose a place from «Explorar» or tap its name on the map.';
  }
  const again = document.createElement('button');
  again.textContent = 'Mostrar los gestos en el mapa';
  again.className = 'again';
  again.onclick = () => {
    $('cr').open = false;
    $('cr').firstElementChild.focus({ focusVisible: false });
    show();
  };
  p.after(again);
  return {
    // The device that is really in use, on computers with a touch screen
    type(t) {
      const k = t === 'mouse' ? 'mouse' : 'touch';
      if (k === kind) return;
      kind = k;
      if (stage === 'card') show();
    },
    // The first flight has the line. When it stops, for any reason, the card comes
    flight(on) {
      if (!fresh) return;
      if (on) {
        if (stage) return;
        stage = 'line';
        line.textContent = HOW[kind].line;
        line.className = 'on';
      } else {
        fresh = false;
        line.className = '';
        line.textContent = '';
        show();
      }
    },
    // k: 'move', 'turn' or 'zoom'. Called for every small step, so a pause begins a new gesture
    used(k) {
      shrink();
      if (stage !== 'card') return;
      const t = performance.now();
      if (k !== last || t - rest > 400) {
        learn();
        if (k === 'move') drags++;
        used.add(k);
        card.querySelector(`[data-k=${k}]`).className = 'done';
      }
      last = k;
      rest = t;
      // It goes once two of the three are known, or when someone only drags on and on
      if (!bye && (used.size > 1 || drags > 3)) bye = setTimeout(close, 1200);
    },
  };
};
