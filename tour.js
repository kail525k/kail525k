// 코스와 코스를 잇는 얼음 굴, 그리고 달리는 동안 다음 코스를 뒤에서 조금씩 지어 두었다가 굴 안에서 바꿔 끼우는 일
// 굴의 좌표: u 오른쪽, y 위, x 굴을 따라 들어간 거리(그림에서는 -z). 어느 코스에 놓아도 모양과 빛이 똑같다
const CAVE_U = { m: { value: new THREE.Matrix4() }, e: { value: new THREE.Vector2(1e4, 1e4) }, glow: { value: 0 }, back: { value: 1 }, dim: { value: 1 } }; // 지금 가까이 있는 굴: 세상 → 굴, 들머리와 끝, 안개의 밝기, 굴 안에서 흰 가루를 어둡게 하는 정도
const hashN = (i, j) => { const v = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return v - Math.floor(v); };
// SPAN 마다 똑같이 되풀이되는 부드러운 잡음. c: 한 칸의 길이(m), SPAN 을 나누어떨어지게 한다
const loopN = (x, v, c) => { const P = Math.round(SPAN / c); x /= c; const i = Math.floor(x), j = Math.floor(v), I = k => ((i + k) % P + P) % P; let a = x - i, b = v - j; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b); return mix(mix(hashN(I(0), j), hashN(I(1), j), a), mix(hashN(I(0), j + 1), hashN(I(1), j + 1), a), b); };
const ARCH = { a: 4.72, h: 5.75, n: 2.3 }, archAt = (t, k = 0) => { const c = Math.cos(t), s = Math.max(0, Math.sin(t)); return [Math.sign(c) * Math.abs(c) ** (2 / ARCH.n) * (ARCH.a + k), s ** (2 / ARCH.n) * (ARCH.h + k)]; };
// 굴이 s0 에서 시작할 때 굴 좌표를 세상 좌표로 옮기는 표
const caveMatrix = s0 => { const p = place(s0, 0), C = Math.cos(p.h), S = Math.sin(p.h); return new THREE.Matrix4().set(C, 0, -S, p.x, 0, 1, SLOPE, p.y, S, 0, C, p.z, 0, 0, 0, 1); };

