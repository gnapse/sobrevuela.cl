import * as T from 'three';

// Local coordinates follow the main facade. The lake is on the negative Z side.
export function resort({ scene, cam, ground, info }) {
  const center = new T.Vector3(19286, 2870, -66416);
  const sun = new T.DirectionalLight(0xfff2d9, 2.15);
  sun.position.set(-4, 7, -5);
  scene.add(sun, new T.HemisphereLight(0xfffcf5, 0xbab4ad, 1.84));
  const lake = new T.Shape(info.lake.map(([x, z]) => new T.Vector2(x, -z)));
  // Reflect the surrounding ridges by marching the reflected ray over a
  // low-resolution copy of this valley. No second scene render on phones.
  const heights = new Uint8Array(256 * 256);
  for (let i = 0; i < heights.length; i++) {
    heights[i] = T.MathUtils.clamp(
      (ground(13800 + (i % 256) * 40, -72800 + Math.floor(i / 256) * 40) - 2829) / 12,
      0,
      255,
    );
  }
  const relief = new T.DataTexture(heights, 256, 256, T.RedFormat);
  relief.magFilter = relief.minFilter = T.LinearFilter;
  relief.needsUpdate = true;
  const water = new T.Mesh(
    new T.ShapeGeometry(lake).rotateX(-Math.PI / 2),
    new T.ShaderMaterial({
      uniforms: { relief: { value: relief } },
      vertexShader: `varying vec3 pt;
 void main(){pt=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec3 pt;uniform sampler2D relief;
 void main(){
 vec3 eye=normalize(cameraPosition-vec3(pt.x,2829.,pt.z));
 float ripple=.012*sin(pt.x*.19+pt.z*1.91)*sin(pt.z*.53);
 float shine=pow(1.-clamp(eye.y+ripple,0.,1.),3.);
 float edge=.5+.5*sin(pt.x*.013+sin(pt.z*.009));
 vec3 blue=mix(vec3(.006,.079,.11),vec3(.013,.22,.24),.34*edge+.3*sin(pt.z*.003)+.4);
 vec3 ray=reflect(-eye,normalize(vec3(ripple,1.,ripple*.55)));
 float distanceOut=60.;
 vec3 reflection=vec3(.58,.78,.94);
 for(int i=0;i<19;i++){
    vec3 r=pt+distanceOut*ray;
    vec2 uv=(r.xz-vec2(13800.,-72800.)+20.)/10240.;
    float ridge=texture2D(relief,uv).r*3060.;
    if(ridge>r.y+8.){
      reflection=mix(vec3(.025,.036,.046),vec3(.32,.29,.28),min(1.,distanceOut/3600.));
      break;
    }
    distanceOut*=1.28;
 }
 gl_FragColor=vec4(mix(blue,reflection,.22+.64*shine)+ripple*.44,1.);
 #include <colorspace_fragment>
 }`,
    }),
  );
  water.position.y = 2829;
  scene.add(water);
  const group = new T.Group();
  group.position.copy(center);
  scene.add(group);
  const parts = [],
    o = new T.Object3D();
  function box(x, y, z, w, h, d, color, a = 0, roll = 0) {
    o.position.set(x, y, z);
    o.rotation.set(0, a, roll, 'YXZ');
    o.scale.set(w, h, d);
    o.updateMatrix();
    parts.push([o.matrix.clone(), color]);
  }
  const yellow = 0xffc217,
    wood = 0x744028,
    slate = 0x233a46,
    glass = 0x243744,
    sill = 0xebe0c9;
  function wing(x, z, a, length, cols) {
    const b = (u, y, v, w, h, d, c) =>
      box(x + u * Math.cos(a) + v * Math.sin(a), y, z - u * Math.sin(a) + v * Math.cos(a), w, h, d, c, a);
    b(0, -4, 0, length, 9, 21, 0x847f76);
    b(0, 2, 0, length, 4, 19, wood);
    b(0, 9, 0, length, 10, 18.8, yellow);
    b(0, 15.7, 0, length, 3.5, 19.3, wood);
    b(0, 17.7, 0, length + 1.4, 0.65, 20.8, slate);
    for (const side of [-1, 1]) {
      b(0, 13.95, side * 9.65, length, 0.28, 0.55, slate);
      b(0, 4, side * 9.65, length, 0.27, 0.65, wood);
      for (let i = 0; i < cols; i++) {
        const u = ((i + 0.5) / cols - 0.5) * length;
        for (let j = 0; j < 5; j++) {
          const y = [2.15, 5.7, 9, 12.3, 15.75][j],
            w = j === 0 ? 3 : 1.85;
          b(u, y, side * (j === 4 ? 9.7 : 9.53), w, j === 0 ? 2.72 : 1.55, 0.21, (i + j) % 4 === 0 ? 0x526373 : glass);
          b(u, y, side * 9.84, 0.085, 1.65, 0.13, sill);
          if (j > 0) b(u, y - 0.81, side * 9.79, w + 0.21, 0.1, 0.28, sill);
        }
      }
    }
    for (let i = -1; i <= 1; i++) b(i * length * 0.28, 18.45, 1, 1.3, 1.7, 1.3, 0x485158);
  }
  wing(-22, -5, 0.104, 56, 13);
  wing(13, -7, -0.19, 17, 4);
  wing(36, 6, -0.77, 33, 7);
  box(-14, -3, -3, 74, 6, 35, 0x797065, 0.09);
  box(-14, 0.18, -3, 75, 0.4, 35.5, 0x995e38, 0.09);
  box(-14, 1.3, -20.5, 75, 0.14, 0.15, wood, 0.09);
  for (let i = -36; i <= 36; i += 2) box(-15 + i, 0.8, -20.5 - i * 0.09, 0.13, 1.2, 0.13, wood);
  box(10, 9, 4, 14, 22, 12, 0x284b59, -0.22);
  box(10, 20.3, 4, 15, 0.7, 13, slate, -0.22);
  for (let j = 0; j < 3; j++) box(39, 5.1 + j * 3.3, -5, 11, 0.4, 2, wood, -0.77);
  // Pool terrace below the main deck.
  box(-15, -11, -39, 35, 13, 16, 0xc3ab8c, 0.11);
  box(-10, -4.28, -40, 18, 0.26, 10, 0x2abcce, 0.11);
  box(-24, -4.28, -38, 6, 0.26, 5, 0x62d4d6, 0.11);
  // Steps descend from the timber deck beside the pool.
  for (let i = 0; i < 23; i++) box(-8, 0.18 - i * 0.197, -21 - i * 0.49, 3.2, 0.32, 0.58, 0xa78465, 0.06);
  for (let i = 0; i < 8; i++) {
    box(-27 + i * 3.5, -4.2, -46 + i * 0.34, 1.3, 0.38, 0.6, 0xe6d2a5, 0.11);
  }
  for (let i = 0; i < 12; i++) box(-48 + i * 5.5, -2.2, -20.2 - i * 0.5, 0.42, 4.9, 0.42, 0x635447);
  box(-15, -2.7, -19.5, 68, 5.7, 2, 0x6a6359, 0.09);
  for (let i = -3; i <= 3; i++) box(-15 + i * 4.5, -2, -20.9 - i * 0.41, 1.15, 1.6, 0.31, slate, 0.09);
  for (const [a, b, c] of info.cabins) {
    const x = (a[0] + c[0]) / 2,
      z = (a[1] + c[1]) / 2,
      y = ground(x, z);
    const w = Math.hypot(b[0] - a[0], b[1] - a[1]),
      d = Math.hypot(c[0] - b[0], c[1] - b[1]),
      angle = Math.atan2(a[1] - b[1], b[0] - a[0]);
    box(x - center.x, y - center.y, z - center.z, w, 10, d, 0xb3855b, angle);
    box(x - center.x, y + 5 - center.y, z - center.z, w + 1, 1, d + 1, slate, angle);
    for (const side of [-1, 1])
      for (let u = 2; u < w - 1; u += 3) {
        const along = u - w / 2,
          across = side * (d / 2 + 0.08);
        box(
          x - center.x + along * Math.cos(angle) + across * Math.sin(angle),
          y + 2.7 - center.y,
          z - center.z - along * Math.sin(angle) + across * Math.cos(angle),
          1.5,
          1.45,
          0.2,
          glass,
          angle,
        );
      }
  }
  const vertices = [];
  for (const line of info.lifts) {
    const [x, z] = line[0],
      [ex, ez] = line.at(-1),
      n = Math.ceil(Math.hypot(ex - x, ez - z) / 68);
    let prev;
    for (let i = 0; i <= n; i++) {
      const u = x + ((ex - x) * i) / n,
        v = z + ((ez - z) * i) / n,
        y = ground(u, v);
      box(u - center.x, y - center.y + 5, v - center.z, 0.62, 10, 0.62, slate);
      box(u - center.x, y - center.y + 10, v - center.z, 0.74, 0.7, 5, slate);
      if (prev) for (const side of [-2, 2]) vertices.push(prev[0], prev[1], prev[2] + side, u, y + 10, v + side);
      prev = [u, y + 10, v];
    }
  }

  const wire = new T.BufferGeometry();
  wire.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
  const lifts = new T.LineSegments(wire, new T.LineBasicMaterial({ color: slate, transparent: true, opacity: 0.55 }));
  scene.add(lifts);
  const blocks = new T.InstancedMesh(new T.BoxGeometry(), new T.MeshLambertMaterial(), parts.length);
  const paint = new T.Color();
  parts.forEach(([matrix, c], i) => {
    blocks.setMatrixAt(i, matrix);
    blocks.setColorAt(i, paint.setHex(c));
  });
  group.add(blocks);
  return () => {
    const d = cam.position.distanceTo(center);
    group.visible = d < 9900;
    lifts.visible = d < 1800;
    water.visible = d < 21000;
  };
}
