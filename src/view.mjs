// Local viewer: pnpm view, then open the printed address. Reachable from this computer only.
import http from'node:http';import fs from'node:fs';import path from'node:path';
const root=process.cwd(),ty={'.html':'text/html; charset=utf-8','.js':'text/javascript','.mjs':'text/javascript','.png':'image/png','.jpg':'image/jpeg','.avif':'image/avif','.json':'application/json'},ok=['/src/','/data/web/','/node_modules/three/build/','/node_modules/three/src/extras/lib/'];
http.createServer((q,r)=>{let u=decodeURIComponent(q.url.split('?')[0]);if(u=='/'){r.writeHead(302,{location:'/src/index.html'});return r.end()}
 const f=path.join(root,u);if(!ok.some(p=>f.startsWith(path.join(root,p)))||!fs.existsSync(f)||!fs.statSync(f).isFile()){r.writeHead(404);return r.end()}
 r.writeHead(200,{'content-type':ty[path.extname(f)]||'application/octet-stream','content-length':fs.statSync(f).size,'cache-control':'no-cache'});fs.createReadStream(f).pipe(r)}).listen(+process.env.PORT||5180,'127.0.0.1',function(){console.log(`http://localhost:${this.address().port}`)});
