// Temperate broadleaf canopy. Use the seed already stored per tree so that
// the shape, colour and shadow stay in place as the camera moves.
import { crown } from './copas.js';

export function canopy({ cool, warm, detail = 1, spread = 1 }) {
  return {
    round(T) {
      // Uneven leaders over a spreading skirt. Keep the same outline at the
      // middle distance, where an icosahedron per clump is enough.
      const boughs = [
        [-0.08, 0.81, 0.03, 0.19, 1.02],
        [0.15, 0.7, -0.12, 0.23, 0.98],
        [-0.24, 0.61, -0.1, 0.23, 0.87],
        [0.04, 0.53, -0.28, 0.21, 0.76],
        [0.28, 0.49, 0.08, 0.2, 0.85],
        [0.01, 0.58, 0.18, 0.26, 0.94],
        [-0.21, 0.41, 0.19, 0.23, 0.75],
      ];
      return [
        crown(T, boughs, detail, true),
        crown(T, [...boughs, [0, 0.54, 0, 0.33, 0.9]], 0, false),
        crown(
          T,
          [
            [-0.06, 0.67, 0.01, 0.37, 0.98],
            [0.04, 0.47, 0, 0.46, 0.7],
          ],
          0,
          false,
        ),
      ];
    },

    // Deform in local space before the tree rotates. Keep the base anchored.
    shape: `
    vec3 habit=fract(aS.z*vec3(13.7,31.3,47.9))-.5;
    wq.xz*=(1.+habit.xy*.43)*float(${spread});
    wq.x+=habit.z*.32*wq.y*wq.y;
    wq.y+=habit.x*.42*wq.z;
    wq.xz*=1.+.14*habit.y*max(oc,0.);
  `,

    // Blend the aerial photograph with a local mix of cooler evergreens,
    // olive greens and fresh growth. The noise field spans adjacent trees.
    tint: `
    vec3 photo=textureLod(uMid,(aP.xz-uMb.xy)/uMb.zw,1.).rgb;
    float grove=texture2D(uN,mat2(.292,-.956,.956,.292)*aP.xz/330.).r;
    float warmth=smoothstep(.29,.72,grove*.70+fract(aS.z*17.9)*.30);
    vec3 leaf=mix(vec3(${cool}),vec3(${warm}),warmth);
    vT=mix(leaf,photo*vec3(1.04,1.03,.82),.32)*(.68+.49*aS.z);
    vO=oc;
  `,
    foliage: `
    float dc=length(vW-cameraPosition);
    if(vO<0.) diffuseColor.rgb=vec3(.084,.066,.049);
    else {
      float nr=1.-smoothstep(110.,680.,dc);
      float clump=texture2D(uN,vW.xz/10.+vW.y/13.).r;
      float leaf=texture2D(uN,(vW.xz+vW.yx*.7)/2.3).r;
      float edge=abs(dot(normalize(vG),normalize(cameraPosition-vW)));
      if(leaf<(.55-.29*smoothstep(.0,.72,edge))*nr)discard;
      float light=smoothstep(.15,1.,vO*.68+clump*.45+(leaf-.5)*nr*.65);
      diffuseColor.rgb=vT*mix(vec3(.23,.29,.36),vec3(1.36,1.35,1.22),light);
    }`,
    // From above the reach of the meshes, shade the forest in groups, with
    // the same palette as the crowns. Water and built areas use their own layers.
    ground: `
    float grove=n0+.5;
    float cover=dk*smoothstep(.014,.043,gc.g-gc.r);
    vec3 shade=mix(vec3(.74,.85,1.09),vec3(1.28,1.16,.81),smoothstep(.28,.71,grove));
    fo=mix(fo,fo*shade*(1.04+(crw-.5)*.74*nf),cover);
  `,
  };
}
export const temperate = /* @__PURE__ */ canopy({ cool: '.026,.058,.043', warm: '.074,.105,.036' });
export const transition = /* @__PURE__ */ canopy({ cool: '.033,.066,.040', warm: '.094,.108,.036', spread: 0.94 });
export const rainforest = /* @__PURE__ */ canopy({ cool: '.022,.055,.039', warm: '.064,.094,.034', detail: 0 });
export const desert = /* @__PURE__ */ canopy({ cool: '.044,.074,.052', warm: '.105,.122,.045', spread: 0.87 });
// Broad, low crowns in irrigated desert groves. Use mapped heights to vary the canopy.
export const oasis = /* @__PURE__ */ canopy({ cool: '.045,.079,.042', warm: '.123,.151,.043', spread: 1.24 });
