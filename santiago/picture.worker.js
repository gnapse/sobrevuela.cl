// Opens a ground image and hands it over in strips, one each time it is asked. In a worker because Safari stops the page while it does this.
// First message: { b: file, most: largest side, area: points per strip }. Answer: { w, h }. Then any message gets the next strip: { s, y, last }
import { picture, plain } from './picture.js';
let im, y, rows;
onmessage = async ({ data: d }) => {
  try {
    if (d.b) {
      im?.close();
      im = await picture(d.b, d.most);
      y = 0;
      rows = Math.ceil(d.area / im.width);
      return postMessage({ w: im.width, h: im.height });
    }
    const n = Math.min(rows, im.height - y),
      s = await createImageBitmap(im, 0, y, im.width, n, plain),
      last = y + n >= im.height;
    postMessage({ s, y, last }, [s]);
    y += n;
    if (last) {
      im.close();
      im = null;
    }
  } catch (e) {
    postMessage({ error: e.message });
  }
};
