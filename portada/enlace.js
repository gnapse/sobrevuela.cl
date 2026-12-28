// Public names only. The menu, photos, paths and recording scripts still use the original ids.
export const aliases = {
  'lago-llanquihue': { petrohue: 'todos-los-santos', crater: 'osorno', cerca: 'saltos-de-cerca' },
  chiloe: { lejos: 'castro', medio: 'gamboa' },
  'lago-villarrica': { pucon: 'playa-grande' },
  aysen: { chico: 'chile-chico' },
  santiago: { city: 'ciudad', mapocho: 'estacion-mapocho', rio: 'rio-mapocho' },
  chile: { ciudadvillarrica: 'villarrica-pucon', ciudadosorno: 'osorno-ciudad', ohiggins: 'base-ohiggins' },
  'estrecho-magallanes': {
    'v-magallanes': 'viaje-magallanes',
    'v-sarmiento': 'viaje-sarmiento',
    'v-beagle': 'viaje-darwin',
    'v-ancud': 'viaje-ancud',
    'f-evangelistas': 'faro-evangelistas',
    'f-fairway': 'faro-fairway',
    'f-felix': 'faro-felix',
    'f-isidro': 'faro-isidro',
    'f-magdalena': 'faro-magdalena',
    'f-delgada': 'faro-delgada',
    'f-posesion': 'faro-posesion',
    'f-dungeness': 'faro-dungeness',
  },
};
export const slug = (page, id) => aliases[page]?.[id] ?? id;
export function destinations(page, places) {
  const index = new Map(places.map(p => [p.id, p]));
  for (const [id, name] of Object.entries(aliases[page] ?? {})) {
    if (!index.has(id) || index.has(name) || !/^[a-z0-9-]+$/.test(name))
      throw Error(`Invalid alias: ${page}/${id} → ${name}`);
    index.set(name, index.get(id));
  }
  return index;
}

export function navigation(places, lite) {
  const page = document.querySelector('script[data-page]').dataset.page,
    index = destinations(page, places),
    canonical = document.querySelector('link[rel=canonical]'),
    base = canonical.href,
    title = document.title,
    elqui = page === 'valle-del-elqui',
    q = new URLSearchParams(location.search),
    id = elqui && q.has('noche') ? 'noche' : q.get('v')?.toLowerCase(),
    first = index.get(elqui && lite && id === 'noche' ? 'tololo' : id);

  // Keep local options in the address bar. Safari shares the canonical URL.
  function select(place) {
    const p = index.get(place?.id),
      url = new URL(location.href),
      params = url.searchParams;
    params.delete('no-contar');
    params.delete('contar');
    if (elqui) params.delete('noche');
    const name = p && slug(page, p.id);
    if (p) params.set('v', name);
    else params.delete('v');
    // Elqui needs a new scene for night. It still occupies the same history entry.
    if (!!first?.night !== !!p?.night) return location.replace(url);
    if (url.href !== location.href) history.replaceState(history.state, '', url);
    canonical.href = base + (p ? '?v=' + name : '');
    document.title = p ? p.name + ' · ' + title : title;
  }
  select(first);
  return { first, select };
}
