// Local viewer: pnpm view, then open the printed address. Reachable from this computer only.
import http from'node:http';import fs from'node:fs';import path from'node:path';import{pages}from'./pages.mjs';
const root=path.join(import.meta.dirname,'..'),ty={'.html':'text/html; charset=utf-8','.js':'text/javascript','.mjs':'text/javascript','.png':'image/png','.jpg':'image/jpeg','.avif':'image/avif','.webp':'image/webp','.json':'application/json'};
// Pages, their data/web folders and three.js. Nothing else
const allowed=f=>{const p=path.relative(root,f).split(path.sep);return p[0]=='node_modules'?p[1]=='three':pages().includes(p[0])&&(p[1]!='data'||p[2]=='web')};
http.createServer((q,r)=>{let u;try{u=decodeURIComponent(q.url.split('?')[0])}catch{r.writeHead(400);return r.end()}
 const to=u=='/'?`/${pages()[0]}/`:pages().includes(u.slice(1))?u+'/':null;if(to){r.writeHead(302,{location:to});return r.end()}
 const f=path.join(root,u.endsWith('/')?u+'index.html':u);if(!allowed(f)||!fs.existsSync(f)||!fs.statSync(f).isFile()){r.writeHead(404);return r.end()}
 r.writeHead(200,{'content-type':ty[path.extname(f)]||'application/octet-stream','content-length':fs.statSync(f).size,'cache-control':'no-cache'});fs.createReadStream(f).pipe(r)}).listen(+process.env.PORT||5180,'127.0.0.1',function(){for(const p of pages())console.log(`http://localhost:${this.address().port}/${p}/`)});
