// One 24 s move: in over Providencia, down to tower height, El Plomo behind. [x, altitude, z] in metres from the tower.
const P=[[-3500,1080,2750],[-2550,880,1820],[-1700,795,1130],[-1020,785,590]],A=[[250,800,-90],[120,800,-60],[50,790,-20],[10,782,0]],F=[27,25.5,24.5,24.5];
const cr=(a,b,c,d,t)=>.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t*t*t);
const at=(K,u)=>{const n=K.length-1,i=Math.min(n-1,Math.floor(u*n)),t=u*n-i,g=j=>j<0?K[0].map((v,k)=>2*v-K[1][k]):j>n?K[n].map((v,k)=>2*v-K[n-1][k]):K[j];return K[0].map((_,k)=>cr(g(i-1)[k],g(i)[k],g(i+1)[k],g(i+2)[k],t))};
export const path=t=>{const e=.55*t+.45*t*t*(3-2*t);return[at(P,e),at(A,e),at(F.map(v=>[v]),e)[0]]};
