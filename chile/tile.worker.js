// Loads one fine tile: builds its ground from the heights, and turns its image into plain pixels, which the graphics card takes much faster than an image
import { heights, patch, sampler } from './geo.mjs';
let base, far, X, board;
// half: at half the size, for phones
const pixels = async (url, half) => {
  const q = await fetch(url);
  if (!q.ok) throw Error(q.status);
  const b = await q.blob(),
    small = half ? { resizeWidth: 2048, resizeHeight: 2048, resizeQuality: 'high' } : {},
    im = await createImageBitmap(b, {
      ...small,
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
// isle: an island in the open sea, with its own number of points and steps of height
const ground = async (url, [w, s, dw, dh], isle, south) => {
  const q = await fetch(url);
  if (!q.ok) throw Error(q.status);
  const { grid, unit } = isle ?? X,
    z = await heights(await q.blob(), grid, grid, unit),
    n = grid - 1;
  return patch(z, grid, grid, w, s + dh, dw / n, dh / n, X.lift, isle ? () => 0 : south ? far : base, 4);
};
onmessage = async ({ data: d }) => {
  if (d.south && !d.url) {
    far = sampler(d.south, X.south.wide);
    return;
  }
  if (d.index) {
    X = d.index;
    base = sampler(d.wide, X.wide);
    return;
  }
  try {
    const [g, map] = await Promise.all([
      ground(d.url + '.bin', d.tile, d.isle, d.south),
      pixels(d.url + '.avif', d.half),
    ]);
    postMessage({ id: d.id, g, map }, [g.P.buffer, g.U.buffer, g.B.buffer, g.I.buffer, map.px.buffer]);
  } catch (e) {
    postMessage({ id: d.id, error: String(e) });
  }
};
