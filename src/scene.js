// Santiago scene. Metres from Costanera Center: x east, y altitude above sea level, z south.
import * as T from 'three';
const D='/data/scene/',json=async n=>(await fetch(D+n)).json(),bin=async(n,A)=>new A(await(await fetch(D+n)).arrayBuffer());
export async function createScene(canvas,W,H){
const R=new T.WebGLRenderer({canvas,antialias:true,preserveDrawingBuffer:true,powerPreference:'high-performance'});
R.setPixelRatio(1);R.setSize(W,H,false);R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=1.08;R.shadowMap.enabled=true;R.shadowMap.type=T.PCFShadowMap;R.shadowMap.autoUpdate=false;
const[TM,CM,BM]=await Promise.all([json('terrain.json'),json('city.json'),json('buildings.json')]);
const S=new T.Scene(),cam=new T.PerspectiveCamera(26,W/H,40,130000);
// The sun can move: see setSun
const sun=new T.Vector3(),aim=(a,e)=>{a*=Math.PI/180;e*=Math.PI/180;sun.set(Math.sin(a)*Math.cos(e),Math.sin(e),-Math.cos(a)*Math.cos(e))};aim(300,21);
const L=new T.DirectionalLight(new T.Color(1,.74,.48),4.7);L.castShadow=true;L.shadow.mapSize.set(8192,8192);
const sc=L.shadow.camera;sc.left=-3400;sc.right=3400;sc.top=2600;sc.bottom=-2600;sc.near=100;sc.far=16000;L.shadow.bias=-.0004;L.shadow.normalBias=1.2;
// Shadows cover about 7 km round the point the camera looks at, and follow it in steps. Close up they cover 1.4 km, five times sharper
const lit=new T.Vector3(1e9,0,0);let near=false;
const light=(x,z,force,close=false)=>{const st=close?100:400,X=Math.round(x/st)*st,Z=Math.round(z/st)*st;if(!force&&close===near&&Math.hypot(x-lit.x,z-lit.z)<st*1.25)return;if(close!==near){near=close;const k=close?.2:1;sc.left=-3400*k;sc.right=3400*k;sc.top=2600*k;sc.bottom=-2600*k;sc.updateProjectionMatrix();L.shadow.normalBias=close?.12:1.2;L.shadow.bias=close?-.000015:-.0004}lit.set(X,0,Z);L.target.position.set(X,650,Z);L.position.copy(L.target.position).addScaledVector(sun,8000);R.shadowMap.needsUpdate=true};light(400,-200,true);
S.add(L,L.target,new T.HemisphereLight(new T.Color(.40,.60,1),new T.Color(.32,.27,.23),1.0));
// What the glass reflects: one capture by Costanera, one downtown
const rt=n=>new T.WebGLCubeRenderTarget(n,{type:T.HalfFloatType,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter}),cubeRT=[rt(2048),rt(1024)],probes=[new T.Vector3(-75,800,60),new T.Vector3(-4390,665,2840)];
const blank=new T.CubeTexture();const U={uSun:{value:sun},uEnv:{value:blank},uEnv2:{value:blank},uEnvOn:{value:0},uSat:{value:1.25},uProbe:{value:probes[0]},uProbe2:{value:probes[1]}};
const SKY=`vec3 skyc(vec3 r){float h=max(r.y,0.);vec3 c=mix(vec3(.38,.56,.86),vec3(.03,.13,.48),1.-exp(-h*7.5));c=mix(c,vec3(1.,.62,.42),.26*exp(-h*13.));
 float s=pow(max(dot(normalize(r.xz+1e-5),normalize(uSun.xz)),0.),3.);c=mix(c,vec3(1.5,.92,.52),.62*s*exp(-h*4.5));float d=max(dot(r,uSun),0.);return c+vec3(1.6,1.,.55)*pow(d,40.)*.8;}
 vec3 grade(vec3 c,float s){float l=dot(c,vec3(.25,.62,.13));return max(mix(vec3(l),c,s),0.);}`;
const HAZE=`vec3 rd=normalize(vW-cameraPosition);float ds=length(vW-cameraPosition);
 float hh=(vW.y+cameraPosition.y)*.5-600.;float od=ds*(6.0e-6+2.6e-5*exp(-max(hh,0.)/330.));float f=1.-exp(-od);
 float sg=pow(max(dot(rd,uSun),0.),4.);vec3 hz=mix(vec3(.30,.44,.70),vec3(.90,.62,.42),.16+.5*sg);gl_FragColor.rgb=grade(mix(gl_FragColor.rgb,hz,f),mix(1.,uSat,SATK));`;
let pid=0;const patch=(m,{v='',vm='',f='',col='',nor='',em='',sat='1.'}={},extra={})=>{const key='p'+(++pid);m.customProgramCacheKey=()=>key;m.onBeforeCompile=s=>{Object.assign(s.uniforms,U,extra);
 s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vW;'+v).replace('#include <project_vertex>',`#include <project_vertex>
 vec4 wq=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nwq=instanceMatrix*wq;\n#endif\nvW=(modelMatrix*wq).xyz;`+vm);
 s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vW;uniform vec3 uSun,uProbe,uProbe2;uniform float uSat,uEnvOn;uniform samplerCube uEnv,uEnv2;'+SKY+f).replace('#include <color_fragment>','#include <color_fragment>\n'+col)
 .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n'+nor).replace('#include <opaque_fragment>',em+'\n#include <opaque_fragment>\n'+HAZE.replace('SATK',sat));};return m;};
const tl=new T.TextureLoader(),tex=async(n,srgb)=>{const t=await tl.loadAsync(D+n);t.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace;t.anisotropy=16;return t};
let ground;
async function terrain(k,skip){const{rows,cols,e0,n0,step:st}=TM[k];const z=await bin(k+'_z.bin',Float32Array),p=new Float32Array(rows*cols*3),uv=new Float32Array(rows*cols*2),I=[];
 for(let r=0,i=0;r<rows;r++)for(let c=0;c<cols;c++,i++){const x=e0+c*st,y=-(n0-r*st);p[i*3]=x;p[i*3+1]=z[i]-(skip&&skip(x,y,-150)?40:0);p[i*3+2]=y;uv[i*2]=(c+.25)/cols;uv[i*2+1]=1-(r+.25)/rows;
  if(r<rows-1&&c<cols-1&&!(skip&&skip(x,y,-400)))I.push(i,i+cols,i+1,i+1,i+cols,i+cols+1)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('uv',new T.BufferAttribute(uv,2));g.setAttribute('normal',new T.BufferAttribute(new Float32Array(p.length).fill(1),3));g.setIndex(new T.BufferAttribute(new Uint32Array(I),1));
 const nr=k=='near',ex={uN:{value:await tex(k+'_n.png')}};if(nr)ex.uCity={value:await tex('city.jpg',true)};
 const m=patch(new T.MeshLambertMaterial({map:await tex(k+'.png',true)}),{f:'uniform sampler2D uN;'+(nr?'uniform sampler2D uCity;':''),nor:'vec3 tn=texture2D(uN,vMapUv).xyz*2.-1.;normal=normalize((viewMatrix*vec4(tn.x,tn.z,-tn.y,0.)).xyz);',
  col:nr?`vec2 cu=vec2((vW.x-(${CM.city[0]}.))/${CM.city[1]-CM.city[0]}.,(-vW.z-(${CM.city[2]}.))/${CM.city[3]-CM.city[2]}.);vec2 ed=smoothstep(vec2(0.),vec2(.03),cu)*smoothstep(vec2(0.),vec2(.03),1.-cu);diffuseColor.rgb=mix(diffuseColor.rgb,texture2D(uCity,cu).rgb,ed.x*ed.y);float gm=dot(diffuseColor.rgb,vec3(.3,.6,.1));diffuseColor.rgb=mix(diffuseColor.rgb,gm*vec3(1.12,1.,.72),.55*smoothstep(690.,850.,vW.y)*(1.-smoothstep(1500.,2000.,vW.y)));`:'',sat:'(1.-.75*smoothstep(900.,1500.,vW.y))'},ex);
 const o=new T.Mesh(g,m);o.receiveShadow=true;o.frustumCulled=false;S.add(o);if(nr)ground=(x,y)=>{const c=Math.round((x-e0)/st),r=Math.round((n0+y)/st);return r<0||c<0||r>=rows||c>=cols?600:z[r*cols+c]}}
const q=TM.near,nb=[q.e0,-q.n0,q.e0+(q.cols-1)*q.step,-q.n0+(q.rows-1)*q.step],inside=(x,y,m)=>x>nb[0]-m&&x<nb[2]+m&&y>nb[1]-m&&y<nb[3]+m;
const buildings=async()=>{const g=new T.BufferGeometry(),a=(A,s,z)=>new T.BufferAttribute(A,s,z);const[p,n,u,c,i]=await Promise.all([bin('b_p.bin',Float32Array),bin('b_n.bin',Int8Array),bin('b_u.bin',Float32Array),bin('b_c.bin',Uint8Array),bin('b_i.bin',Uint32Array)]);
 g.setAttribute('position',a(p,3));g.setAttribute('normal',a(n,3,true));g.setAttribute('fuv',a(u,2));g.setAttribute('bc',a(c,4,true));g.setIndex(a(i,1));
 // vB.a: 0 roof, .5 masonry wall, .75 glass, 1 landmark glass
 const m=patch(new T.MeshLambertMaterial({side:T.DoubleSide}),{v:'attribute vec2 fuv;attribute vec4 bc;varying vec2 vF;varying vec4 vB;varying vec3 vN2;',vm:'vF=fuv;vB=bc;vN2=normal;',
 f:`varying vec2 vF;varying vec4 vB;varying vec3 vN2;float h1(vec2 p){return fract(sin(dot(p,vec2(12.99,78.23)))*43758.5);}
 vec3 envc(vec3 r){vec3 s=skyc(r);if(uEnvOn<.5)return r.y<0.?vec3(.13,.13,.12):s;
  bool dt=vW.x<-2000.;vec3 d=r;if(r.y<-.004){float t=max(vW.y-(dt?580.:635.),0.)/-r.y;d=vW+r*t-(dt?uProbe2:uProbe);}vec3 e=dt?textureCube(uEnv2,d).rgb:textureCube(uEnv,d).rgb;return min(e,vec3(6.));}`,
 col:`float wall=step(.3,vB.a),gl=step(.62,vB.a),hero=step(.9,vB.a),id=h1(floor(vB.rg*255.+.5)+vB.b*99.);float kind=floor(id*3.);
 vec2 cell=mix(kind<1.?vec2(3.4,3.0):kind<2.?vec2(6.5,3.1):vec2(4.6,2.9),vec2(1.5,4.1),gl);vec2 q=vF/cell,fw=fwidth(q),fr=fract(q);float fade=1.-smoothstep(.35,.9,max(fw.x,fw.y));
 vec2 lo=kind<1.?vec2(.24,.32):kind<2.?vec2(.05,.36):vec2(.15,.20),hi=kind<1.?vec2(.24,.16):kind<2.?vec2(.05,.12):vec2(.15,.10);
 vec2 w2=smoothstep(lo-fw,lo+fw,fr)*smoothstep(hi-fw,hi+fw,1.-fr);float win=w2.x*w2.y,cov=(1.-lo.x-hi.x)*(1.-lo.y-hi.y);win=mix(cov,win,fade)*step(3.,vF.y)*wall*(1.-gl);
 float rn=h1(floor(q));vec3 cc=vB.rgb;
 float slab=kind>1.5?smoothstep(.86-fw.y,.86+fw.y,fr.y)*fade:0.;
 vec3 res=mix(cc*(1.+slab*.35),mix(vec3(.025,.032,.042),vec3(.20,.18,.15),step(.86,rn)*fade),win);
 float vm=1.-smoothstep(.05,.05+fw.x*1.5,min(fr.x,1.-fr.x)),fl=1.-smoothstep(.09,.09+fw.y*1.5,min(fr.y,1.-fr.y));
 float frame=max(mix(.10,vm,fade)*.45,mix(.18,fl,1.-smoothstep(.5,1.2,fw.y)));
 float crown=hero*step(264.,vF.y);if(crown>.5){vec2 a=abs(fract(vF/vec2(2.,2.7))-.5);if(max(a.x,a.y)<.35&&vF.y<298.)discard;}
 vec3 gla=mix(cc,vec3(.20,.22,.24),frame*.5);if(crown>.5)gla=vec3(.42,.45,.48);
 float ao=mix(.5,1.,smoothstep(0.,16.,vF.y));float rf=.92+.10*h1(floor(vW.xz/5.));
 diffuseColor.rgb=mix(cc*rf,mix(res,gla,gl)*ao,wall);`,
 em:`{vec3 V=normalize(cameraPosition-vW),n=normalize(vN2);if(dot(n,V)<0.)n=-n;
 vec3 j=vec3(h1(floor(q)+3.),h1(floor(q)+7.),h1(floor(q)+11.))-.5;vec3 wv=vec3(sin(vW.y*.09+vF.x*.05),sin(vF.x*.13+vW.y*.03),cos(vW.y*.07));
 n=normalize(n+(j*.022*fade+wv*.0012)*gl);vec3 r=reflect(-V,n);float c5=pow(1.-max(dot(V,n),0.),5.);
 float F0=mix(mix(.05,.30,gl),.56,hero),F=F0+(1.-F0)*c5;float msk=mix(win,1.-frame*.62,gl)*(1.-crown*.75)*wall;
 vec3 e=envc(r)*mix(vec3(1.),vec3(.90,1.05,1.18),gl)*(1.+(rn-.5)*.22*fade*gl);
 float shp=pow(max(dot(r,uSun),0.),500.);outgoingLight=outgoingLight*(1.-F*msk)+msk*(F*e+vec3(1.,.74,.45)*shp*7.*F);}`});
 for(const[st,n,x,y,z,rad]of BM){const h=new T.BufferGeometry();for(const k in g.attributes)h.setAttribute(k,g.attributes[k]);h.setIndex(g.index);h.setDrawRange(st,n);h.boundingSphere=new T.Sphere(new T.Vector3(x,y,z),rad);const o=new T.Mesh(h,m);o.castShadow=o.receiveShadow=true;S.add(o)}};
const tiles=[];
const trees=async()=>{const t=await bin('trees.bin',Float32Array),geo=det=>{const g=new T.IcosahedronGeometry(1,det),p=g.attributes.position,q=g.attributes.normal;
  for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),k=det?.80+.32*Math.abs(Math.sin(x*7.1+y*3.3)*Math.cos(z*6.3-y*4.7)):1;p.setXYZ(i,x*k,y*k,z*k);q.setXYZ(i,x,y,z)}return g};
 const G=[geo(0),geo(1)],mt=[patch(new T.MeshLambertMaterial(),{}),patch(new T.MeshLambertMaterial(),{nor:'vec3 lq=floor(vW*1.1);vec3 ln=fract(sin(vec3(dot(lq,vec3(12.9,78.2,37.7)),dot(lq,vec3(39.3,11.1,83.1)),dot(lq,vec3(73.1,52.2,9.1))))*43758.5)-.5;normal=normalize(normal+ln*.9);'})];
 const M=new T.Matrix4(),C=new T.Color(),s3=new T.Vector3();
 for(const[st,n]of CM.trees){const lo=new T.InstancedMesh(G[0],mt[0],n),box=new T.Box3();
  for(let j=0;j<n;j++){const i=st+j,s=t[i*4+3],r=Math.sin(i*91.7)*.5+.5,b=Math.sin(i*37.3)>.90,pop=Math.sin(i*17.9)>.93;M.makeRotationY(i);M.scale(s3.set(s*(pop?.32:.66),s*(pop?1.25:.72),s*(pop?.32:.66)));s3.set(t[i*4],t[i*4+1]+s*(pop?1.1:.6),t[i*4+2]);box.expandByPoint(s3);M.setPosition(s3);lo.setMatrixAt(j,M);b?C.setRGB(.13+.05*r,.095+.03*r,.045):C.setRGB(.035+.055*r,.085+.05*r,.022+.012*r);lo.setColorAt(j,C)}
  const hi=new T.InstancedMesh(G[1],mt[1],0);hi.count=n;hi.instanceMatrix=lo.instanceMatrix;hi.instanceColor=lo.instanceColor;const bs=box.getBoundingSphere(new T.Sphere());bs.radius+=12;
  for(const o of[lo,hi]){o.boundingSphere=bs;o.castShadow=o.receiveShadow=true;S.add(o)}hi.visible=false;tiles.push({lo,hi,c:bs.center,r:bs.radius})}};
await Promise.all([terrain('near'),terrain('far',inside),buildings(),trees()]);
const sky=new T.Mesh(new T.SphereGeometry(110000,64,48),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:U,vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:'varying vec3 d;uniform vec3 uSun;uniform float uSat;'+SKY+'void main(){gl_FragColor=vec4(grade(skyc(normalize(d)),mix(1.,uSat,.5)),1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\ngl_FragColor.rgb+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/200.;}'}));
sky.renderOrder=-1;sky.frustumCulled=false;S.add(sky);
// Capture the surroundings for the glass to reflect
const capture=()=>{const sat=U.uSat.value;U.uSat.value=1;U.uEnv.value=U.uEnv2.value=blank;U.uEnvOn.value=0;
 cubeRT.forEach((c,i)=>{light(probes[i].x-600,probes[i].z+300,true);const cc=new T.CubeCamera(5,130000,c);cc.position.copy(probes[i]);sky.position.copy(probes[i]);S.add(cc);cc.update(R,S);S.remove(cc)});
 U.uSat.value=sat;U.uEnv.value=cubeRT[0].texture;U.uEnv2.value=cubeRT[1].texture;U.uEnvOn.value=1;lit.x=1e9};
capture();
const setSun=(a,e)=>{aim(a,e);capture()};
const shot=(p,t,fov)=>{cam.position.set(...p);cam.fov=fov;cam.updateProjectionMatrix();cam.lookAt(...t);cam.updateMatrixWorld();sky.position.copy(cam.position);
 const d=Math.hypot(t[0]-p[0],t[2]-p[2]),k=Math.min(d,2600)/(d||1);light(p[0]+(t[0]-p[0])*k,p[2]+(t[2]-p[2])*k,false,d<290);
 for(const o of tiles){const near=o.c.distanceTo(cam.position)-o.r<1500;o.hi.visible=near;o.lo.visible=!near}R.render(S,cam)};
const resize=(w,h)=>{R.setSize(w,h,false);cam.aspect=w/h};
return{R,S,cam,shot,resize,ground,setSun,T};}
