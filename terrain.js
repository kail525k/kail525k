// 실제 고도 자료로 만든 땅과 실사 하늘. 가까운 땅은 world.js 가 쓰고, 먼 산과 하늘은 여기서 먼저 그린 뒤 그 앞에 세계를 겹친다
// 고도: 스위스 SRTM(NASA/USGS)·코페르니쿠스 DEM(ESA), 한국 코페르니쿠스 DEM(ESA), 일본 국토지리원 DEM10B. 도로 모양: OpenStreetMap. 하늘: Poly Haven(CC0). 눈과 바위: ambientCG(CC0)
const landOf = id => window.LANDS?.[id] ? Promise.resolve() : new Promise((ok, no) => { const s = document.createElement('script'); s.src = `land-${id}.js`; s.onload = ok; s.onerror = () => no(Error('land-' + id)); document.head.append(s); });
const GLOBE = 7.4e6; // 빛이 휘는 것까지 넣은 지구 반지름: 먼 곳은 그만큼 내려앉는다
class Relief {
  constructor(id) {
    const L = window.LANDS[id]; this.ve = L.ve; this.high = L.high; this.head = L.head;
    // 이웃 세 칸으로 어림한 값과의 차이가 한 바이트씩 적혀 있다
    this.src = L.lv; this.lv = [];
  }
  *open() { for (const q of this.src) { const L = this, b = bytesOf(q.d, Uint8Array), n = q.nx, I = new Int32Array(n * q.nz), H = new Float32Array(I.length); let p = 0, i = 0; for (let j = 0; j < q.nz; j++) for (let a = 0; a < n; a++, i++) { let r = b[p++]; if (r === 128) { r = b[p] << 24 >> 16 | b[p + 1]; p += 2; } else r = r << 24 >> 24; I[i] = i ? r + (j ? a ? I[i - 1] + I[i - n] - I[i - n - 1] : I[i - n] : I[i - 1]) : q.o; const x = q.x + a * q.c, z = q.z + j * q.c; H[i] = (I[i] * q.q - L.high) * L.ve - (x * x + z * z) / 2 / GLOBE; } this.lv.push({ x: q.x, z: q.z, c: q.c, nx: n, nz: q.nz, H }); yield; } }
  in(q, x, z, m = 0) { return x >= q.x + m && z >= q.z + m && x <= q.x + (q.nx - 1) * q.c - m && z <= q.z + (q.nz - 1) * q.c - m; }
  lin(q, x, z) { const a = clamp((x - q.x) / q.c, 0, q.nx - 1.001), b = clamp((z - q.z) / q.c, 0, q.nz - 1.001), i = Math.floor(a), j = Math.floor(b), u = a - i, v = b - j, k = j * q.nx + i, H = q.H; return (H[k] * (1 - u) + H[k + 1] * u) * (1 - v) + (H[k + q.nx] * (1 - u) + H[k + q.nx + 1] * u) * v; }
  wide(x, z, from = 1) { for (let l = from; l < 4; l++) if (this.in(this.lv[l], x, z)) return this.lin(this.lv[l], x, z); return this.lin(this.lv[3], x, z); }
  // 가까운 땅은 열여섯 칸을 부드럽게 이어, 가까이에서도 모서리가 보이지 않는다
  y(x, z) { const q = this.lv[0]; if (!this.in(q, x, z, q.c * 1.01)) return this.wide(x, z); const a = (x - q.x) / q.c, b = (z - q.z) / q.c, i = Math.floor(a), j = Math.floor(b), W = t => { const s = 1 - t; return [s * s * s / 6, (3 * t * t * t - 6 * t * t + 4) / 6, (3 * s * s * s - 6 * s * s + 4) / 6, t * t * t / 6]; }, A = W(a - i), B = W(b - j); let y = 0; for (let m = 0; m < 4; m++) for (let n = 0; n < 4; n++) y += q.H[(j + m - 1) * q.nx + i + n - 1] * A[n] * B[m]; return y; }
  alt(x, y, z) { return (y + (x * x + z * z) / 2 / GLOBE) / this.ve + this.high; } // 해발 고도
}

