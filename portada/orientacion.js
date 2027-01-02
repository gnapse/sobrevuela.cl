// North stays up. Both the locator and elevation refer to the centre of the view.
const bearings = ['N', 'NE', 'E', 'SE', 'S', 'SO', 'O', 'NO'];
const fmt = new Intl.NumberFormat('es-CL', { useGrouping: 'always' });
export function locator(
  { map: [left, top, width, height], santiago, origin: base, city, roads, lines, border },
  ground,
) {
  const panel = document.createElement('aside');
  panel.id = 'locator';
  panel.innerHTML = `<button id="overview" aria-label="Mapa de ubicación" aria-expanded="true">
 <svg viewBox="0 0 240 185" aria-hidden="true">
 <image href="data/web/relieve.webp" width="240" height="185"/>
 <g id="mesh"></g>
 <path d="M17 30l4-12 4 12-4-3z" fill="#fff"/><text x="21" y="14" text-anchor="middle">N</text>
 <text x="230" y="56" text-anchor="middle" transform="rotate(-90 230 56)" class="country">ARGENTINA</text>
 <g id="origin"><circle r="3.2" stroke="#14212b" fill="white"/><text x="7" y="-4">${city ?? 'Santiago'}</text></g>
 <path id="bearing" stroke="white" opacity=".65" stroke-dasharray="3 3"/>
 <g id="target"><path d="M0 0l-14-25q14-7 28 0z" fill="#ffcd6a" opacity=".48"/><circle r="7" fill="#162331" stroke="#ffd27a" stroke-width="1.5"/><path d="M0-6l4 10-4-2-4 2z" fill="#ffd27a"/></g>
 </svg><span class="fold">Mapa</span></button>
 <button id="height" title="Cambiar entre la altitud del terreno y la de la cámara"><small></small><b></b><span></span></button>`;
  if (santiago) {
    const link = document.createElement('a');
    link.href = '../santiago/';
    link.textContent = 'Ver Santiago ↗';
    panel.append(link);
  }
  const mini=document.getElementById('mini');mini.hidden=false;panel.append(mini);
  document.body.append(panel);
  const $ = id => panel.querySelector('#' + id),
    svg = $('overview'),
    alt = $('height'),
    target = $('target'),
    point = ([x, z]) => [((x - left) * 240) / width, ((z - top) * 185) / height],
    origin = point(base ?? santiago);
  if (top < -20000) $('origin').querySelector('text').setAttribute('y', '16');
  $('origin').setAttribute('transform', 'translate(' + origin + ')');
  const paths = (list, color, dash) => {
    const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    p.setAttribute(
      'd',
      list
        .map(
          line =>
            'M' +
            line
              .filter((_, i) => i % 5 === 0 || i === line.length - 1)
              .map(v =>
                point(v)
                  .map(x => x.toFixed(1))
                  .join(','),
              )
              .join('L'),
        )
        .join(''),
    );
    p.setAttribute('stroke', color);
    p.setAttribute('fill', 'none');
    p.setAttribute('stroke-width', '1.45');
    if (dash) p.setAttribute('stroke-dasharray', dash);
    $('mesh').append(p);
  };
  paths(lines, '#68dcf6');
  if (base) paths(Object.values(roads).flat(), '#ffc459');
  paths(border, '#f2e5d2', '3 2');
  let camera = false,
    current,
    place;
  function update(o, pin) {
    place = pin;
    current = o;
    const p = point([o.x, o.z]),
      angle = ((((-o.a * 180) / Math.PI) % 360) + 360) % 360;
    target.setAttribute('transform', `translate(${p}) rotate(${angle})`);
    $('bearing').setAttribute('d', 'M' + p + 'L' + origin);
    const fixed = !camera && pin && Math.hypot(pin.x - o.x, pin.z - o.z) < 1;
    const level = camera ? o.y : fixed ? pin.elevation : ground(o.x, o.z);
    alt.children[0].textContent = camera ? 'Cámara' : 'Terreno';
    alt.children[1].textContent = fmt.format(fixed ? level : Math.round(level / 10) * 10) + ' m';
    alt.children[2].textContent = bearings[Math.round(angle / 45) % 8];
    alt.setAttribute(
      'aria-label',
      alt.children[0].textContent +
        ' a ' +
        alt.children[1].textContent +
        ' sobre el nivel del mar. Mostrar altitud de ' +
        (camera ? 'terreno' : 'cámara'),
    );
  }
  alt.onclick = () => {
    camera = !camera;
    update(current, place);
  };
  svg.onclick = () => svg.setAttribute('aria-expanded', svg.getAttribute('aria-expanded') !== 'true');
  return { update, panel };
}