// ---------- 굴의 모양. 한 번 만들어 모든 코스가 함께 쓴다
let caveG = null; const caveShape = () => caveG ??= (() => {
  const low = matchMedia('(pointer: coarse)').matches, dx = low ? 1.2 : .6, M = low ? 30 : 46;
  const wall = (x0, x1) => { const P = [], A = [], ix = [], rows = Math.round((x1 - x0) / dx), base = [[3.86, -.05, 1], [4.06, .07, 1], [4.27, .24, 1], [4.46, .52, .9]], cols = M + 1 + base.length * 2; for (let r = 0; r <= rows; r++) { const x = x0 + r * dx; let arc = 0, was = null; for (let j = 0; j < cols; j++) { let u, y, sn; const e = j < base.length ? 1 : j >= cols - base.length ? -1 : 0;
      if (e) { const q = base[e > 0 ? j : cols - 1 - j], n = loopN(x, j * 1.7 + 3, 1.5) - .5; u = e * (q[0] + n * .16 * q[1] * 2); y = q[1] * (1 + n * .5) + (q[1] > 0 ? n * .06 : 0); sn = q[2]; }
      else { const t = mix(.145, Math.PI - .145, (j - base.length) / M), [a, b] = archAt(t), h = Math.hypot(a / ARCH.a, b / ARCH.h), nu = a / ARCH.a / h, ny = b / ARCH.h / h, v = t * 4.6, d = .62 * (loopN(x, v * .55, 6) - .5) + .40 * (loopN(x + 1.3, v * 1.25 + 7, 2.4) - .5) + .15 * (loopN(x + .4, v * 3.1 + 19, .8) - .5) - .10 * Math.max(0, Math.cos((x - 4) / 8 * 6.2832)) ** 6; u = a + nu * d; y = b + ny * d; sn = sst(1.5, .5, y + (loopN(x, v * 2, 1.2) - .5) * .8); }
      if (was) arc += Math.hypot(u - was[0], y - was[1]); was = [u, y]; P.push(u, y, -x); A.push(arc, sn); if (r && j) { const k = r * cols + j; ix.push(k - cols - 1, k - cols, k - 1, k - 1, k - cols, k); } } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('a', new THREE.Float32BufferAttribute(A, 2)); g.setIndex(ix); g.computeVertexNormals(); /* 잘라 낸 두 끝의 면도 가운데와 같은 쪽을 보게 */ return g; };
  const quad = (x0, x1, w) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-w, 0, -x0, w, 0, -x0, -w, 0, -x1, w, 0, -x1], 3)); g.setIndex([0, 1, 2, 2, 1, 3]); return g; };
  // 양쪽 벽에 8 m마다 걸린 등: 유리 등피와 위아래 테두리
  const lamp = (() => { const l = [[new THREE.CylinderGeometry(.095, .115, .25, 10), 0, 1], [new THREE.CylinderGeometry(.06, .135, .07, 10), .155, 0], [new THREE.CylinderGeometry(.125, .10, .04, 10), -.14, 0], [new THREE.CylinderGeometry(.012, .012, .5, 5), .42, 0]], P = [], E = [], ix = []; for (const [g, y, e] of l) { const b = P.length / 3, p = g.attributes.position; for (let i = 0; i < p.count; i++) { P.push(p.getX(i), p.getY(i) + y, p.getZ(i)); E.push(e); } for (const i of g.index.array) ix.push(b + i); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('e', new THREE.Float32BufferAttribute(E, 1)); g.setIndex(ix); return g; })();
  // 들머리를 두른 얼음 벽돌과 고드름
  const ring = (() => { const P = [], ix = [], n = 25, box = new THREE.BoxGeometry(1, 1, 1), q = box.attributes.position, v = V(); for (let i = 0; i < n; i++) { const t = Math.PI * (i + .5) / n, t2 = Math.PI * (i + 1) / n, t1 = Math.PI * i / n, [u, y] = archAt(t, .34), A = archAt(t1, .34), B = archAt(t2, .34), L = Math.hypot(A[0] - B[0], A[1] - B[1]) * .955, a = Math.atan2(B[1] - A[1], B[0] - A[0]), w = .80 + .16 * hashN(i, 3), d = 1.15 + .22 * hashN(i, 5), b = P.length / 3; for (let k = 0; k < q.count; k++) { v.fromBufferAttribute(q, k).multiply(V(L, w, d)); /* 모서리마다 조금씩 깎인 얼음 */ v.x += (hashN(i * 9 + k % 4, 11) - .5) * .05; v.y += (hashN(i * 7 + k % 3, 12) - .5) * .06; P.push(u + v.x * Math.cos(a) - v.y * Math.sin(a), y + v.x * Math.sin(a) + v.y * Math.cos(a), v.z + .12); } for (const j of box.index.array) ix.push(b + j); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(ix); const flat = g.toNonIndexed(); flat.computeVertexNormals(); return flat; })();
  const drops = (() => { const P = [], ix = []; for (let i = 0; i < 34; i++) { const t = mix(.55, Math.PI - .55, (i + .3 + .5 * hashN(i, 21)) / 34), [u, y] = archAt(t, -.02), L = .16 + .75 * hashN(i, 22) ** 2.2, r = .028 + .035 * hashN(i, 23), z = .45 - .95 * hashN(i, 24), b = P.length / 3; for (let k = 0; k < 6; k++) { const a = k / 6 * 6.2832; P.push(u + Math.cos(a) * r, y + .06, z + Math.sin(a) * r); } P.push(u, y - L, z); for (let k = 0; k < 6; k++) ix.push(b + k, b + 6, b + (k + 1) % 6); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(ix); g.computeVertexNormals(); return g; })();
  return { wall: wall(0, CAVE), more: wall(CAVE, DEEP), floor: quad(0, CAVE, 4.2), floor2: quad(CAVE, DEEP, 4.2), lamp, ring, drops, veil: (() => { const g = new THREE.PlaneGeometry(10.4, 7); g.translate(0, 3.1, 0); return g; })() };
})();
// 얼음 속에 갇힌 금과 기포, 날에 긁힌 줄. 세로로 SPAN 마다 이어진다
let glassT = null; const caveGlass = () => glassT ??= (() => { const t = paintTex(512, 1024, (x, w, h) => { x.fillStyle = '#000'; x.fillRect(0, 0, w, h); let s = 91; const r = () => (s = s * 16807 % 2147483647) / 2147483647, line = f => { for (const o of [-h, 0, h]) { x.save(); x.translate(0, o); f(); x.restore(); } };
  for (let i = 0; i < 34; i++) { const pts = []; let a = r() * w, b = r() * h, d = r() * 6.28; for (let j = 0; j < 9 + r() * 14; j++) { pts.push([a, b]); d += (r() - .5) * 1.1; a += Math.cos(d) * 22; b += Math.sin(d) * 30; } const k = .22 + .5 * r(), lw = .7 + r() * 1.8; line(() => { x.strokeStyle = `rgba(255,255,255,${k})`; x.lineWidth = lw; x.beginPath(); pts.forEach(([p, q], j) => j ? x.lineTo(p, q) : x.moveTo(p, q)); x.stroke(); x.strokeStyle = `rgba(255,255,255,${k * .16})`; x.lineWidth = lw * 7; x.stroke(); }); }
  for (let i = 0; i < 420; i++) { const a = r() * w, b = r() * h, l = 40 + r() * 260, k = .03 + r() * .16, c = (r() - .5) * 16; line(() => { x.strokeStyle = `rgba(255,255,255,${k})`; x.lineWidth = .5 + r() * .7; x.beginPath(); x.moveTo(a, b); x.quadraticCurveTo(a + c, b + l / 2, a + (r() - .5) * 6, b + l); x.stroke(); }); }
  for (let i = 0; i < 520; i++) { const a = r() * w, b = r() * h, z = .5 + r() * r() * 3; line(() => { x.fillStyle = `rgba(255,255,255,${.12 + r() * .3})`; x.beginPath(); x.arc(a, b, z, 0, 7); x.fill(); }); } }, false); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; })();

// ---------- 굴의 빛: 벽 너머 눈을 뚫고 들어온 푸른빛, 8 m마다 걸린 등의 주황빛, 두 끝에서 드는 햇빛
const CAVE_GLSL = `
  uniform mat4 inv;uniform float beg,fin,glow;uniform sampler2D dA,dR;
  const vec3 WARM=vec3(1.,.55,.21);
  vec3 hazeC(float d){float k=smoothstep(15.,46.,d);return mix(mix(vec3(.010,.040,.082),vec3(.014,.062,.125),k),mix(vec3(.20,.50,.74),vec3(1.06,1.22,1.36),k),glow);}
  float hazeK(float d){return smoothstep(9.,47.,d);}
  vec3 lampP(float k,float s){return vec3(s*4.05,2.78,-(k*8.+4.));}
  vec3 lampLit(vec3 p,vec3 n){float k=floor(-p.z/8.);vec3 c=vec3(0.);float w=0.;for(int i=-1;i<=1;i++)for(int j=0;j<2;j++){vec3 d=lampP(k+float(i),j==0?-1.:1.)-p;float r=dot(d,d);w+=max(dot(n,d)/sqrt(r)*.72+.28,0.)/(r+.16);}return WARM*w;}
  float dayAt(float x){return exp(-max(x-beg,0.)/5.)+exp(-max(fin-x,0.)/8.5);}
  // 얼음 벽의 속빛. h: 벽의 높이, b: 넓은 얼룩, s: 잔 무늬
  vec3 deepIce(float h,float b,float s){float k=clamp(.16+.62*smoothstep(.3,5.7,h)+(b-.5)*1.05+(s-.5)*.34,0.,1.);return mix(vec3(.006,.034,.082),vec3(.045,.235,.44),smoothstep(.10,.66,k))+vec3(.30,.60,.74)*pow(k,3.6)*.80;}`;
const caveMat = (kind, u) => {
  const vs = `attribute vec2 a;varying vec3 p,n,W;varying vec2 w;void main(){p=position;n=normal;w=a;vec4 q=modelMatrix*vec4(position,1.);W=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}`, end = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}';
  const fs = { wall: `varying vec3 p,n,W;varying vec2 w;${CAVE_GLSL}
    void main(){float d=distance(W,cameraPosition),x=-p.z;vec3 eye=(inv*vec4(cameraPosition,1.)).xyz,V=normalize(eye-p),N=normalize(n);vec2 q=vec2(x,w.x);
      vec4 b=texture2D(dR,q/vec2(24.,21.)),b2=texture2D(dR,q.yx/vec2(9.5,8.)+.37),s1=texture2D(dA,q/vec2(6.,5.6)),s2=texture2D(dA,q.yx/vec2(1.9,2.)+.2);float nr=smoothstep(26.,5.,d);
      vec2 g=(s1.xy-.5)*.85+(s2.xy-.5)*.55*nr;vec3 T=vec3(0.,0.,-1.),B=normalize(cross(N,T));N=normalize(N+T*g.x+B*g.y);
      float snow=clamp(w.y+(s1.z-.5)*.7*step(.02,w.y),0.,1.),frost=smoothstep(.56,.80,s1.a*.45+b2.a*.40+s2.z*.25)*.55,wht=max(snow,frost);
      vec3 c=deepIce(p.y,b.a*.62+b2.a*.38,s1.z);
      // 얼음 속의 흰 금: 얼룩의 등고선을 따라 가늘게
      float v1=abs(b2.a-.52),v2=abs(texture2D(dR,q/vec2(12.,10.)+.61).a-.47);c+=vec3(.42,.72,.86)*(smoothstep(.016,.0,v1)*.22+smoothstep(.010,.0,v2)*.18)*nr*(1.-wht);
      float day=dayAt(x);vec3 L=lampLit(p,N);
      vec3 matte=vec3(.80,.90,.98)*(vec3(.060,.165,.27)*(.55+.45*N.y+.25*smoothstep(1.,5.,p.y))+day*vec3(.62,.80,.98)*.85);c=mix(c,matte,wht)+L*mix(vec3(.62,.60,.62),vec3(.95,.93,.90),wht)*.92+day*vec3(.16,.38,.55)*(1.-wht)*.9;
      // 매끈한 얼음의 반짝임: 등불과, 굴 끝의 밝은 안개
      vec3 R=reflect(-V,N);float F=.05+.95*pow(1.-max(dot(N,V),0.),5.),k=floor(x/8.),sp=0.;for(int i=-1;i<=2;i++)for(int j=0;j<2;j++){vec3 l=normalize(lampP(k+float(i),j==0?-1.:1.)-p);sp+=pow(max(dot(R,l),0.),160.);}c+=(1.-wht*.9)*(WARM*sp*1.1+hazeC(46.)*F*pow(max(-R.z,0.),7.)*.55);
      c=mix(c,hazeC(d),hazeK(d));gl_FragColor=vec4(c,1.);`,
    floor: `varying vec3 p,n,W;varying vec2 w;${CAVE_GLSL}uniform sampler2D gl;
    void main(){float d=distance(W,cameraPosition),x=-p.z;vec3 eye=(inv*vec4(cameraPosition,1.)).xyz,V=normalize(eye-p);vec2 q=vec2(p.x,x);float nr=smoothstep(30.,4.,d);
      vec4 s1=texture2D(dA,q/vec2(4.4,4.8)),b=texture2D(dR,q.yx/vec2(24.,13.)+.13);float cr=texture2D(gl,vec2(p.x/8.6+.5,x/24.)).r;
      vec3 N=normalize(vec3((s1.x-.5)*.055+(b.x-.5)*.03,1.,(s1.y-.5)*.055+(b.y-.5)*.03)),R=reflect(-V,N);R.y=abs(R.y)+.002;
      // 되비친 벽: 비친 빛이 벽이나 천장에 닿는 자리를 찾아 그 자리의 빛을 가져온다
      float tw=(4.55*sign(R.x)-p.x)/(abs(R.x)<1e-3?1e-3*sign(R.x+1e-6):R.x),tc=5.5/R.y,t=min(min(abs(tw),tc),60.);vec3 hit=p+R*t;float hb=texture2D(dR,vec2(-hit.z,hit.y+4.)/vec2(24.,21.),2.5).a;
      vec3 rc=deepIce(hit.y,hb,.5)+dayAt(-hit.z)*vec3(.20,.42,.58)+lampLit(hit,vec3(-sign(hit.x),0.,0.))*.42;rc=mix(rc,hazeC(d+t),hazeK(d+t));
      float k=floor(x/8.),sp=0.,rough=.055+.05*s1.z;for(int i=0;i<=5;i++)for(int j=0;j<2;j++){vec3 l=lampP(k+float(i),j==0?-1.:1.)-p;float a=dot(l,R);vec3 o=l-R*a;float s=rough*(1.+a*.10);sp+=step(0.,a)*exp(-(o.x*o.x+o.z*o.z*.06)/(s*s)-o.y*o.y/(s*s*70.))*(1.-hazeK(d+a));}
      float F=.035+.965*pow(1.-max(dot(N,V),0.),5.);
      vec3 ice=mix(vec3(.004,.020,.036),vec3(.020,.082,.130),b.a)+vec3(.20,.40,.52)*cr*.34*(.4+.6*nr);float side=smoothstep(3.0,4.1,abs(p.x)+(s1.z-.5)*.9);ice=mix(ice,vec3(.10,.19,.28)*(.8+.4*s1.z),side);
      float day=dayAt(x);vec3 c=ice+lampLit(p,vec3(0.,1.,0.))*(.10+.32*cr+.42*side)+day*vec3(.20,.34,.46)*(.4+cr+side);c=mix(c,rc,F*(1.-.75*side))+WARM*sp*2.3*(1.-.8*side);
      c=mix(c,hazeC(d),hazeK(d));gl_FragColor=vec4(c,1.);`,
    // 굴 끝에서 드는 눈부신 빛: 멀리서는 밖이 하얗게 날아가 보이고, 다가가면 바깥 풍경이 드러난다
    veil: `varying vec3 p,n,W;varying vec2 w;${CAVE_GLSL}void main(){float d=distance(W,cameraPosition);gl_FragColor=vec4(hazeC(d),smoothstep(11.,46.,d));`,
    cap: `varying vec3 p,n,W;varying vec2 w;${CAVE_GLSL}void main(){gl_FragColor=vec4(hazeC(max(distance(W,cameraPosition),46.)),1.);` }[kind];
  return new THREE.ShaderMaterial({ uniforms: u, vertexShader: vs, fragmentShader: fs + end, ...(kind === 'veil' ? { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor } : { shadowSide: THREE.DoubleSide, side: kind === 'cap' ? THREE.DoubleSide : THREE.FrontSide }) });
};
const lampMat = u => new THREE.ShaderMaterial({ uniforms: u, vertexShader: 'attribute float e;varying float g,d;varying vec3 n;void main(){g=e;vec4 q=modelMatrix*instanceMatrix*vec4(position,1.);d=distance(q.xyz,cameraPosition);gl_Position=projectionMatrix*viewMatrix*q;}', fragmentShader: `varying float g,d;${CAVE_GLSL}void main(){vec3 c=mix(vec3(.05,.05,.055),vec3(5.2,2.9,1.15),g);gl_FragColor=vec4(mix(c,hazeC(d),hazeK(d)),1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` });