// ---------- 모든 코스가 함께 쓰는 무늬
const LOOK = {}; async function loadLooks() {
  const px = async (s, n = 512) => { const t = await pictureOf(s), c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(t.image, 0, 0, n, n); return x.getImageData(0, 0, n, n).data; }, tex = (d, n, srgb) => { const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; };
  // 높이 그림에서 기울기를 뽑는다. 빨강과 초록은 기울기, 파랑은 높이, 알파는 넓은 얼룩
  const bump = (d, k, mask) => { const n = 512, o = new Uint8Array(n * n * 4), h = (x, y) => d[((y & 511) * n + (x & 511)) * 4]; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = (y * n + x) * 4, a = (h(x + 1, y) - h(x - 1, y)) * k, b = (h(x, y + 1) - h(x, y - 1)) * k; o[i] = clamp(128 - a, 0, 255); o[i + 1] = clamp(128 - b, 0, 255); o[i + 2] = d[i]; o[i + 3] = mask ? mask(x, y) : 255; } return tex(o, n); };
  // 넓은 얼룩: 이음매 없이 되풀이되는 부드러운 잡음
  const wrapN = (f, z) => { const g = new Float32Array(f * f); for (let i = 0; i < g.length; i++) { const v = Math.sin(i * 127.1 + z * 311.7) * 43758.5453; g[i] = v - Math.floor(v); } return (x, y) => { x = x / 512 * f; y = y / 512 * f; const i = Math.floor(x), j = Math.floor(y); let a = x - i, b = y - j; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b); const q = (i, j) => g[(j % f + f) % f * f + (i % f + f) % f]; return mix(mix(q(i, j), q(i + 1, j), a), mix(q(i, j + 1), q(i + 1, j + 1), a), b); }; }, N1 = [wrapN(7, 1), wrapN(17, 2), wrapN(41, 3), wrapN(97, 4)], fbm = (x, y) => 255 * clamp((N1[0](x, y) * .46 + N1[1](x, y) * .28 + N1[2](x, y) * .16 + N1[3](x, y) * .10 - .5) * 1.5 + .5, 0, 1);
  const [a, b, c, r] = await Promise.all([LOOKS.snowA, LOOKS.snowB, LOOKS.snowC, LOOKS.rockH].map(s => px(s))); LOOK.snowA = bump(a, 2.4, fbm); LOOK.snowB = bump(b, 3.2, fbm); LOOK.snowC = bump(c, 2.4, fbm); LOOK.rock = bump(r, 1.5, fbm); LOOK.rockC = await pictureOf(LOOKS.rockC, true); LOOK.rockC.wrapS = LOOK.rockC.wrapT = THREE.RepeatWrapping;
  // 위에서 내려다본 숲(한 변 96 m): 나무마다 가운데에서 벗어난 쪽(빨강, 초록), 덮인 정도(파랑), 나무마다 다른 값(알파)
  { const n = 512, G = 24, o = new Uint8Array(n * n * 4), P = []; for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) { const v = k => { const s = Math.sin((j * G + i) * 91.7 + k * 47.3) * 43758.5453; return s - Math.floor(s); }; P.push([i + .5 + (v(1) - .5) * .9, j + .5 + (v(2) - .5) * .9, .42 + .30 * v(3), v(4)]); } for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const u = x / n * G, w = y / n * G, i0 = Math.floor(u), j0 = Math.floor(w); let best = 9, q = null, dx = 0, dy = 0; for (let j = j0 - 1; j <= j0 + 1; j++) for (let i = i0 - 1; i <= i0 + 1; i++) { const p = P[(j + G) % G * G + (i + G) % G], a = u - (p[0] + Math.floor(i / G) * G), b = w - (p[1] + Math.floor(j / G) * G), d = Math.hypot(a, b) / p[2]; if (d < best) { best = d; q = p; dx = a / p[2]; dy = b / p[2]; } } const k = (y * n + x) * 4; o[k] = 128 + clamp(dx, -1, 1) * 127; o[k + 1] = 128 + clamp(dy, -1, 1) * 127; o[k + 2] = 255 * sst(1.02, .80, best); o[k + 3] = 255 * q[3]; } LOOK.crown = tex(o, n); }
}

