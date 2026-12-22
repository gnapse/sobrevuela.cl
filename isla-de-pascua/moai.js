// Shapes made in code: statues, palms, rocks, houses. Units: 1 = full height, x to the statue's left, z to the front
import * as T from 'three';
const curve=(k,t)=>{for(let i=1;i<k.length;i++)if(t<=k[i][0]){const[a,p]=k[i-1],[b,q]=k[i];let u=(t-a)/(b-a);u=u*u*(3-2*u);return p+(q-p)*u}return k.at(-1)[1]};
const W=[[0,.40],[.15,.42],[.42,.50],[.50,.485],[.555,.38],[.59,.29],[.625,.315],[.72,.33],[.86,.335],[.93,.33],[1,.29]],F=[[0,.105],[.13,.128],[.35,.112],[.5,.088],[.565,.066],[.592,.076],[.612,.142],[.64,.150],[.69,.128],[.80,.103],[.875,.098],[.905,.150],[.95,.142],[1,.112]],B=[[0,.10],[.3,.115],[.5,.105],[.585,.085],[.7,.098],[.9,.105],[1,.082]];
const st=(a,b,v)=>{v=Math.min(1,Math.max(0,(v-a)/(b-a)));return v*v*(3-2*v)},box=(a,b,s,v)=>st(a-s,a+s,v)*(1-st(b-s,b+s,v));
// from, to: which part of the statue. Buried and broken statues use only a part
export const moai=(na,nt,from=0,to=1)=>{const P=[],I=[];
 for(let j=0;j<=nt;j++){const t=from+(to-from)*j/nt,w=curve(W,t),f=curve(F,t),b=curve(B,t),e=t>.6?.62:.8;
  for(let i=0;i<na;i++){const a=i/na*2*Math.PI,s=Math.sin(a),c=Math.cos(a);let x=w*Math.sign(s)*Math.abs(s)**e,z=(c>0?f:b)*Math.sign(c)*Math.abs(c)**(c>0&&t>.6?.5:.8);const u=x/w,au=Math.abs(u),fr=st(.15,.5,c);
   const nw=.20+.22*st(.88,.73,t);z+=fr*box(.735,.915,.012,t)*(1-st(nw-.1,nw+.08,au))*(.028+.05*st(.90,.745,t));
   z-=fr*box(.84,.886,.014,t)*box(.30,.88,.09,au)*.038;
   z+=fr*(box(.655,.708,.009,t)*(1-st(.45,.7,au))*.022-box(.679,.684,.004,t)*(1-st(.45,.65,au))*.02);
   x+=Math.sign(x)*box(.67,.90,.014,t)*st(.80,.97,Math.abs(s))*.055*(1+.5*st(.75,.68,t));
   z-=st(0,.4,c)*box(.07,.47,.03,t)*box(.70,.79,.035,au)*.022;z+=fr*box(.05,.095,.012,t)*box(.12,.85,.06,au)*.014;
   P.push(x,(t-from)/(to-from),z)}}
 for(let j=0;j<nt;j++)for(let i=0;i<na;i++){const p=j*na+i,q=j*na+(i+1)%na;I.push(p,q,p+na,q,q+na,p+na)}
 const top=P.length/3,e=nt*na;let zc=0;for(let i=0;i<na;i++)zc+=P[(e+i)*3+2]/na;P.push(0,1.004,zc);for(let i=0;i<na;i++)I.push(e+i,e+(i+1)%na,top);
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals();return g};
export const rock=(d,seed=1)=>{const g=new T.IcosahedronGeometry(1,d),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),k=1+.16*Math.sin(x*3.1+seed)*Math.cos(z*2.7+seed*2)+.12*Math.sin(y*4.3+x*2.2+seed*3);p.setXYZ(i,x*k,y*k*.72,z*k)}g.computeVertexNormals();return g};
// aP: 0 trunk, 1 leaves
export const palm=()=>{const P=[],K=[],I=[],lean=.07;const v=(x,y,z,k)=>(P.push(x,y,z),K.push(k),P.length/3-1),tx=t=>lean*t*t;
 for(let j=0;j<=6;j++)for(let i=0;i<6;i++){const t=j/6*.86,a=i/6*2*Math.PI,r=.021*(1-t*.45)+(j?0:.012);v(tx(t)+Math.cos(a)*r,t,Math.sin(a)*r,0)}
 for(let j=0;j<6;j++)for(let i=0;i<6;i++){const p=j*6+i,q=j*6+(i+1)%6;I.push(p,p+6,q,q,p+6,q+6)}
 const n=17;for(let f=0;f<n;f++){const a=f*2.39996,up=.95-1.25*f/n,L=.36+.05*Math.sin(f*7),ca=Math.cos(a),sa=Math.sin(a),at=s=>{const r=L*s*(1-.18*s),y=.86+L*(up*s*.75-.95*s*s*(.55+.3*Math.max(0,.4-up)));return[tx(.86)+ca*r,y,sa*r]};
  const N=11;for(let i=1;i<N;i++){const s=i/N,p=at(s),q=at(s+.045),w=.105*Math.sin(Math.PI*Math.min(1,s*.86+.14))**.6;for(const d of[-1,1]){const o=.045,tip=at(Math.min(1,s+.10)),A=v(...p,1),B=v(...q,1),C=v(tip[0]-sa*w*d,tip[1]-o,tip[2]+ca*w*d,1);I.push(A,B,C)}}
  {const p=at(.0),q=at(.5),r=at(1);for(const[a1,b1]of[[p,q],[q,r]]){const A=v(a1[0]-sa*.005,a1[1],a1[2]+ca*.005,1),B=v(a1[0]+sa*.005,a1[1],a1[2]-ca*.005,1),C=v(...b1,1);I.push(A,B,C)}}}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('aP',new T.Float32BufferAttribute(K,1));g.setIndex(I);g.computeVertexNormals();return g};
