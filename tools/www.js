// www.sobrevuela.cl sends visitors to the same page on sobrevuela.cl. Upload with: pnpm wrangler deploy -c tools/www.jsonc
export default {
  fetch(q) {
    const u = new URL(q.url);
    u.protocol = 'https:';
    u.hostname = 'sobrevuela.cl';
    u.port = '';
    return Response.redirect(u.href, 301);
  },
};
