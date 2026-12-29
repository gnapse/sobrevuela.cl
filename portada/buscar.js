const types = { ciudades: 'Ciudad', terremotos: 'Terremoto', parques: 'Parque nacional', islas: 'Isla' };

const normalize = s =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
const matches = (term, word) => term.startsWith(word) || term + 's' === word || term + 'es' === word;

// Try one missing, extra, swapped or mistyped letter only when no direct matches exist.
function near(a, b) {
  if (b.length < 5 || Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  if (a.length !== b.length) return a.slice(i + (a.length > b.length)) === b.slice(i + (b.length > a.length));
  return (
    a.slice(i + 1) === b.slice(i + 1) || (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2))
  );
}

// A page name can qualify a place ("plaza santiago"), but should not return every stop on that page.
export function finder(entries, current, lite) {
  const titles = new Map(entries.filter(e => !e.id).map(e => [e.page, e.name]));
  const index = entries
    .filter(e => !lite || !e.night)
    .map(e => {
      const title = titles.get(e.page);
      const name = normalize(e.name);
      return {
        ...e,
        title,
        nameKey: name,
        local: current === e.page,
        words: name.split(' '),
        tags: normalize([e.terms, e.id, e.slug].join(' ')).split(' '),
        area: normalize(title).split(' '),
      };
    });
  const suggestions = index.filter(e => !e.id && !e.local);
  if (current) suggestions.unshift(...index.filter(e => e.local && e.id).slice(0, 5));
  function rank(query, words, approximate) {
    const hits = [];
    for (const e of index) {
      let direct = 0,
        tags = 0;
      for (const word of words) {
        if (e.words.some(t => matches(t, word))) direct++;
        else if (e.tags.some(t => matches(t, word))) tags++;
        else if (approximate && e.words.some(t => near(t, word))) direct++;
        else if (!e.area.some(t => matches(t, word))) {
          direct = tags = 0;
          break;
        }
      }
      if (!direct && !tags) continue;
      const score =
        (direct * 4 + tags * 2) / words.length +
        (e.local ? 3 : 0) +
        (e.id ? 0 : 1.25) +
        (e.nameKey === query ? 4 : e.nameKey.startsWith(query) ? 1 : 0);
      hits.push({ e, score, city: e.category === 'ciudades' });
    }
    return hits.sort((a, b) => b.score - a.score || b.city - a.city).map(hit => hit.e);
  }
  return value => {
    const query = normalize(value);
    if (!query) return suggestions;
    const words = query.split(' ');
    const hits = rank(query, words, false);
    return hits.length || !words.some(w => w.length >= 5) ? hits : rank(query, words, true);
  };
}

const glass =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.8"/><path d="m15.5 15.5 5 5"/></svg>';

