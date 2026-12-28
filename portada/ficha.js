// The card with the data of a point, a park or an earthquake. All layers share one, so that two are never open: show({ name, type, rows: [[label, value]], text, note, link: [text, address], fly }, options). fly: a flyover from FLYOVERS in places.mjs, which gets a button that opens it. pic: its picture on top
// By default it is at the top right, or at the bottom on a phone. It moves aside when it would cover its own point
let one;
export const createCard = () => (one ??= build());
const build = () => {
  const el = document.createElement('section'),
    add = (tag, text, to = el) => {
      const e = document.createElement(tag);
      if (text) e.textContent = text;
      to.append(e);
      return e;
    };
  el.id = 'card';
  el.hidden = true;
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-labelledby', 'card-name');
  document.body.append(el);
  let closed = null;
  const close = () => {
    if (el.hidden) return;
    const inside = el.contains(document.activeElement);
    el.hidden = true;
    closed?.(inside);
  };
  // at: the point on the screen. focus: opened with the keyboard. onclose gets true if the focus was in the card
  const show = (d, { at, focus, onclose } = {}) => {
    close();
    closed = onclose;
    el.replaceChildren();
    el.className = '';
    if (d.pic) {
      el.className = 'fly';
      const i = add('img');
      i.alt = '';
      i.src = d.pic;
    }
    if (d.type) add('small', d.type);
    add('h2', d.name).id = 'card-name';
    const x = add('button', '×');
    x.setAttribute('aria-label', 'Cerrar');
    x.onclick = close;
    const l = add('dl');
    for (const [k, v] of d.rows ?? []) {
      const r = add('div', '', l);
      add('dt', k, r);
      add('dd', v, r);
    }
    add('p', d.text);
    if (d.fly) {
      const a = add('a', 'Ver de cerca ↗');
      a.className = 'enter';
      a.href = d.fly.href;
      a.setAttribute('aria-label', `Ver de cerca: abre el sobrevuelo de ${d.fly.name}`);
    }
    const end = add('p');
    end.className = 'end';
    if (d.note) add('span', d.note, end);
    if (d.link) {
      const a = add('a', d.link[0], end);
      a.href = d.link[1];
      a.target = '_blank';
      a.rel = 'noopener';
    }
    el.hidden = false;
    if (at) {
      const b = el.getBoundingClientRect();
      if (at[0] > b.left - 24 && at[0] < b.right + 24 && at[1] > b.top - 24 && at[1] < b.bottom + 24)
        el.classList.add('aside');
    }
    if (focus) x.focus();
  };
  addEventListener('keydown', e => {
    if (e.key === 'Escape') close();
  });
  return {
    show,
    close,
    get open() {
      return !el.hidden;
    },
  };
};

// A trip and a direct link end at the same place. Keep the card independent of label visibility.
export function placeCard(redraw) {
  const card = createCard();
  return {
    close: card.close,
    show: card.show,
    arrive(p) {
      if (!p.data) return;
      card.show(p.data, {
        onclose(inside) {
          if (inside) document.querySelector('#go summary').focus({ focusVisible: false });
          redraw();
        },
      });
    },
    // Measure once per label pass, including after a resize.
    bounds() {
      return card.open && document.getElementById('card').getBoundingClientRect();
    },
  };
}

export function underCard(box, x, y, w) {
  return box && x + w / 2 > box.left - 6 && x - w / 2 < box.right + 6 && y > box.top - 6 && y < box.bottom + 44;
}