// ---------- 굴을 세계에 놓는다. 이 코스로 들어오며 나온 굴(끝이 CAVE)과, 다음 코스로 떠나는 굴(들머리가 MOUTH)
// hAt: 땅의 높이, snow: 길가 눈의 살결, next: 다음 코스의 이름표
function* makeCaves(root, hAt, snow, next) {
  const G = caveShape(), made = [], ringM = new THREE.MeshStandardMaterial({ color: 0xa9dcf5, roughness: .16, emissive: 0x1a6da6, emissiveIntensity: .42, envMapIntensity: 1.25 }), dropM = new THREE.MeshStandardMaterial({ color: 0xd9f1fb, roughness: .08, emissive: 0x3f8fbe, emissiveIntensity: .30, transparent: true, opacity: .86, envMapIntensity: 1.6 });
  for (const out of [1, 0]) { // 1: 나오는 굴, 0: 떠나는 굴
    const s0 = out ? 0 : MOUTH, m4 = caveMatrix(s0), g = new THREE.Group(); g.matrixAutoUpdate = false; g.matrix.copy(m4); g.matrixWorldNeedsUpdate = true; root.add(g);
    const u = { inv: { value: m4.clone().invert() }, beg: { value: out ? -1e4 : 0 }, fin: { value: out ? CAVE : 1e4 }, glow: out ? CAVE_U.back : CAVE_U.glow, dA: { value: LOOK.snowA }, dR: { value: LOOK.rock }, gl: { value: caveGlass() } }, wallM = caveMat('wall', u), floorM = caveMat('floor', u), capM = caveMat('cap', u), add = (geo, m, shadow = false) => { const o = new THREE.Mesh(geo, m); o.castShadow = shadow; o.frustumCulled = false; g.add(o); return o; };
    add(G.wall, wallM, true); add(G.floor, floorM); if (!out) { add(G.more, wallM, true); add(G.floor2, floorM); } const cap = add(G.veil, capM); cap.position.z = out ? 0 : -DEEP; if (out) { const v = add(G.veil, caveMat('veil', u)); v.position.z = 1.3 - CAVE; v.renderOrder = 8; }
    const L = [], to = out ? CAVE : DEEP; for (let x = 4; x < to; x += 8) for (const o of [-1, 1]) L.push(new THREE.Matrix4().makeTranslation(o * 4.05, 2.78, -x)); const lamps = new THREE.InstancedMesh(G.lamp, lampMat(u), L.length); L.forEach((q, i) => lamps.setMatrixAt(i, q)); lamps.frustumCulled = false; g.add(lamps); yield;
    // 들머리의 얼음 벽돌과 고드름. 나오는 쪽은 뒤집어 세운다
    for (const [geo, m] of [[G.ring, ringM], [G.drops, dropM]]) { const o = add(geo, m, true); o.receiveShadow = true; if (out) { o.rotation.y = Math.PI; o.position.z = -CAVE; } }
    // 굴을 덮은 눈 언덕: 앞은 깎아지른 눈 벽이고, 옆은 산비탈로 녹아든다. t: 들머리에서 굴을 따라 들어간 거리
    const long = out ? 128 : DEEP + 16, sAt = t => out ? CAVE - t : MOUTH + t, top = (t, U) => { const s = clamp(sAt(t), 0, LEN - .5), p = place(s, U), a = Math.abs(U), w = 1 - sst(5.6, 21, a), n = vnoise(t * .13 + 9 * out, U * .16 + 5) - .5, n2 = vnoise(t * .55 + 3, U * .55 + 9 * out) - .5, end = 1 - sst(long - 34, long - 4, t), y = p.y + (mix(7.5, 9.0, sst(0, 16, t)) + n * 2.0 + n2 * .5) * w ** .85 * end - (1 - end) * .8, h = hAt(p.x, p.z); return [p.x, Math.max(mix(y, h - .25, sst(14, 23, a)), h - .25), p.z]; };
    const lean = y => .28 + .085 * y, US = []; for (let U = -24; U <= 24.01; U += 1.5) US.push(U); const P = [], O = [], ix = [], n = US.length, ts = [1.0, 1.8, 3.2, 5.2, 8, 11.5, 15.5, 20]; for (let t = 25; t <= long; t += 6) ts.push(t); ts.forEach((t, r) => US.forEach((U, i) => { P.push(...top(t, U)); O.push(sst(15, 22, Math.abs(U)), 0); if (r && i) { const k = r * n + i; out ? ix.push(k - n - 1, k - 1, k - n, k - n, k - 1, k) : ix.push(k - n - 1, k - n, k - 1, k - 1, k - n, k); } })); yield;
    const mesh = (P, O, ix) => { const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); q.setAttribute('own', new THREE.Float32BufferAttribute(O, 2)); q.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(P.length).fill(.97), 3)); q.setIndex(ix); q.computeVertexNormals(); const o = new THREE.Mesh(q, snow); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; root.land.add(o); return o; }; mesh(P, O, ix);
    // 앞면: 얼음 벽돌의 바깥 테두리에서 언덕의 윤곽까지
    { const P = [], O = [], ix = [], N = 52, R = 9; for (let i = 0; i <= N; i++) { const th = Math.PI * i / N, [a, b] = archAt(th, .52), dir = [Math.cos(th), Math.sin(th)]; /* 언덕 윤곽과 만나는 곳을 찾는다 */ const s = sAt(1.05), base = place(clamp(s, 0, LEN - 1), 0).y; let lo = .2, hi = 30; for (let k = 0; k < 26; k++) { const m = (lo + hi) / 2, U = a + dir[0] * m, y = b + dir[1] * m; top(1.05, clamp(U, -24, 24))[1] - base > y && Math.abs(U) < 24 ? lo = m : hi = m; } for (let j = 0; j <= R; j++) { const e = j / R, r = lo * e, U = clamp(a + dir[0] * r, -24, 24), y = b + dir[1] * r, rough = j && j < R ? (vnoise(U * .5 + 7, y * .7 + 3 * out) - .5) * .55 + (vnoise(U * 1.7, y * 1.9 + 9) - .5) * .20 : 0, t = Math.min(1.08, lean(y) * mix(.7, 1, e)) + rough * Math.min(1, j / 2, (R - j) / 2) - .06, q = place(clamp(sAt(t), 0, LEN - 1), U); P.push(q.x, base + y - (out ? -1 : 1) * SLOPE * (t - 1.05) - .02, q.z); O.push(0, 0); if (i && j) { const k = i * (R + 1) + j, c = R + 1; out ? ix.push(k - c - 1, k - 1, k - c, k - c, k - 1, k) : ix.push(k - c - 1, k - c, k - 1, k - 1, k - c, k); } } } mesh(P, O, ix); }
    if (!out && next) { const b = new THREE.Mesh(new THREE.BoxGeometry(7.4, 1.12, .22), (f => { const e = new THREE.MeshStandardMaterial({ color: next.color, roughness: .5 }); return [e, e, e, e, f, e]; })(new THREE.MeshStandardMaterial({ map: next.tex, roughness: .5 }))); b.position.set(0, 7.02, .42); b.castShadow = true; g.add(b); }
    made.push({ m4, inv: u.inv.value, s0, out, g }); yield;
  }
  return made;
}