// ---------- 실사 하늘
const SKY_GLSL = `uniform sampler2D ph,hz;uniform vec4 pw;uniform vec3 sunD;
  vec3 photo(vec3 v){float az=atan(v.x,-v.z)/6.2831853+pw.x,el=max(asin(clamp(v.y,-1.,1.)),0.)/1.5707963;vec3 c=texture2D(ph,vec2(az,1.-el)).rgb;c=-log(max(1.-pow(c,vec3(2.2)),.014))*pw.y;return c/(1.+.42*max(0.,dot(c,vec3(.333))-.85));}
  vec3 brink(vec3 v){return texture2D(hz,vec2(atan(v.x,-v.z)/6.2831853+pw.x,.5)).rgb*4.;}`;
async function loadSky(id) { const S = window.LANDS[id].sky; if (S.tex) return S; const t = await pictureOf(S.img, true); t.colorSpace = THREE.NoColorSpace; t.wrapS = THREE.RepeatWrapping; t.minFilter = t.magFilter = THREE.LinearFilter; t.generateMipmaps = false; const n = S.hz.length / 3, d = new Uint8Array(n * 4); for (let i = 0; i < n; i++) { for (let j = 0; j < 3; j++) d[i * 4 + j] = clamp(S.hz[i * 3 + j] / 4 * 255, 0, 255); d[i * 4 + 3] = 255; } const h = new THREE.DataTexture(d, n, 1); h.wrapS = THREE.RepeatWrapping; h.magFilter = h.minFilter = THREE.LinearFilter; h.needsUpdate = true; return Object.assign(S, { tex: t, hzT: h }); }

