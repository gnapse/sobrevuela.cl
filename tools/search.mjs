// The local viewer and the static build serve the same public destinations.
import { pages } from './pages.mjs';
import { slug } from '../portada/enlace.js';
import { FLYOVERS } from '../portada/vuelos.js';
import { points } from '../punta-arenas/puntos.mjs';
import { relatedTerms } from '../punta-arenas/busqueda.js';

const otherNames = { 'rapa-nui': 'Isla de Pascua', santiago: 'Stgo', valparaiso: 'Valpo' };

export async function catalog() {
  const flights = { chile: { name: 'Todo Chile', img: '../chile/data/web/places/completo.webp' }, ...FLYOVERS };
  const entries = [];
  for (const page of pages()) {
    const { name, img } = flights[page];
    entries.push({ page, name, img, terms: flights[page].terms ?? otherNames[page] });
    const { PLACES, CATS, MARKS = [] } = await import('../' + page + '/places.mjs');
    // The old Strait close-ups now point to the same five stops in the city.
    const city = page === 'punta-arenas';
    for (const p of city ? [...PLACES, ...points] : PLACES) {
      const group = p.group ?? CATS?.[p.cat];
      const terms = [
        group === name ? undefined : group,
        CATS?.[p.also],
        p.zone,
        p.data?.type,
        p.data?.name,
        ...MARKS.filter(m => m.to === p.id).map(m => m.name),
        city && relatedTerms(p, group),
      ].filter(t => t && t !== p.name);
      const v = slug(page, p.id);
      entries.push({
        page,
        id: p.id,
        category: page === 'chile' ? p.cat : undefined,
        slug: v === p.id ? undefined : v,
        name: p.searchName ?? p.name,
        terms: [...new Set(terms)].join(' '),
        img: p.group ? null : p.img,
        night: p.night || undefined,
      });
    }
  }
  return entries;
}