// ---------- 지은 코스를 간직하는 곳
// 기억 장치가 넉넉하면 처음 불러올 때 세 코스를 모두 지어 두고 치우지 않는다. 그러면 달리는 동안에는 아무것도 짓지 않으니 끊길 일이 없다.
// 넉넉하지 않은 휴대폰에서는 달리는 동안 다음 코스만 조금씩 짓고, 지나온 코스는 치운다
const lands = {}, roomy = !window.LEAN && (!matchMedia('(pointer: coarse)').matches || (navigator.deviceMemory ?? 8) >= 6);
// 한 번 만든 셰이더는 쓰는 곳이 없어져도 버리지 않는다: 다시 만들 때마다 화면이 멈칫한다
const holdPrograms = () => { for (const q of ren.info.programs) if (!q.held) { q.held = true; q.usedTimes++; } };
const breath = slow => new Promise(r => { if (slow) return setTimeout(r, 8); const c = new MessageChannel(); c.port1.onmessage = () => { c.port1.close(); r(); }; c.port2.postMessage(0); });
async function stockUp(list) {
  for (const A of list) { try { await A.loaded; if (A.stage !== 'build') continue; $('load').textContent = `${W.load} to ${PLACE[A.id]}`; await breath(true); while (!A.ready) { A.step(30); await breath(A.spent < 2); } lands[A.id] = { ctx: A.ctx, seed: A.seed, sun: A.sun, world: A.world, traffic: A.traffic }; } catch (e) { console.warn('stock', A.id, e); A.stage = 'fail'; } }
}
// 첫 코스와 선수들도 미리 데운다
async function warmUp() { const A = Object.assign(Object.create(Ahead.prototype), { id: COURSE, world, stage: 'heat', spent: 0 }); A.gen = A.heat(true); while (!A.ready) { A.step(30); await breath(A.spent < 2); } }
// 코스를 바꿔 끼운다: 지금 것을 내려놓고 A 를 화면에 올린다
function comeIn(A) { const old = { world, traffic }; if (roomy) lands[COURSE] = { ctx: courseNow(), seed, sun: SUN.clone(), world, traffic }; world.root.removeFromParent(); useCourse(A.ctx); seed = A.seed; SUN.copy(A.sun); traffic = A.traffic; world = A.world.enter(scene); world.lod(lodR); world.since = clock; return old; }

