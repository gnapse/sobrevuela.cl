import { slug } from './enlace.js';
// The other flyovers: name, what it shows (as on the home page), and a picture from its menu. Choosing a place never leaves this page: the camera goes there, and a card offers its flyover
export const FLYOVERS = Object.fromEntries(
  [
    ['santiago', 'Santiago', 'La ciudad frente a los Andes', 'andes'],
    ['valparaiso', 'Valparaíso y Viña del Mar', 'La bahía y sus cerros', 'todo'],
    ['san-pedro-de-atacama', 'San Pedro de Atacama', 'Desierto, salares y volcanes', 'anfiteatro'],
    ['iquique', 'Iquique', 'De Cavancha a Alto Hospicio', 'cavancha'],
    ['antofagasta', 'Antofagasta', 'La Portada y sus acantilados', 'portada'],
    ['valle-del-elqui', 'Valle del Elqui', 'Del mar a los observatorios', 'tololo'],
    ['concepcion', 'Concepción', 'El Biobío y Talcahuano', 'biobio'],
    ['lago-villarrica', 'Lago Villarrica', 'Pucón y el volcán', 'pucon'],
    ['valdivia', 'Valdivia', 'La ciudad de los ríos', 'costanera'],
    ['lago-llanquihue', 'Lago Llanquihue', 'El volcán Osorno y los saltos del Petrohué', 'saltos'],
    ['chiloe', 'Chiloé', 'Iglesias de madera, palafitos y canales', 'palafitos'],
    ['aysen', 'Aysén', 'El lago General Carrera y las Capillas de Mármol', 'capilla'],
    ['torres-del-paine', 'Torres del Paine', 'Montañas, lagos y glaciares', 'macizo'],
    ['estrecho-magallanes', 'Estrecho de Magallanes', 'Del Atlántico al Pacífico', 'carlos'],
    ['punta-arenas', 'Punta Arenas', 'La costanera, los muelles y la plaza Muñoz Gamero', 'plaza'],
    ['canal-beagle', 'Canal Beagle', 'Puerto Williams, la ciudad más austral del mundo', 'pia'],
    ['rapa-nui', 'Rapa Nui', 'Los moai y sus volcanes', 'isla'],
    ['glaciar-union', 'Glaciar Unión', 'Hielo azul y montañas en la Antártica', 'todo'],
  ].map(([id, name, text, pic]) => [
    id,
    { name, text, href: `../${id}/`, img: `../${id}/data/web/places/${pic}.webp` },
  ]),
);
// at is the id in the destination menu. Only the URL uses the public name.
export function flyover(page, at) {
  const f = FLYOVERS[page];
  return at ? { ...f, href: f.href + '?v=' + slug(page, at), img: f.href + 'data/web/places/' + at + '.webp' } : f;
}