export function search(places, go) {
  const script = document.querySelector('script[data-page]'),
    current = script?.dataset.page,
    root = current ? '../' : '',
    button = document.createElement('button'),
    dialog = document.createElement('dialog');
  button.id = 'search';
  button.className = 'ic';
  button.setAttribute('aria-label', 'Buscar lugares');
  button.setAttribute('aria-haspopup', 'dialog');
  button.setAttribute('aria-keyshortcuts', 'Meta+k Control+k');
  button.dataset.shortcut = /Mac|iPhone|iPad/.test(navigator.platform) ? '⌘ K' : 'Ctrl K';
  button.innerHTML = glass;
  if (current) document.getElementById('top').prepend(button);
  else {
    button.title = 'Buscar lugares (' + button.dataset.shortcut + ')';
    document.querySelector('header').append(button);
  }

  dialog.id = 'finder';
  dialog.setAttribute('aria-label', 'Buscar lugares');
  dialog.innerHTML = `<div class="query">${glass}
    <input type="text" role="combobox" aria-label="Buscar lugares" aria-expanded="true" aria-controls="matches"
      aria-autocomplete="list" placeholder="Buscar en todo Chile" autocomplete="off" spellcheck="false" enterkeyhint="go" autofocus>
    <button aria-label="Cerrar búsqueda"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M6 18 18 6"/></svg></button>
    </div>
    <div role="status"></div>
    <div id="matches" role="listbox" aria-label="Lugares"></div>
    <div class="keys" aria-hidden="true"><span>↑ ↓ &nbsp; Elegir</span><span>↵ &nbsp; Ir al lugar</span><span>Esc &nbsp; Cerrar</span></div>`;
  document.body.append(dialog);
  const input = dialog.querySelector('input'),
    status = dialog.querySelector('[role=status]'),
    list = dialog.querySelector('#matches');
  let find, loading, selected;
  function select(i) {
    list.children[selected]?.setAttribute('aria-selected', 'false');
    const row = list.children[i];
    selected = i;
    if (!row) return input.removeAttribute('aria-activedescendant');
    row.setAttribute('aria-selected', 'true');
    input.setAttribute('aria-activedescendant', row.id);
    row.scrollIntoView({ block: 'nearest' });
  }
  function update() {
    if (!find || !dialog.open) return;
    const hits = find(input.value);
    status.textContent = !hits.length
      ? 'No encontramos ese lugar.'
      : !input.value.trim()
        ? 'Sugerencias'
        : hits.length === 1
          ? '1 resultado'
          : hits.length + ' resultados';
    list.replaceChildren();
    for (const [i, e] of hits.entries()) {
      const row = document.createElement('a'),
        label = document.createElement('span'),
        detail = document.createElement('small');
      const path = root + e.page + '/';
      row.href = path + (e.id ? '?v=' + (e.slug ?? e.id) : '');
      row.id = 'match-' + i;
      row.tabIndex = -1;
      row.setAttribute('role', 'option');
      row.setAttribute('aria-selected', 'false');
      if (e.img !== null) {
        const img = new Image(64, 40);
        img.alt = '';
        img.loading = 'lazy';
        img.src = path + (e.img ?? 'data/web/places/' + e.id + '.webp');
        row.append(img);
      } else {
        row.innerHTML =
          '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 22s-7-7-7-12a7 7 0 1 1 14 0c0 5-7 12-7 12Z"/><circle cx="12" cy="10" r="2.5"/></svg>';
      }
      const type = types[e.category];
      detail.textContent = type ? type + ' · ' + e.title : e.id ? e.title : 'Sobrevuelo';
      label.append(e.name, detail);
      row.append(label);
      row.onclick = event => {
        if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        dialog.close();
        const place = e.local && places?.find(p => p.id === e.id);
        if (place && !document.getElementById('v')) {
          event.preventDefault();
          go(place);
        }
      };
      list.append(row);
    }
    list.scrollTop = 0;
    select(0);
  }

  function open() {
    if (dialog.open) {
      input.focus();
      input.select();
      return;
    }
    for (const menu of document.querySelectorAll('details[open]')) menu.open = false;
    input.value = '';
    dialog.showModal();
    if (find) return update();
    status.textContent = 'Buscando lugares…';
    loading ??= fetch(root + 'portada/lugares.json')
      .then(r => {
        if (!r.ok) throw Error(r.status);
        return r.json();
      })
      .then(entries => {
        find = finder(
          entries,
          current,
          script?.hasAttribute('data-lite') || matchMedia('(hover:none) and (pointer:coarse)').matches,
        );
        update();
      })
      .catch(() => {
        loading = null;
        status.textContent = 'No se pudieron cargar los lugares. Cierra la búsqueda y vuelve a intentarlo.';
      });
  }
  // The on-screen keyboard can cover part of the layout viewport.
  const fit = () => dialog.style.setProperty('--available', visualViewport.height + 'px');
  if (window.visualViewport) {
    visualViewport.addEventListener('resize', fit);
    fit();
  }
  button.onclick = open;
  input.oninput = update;
  dialog.querySelector('button').onclick = () => dialog.close();
  dialog.onclick = e => {
    if (e.target === dialog) dialog.close();
  };
  dialog.onkeydown = e => {
    e.stopPropagation();
    if (e.isComposing || e.target !== input) return;
    if (e.key === 'Enter') {
      e.preventDefault();
      list.children[selected]?.click();
    } else if (list.childElementCount && ['ArrowDown', 'ArrowUp'].includes(e.key)) {
      e.preventDefault();
      const n = list.childElementCount;
      select((selected + (e.key === 'ArrowDown' ? 1 : -1) + n) % n);
    }
  };
  addEventListener(
    'keydown',
    e => {
      if ((e.metaKey || e.ctrlKey) && !e.altKey && !e.shiftKey && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        open();
      }
    },
    true,
  );
}