// ---------- 다음 코스를 뒤에서 짓는다. 한 장면에 몇 밀리초씩만 일해서 달리기를 방해하지 않는다
let ahead = null;
class Ahead {
  constructor(id) { this.id = id; this.spent = 0; if (lands[id]) { Object.assign(this, lands[id]); this.stage = 'ready'; this.loaded = Promise.resolve(); return; } this.stage = 'load'; this.room = new THREE.Scene(); this.loaded = landOf(id).then(() => loadSky(id)).then(() => { if (this.stage === 'load') this.stage = 'build'; }); this.loaded.catch(() => { this.stage = 'fail'; }); }
  get ready() { return this.stage === 'ready'; }
  // 지금 코스를 잠깐 내려놓고 다음 코스를 펼쳐 일한 뒤, 곧바로 되돌려 놓는다
  within(f) { const c = courseNow(), s = seed, v = SUN.clone(); if (this.ctx) { useCourse(this.ctx); seed = this.seed; SUN.copy(this.sun); } try { return f(); } finally { this.ctx = courseNow(); this.seed = seed; this.sun = SUN.clone(); useCourse(c); seed = s; SUN.copy(v); } }
  *build() { setCourse(this.id); yield; this.world = yield* raise(this.room, ren); yield; this.traffic = new Traffic(this.world.root); }
  // 그림, 셰이더, 모양을 그래픽 카드에 미리 올려 둔다. 처음 화면에 나오는 순간 멈칫하지 않게
  // live: 아직 화면에 올리지 않은 코스가 아니라 지금 장면 전체(선수, 눈가루까지)를 데울 때
  *heat(live) {
    const W = this.world, F = W.far, room = live ? scene : this.room, all = [], was = [], tex = new Set(), seen = new Set(), waits = [], P = LOOK.probe ??= new THREE.WebGLRenderTarget(16, 16, { type: THREE.HalfFloatType, samples: 4 }); if (!live) { room.add(W.root); room.environment = W.env; room.fog = W.fog; } room.updateMatrixWorld(true); W.sun.shadow.autoUpdate = false; W.sun.shadow.needsUpdate = true;
    const aim = on => ren.setRenderTarget(on ? P : null);
    // 모두 보이게 해 두고, 그릴 것만 층(layers)으로 골라 하나씩 그린다
    for (const [sc, top] of [[room, live ? scene : W.root], [F.scene, F.scene]]) top.traverse(q => { was.push([q, q.visible, q.layers.mask, q.frustumCulled]); if (!(q.isMesh || q.isLine || q.isPoints || q.isSprite)) return; all.push([sc, q, q.layers.mask]); for (const m of [].concat(q.material)) for (const k in m) if (m[k]?.isTexture) tex.add(m[k]); });
    const back = () => { for (const [q, v, l, c] of was) { q.visible = v; q.layers.mask = l; q.frustumCulled = c; } W.sun.shadow.autoUpdate = true; }, bare = () => { for (const [q] of was) { q.visible = true; q.frustumCulled = false; } for (const a of all) a[1].layers.mask = 0; W.sun.shadow.autoUpdate = false; };
    try { yield;
      for (const t of tex) { ren.initTexture(t); yield; }
      for (const [sc, q] of all) for (const m of [].concat(q.material)) { const id = [m.type, m.customProgramCacheKey?.(), Object.keys(m.defines || {}), m.side, m.alphaTest > 0, +q.receiveShadow, q.isInstancedMesh, !!q.instanceColor, q.isSkinnedMesh, m.fragmentShader?.length, sc === room, ...['map', 'normalMap', 'roughnessMap', 'emissiveMap', 'bumpMap', 'transparent', 'vertexColors', 'alphaToCoverage'].map(k => +!!m[k])].join('|'); if (seen.has(id)) continue; seen.add(id); aim(true); if (ren.extensions.has('KHR_parallel_shader_compile')) waits.push(ren.compileAsync(q, sc === room ? cam : F.eye, sc)); else ren.compile(q, sc === room ? cam : F.eye, sc); aim(false); yield; }
      let done = false; Promise.all(waits).then(() => { done = true; }); while (!done) yield 'wait';
      /* 큰 것은 하나씩, 작은 것은 넷씩. 그림자용 셰이더도 갈래마다 한 번은 그려 본다 */ const big = a => a[1].geometry?.attributes.position?.count || 0, shades = new Set(), fresh = q => { if (!q.castShadow) return false; let n = shades.size; for (const m of [].concat(q.material)) shades.add([q.isInstancedMesh, q.isSkinnedMesh, q.customDepthMaterial?.customProgramCacheKey?.() ?? '', q.customDepthMaterial?.alphaTest > 0, m.alphaTest > 0, m.side, m.shadowSide, !!m.map, !!m.alphaMap].join('|')); return shades.size > n; };
      for (let i = 0, j; i < all.length; i = j) { for (j = i + 1; j < all.length && j < i + 4 && big(all[j - 1]) + big(all[j]) < 9000; j++); bare(); for (const sc of [room, F.scene]) { const part = all.slice(i, j).filter(a => a[0] === sc); if (!part.length) continue; for (const a of part) { a[1].layers.mask = a[2] || 1; if (sc === room && fresh(a[1])) W.sun.shadow.needsUpdate = true; } aim(true); ren.render(sc, sc === room ? cam : F.eye); aim(false); for (const a of part) a[1].layers.mask = 0; } back(); yield; }
      holdPrograms(); /* 이 코스의 그림은 그래픽 카드에 올라갔으니, 그리던 화폭은 비워 기억 장치를 돌려준다 */ for (const top of [W.root, F.scene]) top.traverse(q => { for (const m of [].concat(q.material || [])) for (const k in m) { const t = m[k]; if (t?.isTexture && t.image instanceof HTMLCanvasElement && !W.kept.has(t)) t.image.width = t.image.height = 1; } });
    } finally { aim(false); back(); if (!live) W.root.removeFromParent(); }
  }
  step(ms) {
    if (this.stage !== 'build' && this.stage !== 'heat') { this.spent = 0; return; } /* 그래픽 카드에 올리는 일은 달리는 동안에는 한 장면에 하나씩만 */ const one = this.stage === 'heat' && ms < 20, t0 = performance.now(), run = g => { let r; do r = g.next(); while (!r.done && !one && r.value !== 'wait' && performance.now() - t0 < ms); return r.done; };
    if (this.stage === 'build') { this.gen ??= this.build(); if (this.within(() => run(this.gen))) { this.stage = 'heat'; this.gen = null; } } else { this.gen ??= this.heat(); if (this.within(() => run(this.gen))) { this.stage = 'ready'; this.gen = null; } } this.spent = performance.now() - t0;
  }
  // 기다리지 않고 남은 일을 한 번에 끝낸다 (화면이 가려져 있을 때)
  finish() { if (this.stage === 'build') { this.within(() => runAll(this.gen ??= this.build())); this.gen = null; } else if (this.stage === 'heat') { this.gen?.return(); this.gen = null; } else return; this.stage = 'ready'; }
  // 쓰지 않게 된 코스를 치운다
  drop() { if (lands[this.id] || this.stage === 'load' || this.stage === 'fail') { this.stage = 'gone'; return; } this.finish(); this.stage = 'gone'; this.gen = null; this.traffic.free(); this.world.free(); }
}

