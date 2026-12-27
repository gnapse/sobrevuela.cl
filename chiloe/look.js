// Light, sky, noise and materials of the Chiloé scene.
import * as T from 'three';
// Kinds of surface, drawn by the shader at their real size (aK.x):
// 0 paint, 1 pressed iron plates, 2 scales, 3 wooden shingles (tejuelas), 4 corrugated iron, 5 boards, 6 raw wood, 7 glass, 8 iron roof, 9 louvers, 10 painted church roof, 11 dark, 12 car, 13 old wooden shingles with moss. Over 20: a wall of the kind k - 20 with windows drawn on it, and in the decimals half its width / 64
// Pieces of shader for everything built, also used by lago-llanquihue/obra.js
const F = `varying vec2 vU;varying vec2 vK;
float hs(vec2 p){p=fract(p*vec2(.1031,.1030)+vK.y*.37);p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*43.7);}
// Height of the surface, in metres. x: along the wall, y: up
float rel(vec2 u,int k){
 if(k==1){vec2 q=vec2(u.x/1.15,u.y/.43);q.x+=.5*mod(floor(q.y),2.);vec2 f=fract(q);float e=min(f.y*.43,min(f.x,1.-f.x)*1.15);float d=(abs(fract(u.x/.24+u.y/.24)-.5)+abs(fract(u.x/.24-u.y/.24)-.5));return .006*smoothstep(.0,.016,e)+.0035*d;}
 if(k==2){vec2 q=vec2(u.x/.26,u.y/.25);q.x+=.5*mod(floor(q.y),2.);vec2 f=fract(q);return .022*(1.-f.y)*(1.-.6*pow(abs(f.x*2.-1.),3.));}
 if(k==3||k==13){float r=floor(u.y/.2),x=u.x/.135+hs(vec2(r,3.))*7.;float i=floor(x),y=u.y+(hs(vec2(i,r))-.5)*.035,f=fract(y/.2);float g=min(fract(x),1.-fract(x))*.135;return (.016*(1.-f)+.006*hs(vec2(i,r+9.)))*smoothstep(0.,.010,g);}
 if(k==4||k==8||k==10){return (k==10?.007:.012)*sin(u.x*62.83*.9);}
 if(k==5){float f=fract(u.y/.145);return .013*(1.-f);}
 if(k==6){float x=u.x/.17,g=min(fract(x),1.-fract(x))*.17;return .008*smoothstep(0.,.012,g);}
 return 0.;}`,
  COL = `int kd=int(floor(vK.x+.0001));float hw=fract(vK.x+.0001)*64.;bool dr=kd>=20;if(dr)kd-=20;
vec3 gN=normalize(vG);vec2 fw=fwidth(vU);float px=max(fw.x,fw.y),dv=length(vW-cameraPosition);
float n1=texture2D(uN,vec2(vU.x/3.1+vK.y,vU.y/17.)).r,n2=texture2D(uN,vW.xz/6.3+vW.y/5.1).r,n3=texture2D(uN,vec2(vU.x/.9,vU.y/2.3)+vK.y*3.).r;
vec3 bc=diffuseColor.rgb;float gls=0.,rg=.72,mt=0.;
if(kd==1){vec2 q=vec2(vU.x/1.15,vU.y/.43);q.x+=.5*mod(floor(q.y),2.);vec2 f=fract(q);float e=min(f.y*.43,min(f.x,1.-f.x)*1.15+.012),s=1.-smoothstep(.003,.014+px,e);bc*=1.-.20*s*(1.-smoothstep(.03,.16,px));bc*=.93+.12*hs(floor(q))*(1.-smoothstep(.2,.6,px));
 bc=mix(bc,bc*vec3(.52,.55,.50),smoothstep(.50,.86,n1*.75+n3*.35)*.62);rg=.58;}
else if(kd==2){float f=fract(vU.y/.25);bc*=1.-.25*(1.-smoothstep(0.,.18,f))*(1.-smoothstep(.04,.14,px));bc=mix(bc,bc*vec3(.6,.6,.52),smoothstep(.58,.88,n1*.75+n3*.3)*.5);rg=.6;}
else if(kd==3||kd==13){float r=floor(vU.y/.2),x=vU.x/.135+hs(vec2(r,3.))*7.,i=floor(x),y=vU.y+(hs(vec2(i,r))-.5)*.035,f=fract(y/.2),nr=1.-smoothstep(.03,.12,px),ny=1.-smoothstep(.03,.12,fw.y);float g=min(fract(x),1.-fract(x))*.135;
 bc*=mix(mix(1.,.86+.28*hs(vec2(r,7.)),ny),.72+.56*hs(vec2(i+5.,r)),nr);bc*=1.-.55*ny*(1.-smoothstep(.0,.13+fw.y*2.,f));bc*=1.-.5*nr*(1.-smoothstep(.002,.012+px,g));bc=mix(bc,vec3(dot(bc,vec3(.4)))*vec3(1.15,1.08,1.),.30*smoothstep(.45,.8,n1)+.12);if(kd==13){float m1=texture2D(uN,vU/vec2(3.7,5.3)+vK.y).r,m2=texture2D(uN,vU.yx/1.1).r;bc*=.62+.8*m1;bc=mix(bc,vec3(.115,.125,.050)*(.6+.8*m2),smoothstep(.50,.74,m1*.55+m2*.5)*.6);}rg=.88;}
else if(kd==4||kd==8){float w=.82,i=floor(vU.x/w),j=floor(vU.y/2.35+hs(vec2(i,1.))*.3),t=hs(vec2(i,j));bc*=.86+.24*t;float nr=1.-smoothstep(.012,.05,px);bc*=1.+.20*nr*sin(vU.x*56.5+1.2);
 bc*=1.-.25*(1.-smoothstep(.0,.03+px,abs(fract(vU.x/w)*w-.01)))*(1.-smoothstep(.05,.2,px));float ru=smoothstep(.62-.25*hs(vec2(2.,7.)),1.02,n1*.55+n3*.45+.22*t);if(kd==8)bc=mix(bc,vec3(.20,.085,.045)*(.7+.7*n3),ru*.75);else bc=mix(bc,bc*vec3(.62,.5,.42),ru*.5);rg=kd==8?.55:.62;mt=kd==8?.25*(1.-ru):0.;}
else if(kd==10){float w=.85,i=floor(vU.x/w),j=floor(vU.y/1.9+hs(vec2(i,1.)));bc*=.9+.16*hs(vec2(i,j));bc*=1.-.3*(1.-smoothstep(.0,.03+px,abs(fract(vU.y/1.9+hs(vec2(i,1.)))*1.9-.02)))*(1.-smoothstep(.06,.25,px));bc=mix(bc,bc*vec3(.72,.70,.66),smoothstep(.5,.85,n1*.6+n3*.4)*.6);bc*=1.+.12*(1.-smoothstep(.012,.05,px))*sin(vU.x*56.5+1.2);rg=.55;}
else if(kd==5){float f=fract(vU.y/.145),nr=1.-smoothstep(.02,.08,px);bc*=1.-.42*nr*(1.-smoothstep(.0,.13,f));bc*=.92+.14*mix(.5,hs(vec2(floor(vU.y/.145),floor(vU.x/3.1))),nr);bc=mix(bc,bc*vec3(.66,.62,.56),smoothstep(.55,.9,n1*.7+n3*.35)*.5);rg=.75;}
else if(kd==6){float x=vU.x/.17,g=min(fract(x),1.-fract(x))*.17;float nr=1.-smoothstep(.02,.1,px);bc*=mix(1.,.72+.5*hs(vec2(floor(x),2.)),nr)*(.75+.5*n3);bc*=1.-.45*nr*(1.-smoothstep(0.,.012+px,g));rg=.92;}
else if(kd==7){gls=1.;}
else if(kd==12){rg=.28;mt=.15;}
else if(kd==0){bc*=.93+.12*n2;bc=mix(bc,bc*vec3(.70,.68,.62),smoothstep(.62,.95,n1)*.35);rg=.55;}
// Windows drawn on the walls of the houses that nobody sees from close by
if(dr&&hw>.9){float W=hw*2.,N=max(1.,floor(W/2.7)),b=(vU.x+hw)/W*N,i=floor(b),c=(fract(b)-.5)*W/N;float fl=floor(vU.y/2.65),y=vU.y-fl*2.65,k=hs(vec2(i+31.*gN.x,fl+17.*gN.z));float win=step(.16,k)*step(vU.y,vK.y*0.+99.);float w2=k<.5?.52:.8,fr=win*step(abs(c),w2+.09)*step(.86,y)*step(y,2.09),in1=win*step(abs(c),w2)*step(.95,y)*step(y,2.);
 vec3 fc=mix(vec3(.66,.65,.61),vec3(.2,.13,.08),step(.72,hs(vec2(4.,4.))));fc=mix(fc,bc,.45);bc=mix(bc,fc,fr);float mb=step(.028,abs(abs(c)-(k<.75?0.:w2*.4)))*step(.03,abs(y-1.6));gls=in1*mb*.8;}
if(gls>0.){vec3 cur=vec3(.32,.30,.27)*smoothstep(.35,.65,texture2D(uN,vec2(vU.x*.9,.3+vK.y)).r)*step(.55,hs(floor(vU/1.7)));bc=mix(bc,vec3(.018,.024,.028)+cur*.35,gls);rg=mix(rg,.07,gls);mt=mix(mt,.0,gls);}
bc*=.90+.2*n2;diffuseColor.rgb=bc;`,
  ROUGH = 'roughnessFactor=rg;metalnessFactor=mt;',
  NOR = `if(kd>0&&(kd<11||kd==13)&&kd!=7&&gls<.5&&abs(gN.y)<.985){vec3 ss=normalize(vec3(gN.z,0.,-gN.x)),tt=cross(gN,ss);float am=kd==4||kd==8||kd==10?1.-smoothstep(.012,.045,px):1.-smoothstep(.03,.11,px);if(am>0.){float ep=max(.004,px*.6),h0=rel(vU,kd);vec2 gd=vec2(rel(vU+vec2(ep,0.),kd)-h0,rel(vU+vec2(0.,ep),kd)-h0)/ep;gd=clamp(gd,-1.4,1.4)*am;vec3 wn=normalize(gN-ss*gd.x-tt*gd.y);normal=normalize((viewMatrix*vec4(wn,0.)).xyz);}}
if(gls>.5){vec3 wn=normalize(gN+(texture2D(uN,vU/4.3+vK.y).gbr-.5)*vec3(.05,.03,.05));normal=normalize((viewMatrix*vec4(wn,0.)).xyz);}`;
export const SURFACE = { F, COL, ROUGH, NOR };
// The light of the sky inside two boxes, see shade.js
export const AO = `
uniform highp sampler3D uA0,uA1;uniform vec3 uL0,uS0,uL1,uS1;
float aoAt(vec3 p){vec3 q=(p-uL0)/uS0;vec3 e=min(q,1.-q);float m=min(min(e.x,e.z),e.y);if(m>0.)return mix(1.,texture(uA0,q.xzy).r,smoothstep(0.,.03,m));q=(p-uL1)/uS1;e=min(q,1.-q);m=min(min(e.x,e.z),e.y);if(m>0.)return mix(1.,texture(uA1,q.xzy).r,smoothstep(0.,.03,m));return 1.;}`;
export function look(R, aniso) {
  const sun = new T.Vector3(),
    aim = (a, e) => {
      a *= Math.PI / 180;
      e *= Math.PI / 180;
      sun.set(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e)).normalize();
    };
  const noise = (() => {
    const n = 512,
      h = new Float32Array(n * n),
      rnd = (x, y, s) => {
        let v = Math.imul((x * 374761393 + y * 668265263 + s * 982451653) | 0, 1274126177);
        v ^= v >>> 15;
        v = Math.imul(v, 1103515245);
        return ((v ^ (v >>> 13)) >>> 0) / 4294967296;
      };
    for (let o = 0, p = 8, a = 0.5; o < 6; o++, p *= 2, a *= 0.52)
      for (let y = 0; y < n; y++)
        for (let x = 0; x < n; x++) {
          const u = (x * p) / n,
            v = (y * p) / n,
            i = Math.floor(u),
            j = Math.floor(v);
          let fx = u - i,
            fy = v - j;
          fx = fx * fx * (3 - 2 * fx);
          fy = fy * fy * (3 - 2 * fy);
          const g = (a, b) => rnd((i + a) % p, (j + b) % p, o);
          h[y * n + x] +=
            a * ((g(0, 0) * (1 - fx) + g(1, 0) * fx) * (1 - fy) + (g(0, 1) * (1 - fx) + g(1, 1) * fx) * fy);
        }
    let lo = 9,
      hi = -9;
    for (const v of h) {
      lo = Math.min(lo, v);
      hi = Math.max(hi, v);
    }
    const d = new Uint8Array(n * n * 4),
      q = (x, y) => (h[(y & 511) * n + (x & 511)] - lo) / (hi - lo);
    for (let y = 0, i = 0; y < n; y++)
      for (let x = 0; x < n; x++, i += 4) {
        d[i] = q(x, y) * 255;
        d[i + 1] = 128 + Math.max(-127, Math.min(127, (q(x + 1, y) - q(x - 1, y)) * 900));
        d[i + 2] = 128 + Math.max(-127, Math.min(127, (q(x, y + 1) - q(x, y - 1)) * 900));
        d[i + 3] = rnd(x, y, 99) * 255;
      }
    const t = new T.DataTexture(d, n, n);
    t.wrapS = t.wrapT = T.RepeatWrapping;
    t.magFilter = T.LinearFilter;
    t.minFilter = T.LinearMipmapLinearFilter;
    t.generateMipmaps = true;
    t.anisotropy = aniso;
    t.needsUpdate = true;
    return t;
  })();
  const none = new T.Data3DTexture(new Uint8Array([255]), 1, 1, 1);
  none.format = T.RedFormat;
  none.needsUpdate = true;
  const U = {
    uSun: { value: sun },
    uT: { value: 0 },
    uN: { value: noise },
    // Two boxes with the light that reaches each point from the sky, see shade.js
    uA0: { value: none },
    uA1: { value: none },
    uL0: { value: new T.Vector3(1e9, 0, 0) },
    uS0: { value: new T.Vector3(1, 1, 1) },
    uL1: { value: new T.Vector3(1e9, 0, 0) },
    uS1: { value: new T.Vector3(1, 1, 1) },
  };
  const SKY = `
vec3 skyc(vec3 r){float h=max(r.y,0.);vec3 c=mix(vec3(.62,.74,.88),vec3(.12,.27,.58),1.-exp(-h*3.6));c=mix(c,vec3(1.0,.88,.72),.22*exp(-h*9.));
 float s=pow(max(dot(normalize(r.xz+1e-5),normalize(uSun.xz)),0.),3.);c=mix(c,vec3(1.35,1.12,.84),.34*s*exp(-h*5.));
 vec2 q=r.xz/(h+.16);float a=texture2D(uN,q*.045+vec2(.13,.4)).r,b=texture2D(uN,q*.16+a*.12).r,e=texture2D(uN,q*.5).r;float cl=smoothstep(.50,.78,a*.62+b*.30+e*.10)*smoothstep(.0,.10,r.y+.02);
 vec3 cc=mix(vec3(.70,.74,.80),vec3(1.25,1.18,1.08),smoothstep(.45,.85,b*.6+e*.2+.25*max(dot(r,uSun),0.)));c=mix(c,cc,cl*.80);
 float d=max(dot(r,uSun),0.);return c+vec3(1.5,1.2,.85)*(pow(d,40.)*.35+pow(d,900.)*4.);}
vec3 fog(vec3 c,vec3 p){vec3 v=p-cameraPosition;float ds=length(v);vec3 rd=v/ds;float f=1.-exp(-ds*1.7e-5*exp(-max((p.y+cameraPosition.y)*.5,0.)/900.));vec3 hz=mix(vec3(.50,.64,.82),vec3(1.1,.95,.76),.08+.38*pow(max(dot(rd,uSun),0.),4.));return mix(c,hz,f);}`;
  // Far away, the ground falls below the horizon
  const BEND =
    'vec3 bp=vW;vec2 bq=vW.xz-cameraPosition.xz;bp.y-=dot(bq,bq)*6.7e-8;vec4 mvPosition=viewMatrix*vec4(bp,1.);gl_Position=projectionMatrix*mvPosition;';
  let id = 0;
  // Adds to a three.js material: the fog, the shade of the boxes, the curve of the Earth, and pieces of shader. pos: moves the point wq and its normal gn
  const patch = (
    m,
    { v = '', pos = '', vm = '', f = '', col = '', rough = '', nor = '', ao = '', em = '' } = {},
    extra = {},
  ) => {
    const key = 'ch' + ++id;
    m.customProgramCacheKey = () => key;
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, U, extra);
      s.vertexShader = s.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vW,vG;' + v)
        .replace(
          '#include <project_vertex>',
          `vec4 wq=vec4(transformed,1.);vec3 gn=normal;\n#ifdef USE_INSTANCING\nwq=instanceMatrix*wq;gn=mat3(instanceMatrix)*gn;\n#endif\n${pos}\nvW=(modelMatrix*wq).xyz;vG=normalize(mat3(modelMatrix)*gn);${BEND}\n` +
            vm,
        );
      s.fragmentShader = s.fragmentShader
        .replace(
          '#include <common>',
          '#include <common>\nvarying vec3 vW,vG;uniform vec3 uSun;uniform float uT;uniform sampler2D uN;' +
            SKY +
            AO +
            f,
        )
        .replace('#include <color_fragment>', '#include <color_fragment>\n' + col)
        .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n' + rough)
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + nor)
        .replace(
          '#include <aomap_fragment>',
          `float ao=aoAt(vW+normalize(vG)*.55);${ao}\nreflectedLight.indirectDiffuse*=ao*mix(vec3(1.),vec3(1.06,1.,.92),1.-ao);reflectedLight.indirectSpecular*=ao*ao;`,
        )
        .replace(
          '#include <opaque_fragment>',
          em + '\n#include <opaque_fragment>\ngl_FragColor.rgb=fog(gl_FragColor.rgb,vW);',
        );
    };
    return m;
  };
  // --- One material for everything built
  const { F, COL, ROUGH, NOR } = SURFACE;
  // v, pos, vm: for the houses that are copies of one shape, see land.js
  const surface = (v, pos, vm, vertexColors = true) =>
    patch(new T.MeshStandardMaterial({ vertexColors }), {
      v: v + 'varying vec2 vU,vK;',
      pos,
      vm,
      f: F,
      col: COL,
      rough: ROUGH,
      nor: NOR,
      em: 'if(gls>.5){vec3 rv=reflect(normalize(vW-cameraPosition),normalize((vec4(normal,0.)*viewMatrix).xyz));rv.y=abs(rv.y)+.02;float fr=.05+.95*pow(1.-max(dot(normalize(cameraPosition-vW),gN),0.),5.);outgoingLight+=skyc(normalize(rv))*fr*.75*ao;}',
    });
  const built = surface('attribute vec2 aK,aU;', '', 'vU=aU;vK=aK;');
  const dome = new T.Mesh(
    new T.SphereGeometry(1, 48, 32),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms: U,
      vertexShader:
        'varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*(position*1000.),1.);gl_Position.z=gl_Position.w*.99999;}',
      fragmentShader: `varying vec3 vD;uniform vec3 uSun;uniform sampler2D uN;${SKY}\nvoid main(){vec3 r=normalize(vD);vec3 c=skyc(r);c=mix(vec3(.55,.68,.84),c,smoothstep(-.02,.05,r.y));gl_FragColor=vec4(c,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}`,
    }),
  );
  dome.frustumCulled = false;
  dome.renderOrder = -10;
  // The sky as a light: blue from above, green and brown from the ground
  const env = () => {
    const S = new T.Scene(),
      m = new T.Mesh(
        new T.SphereGeometry(10, 48, 32),
        new T.ShaderMaterial({
          side: T.BackSide,
          uniforms: U,
          vertexShader:
            'varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
          fragmentShader: `varying vec3 vD;uniform vec3 uSun;uniform sampler2D uN;${SKY}\nvoid main(){vec3 r=normalize(vD);vec3 c=min(skyc(r),vec3(3.));c=mix(vec3(.17,.17,.13),c,smoothstep(-.12,.04,r.y));gl_FragColor=vec4(c,1.);}`,
        }),
      );
    S.add(m);
    const p = new T.PMREMGenerator(R),
      t = p.fromScene(S, 0.02).texture;
    p.dispose();
    return t;
  };
  return { U, sun, aim, noise, SKY, AO, BEND, patch, surface, built, dome, env };
}
