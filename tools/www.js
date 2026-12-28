// Redirect www and plain HTTP to the same page over HTTPS. Deploy with tools/www.jsonc.
export default {
  fetch(q) {
    const u = new URL(q.url);
    u.protocol = 'https:';
    u.hostname = 'sobrevuela.cl';
    u.port = '';
    return Response.redirect(u.href, 301);
  },
};
