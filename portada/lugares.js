// The explorer of places, shared by the flyovers: a grid of pictures inside #go, with a filter by group if the page has groups (cats). A place can be in a second group (also). Places with a zone get a heading per zone when their group is chosen. A place with fly also has a flyover of its own, and its card says so. Its styles are in lugares.css.
// The pictures come from tools/thumbs.mjs and load when the menu opens. Returns mark(id): shows which place the camera is at, or none
import { search } from './buscar.js';

const $ = i => document.getElementById(i);
export const explorer = (places, go, cats, searchable = places) => {
  search(searchable, go);
  const menu = document.createElement('div'),
    bar = cats && document.createElement('div'),
    grid = document.createElement('nav');
  menu.id = 'menu';
  grid.id = 'places';
  grid.setAttribute('aria-label', 'Lugares');
  if (bar) {
    bar.id = 'cats';
    bar.setAttribute('role', 'group');
    bar.setAttribute('aria-label', 'Filtrar lugares');
    menu.append(bar);
  }
  menu.append(grid);
  $('go').append(menu);
  const heads = [];
  const cards = places.map(p => {
    if (p.zone && !heads.some(h => h[1] === p.cat && h[0].textContent === p.zone)) {
      const h = document.createElement('h3');
      h.textContent = p.zone;
      h.hidden = true;
      heads.push([h, p.cat]);
      grid.append(h);
    }
    const b = document.createElement('button'),
      i = new Image(400, 250),
      t = document.createElement('span');
    i.loading = 'lazy';
    i.alt = '';
    i.src = p.img ?? `data/web/places/${p.id}.webp`;
    t.textContent = p.name;
    b.append(i, t);
    if (p.fly) {
      const e = document.createElement('em');
      e.textContent = 'De cerca ↗';
      b.append(e);
    }
    b.dataset.id = p.id;
    b.setAttribute('aria-pressed', false);
    b.onclick = () => {
      $('go').open = false;
      $('go').firstChild.focus({ focusVisible: false });
      go(p);
    };
    grid.append(b);
    return [b, p.cat, p.also];
  });
  if (bar)
    for (const [k, t] of [['', 'Todos'], ...Object.entries(cats)]) {
      const b = document.createElement('button');
      b.textContent = t;
      b.setAttribute('aria-pressed', !k);
      b.onclick = () => {
        for (const c of bar.children) c.setAttribute('aria-pressed', c === b);
        for (const [c, ...own] of cards) c.hidden = !!k && !own.includes(k);
        for (const [h, cat] of heads) h.hidden = cat !== k;
        grid.scrollTop = 0;
      };
      bar.append(b);
    }
  $('go').addEventListener('keydown', e => {
    if (!$('go').open || !e.key.startsWith('Arrow')) return;
    e.preventDefault();
    e.stopPropagation();
    const at = document.activeElement,
      top = !!bar?.contains(at),
      l = top ? [...bar.children] : cards.map(c => c[0]).filter(b => !b.hidden),
      i = l.indexOf(at),
      n = i + { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    // The nearest card in the row above or below: rows can be short before a heading
    const row = s => {
      const near = l.filter(b => (b.offsetTop - at.offsetTop) * s > 0),
        y = Math.min(...near.map(b => b.offsetTop * s)) * s;
      return near
        .filter(b => b.offsetTop === y)
        .sort((a, b) => Math.abs(a.offsetLeft - at.offsetLeft) - Math.abs(b.offsetLeft - at.offsetLeft))[0];
    };
    if (top && e.key === 'ArrowDown') cards.find(c => !c[0].hidden)[0].focus();
    else if (i < 0) l[0].focus();
    else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      if (!top)
        (
          row(e.key === 'ArrowUp' ? -1 : 1) ||
          (e.key === 'ArrowUp' && bar?.querySelector('[aria-pressed=true]')) ||
          at
        ).focus();
    } else l[n]?.focus();
  });
  return id => {
    for (const [b] of cards) b.setAttribute('aria-pressed', b.dataset.id === id);
    $('where').textContent = places.find(p => p.id === id)?.name ?? 'Explorar';
  };
};