// Unit house: walls up to y = 1, gable above. aP: 0 wall, 1 roof
export const house=()=>{const P=[],K=[];const tri=(k,...p)=>{for(const q of p){P.push(...q);K.push(k)}},q=(k,a,b,c,d)=>tri(k,a,b,c,a,c,d),o=.54,h=1.35,e=.95;
 const c=[[-.5,.5],[.5,.5],[.5,-.5],[-.5,-.5]];for(let i=0;i<4;i++){const[a,b]=[c[i],c[(i+1)%4]];q(0,[a[0],-.6,a[1]],[b[0],-.6,b[1]],[b[0],1,b[1]],[a[0],1,a[1]])}
 tri(0,[.5,1,.5],[.5,1,-.5],[.5,h,0]);tri(0,[-.5,1,-.5],[-.5,1,.5],[-.5,h,0]);q(1,[-o,e,o],[o,e,o],[o,h,0],[-o,h,0]);q(1,[o,e,-o],[-o,e,-o],[-o,h,0],[o,h,0]);
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('aP',new T.Float32BufferAttribute(K,1));g.computeVertexNormals();return g};
// Platform in metres: length along x, front towards z. Core, two lower wings that slope down, and a ramp of rounded stones in front
export const ahu=({core:[L,D,H],wing:[WL,WD,WH],ramp})=>{const P=[],K=[];const tri=(k,...p)=>{for(const q of p){P.push(...q);K.push(k)}},q=(k,a,b,c,d)=>tri(k,a,b,c,a,c,d),low=-3;
 const slab=(x0,x1,d,h0,h1,b)=>{const z=d/2;q(0,[x0,low,z+b],[x1,low,z+b],[x1,h1,z],[x0,h0,z]);q(0,[x1,low,-z-b],[x0,low,-z-b],[x0,h0,-z],[x1,h1,-z]);q(1,[x0,h0,z],[x1,h1,z],[x1,h1,-z],[x0,h0,-z]);q(0,[x0,low,-z-b],[x0,low,z+b],[x0,h0,z],[x0,h0,-z]);q(0,[x1,low,z+b],[x1,low,-z-b],[x1,h1,-z],[x1,h1,z])};
 slab(-L/2,L/2,D,H,H,.25);if(WL>L){slab(-WL/2,-L/2,WD,.15,WH,.2);slab(L/2,WL/2,WD,WH,.15,.2)}
 q(2,[-L/2,H*.62,D/2],[-L/2-1,-.4,D/2+ramp],[L/2+1,-.4,D/2+ramp],[L/2,H*.62,D/2]);tri(2,[-L/2,H*.62,D/2],[-L/2-5,-.4,D/2],[-L/2-1,-.4,D/2+ramp]);tri(2,[L/2,H*.62,D/2],[L/2+1,-.4,D/2+ramp],[L/2+5,-.4,D/2]);
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('aP',new T.Float32BufferAttribute(K,1));g.computeVertexNormals();return g};
