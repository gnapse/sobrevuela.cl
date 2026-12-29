import { normalize } from './puntos.mjs';

const related = {
  'sara-braun': 'Hotel José Nogueira',
  'braun-menendez': 'Museo Regional de Magallanes',
  montes: 'Municipalidad de Punta Arenas',
  muelles: 'Muelle Stubenrauch',
  'muelle-prat': 'Puerto Arturo Prat',
  mardones: 'Muelle José de los Santos Mardones',
  'tres-puentes': 'Transporte marítimo ferry transbordador TABSA',
  aeropuerto: 'Transporte Chabunco PUQ',
  'estadio-fiscal': 'Deportes Antonio Ríspoli Díaz',
  dreams: 'Hotel casino',
  ancud: 'Monumento tripulantes',
  'club-hipico': 'hipódromo',
  'universidad-de-magallanes': 'UMAG',
  'zona-franca': 'Zona Austral',
  'hospital-clinico-de-magallanes': 'Lautaro Navarro',
  'hospital-de-las-fuerzas-armadas': 'Hospital Naval Cornelio Guzmán',
  'museo-nao-victoria': 'museo de sitio',
  'ponton-munoz-gamero': 'County of Peebles',
  'terminal-arturo-prat': 'Puerto de Punta Arenas',
};

const categories = {
  'Patrimonio y turismo': 'historia históricos turísticos',
  'Comercio y hoteles': 'comercial comerciales economía',
  'Industria y energía': 'economía económicos',
  Deportes: 'centros deportivos',
};
export const relatedTerms = (p, group) => [categories[group], related[p.id]].join(' ').trim();

export function search(places, cats, go) {
  const $ = id => document.getElementById(id);
  const input = document.createElement('input'),
    results = document.createElement('nav');
  input.type = 'search';
  input.placeholder = 'Buscar por lugar o categoría…';
  input.setAttribute('aria-label', 'Buscar en Punta Arenas');
  results.id = 'results';
  results.setAttribute('aria-label', 'Resultados');
  results.hidden = true;
  $('menu').prepend(input, results);
  const index = places.map(p => {
    const group = p.group ?? cats[p.cat];
    return {
      p,
      group,
      name: normalize(p.name),
      terms: normalize([p.name, group, relatedTerms(p, group)].join(' ')).split(' '),
    };
  });
  function update() {
    const query = normalize(input.value);
    results.replaceChildren();
    results.hidden = !query;
    $('places').hidden = $('cats').hidden = !!query;
    if (!query) return;
    const words = query.split(' ');
    const hits = index
      .filter(t => words.every(w => t.terms.some(term => term.startsWith(w) || term + 's' === w || term + 'es' === w)))
      .sort(
        (a, b) =>
          Number(b.name.startsWith(query)) - Number(a.name.startsWith(query)) || a.name.localeCompare(b.name, 'es'),
      );
    for (const { p, group } of hits) {
      const button = document.createElement('button'),
        type = document.createElement('small');
      type.textContent = group;
      button.append(p.name, type);
      button.dataset.id = p.id;
      button.onclick = () => {
        $('go').open = false;
        $('go').firstElementChild.focus({ focusVisible: false });
        go(p);
      };
      results.append(button);
    }
    if (!hits.length) results.textContent = 'No encontramos ese lugar.';
    results.scrollTop = 0;
  }
  input.oninput = update;
  $('go').addEventListener('toggle', () => {
    if (!$('go').open) {
      input.value = '';
      update();
    }
  });
  // Keep typing, arrow keys and spaces out of the flight controls and the photo grid.
  input.onkeydown = results.onkeydown = e => {
    e.stopPropagation();
    if (e.key === 'Escape') {
      e.preventDefault();
      // Closing search should not dismiss the place card underneath it.
      if (!input.value) {
        $('go').open = false;
        $('go').firstElementChild.focus();
        return;
      }
      input.value = '';
      update();
      input.focus();
    } else if (e.key === 'Enter' && e.target === input) {
      results.firstElementChild?.click();
    } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const at = e.target;
      if (at === input) (results.firstElementChild ?? $('places').querySelector('button:not([hidden])'))?.focus();
      else if (e.key === 'ArrowDown') at.nextElementSibling?.focus();
      else (at.previousElementSibling ?? input).focus();
    }
  };
}
