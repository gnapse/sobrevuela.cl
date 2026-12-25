// Loads one fine tile: builds its ground from the heights, and turns its image into plain pixels, which the graphics card takes much faster than an image
import { heights, patch, sampler } from './geo.mjs';
let base, X, board;
const pixels = async url => {
  const q = await fetch(url);
  if (!q.ok) throw Error(q.status);
  const b = await q.blob(),
    im = await createImageBitmap(b, {
      imageOrientation: 'flipY',
      premultiplyAlpha: 'none',
      colorSpaceConversion: 'none',
    }),
    { width: w, height: h } = im;
  if (board?.canvas.width !== w || board.canvas.height !== h)
    board = new OffscreenCanvas(w, h).getContext('2d', { alpha: false, willReadFrequently: true });
  board.drawImage(im, 0, 0);
  im.close();
  return { px: new Uint8Array(board.getImageData(0, 0, w, h).data.buffer), w, h };
};
const ground = async (url, [w, s]) => {
  const q = await fetch(url);
  if (!q.ok) throw Error(q.status);
  const z = await heights(await q.blob(), X.grid, X.grid, X.unit),
    n = X.grid - 1;
  return patch(z, X.grid, X.grid, w, s + X.h, X.w / n, X.h / n, X.lift, base, 4);
};
onmessage = async ({ data: d }) => {
  if (d.index) {
    X = d.index;
    base = sampler(d.wide, X.wide);
    return;
  }
  try {
    const [g, map] = await Promise.all([ground(d.url + '.bin', d.tile), pixels(d.url + '.avif')]);
    postMessage({ id: d.id, g, map }, [g.P.buffer, g.U.buffer, g.B.buffer, g.I.buffer, map.px.buffer]);
  } catch (e) {
    postMessage({ id: d.id, error: String(e) });
  }
};
