// The promo film: one continuous flight from Estadio Nacional over La Moneda and past Costanera Center to the Bahá’í Temple, while the sun goes down.
// Each row: second, camera x, altitude, z, point looked at x, altitude, z, lens angle. Metres from Costanera Center, x east, z south.
const K=[
 [0,  -640,745,5760, -290,572,5290, 38],
 [3,  -640,735,5560, -270,575,5260, 40],
 [5.5,-820,770,5180, -900,640,4500, 41],
 [8.5,-2100,810,4100, -4000,590,3000, 39],
 [11.5,-3750,760,3120, -4400,575,2900, 41],
 [14, -4130,700,2790, -4360,565,2890, 44],
 [16.5,-4330,640,2745, -4355,584,2890, 47],
 [19, -4385,617,2768, -4345,590,2890, 47],
 [22, -4280,690,2690, -3900,665,2590, 43],
 [24.5,-3650,800,2290, -1900,715,1590, 42],
 [27.5,-2100,850,1330, -300,790,200, 36],
 [30.5,-900,800,600, 0,785,0, 33],
 [33.5,-430,790,400, 60,795,-20, 38],
 [36.5,300,900,560, 1300,790,700, 40],
 [39.5,2900,1120,1500, 5200,760,2300, 38],
 [42.5,6300,1220,3700, 8500,960,5900, 36],
 [45.5,8480,1130,5930, 8937,985,6459, 36],
 [48, 8790,1075,6210, 8937,985,6459, 38],
 [51, 9075,1062,6260, 8910,985,6470, 40],
 [54, 9150,1058,6400, 8800,985,6450, 40],
 [58, 9170,1062,6460, 8700,988,6430, 40]
];
const END=58;
export const DUR=51;   // the rows above are written at a slower pace and played a little faster
// Smooth curve through the rows, then a running average so that speed changes stay soft
const raw=t=>{t=Math.min(END,Math.max(0,t));let i=0;while(i<K.length-2&&t>=K[i+1][0])i++;const a=K[i],b=K[i+1],h=b[0]-a[0],u=(t-a[0])/h,p=K[i-1],n=K[i+2];
 return a.slice(1).map((v,k)=>{k++;const m0=p?(b[k]-p[k])/(b[0]-p[0]):0,m1=n?(n[k]-a[k])/(n[0]-a[0]):0,u2=u*u,u3=u2*u;return(2*u3-3*u2+1)*v+(u3-2*u2+u)*h*m0+(3*u2-2*u3)*b[k]+(u3-u2)*h*m1})};
export const path=u=>{const t=u*END,s=new Array(7).fill(0);let w=0;for(let j=-12;j<=12;j++){const g=Math.exp(-j*j/72),r=raw(t+j*.1);w+=g;for(let k=0;k<7;k++)s[k]+=g*r[k]}
 const v=s.map(x=>x/w);return[v.slice(0,3),v.slice(3,6),v[6],[320-32*u,40-28*u]]};