// ---------- 굴을 지나는 동안의 일
const lateJobs = []; // 치우는 일은 몇 장면 뒤에
// 옮김: 세상의 자리가 T 만큼 옮겨졌을 때, 화면에 남아 있던 눈가루와 날 자국도 함께 옮긴다
function carryOver(T, turn) { trails.forEach(t => t.move(T)); spray.move(T); marks.clear(); wake.clear(); if (film.old) film.old.multiply(T.clone().invert()); if (C.f && C.f.yaw !== null) C.f.yaw += turn; if (C.yaw !== undefined) C.yaw += turn; }
// 굴 안에서 다음 코스로 바꿔 끼운다. 선수도 카메라도 빛도 그대로라 바뀐 줄 모른다
function cross() {
  const A = ahead, from = MOUTH, mA = caveMatrix(from), hA = at(from).h, old = race; ahead = null; const gone = comeIn(A);
  // 앞 경기에 들어온 차례가 그대로 출발 줄이 된다. order: 새 번호(클수록 세다)마다 앞 경기의 몇 번째 선수인지. 잘 달린 선수가 다음에도 세지만, 이웃끼리는 가끔 뒤바뀐다
  const line = old.order(), order = []; line.filter(q => q !== old.me).forEach((q, r) => { order[4 - r] = old.foes.indexOf(q); }); for (let i = 0; i < 4; i++) if (Math.random() < .3) [order[i], order[i + 1]] = [order[i + 1], order[i]]; cup.grid = line.map(q => q === old.me ? -1 : order.indexOf(old.foes.indexOf(q)));
  race = newRules(START - 44).carry(old, -from, order); ghost.meet(race); const by = l => order.map(j => l[j]); { const r = by(riders), t = by(trails), v = by(rivals); for (let i = 0; i < 5; i++) { riders[i] = r[i]; trails[i] = t[i]; rivals[i] = v[i]; } }
  carryOver(caveMatrix(0).multiply(mA.invert()), at(0).h - hA); if (!rec) clarity.lift(); onCourse = COURSE; say(); chart.lay(); room(); $('rank').classList.add('off'); ranked();
  if (!roomy) lateJobs.push({ n: 12, f: () => { gone.traffic.free(); gone.world.free(); } });
}
// 다음 코스가 아직 덜 지어졌으면 굴이 그만큼 길어진다: 똑같이 생긴 자리로 조용히 되돌린다
function longer() { const m = caveMatrix(MOUTH), T = m.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0, SPAN)).multiply(m.clone().invert()); for (const q of race.all) q.s -= SPAN; carryOver(T, 0); }
// 프레임마다: 다음 코스 짓기를 시작하고, 때가 되면 바꿔 끼운다
function tourStep() {
  for (const j of lateJobs) if (--j.n <= 0) j.f(); for (let i = lateJobs.length; i--;) if (lateJobs[i].n <= 0) lateJobs.splice(i, 1);
  if (busy) return; /* 코스를 직접 고르는 중 */ const m = race.me; if (!ahead && lands[after(COURSE)]) ahead = new Ahead(after(COURSE)); if (!ahead && !lateJobs.length && (race.began ? race.time > 2 : clock - (world.since ?? clock) > 5) && !m.done || !ahead && m.done) ahead = new Ahead(after(COURSE)); if (ahead?.stage === 'fail') ahead = new Ahead(COURSE === ahead.id ? after(COURSE) : COURSE);
  if (!m.done) return; const x = m.s - MOUTH; if (x >= 60 && ahead.ready) cross(); else if (x >= 72) longer();
}
// 굴 안의 빛과 보이는 것. 카메라가 어느 굴의 어디쯤에 있는지로 정한다
const caveEye = V(); function caveLook() {
  const q = world.caves[race.me.s < (START + FINISH) / 2 ? 0 : 1], e = caveEye.copy(cam.position).applyMatrix4(q.inv), x = -e.z, near = Math.abs(e.x) < 6 && e.y > -3 && e.y < 9, k = near ? sst(-2, 11, x) * (1 - sst(CAVE - 13, CAVE + 3, q.out ? x : -9)) : 0;
  CAVE_U.m.value.copy(q.inv); CAVE_U.e.value.set(q.out ? -1e4 : 0, q.out ? CAVE : 1e4); CAVE_U.glow.value = q.out ? 1 : sst(-4, 30, x); CAVE_U.back.value = q.out ? 1 - sst(CAVE - 1, CAVE + 7, x) : 0; CAVE_U.dim.value = 1 - .70 * k; world.flakes.uniforms.k.value = near ? 1 - sst(-1, 5, x) * (1 - sst(CAVE - 3, CAVE + 5, q.out ? x : -9)) : 1;
  /* 굴 속 깊은 곳에서는 바깥이 보이지 않으니 그리지 않는다. 그만큼 남는 힘으로 다음 코스를 마저 준비한다 */ const out = !(near && x > 3 && (!q.out || x < CAVE - 52)); world.land.visible = out; world.far.off = !out; C.cave = k; ren.toneMappingExposure = 1.02 * (1 + .16 * k); return k;
}
// ---------- 끊김을 재는 눈금. 결승부터 다음 출발선까지 장면과 장면 사이의 시간을 재 둔다. Shift+F 를 누르면 화면 아래에 숫자가 보인다
const beat = { list: [], text: 'no change of course yet', el: null, cpu: 0 };
function gauge(ms) {
  const m = race.me, on = !!m.done || race.tour && !race.began, L = beat.list; if (on) L.push([ms, ahead ? ahead.stage : 'swap', Math.round(m.done ? m.s - FINISH : m.s - START), beat.cpu]);
  else if (L.length) { if (L.length > 120) { const d = L.map(q => q[0]).sort((a, b) => a - b), cpu = L.map(q => q[3]).sort((a, b) => a - b), top = [...L].sort((a, b) => b[0] - a[0]).slice(0, 3); beat.text = `into ${PLACE[COURSE]}: ${L.length} frames, typical ${d[d.length >> 1].toFixed(1)} ms (cpu ${cpu[cpu.length >> 1].toFixed(1)}, most ${cpu.at(-1).toFixed(0)}), 99% under ${d[d.length * .99 | 0].toFixed(1)}, over 25 ms: ${d.filter(x => x > 25).length}, longest ${top.map(q => `${q[0].toFixed(0)} (${q[1]} ${q[2]} m, cpu ${q[3].toFixed(0)})`).join(', ')}`; } L.length = 0; }
  if (beat.el && !beat.el.hidden) beat.el.textContent = `${ms.toFixed(1)} ms · ${clarity.t ? (1 / clarity.t).toFixed(0) : '..'} fps, sharpness ${ratio.toFixed(2)} (step ${clarity.at} of ${clarity.L.length - 1}) · ${beat.text}`;
}
addEventListener('keydown', e => { if (e.code !== 'KeyF' || !e.shiftKey || e.repeat) return; const q = beat.el ??= Object.assign(document.createElement('div'), { hidden: true, lang: 'en' }); if (!q.isConnected) { q.style.cssText = 'position:fixed;left:50%;bottom:6px;transform:translateX(-50%);max-width:92vw;padding:4px 10px;border-radius:6px;background:#0b1f36cc;color:#fff;font:12px/1.4 monospace;pointer-events:none;z-index:9'; document.body.append(q); } q.hidden = !q.hidden; });
