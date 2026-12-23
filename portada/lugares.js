// The explorer of places, shared by the flyovers: a grid of pictures inside #go, with a filter by group if the page has groups (cats). Its styles are in lugares.css.
// The pictures come from tools/thumbs.mjs and load when the menu opens. Returns mark(id): shows which place the camera is at, or none
const $ = i => document.getElementById(i);
export const explorer = (places, go, cats) => {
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
  const cards = places.map(p => {
    const b = document.createElement('button'),
      i = new Image(400, 250),
      t = document.createElement('span');
    i.loading = 'lazy';
    i.alt = '';
    i.src = `data/web/places/${p.id}.webp`;
    t.textContent = p.name;
    b.append(i, t);
    b.dataset.id = p.id;
    b.setAttribute('aria-pressed', false);
    b.onclick = () => {
      $('go').open = false;
      $('go').firstChild.focus({ focusVisible: false });
      go(p);
    };
    grid.append(b);
    return [b, p.cat];
  });
  if (bar)
    for (const [k, t] of [['', 'Todos'], ...Object.entries(cats)]) {
      const b = document.createElement('button');
      b.textContent = t;
      b.setAttribute('aria-pressed', !k);
      b.onclick = () => {
        for (const c of bar.children) c.setAttribute('aria-pressed', c === b);
        for (const [c, cat] of cards) c.hidden = !!k && cat !== k;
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
      cols = top ? 1 : getComputedStyle(grid).gridTemplateColumns.split(' ').length,
      n = i + { ArrowRight: 1, ArrowLeft: -1, ArrowDown: cols, ArrowUp: -cols }[e.key];
    if (top && e.key === 'ArrowDown') cards.find(c => !c[0].hidden)[0].focus();
    else if (i < 0) l[0].focus();
    else if (bar && !top && n < 0 && e.key === 'ArrowUp') bar.querySelector('[aria-pressed=true]').focus();
    else l[n]?.focus();
  });
  return id => {
    for (const [b] of cards) b.setAttribute('aria-pressed', b.dataset.id === id);
    $('where').textContent = places.find(p => p.id === id)?.name ?? 'Explorar';
  };
};
