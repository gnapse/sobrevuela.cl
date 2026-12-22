// pnpm build: writes dist/, a folder that any static web host can serve
import{build}from'esbuild';import fs from'node:fs';
fs.rmSync('dist',{recursive:true,force:true});fs.mkdirSync('dist/data',{recursive:true});
await build({entryPoints:['src/main.js','src/build.worker.js'],outdir:'dist',bundle:true,minify:true,format:'esm',target:'es2022',define:{'globalThis.DATA_URL':'"data/"'},legalComments:'linked'});
fs.writeFileSync('dist/index.html',fs.readFileSync('src/index.html','utf8').replace(/<script type=importmap>.*?<\/script>\n/s,''));
let n=0;for(const f of fs.readdirSync('data/web'))if(!f.startsWith('.'))fs.copyFileSync('data/web/'+f,'dist/data/'+f);
for(const f of fs.readdirSync('dist',{recursive:true})){const s=fs.statSync('dist/'+f);if(s.isFile())n+=s.size}console.log('dist/',(n/1e6).toFixed(1),'MB');
