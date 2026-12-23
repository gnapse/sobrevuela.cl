// The last picture: the three panels of the home page rise one after the other, then the address
function finalCard(tall) {
  const P = [
    ['santiago', 'Santiago'],
    ['chile', 'Chile'],
    ['isla', 'Rapa Nui'],
  ];
  document.head.querySelectorAll('style').forEach(s => s.remove());
  document.body.innerHTML = `<style>html,body{margin:0;height:100%;background:#0b1420;overflow:hidden;color:#fff;font-family:system-ui,sans-serif}main{position:fixed;inset:0;display:flex;gap:2px;flex-direction:${tall ? 'column' : 'row'}}section{position:relative;flex:1;overflow:hidden}section img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% ${tall ? '16%' : '50%'}}section:last-child img{object-position:50% ${tall ? '66%' : '50%'}}#sh{position:fixed;inset:0;background:#0b1420}#ad{position:fixed;left:0;right:0;top:${tall ? '44%' : '47%'};transform:translateY(-50%);text-align:center}#ad b{display:block;font-size:${tall ? 66 : 78}px;font-weight:650;letter-spacing:-.035em;line-height:1.1}#ad i{display:block;font-style:normal;font-size:${tall ? 21 : 23}px;margin-top:8px}
 #cr{position:fixed;left:${tall ? 34 : 60}px;right:${tall ? 34 : 60}px;bottom:${tall ? 210 : 20}px;text-align:center;font-size:${tall ? 8.5 : 8.2}px;line-height:1.45;color:#dfe5ec}</style>
 <main>${P.map(([n]) => `<section><img src="/portada/data/web/${n}.webp"></section>`).join('')}</main><div id=sh></div><div id=ad><b>sobrevuela.cl</b><i>Santiago · Chile · Rapa Nui</i></div>
 <div id=cr>© colaboradores de OpenStreetMap, Overture Maps Foundation (ODbL) · Google Open Buildings (CC BY 4.0) · © ESA WorldCover, con datos modificados de Copernicus Sentinel 2019-2026 (CC BY 4.0), colores retocados · NASA Blue Marble · Rano Raraku: Lipo y otros 2025, adaptado (CC BY-NC 4.0) · Terreno producido con Copernicus WorldDEM-30 y WorldDEM-90 © DLR e.V. 2010-2014 y © Airbus Defence and Space GmbH 2014-2018, proporcionado en el marco de COPERNICUS por la Unión Europea y la ESA; todos los derechos reservados</div>`;
  const e = (a, b, t) => {
    t = Math.min(1, Math.max(0, (t - a) / (b - a)));
    return 1 - (1 - t) ** 4;
  };
  window.finalAt = t => {
    document.querySelectorAll('section').forEach((s, i) => {
      const k = e(0.15 + i * 0.16, 1.35 + i * 0.16, t);
      s.style.transform = tall ? `translateX(${(1 - k) * (i % 2 ? -1 : 1) * 105}%)` : `translateY(${(1 - k) * 105}%)`;
      s.firstChild.style.transform = `scale(${1.14 - 0.018 * t})`;
    });
    sh.style.opacity = 0.62 * e(1.5, 2.6, t);
    ad.style.opacity = e(1.7, 2.7, t);
    ad.style.marginTop = (1 - e(1.7, 2.9, t)) * 18 + 'px';
    cr.style.opacity = 0.85 * e(2, 3, t);
  };
}
