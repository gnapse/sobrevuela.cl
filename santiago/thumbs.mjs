// node thumbs.mjs [id ...]: the pictures of the menu, data/web/places/<id>.webp, taken from the page itself. Needs CHROMIUM, like render.mjs. Again after a change to the scene or to a view
import{spawn}from'node:child_process';import fs from'node:fs';import path from'node:path';import{chromium}from'playwright-core';import{PLACES}from'./places.mjs';
const dir=path.join(import.meta.dirname,'data/web/places'),only=process.argv.slice(2),PORT=5197;fs.mkdirSync(dir,{recursive:true});
const srv=spawn(process.execPath,[path.join(import.meta.dirname,'../tools/view.mjs')],{env:{...process.env,PORT}});await new Promise(r=>srv.stdout.once('data',r));
const b=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--use-angle=metal','--ignore-gpu-blocklist','--enable-gpu']});
try{const p=await b.newPage({viewport:{width:1120,height:700},reducedMotion:'reduce'});p.on('pageerror',e=>console.log('ERR',e.message));
 await p.goto(`http://localhost:${PORT}/santiago/`);await p.waitForFunction('window.view',null,{timeout:90000});let n=0;
 for(const{id}of PLACES.filter(p=>!only.length||only.includes(p.id))){await p.evaluate(id=>view.go(id),id);await p.waitForFunction('!view.busy');await p.waitForTimeout(250);
  const d=await p.evaluate(()=>{const c=document.createElement('canvas');c.width=400;c.height=250;const x=c.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(document.getElementById('c'),0,0,400,250);return c.toDataURL('image/webp',.7)});
  const f=Buffer.from(d.split(',')[1],'base64');n+=f.length;fs.writeFileSync(`${dir}/${id}.webp`,f)}
 console.log((n/1000).toFixed(0),'KB')}finally{await b.close();srv.kill()}
