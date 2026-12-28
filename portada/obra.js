// The material of the buildings seen from close by. The surfaces of portada/look.js with the light of this scene, and some more:
// 14 and 15 bushes with violet or white flowers, 16 strips of painted wood (Teatro del Lago), 17 metal roof with standing seams, 18 wall of black stone, 19 deck of boards
import * as T from 'three';
import { SURFACE, AO } from './look.js';
import { shade, shadeBoxes } from './shade.js';
const MORE = `
if(kd==10){float a=texture2D(uN,vec2(vU.x/1.3+vK.y,vU.y/9.)).r,b=texture2D(uN,vec2(vU.x/.37,vU.y/2.9)).r;bc=mix(bc,vec3(.215,.165,.15)*(.8+.4*b),smoothstep(.34,.84,a*.55+b*.45)*.5);}
else if(kd==13)bc=mix(bc,vec3(dot(bc,vec3(.33)))*vec3(1.06,1.,.92),.62);
if(kd==14||kd==15){float a=texture2D(uN,vW.xz/1.1+vW.y/1.3).r,b=texture2D(uN,(vW.zy+vW.x*.6)/.47).r,fl=smoothstep(.50,.60,texture2D(uN,(vW.xz+vW.y*.9)/.83+vK.y).r*.6+b*.4);vec3 fc=kd==15?vec3(.62,.64,.56):mix(vec3(.36,.16,.34),vec3(.20,.17,.42),fract(vK.y*7.));bc=mix(bc*(.35+1.1*a),fc*(.55+.7*b),fl*.8);}
else if(kd==16){float W=.155,row=floor(vU.y/2.9),i=floor(vU.x/W+.5*row),q=hs(vec2(i,row+3.)),q2=hs(vec2(floor(i/2.),row+9.)),q3=hs(vec2(i+.5,row+17.));if(q3>.5)q=q2;
 vec3 c=q<.26?vec3(.170,.055,.028):q<.48?vec3(.105,.036,.022):q<.66?vec3(.245,.088,.036):q<.80?vec3(.062,.026,.018):q<.90?vec3(.330,.150,.045):q<.965?vec3(.400,.215,.050):vec3(.045,.075,.200);
 float nr=1.-smoothstep(.05,.22,px);bc=mix(vec3(.168,.066,.032),c,nr)*(.82+.36*n3)*(.9+.2*q2);float g=min(fract(vU.x/W+.5*row),1.-fract(vU.x/W+.5*row))*W,g2=min(fract(vU.y/2.9),1.-fract(vU.y/2.9))*2.9;bc*=1.-.55*(1.-smoothstep(.0,.008+px,g))*(1.-smoothstep(.02,.09,px));bc*=1.-.6*(1.-smoothstep(.0,.025+px,g2))*(1.-smoothstep(.1,.5,px));}
else if(kd==17){float W=.52,g=min(fract(vU.x/W),1.-fract(vU.x/W))*W,i=floor(vU.x/W),j=floor(vU.y/3.4+hs(vec2(i,5.))),nr=1.-smoothstep(.06,.25,px);bc*=1.+(.30*hs(vec2(i,j))-.15)*nr;bc*=1.-.5*nr*(1.-smoothstep(.0,.03+px,g));bc=mix(bc,bc*vec3(1.35,1.16,.96),smoothstep(.40,.8,n1*.6+n2*.4)*.7);}
else if(kd==18){vec2 p=vU/vec2(.46,.36);p+=.35*vec2(sin(p.y*2.1+1.),sin(p.x*1.7));vec2 o=floor(p);float a=9.,b=9.;vec2 id;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 c=o+vec2(x,y),e=c+.15+.7*vec2(hs(c),hs(c+31.));float d=distance(p,e);if(d<a){b=a;a=d;id=c;}else b=min(b,d);}float jt=smoothstep(.05,.16+px,b-a);bc=mix(vec3(.21,.20,.18),bc*(.55+.9*hs(id+7.))*(.75+.5*n3),mix(.75,jt,1.-smoothstep(.1,.4,px)));}
else if(kd==19){float W=.14,g=min(fract(vU.y/W),1.-fract(vU.y/W))*W,nr=1.-smoothstep(.03,.12,px);bc*=mix(1.,.78+.44*hs(vec2(floor(vU.y/W),floor(vU.x/3.2))),nr)*(.85+.3*n3);bc*=1.-.6*nr*(1.-smoothstep(.0,.008+px,g));}
diffuseColor.rgb=mix(vec3(dot(bc,vec3(.25,.62,.13))),bc,.84);`;
const BUMP = `
if(kd==14||kd==15){vec3 tg=(texture2D(uN,vW.xz/.9+vW.y).gbr-.5)*vec3(2.2,1.2,2.2)+(texture2D(uN,(vW.zy+vW.x)/.41).gbr-.5)*vec3(2.,1.,2.);normal=normalize((viewMatrix*vec4(normalize(gN+tg*(1.-smoothstep(.02,.12,px))),0.)).xyz);}`;
// at: one box of shade, or nothing. Returns the material and the pieces that the ground needs for the same shade
export function works({ patch }) {
  const none = new T.Data3DTexture(new Uint8Array([255]), 1, 1, 1);
  none.format = T.RedFormat;
  none.needsUpdate = true;
  const far = () => ({ value: new T.Vector3(1e9, 0, 0) }),
    one = () => ({ value: new T.Vector3(1, 1, 1) }),
    U = { uA0: { value: none }, uA1: { value: none }, uL0: far(), uS0: one(), uL1: far(), uS1: one() },
    m = patch(
      new T.MeshLambertMaterial({ vertexColors: true }),
      {
        v: 'attribute vec2 aK,aU;varying vec2 vU,vK;',
        vm: 'vU=aU;vK=aK;',
        f: AO + SURFACE.F,
        col: SURFACE.COL + MORE,
        nor: 'normal=normalize((viewMatrix*vec4(gN,0.)).xyz);' + SURFACE.NOR + BUMP,
        ao: 'float ao=aoAt(vW+gN*.55);reflectedLight.indirectDiffuse*=mix(.36,1.,ao)*mix(vec3(1.25,1.12,1.),vec3(1.),ao);',
        em: 'if(gls>.5){vec3 V=normalize(vW-cameraPosition),N=normalize((vec4(normal,0.)*viewMatrix).xyz),rv=reflect(V,N);float up=rv.y;rv.y=abs(rv.y)+.02;float fr=.07+.93*pow(1.-max(dot(-V,gN),0.),5.);outgoingLight+=mix(vec3(.10,.12,.09),skyc(normalize(rv)),smoothstep(-.10,.06,up))*fr*.8*mix(.5,1.,ao);}',
      },
      U,
    );
  return {
    U,
    m,
    // The i-th box: light of the sky among the meshes, over the ground. lo is in metres from the middle of the place, at
    dark(i, meshes, height, [x, z], lo, size, cell, worker) {
      const box = [
        meshes.map(q => q.geometry.attributes.position.array),
        (a, b) => height(x + a, z + b),
        lo,
        size,
        cell,
        0.12,
      ];
      const apply = s => {
        U['uA' + i].value = s.t;
        U['uL' + i].value.copy(s.lo).add(new T.Vector3(x, 0, z));
        U['uS' + i].value.copy(s.size);
      };
      if (worker) return shadeBoxes(worker, [box]).then(([s]) => apply(s));
      apply(shade(...box));
    },
  };
}
