// Opens a ground image, made smaller if the graphics card cannot take it whole
export const plain = { premultiplyAlpha: 'none', colorSpaceConversion: 'none' };
export const picture = async (b, most) => {
  const o = { ...plain, imageOrientation: 'flipY' },
    im = await createImageBitmap(b, o),
    { width: w, height: h } = im,
    k = most / Math.max(w, h);
  if (k >= 1) return im;
  im.close();
  return createImageBitmap(b, {
    ...o,
    resizeWidth: Math.floor(w * k),
    resizeHeight: Math.floor(h * k),
    resizeQuality: 'high',
  });
};
