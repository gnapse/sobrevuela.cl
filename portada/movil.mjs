// Frames for the phone videos: node portada/movil.mjs santiago|chile|isla-de-pascua outdir from to [step]. The page must be running (pnpm view)
// It opens the real page in a tall window and moves its clock by hand, so every frame is drawn in full and the place names are in the picture.
import{chromium}from'playwright-core';import fs from'node:fs';
export const SPEED={santiago:1,chile:1.5,'isla-de-pascua':1};// Chile flies faster than on the page: 77 s instead of 115 s
// A tall picture sees less to the sides, so each flight has a wider lens, and its own camera path where needed
const LINE=(P,A,F)=>t=>t.replace(/^const P=.*$/m,`const P=${JSON.stringify(P)},A=${JSON.stringify(A)},F=${JSON.stringify(F)};`),TALL={
 // Looks further west in the north, to keep the coast in view
 chile:t=>t.replace('lon:g(2)','lon:g(2)-.8*Math.min(1,Math.max(0,(g(1)+46)/6))').replace('p:g(5),f:40}}','p:g(5)+7,f:58}}'),
 // Keeps La Moneda, San Cristóbal and Costanera in view
 santiago:LINE([[-9300,1800,1500],[-8650,1620,2400],[-7850,1450,3250],[-7000,1330,3900]],[[-3300,640,1810],[-3350,650,1985],[-3350,660,2130],[-3600,670,2315]],[50,49,48,48]),
 // Ends behind Rano Kau, looking along the island
 'isla-de-pascua':LINE([[-14200,520,13200],[-12900,760,11600],[-11900,1500,10600],[-12500,3800,11200],[-14800,7000,12000],[-17500,10000,13000]],[[-9300,250,7000],[-8900,250,6600],[-7300,200,5000],[-4700,150,3000],[-2700,60,1500],[-1700,0,100]],[52,52,54,56,58,58])};
const[page,out,from,to,step=1]=process.argv.slice(2),FPS=30,k=SPEED[page];fs.mkdirSync(out,{recursive:true});
const b=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--use-angle=metal','--ignore-gpu-blocklist','--enable-gpu']});
const p=await b.newPage({viewport:{width:400,height:780},deviceScaleFactor:2.7});p.on('pageerror',e=>{console.error(page,e.message);process.exit(1)});
await p.addInitScript(()=>{const now=performance.now.bind(performance),raf=requestAnimationFrame.bind(window);let q=[],t=null;performance.now=()=>t??now();window.requestAnimationFrame=f=>t===null?raf(x=>t===null?f(x):q.push(f)):q.push(f);
 window.tick=v=>{t=v;const l=q;q=[];for(const f of l)f(v)};window.real=raf});
await p.route('**/main.js',async r=>{const a=await r.fetch();await r.fulfill({response:a,body:(await a.text()).replace('devicePixelRatio||1,1.5','devicePixelRatio||1,4')})});
await p.route('**/path.mjs',async r=>{const a=await r.fetch(),t=await a.text(),u=TALL[page](t);if(u===t)throw Error('path not changed');await r.fulfill({response:a,body:u})});
await p.goto(`http://localhost:${process.env.PORT||5180}/${page}/`);await p.waitForFunction('window.view',null,{timeout:60000});
await p.addStyleTag({content:'body>:not(canvas):not(#labels){display:none!important}#labels{pointer-events:none!important}'});
// Names that would be cut by the edge are hidden
const frame=()=>p.evaluate(()=>new Promise(r=>{for(const l of document.querySelectorAll('#labels span')){const b=l.getBoundingClientRect();l.style.opacity=b.left<16||b.right>384||b.top<56?0:1}real(()=>real(r))})),T0=1e6;
await p.evaluate(t=>tick(t),T0);await frame();
// Start the flight again at T0. Chile keeps its own position in the flight
if(page!='chile')await p.evaluate(()=>{const b=document.getElementById('play');if(b.classList.contains('on'))b.click();b.click()});
const at=async(i,ms=T0+i*1000/FPS)=>{if(page=='chile')await p.evaluate(([s,ms])=>{view.sec=s;tick(ms)},[Math.max(0,i*k/FPS-1/FPS),ms]);else await p.evaluate(t=>tick(t),ms)};
if(page=='chile')for(let n=0;n<400;n++){await at(+from,T0-30000+n*50);await frame();if(n>60&&!await p.evaluate('view.stats.busy'))break;await p.waitForTimeout(30)}
for(let i=+from;i<+to;i+=+step){await at(i);if(page=='chile')for(let n=0;n<100&&await p.evaluate('view.stats.busy');n++){await p.waitForTimeout(20)}await frame();await p.screenshot({path:`${out}/${String(i).padStart(5,'0')}.jpg`,type:'jpeg',quality:95})}
await b.close();