// ---------- 먼 산. 가까운 땅이 덮는 네모(box)는 비워 둔다
function* makeFar(T, R, S, box) {
  const scene = new THREE.Scene(), eye = new THREE.PerspectiveCamera(60, 1, 45, 120000), low = matchMedia('(pointer: coarse)').matches, turn = S.x - Math.atan2(SUN.x, -SUN.z) / 6.2831853, sunC = new THREE.Color(T.light[0]).multiplyScalar(T.light[1] / Math.PI), sky = { ph: { value: S.tex }, hz: { value: S.hzT }, pw: { value: new THREE.Vector4(turn, S.w, 0, 0) }, sunD: { value: SUN } };
  const skyM = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { ...sky, gl: { value: V(...T.glow) }, gnd: { value: V(...S.amb).multiplyScalar(.62) } }, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position.z=gl_Position.w;}', fragmentShader: 'varying vec3 d;' + SKY_GLSL + 'uniform vec3 gl,gnd;void main(){vec3 v=normalize(d);float a=max(dot(v,sunD),0.);vec3 c=photo(v);c+=mix(vec3(1.),gl,.7)*(pow(a,24.)*.10+pow(a,260.)*.55+pow(a,2600.)*14.);c=mix(c,gnd+brink(v)*.12,smoothstep(.0,-.10,v.y));gl_FragColor=vec4(c,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' }), dome = new THREE.Mesh(new THREE.SphereGeometry(60000, 48, 24), skyM); dome.frustumCulled = false; dome.renderOrder = 9; /* 산을 다 그린 뒤, 남은 자리에만 */ scene.add(dome);
  // 비탈마다 바위 무늬를 그 비탈이 바라보는 쪽에서 입힌다. 눈은 우묵한 곳과 완만한 턱에 남고, 볼록하고 가파른 곳은 바위가 드러난다. 숲의 나무는 하나하나 해를 받고 그림자를 드리운다
  const M = new THREE.ShaderMaterial({ uniforms: { ...sky, sunC: { value: V(sunC.r, sunC.g, sunC.b) }, amb: { value: V(...S.amb) }, rock: { value: LOOK.rock }, rockC: { value: LOOK.rockC }, crown: { value: LOOK.crown }, air: { value: T.air }, base: { value: V(R.high, 1 / R.ve, 0) }, bare: { value: V(...T.bare) }, wd: { value: new THREE.Matrix3().set(...T.woods).transpose() }, stone: { value: V(...T.stone) }, low: { value: new THREE.Vector4(...(T.low4 || [0, 0, 0, 0])) } },
    vertexShader: `attribute vec4 a;varying vec3 vP,vN;varying vec4 vA;void main(){vP=position;vN=normal;vA=a;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec3 vP,vN;varying vec4 vA;${SKY_GLSL}uniform vec3 sunC,amb,base,bare,stone;uniform mat3 wd;uniform sampler2D rock,rockC,crown;uniform float air;uniform vec4 low;
    void main(){
      vec3 V=vP-cameraPosition;float d=length(V);V/=d;vec3 N=normalize(vN);float alt=(vP.y+dot(vP.xz,vP.xz)*6.76e-8)*base.y+base.x,near=smoothstep(5200.,700.,d),mid=smoothstep(16000.,2500.,d);
      vec3 w=pow(abs(N),vec3(3.));w/=w.x+w.y+w.z;vec3 o1=vP+(texture2D(rock,vP.xz/910.+vP.y/600.).xzy-.5)*vec3(130.,70.,130.);vec4 X=texture2D(rock,o1.zy/240.),Y=texture2D(rock,o1.xz/290.),Z=texture2D(rock,o1.xy/240.),x2=texture2D(rock,vP.zy/47.),y2=texture2D(rock,vP.xz/59.),z2=texture2D(rock,vP.xy/47.);
      vec3 g=vec3(0.,X.y-.5,X.x-.5)*w.x+vec3(Y.x-.5,0.,Y.y-.5)*w.y+vec3(Z.x-.5,Z.y-.5,0.)*w.z,g2=vec3(0.,x2.y-.5,x2.x-.5)*w.x+vec3(y2.x-.5,0.,y2.y-.5)*w.y+vec3(z2.x-.5,z2.y-.5,0.)*w.z;float h=X.z*w.x+Y.z*w.y+Z.z*w.z,h2=x2.z*w.x+y2.z*w.y+z2.z*w.z,big=texture2D(rock,vP.xz/1700.).a;
      float steep=1.-N.y,cav=vA.y*2.-1.;
      float e=steep+(h-.5)*.30*mid+(h2-.5)*.20*near+cav*.24+(big-.5)*.20,rk=smoothstep(bare.x,bare.y,e)*(1.-.62*smoothstep(.52,.80,h*.55+h2*.45*near+.20*(1.-near)+(N.y-.62)*.5)*mid);
      vec3 n=normalize(N+g*mix(.55,2.3,rk)*mid+g2*mix(.30,1.7,rk)*near);
      vec3 stoneC=texture2D(rockC,(vP.xz+vP.y*vec2(.6,.4))/38.).rgb,al=mix(vec3(.90,.93,.97)*(.95+.08*big),mix(vec3(dot(stoneC,vec3(.333))),stoneC,.22)*stone*(.60+1.1*h),rk);
      al=mix(al,mix(vec3(.21,.185,.135),vec3(.115,.125,.085),step(.5,big)),low.w*smoothstep(330.,90.,alt+(big-.5)*160.));if(low.w>.5){float t=smoothstep(3900.,2300.,distance(vP.xz,low.xy)+(big-.5)*2600.)*step(alt,75.);vec2 q=floor(vP.xz/vec2(64.,52.));float r=fract(sin(dot(q,vec2(12.9898,78.233)))*43758.5);al=mix(al,mix(vec3(.30,.30,.30),vec3(.78,.77,.74),step(.55,r))*(.7+.5*fract(r*17.)),t*.85);}
      float sh=smoothstep(.25,.75,vA.x),ao=mix(.72,1.,vA.y),L=max(dot(n,sunD),0.)*smoothstep(-.02,.10,dot(N,sunD));
      float wood=vA.z;if(wood>.01){al*=1.-.30*wood*(1.-rk);vec2 p=vP.xz+V.xz/max(abs(V.y),.30)*3.2;vec4 k=texture2D(crown,p/96.),kb=texture2D(crown,p.yx/133.+.37),q=texture2D(crown,(vP.xz+sunD.xz*7.)/96.);float kind=smoothstep(.40,.62,texture2D(rock,vP.xz/610.).a+(k.a-.5)*.30);
        float dens=clamp(wood*1.25-(kb.a-.5)*.7,0.,1.),face=clamp(abs(dot(V,N)),0.,1.),cov=k.z*step(k.a,dens*1.05);cov=mix(cov,dens*.72,smoothstep(1500.,4200.,d));cov=1.-pow(1.-cov*.97,1./(face*1.1+.32));vec3 tn=normalize(vec3(k.x-.5,.42,k.y-.5)*vec3(2.,1.,2.)+N*.35);vec3 tc=mix(wd[0],wd[1],kind)*(.72+.56*k.a);tc=mix(tc,wd[2],smoothstep(.55,.95,tn.y)*mix(.55,.22,kind));
        float tl=max(dot(tn,sunD),0.);L*=1.-.62*q.z*step(q.a,dens*1.05)*smoothstep(3800.,900.,d)*(1.-cov);al=mix(al,tc,cov);L=mix(L,mix(tl,max(dot(N,sunD),0.)*.9+.06,smoothstep(1200.,4200.,d)),cov);ao*=1.-.38*cov*(1.-.5*tn.y);}
      vec3 c=al*(sunC*L*sh+amb*(.42+.58*n.y)*ao+vec3(.10,.12,.15)*sunC*sh*(1.-N.y));
      if(vA.w>.01){float s=smoothstep(.45,.55,vA.w);vec3 F=normalize(vec3(V.x,0.,V.z));float gl=pow(max(dot(F,normalize(vec3(sunD.x,0.,sunD.z))),0.),42.);vec3 sea=mix(vec3(.020,.075,.135),brink(V),.20)+sunC*gl*(.35+1.1*step(.72,fract(sin(dot(floor(vP.xz/90.),vec2(12.9898,78.233)))*43758.5)));c=mix(c,sea,s);}
      float hd=exp(-max(.5*(cameraPosition.y+vP.y),-900.)/1500.),f=1.-exp(-d/air*hd);vec3 hc=brink(V);if(vA.w>.01){f*=mix(1.,.50,smoothstep(.45,.55,vA.w));}c=mix(c,hc,f);gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` });
  const shade = (l, x, y, z) => { let m = 1, t = R.lv[l].c * 1.2; for (let i = 0; i < 26; i++) { const X = x + SUN.x * t, Z = z + SUN.z * t, Y = y + SUN.y * t, q = R.lv[l], h = R.in(q, X, Z) ? R.lin(q, X, Z) : R.wide(X, Z, l + 1); m = Math.min(m, (Y - h) / t * 14 + .5); if (m <= 0) return 0; t += Math.max(q.c, t * .20); if (Y > 4200) break; } return clamp(m, 0, 1); };
  for (let l = 1; l < 4; l++) {
    const q = R.lv[l], n = q.nx, m = q.nz, st = low && l > 1 ? 2 : 1, H = q.H, pos = new Float32Array(n * m * 3), nor = new Int8Array(n * m * 4), at4 = new Uint8Array(n * m * 4), hole = l === 1 ? box : [R.lv[l - 1].x, R.lv[l - 1].z, R.lv[l - 1].x + (R.lv[l - 1].nx - 1) * R.lv[l - 1].c, R.lv[l - 1].z + (R.lv[l - 1].nz - 1) * R.lv[l - 1].c], seen = (x, z, w = 2.2) => x > hole[0] + q.c * w && x < hole[2] - q.c * w && z > hole[1] + q.c * w && z < hole[3] - q.c * w;
    for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { if (i === 0 && j % 3 === 2) yield; const k = j * n + i, x = q.x + i * q.c, z = q.z + j * q.c, y = H[k]; pos[k * 3] = x; pos[k * 3 + 1] = y; pos[k * 3 + 2] = z; const a = H[j * n + Math.max(0, i - 1)], b = H[j * n + Math.min(n - 1, i + 1)], c = H[Math.max(0, j - 1) * n + i], d = H[Math.min(m - 1, j + 1) * n + i], gx = (a - b) / (2 * q.c), gz = (c - d) / (2 * q.c), L = 1 / Math.hypot(gx, 1, gz); nor[k * 4] = gx * L * 127; nor[k * 4 + 1] = L * 127; nor[k * 4 + 2] = gz * L * 127; if (seen(x, z, 6)) continue;
      const r = l === 3 ? 2 : 3, e = (H[j * n + Math.max(0, i - r)] + H[j * n + Math.min(n - 1, i + r)] + H[Math.max(0, j - r) * n + i] + H[Math.min(m - 1, j + r) * n + i]) / 4, cav = clamp((y - e) / (q.c * r) * 1.7, -1, 1), alt = R.alt(x, y, z), sea = T.sea && alt < 1.2 ? 1 : 0; at4[k * 4] = 255 * (i % 2 || j % 2 ? 0 : shade(l, x, y, z)); at4[k * 4 + 1] = 127 + 127 * cav; at4[k * 4 + 2] = 255 * (sea ? 0 : T.wood(x, z, alt, Math.hypot(gx, gz))); at4[k * 4 + 3] = 255 * sea; }
    // 그림자는 한 칸 건너 재고 사이를 잇는다
    const g4 = (i, j) => at4[(Math.min(j, m - 1 - (m - 1) % 2) * n + Math.min(i, n - 1 - (n - 1) % 2)) * 4]; for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) if (i % 2 || j % 2) { const a = i - i % 2, b = j - j % 2; at4[(j * n + i) * 4] = i % 2 && j % 2 ? (g4(a, b) + g4(a + 2, b) + g4(a, b + 2) + g4(a + 2, b + 2)) / 4 : i % 2 ? (g4(a, j) + g4(a + 2, j)) / 2 : (g4(i, b) + g4(i, b + 2)) / 2; }
    const P = new THREE.BufferAttribute(pos, 3), N = new THREE.BufferAttribute(nor, 4, true), A = new THREE.BufferAttribute(at4, 4, true), K = 5; N.itemSize = 4;
    yield; for (let cj = 0; cj < K; cj++) for (let ci = 0; ci < K; ci++) { yield; const ix = [], sp = c => Math.floor(c / st) * st, i0 = sp((n - 1) * ci / K), i1 = sp((n - 1) * (ci + 1) / K), j0 = sp((m - 1) * cj / K), j1 = sp((m - 1) * (cj + 1) / K); let lo = 1e9, hi = -1e9; for (let j = j0; j < j1; j += st) for (let i = i0; i < i1; i += st) { const x = q.x + i * q.c, z = q.z + j * q.c, w = st * q.c; if (seen(x, z) && seen(x + w, z + w) && seen(x + w, z) && seen(x, z + w)) continue; const a = j * n + i, b = a + st, c = a + st * n, d = c + st; ix.push(a, c, b, b, c, d); lo = Math.min(lo, H[a]); hi = Math.max(hi, H[a]); } if (!ix.length) continue; const g = new THREE.BufferGeometry(); g.setAttribute('position', P); g.setAttribute('normal', N); g.setAttribute('a', A); g.setIndex(n * m > 65535 ? new THREE.Uint32BufferAttribute(ix, 1) : new THREE.Uint16BufferAttribute(ix, 1)); const w = (i1 - i0) * q.c / 2, h = (j1 - j0) * q.c / 2; g.boundingSphere = new THREE.Sphere(V(q.x + i0 * q.c + w, (lo + hi) / 2, q.z + j0 * q.c + h), Math.hypot(w, h, (hi - lo) / 2) + q.c); const o = new THREE.Mesh(g, M); o.renderOrder = l; scene.add(o); }
  }
  const env = ren => { const s = new THREE.Scene(), m = new THREE.Mesh(new THREE.SphereGeometry(50, 48, 24), skyM), p = LOOK.pmrem ??= new THREE.PMREMGenerator(ren); s.add(m); const t = p.fromScene(s, 0, .1, 100); m.geometry.dispose(); return t; };
  return { scene, eye, env, M, skyM, turn, lights(T, env, fog) { const l = new THREE.DirectionalLight(...T.light); l.position.copy(SUN).multiplyScalar(100); scene.add(l, l.target); scene.environment = env; scene.fog = fog; }, look(cam) { eye.position.copy(cam.position); eye.quaternion.copy(cam.quaternion); if (eye.fov !== cam.fov || eye.aspect !== cam.aspect) { eye.fov = cam.fov; eye.aspect = cam.aspect; eye.updateProjectionMatrix(); } dome.position.copy(cam.position); }, free() { scene.traverse(o => { o.geometry?.dispose(); if (o.isInstancedMesh) o.dispose(); if (o.material && o.material !== M) for (const m of [].concat(o.material)) m.dispose(); }); M.dispose(); skyM.dispose(); } };
}
// ---------- 가까운 땅과 길가 눈 둑의 살결. kind: land 산비탈(바위와 숲 바닥까지), bank 제설차가 밀어 낸 눈
function earthy(m, kind, T) {
  const low = matchMedia('(pointer: coarse)').matches; m.defines = { ...m.defines, [kind === 'land' ? 'LAND' : 'BANK']: 1, ...(low ? {} : { FINE: 1 }) };
  // 길가 눈 둑의 바깥쪽은 산비탈과 같은 살결로 녹아든다. own: 산비탈 살결의 몫, lit: 숲 바닥에 드러난 낙엽
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { snowA: { value: LOOK.snowA }, snowB: { value: LOOK.snowB }, snowC: { value: LOOK.snowC }, rockN: { value: LOOK.rock }, rockC: { value: LOOK.rockC }, bare: { value: V(...T.bare) }, stone: { value: V(...T.stone) } });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW,vG;\n#ifdef LAND\nattribute float ex;varying float vE;\n#else\nattribute vec2 own;varying vec2 vO;\n#endif').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=position;vG=normal;\n#ifdef LAND\nvE=ex;\n#else\nvO=own;\n#endif');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vW,vG;uniform sampler2D snowA,snowB,snowC,rockN,rockC;uniform vec3 bare,stone;
      vec4 rove(vec2 p,float k){float i=floor(k);return mix(texture2D(rockN,p+sin(vec2(3.17,7.31)*(i+1.))),texture2D(rockN,p+sin(vec2(3.17,7.31)*(i+2.))),smoothstep(.22,.78,k-i));}
      #ifdef LAND
      varying float vE;
      #else
      varying vec2 vO;
      #endif`).replace('#include <map_fragment>', `#include <map_fragment>
      vec3 eG=vec3(0.);{vec3 N=normalize(vG);float d=length(vViewPosition),md=smoothstep(520.,90.,d),big=texture2D(rockN,vW.xz/290.).a;
      #ifdef LAND
        float mine=1.,lit=vE;
      #else
        float mine=vO.x,lit=vO.y;
      #endif
      vec3 col=vec3(1.),w=pow(abs(N),vec3(3.));w/=w.x+w.y+w.z;
      if(mine>.004){
        vec4 b=texture2D(snowB,vW.xz/8.7),c=texture2D(snowA,vW.zx/27.+.4);vec2 g=(b.xy-.5)*1.3*smoothstep(170.,30.,d)+(c.xy-.5)*1.0*md;float gl=1.;
        #ifdef FINE
          float nr=smoothstep(80.,14.,d);vec4 a=texture2D(snowA,vW.xz/3.1);g+=(a.xy-.5)*1.25*nr;gl=.95+.10*a.z*nr;
        #endif
        col=vec3(.885,.915,.96)*(.93+.10*big)*gl;float lt=smoothstep(.50,.80,texture2D(snowB,vW.zx/5.3).a*.6+c.a*.4)*lit;col=mix(col,vec3(.27,.225,.18),lt*.42);col*=1.-.14*lit;eG=vec3(g.x,0.,g.y);
        float st=1.-N.y;if(st>.10){vec2 q=vW.xz+vW.y*vec2(.35,.5);vec3 nb=vec3(texture2DLodEXT(rockN,q/140.,4.).a,texture2DLodEXT(rockN,q.yx/140.+.31,4.).a,texture2DLodEXT(rockN,q/140.+vec2(.57,.23),4.).a),wp=(nb-.5)*vec3(13.,8.,13.);float kb=(nb.x+nb.y)*7.;vec3 o1=vW+wp,o2=vec3(vW.x*.80-vW.z*.60,vW.y,vW.x*.60+vW.z*.80)+wp.zxy*.5;vec4 X=texture2D(rockN,o1.zy/29.),Y=texture2D(rockN,o1.xz/33.),Z=texture2D(rockN,o1.xy/29.),x2=rove(o2.zy/5.1,kb),y2=rove(o2.xz/6.3,kb),z2=rove(o2.xy/5.1,kb);
          vec3 r1=vec3(0.,X.y-.5,X.x-.5)*w.x+vec3(Y.x-.5,0.,Y.y-.5)*w.y+vec3(Z.x-.5,Z.y-.5,0.)*w.z,r2=vec3(0.,x2.y-.5,x2.x-.5)*w.x+vec3(y2.x-.5,0.,y2.y-.5)*w.y+vec3(z2.x-.5,z2.y-.5,0.)*w.z;float h=X.z*w.x+Y.z*w.y+Z.z*w.z,h2=x2.z*w.x+y2.z*w.y+z2.z*w.z,e=st+(h-.5)*.30+(h2-.5)*.22*md+(big-.5)*.30+wp.y*.034,rk=smoothstep(bare.x,bare.y,e)*(1.-.78*smoothstep(.56,.74,h*.74+h2*.34+(N.y-.52)*.72+(nb.y-.5)*.62));
          vec3 sc=texture2D(rockC,(vW.xz+vW.y*vec2(.6,.4))/4.7).rgb;col=mix(col,mix(vec3(dot(sc,vec3(.333))),sc,.22)*stone*(.45+1.3*h2),rk);eG=mix(eG,r1*2.6+r2*1.9*smoothstep(260.,40.,d),rk);}
      }
      #ifdef LAND
        diffuseColor.rgb*=col;
      #else
        if(mine<.996){float nr=smoothstep(70.,10.,d);vec4 X=texture2D(snowB,vW.zy/4.3),Y=texture2D(snowB,vW.xz/4.3),Z=texture2D(snowB,vW.xy/4.3);vec3 eB=(vec3(0.,X.y-.5,X.x-.5)*w.x+vec3(Y.x-.5,0.,Y.y-.5)*w.y+vec3(Z.x-.5,Z.y-.5,0.)*w.z)*1.7*smoothstep(140.,20.,d),cB=diffuseColor.rgb*vec3(.90,.93,.97)*(.95+.08*big);
        #ifdef FINE
          vec4 x2=texture2D(snowC,vW.zy/1.25),y2=texture2D(snowC,vW.xz/1.25),z2=texture2D(snowC,vW.xy/1.25);eB+=(vec3(0.,x2.y-.5,x2.x-.5)*w.x+vec3(y2.x-.5,0.,y2.y-.5)*w.y+vec3(z2.x-.5,z2.y-.5,0.)*w.z)*1.5*nr;cB*=.92+.14*(x2.z*w.x+y2.z*w.y+z2.z*w.z)*nr;
        #endif
        eG=mix(eB,eG,mine);col=mix(cB,col/vec3(.96,.97,1.),mine);}else col/=vec3(.96,.97,1.);
        diffuseColor.rgb=col;
      #endif
      }`).replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal=normalize(normal+mat3(viewMatrix)*eG);');
  };
  m.customProgramCacheKey = () => 'earth' + kind + low; return m;
}
