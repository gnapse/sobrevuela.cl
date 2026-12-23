// Metro and suburban train lines over the city, loaded when asked for. Drawn over the buildings, a little above the ground: the data has no tunnel depths. Only hills hide them
import{Line2}from'../node_modules/three/examples/jsm/lines/Line2.js';import{LineGeometry}from'../node_modules/three/examples/jsm/lines/LineGeometry.js';import{LineMaterial}from'../node_modules/three/examples/jsm/lines/LineMaterial.js';
export async function createMetro({S,T,cam,height,land},dpr,el){
 const r=await fetch('data/web/metro.json');if(!r.ok)throw Error('metro.json: '+r.status);const{source,lines,stations}=await r.json(),G=new T.Group(),up=8;
 // Layer 1: the camera sees it, the captures for the reflections do not
 cam.layers.enable(1);const put=(o,n)=>{o.layers.set(1);o.renderOrder=n;o.frustumCulled=false;G.add(o)};
 // Start the depth again with the terrain alone, 12 m lower so that its coarse mesh does not cut the lines
 land.forEach((g,i)=>{const o=new T.Mesh(g,new T.MeshBasicMaterial({colorWrite:false,transparent:true}));o.position.y=-12;if(!i)o.onBeforeRender=r=>r.clearDepth();put(o,i?9:8)});
 const line=(g,color,width,n)=>put(new Line2(g,new LineMaterial({color,linewidth:width*dpr,depthWrite:false,transparent:true,toneMapped:false})),n);
 const geo=lines.map(l=>{const a=l[4],p=[];for(let i=0;i<a.length;i+=2){const x=a[i],z=a[i+1];if(i){const X=a[i-2],Z=a[i-1],n=Math.ceil(Math.hypot(x-X,z-Z)/60);for(let k=1;k<n;k++){const u=X+(x-X)*k/n,v=Z+(z-Z)*k/n;p.push(u,height(u,v)+up,v)}}p.push(x,height(x,z)+up,z)}return new LineGeometry().setPositions(p)});
 // The two train lines share the same track: the second one is thinner, inside the first
 lines.forEach(([k,,c],i)=>{const t=k==='MTR';if(!t)line(geo[i],0xffffff,7.5,10);line(geo[i],'#'+c,t?2:5,t?12:11)});
 const dot=big=>{const n=64,c=document.createElement('canvas');c.width=c.height=n;const x=c.getContext('2d');x.beginPath();x.arc(32,32,big?25:23,0,7);x.fillStyle='#fff';x.fill();x.lineWidth=big?11:9;x.strokeStyle='#14202e';x.stroke();const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t};
 const P=stations.map(([name,x,z,at])=>({name,at,lines:at.length,x,z,v:new T.Vector3(x,height(x,z)+up,z)}));
 for(const big of[false,true])put(new T.Points(new T.BufferGeometry().setFromPoints(P.filter(p=>p.lines>1===big).map(p=>p.v)),new T.PointsMaterial({size:(big?15:10)*dpr,sizeAttenuation:false,map:dot(big),transparent:true,depthWrite:false,toneMapped:false})),big?14:13);
 S.add(G);
 const pill=i=>{const[k,,c,t]=lines[i],b=document.createElement('b');b.textContent=k[0]==='L'?k.slice(1):'Tren';b.style.background='#'+c;b.style.color='#'+t;return b};
 for(const p of P){p.el=el('station',p.name);const k=p.at.filter(i=>lines[i][0]!=='MTR'||p.lines===1);p.el.prepend(...k.map(pill))}
 const legend=document.createDocumentFragment();lines.forEach(([k,name],i)=>{const d=document.createElement('span');d.append(pill(i),k==='MTN'?'a Nos':k==='MTR'?'a Rancagua':name);d.className=k[0]==='L'?'line':'train';legend.append(d)});
 const f=document.createElement('small');f.textContent=`Datos: DTPM, ${new Date(source.replace(/(....)(..)(..)/,'$1-$2-$3')+'T12:00').toLocaleDateString('es-CL',{day:'numeric',month:'long',year:'numeric'})}`;legend.append(f);
 return{group:G,stations:P,legend}}
