// 길가의 시민들. 모양과 응원 동작은 people.js(사용자의 Meshy 모델)에서 온다.
// 동작은 시작할 때 '사람 × 동작 × 장면'을 한 장의 표(그림)로 풀어 두고, 뼈대를 따라 움직이는 일은 그래픽 카드가 한다
const CREW = {}; const CREW_KEEP = () => Object.values(CREW).filter(x => x?.isTexture || x?.isBufferGeometry);
// 겉옷 색을 바꿔도 되는 사람: [옷의 아래 끝, 위 끝(키에 대한 비율), 원래 옷의 밝기]. 같은 사람이 여럿 서 있어도 달라 보이게 한다
const COAT = { 0: [.27, .845, .70], 1: [.52, .83, .62], 2: [.51, .845, .022], 3: [.38, .84, .105], 5: [.52, .845, .010], 11: [.50, .82, .012], 12: [.50, .83, .34] }, TINTS = ['#f2efe9', '#7d1f2b', '#1f4a3a', '#c98a2b', '#23406f', '#5d6a73', '#b8553d', '#2b6f78', '#a98f6d', '#5a3350', '#d9c9b4', '#8fa9bf'];
async function loadCrew() {
  const D = PEOPLE, nb = D.bones.length, K = D.K, B = n => D.bones.indexOf(n), CH = { Spine: 'Hips', Spine1: 'Spine', Spine2: 'Spine1', Neck: 'Spine2', Head: 'Neck' }; for (const s of ['Left', 'Right']) Object.assign(CH, { [s + 'Shoulder']: 'Spine2', [s + 'Arm']: s + 'Shoulder', [s + 'ForeArm']: s + 'Arm', [s + 'Hand']: s + 'ForeArm', [s + 'UpLeg']: 'Hips', [s + 'Leg']: s + 'UpLeg', [s + 'Foot']: s + 'Leg' });
  const NEXT = {}; for (const s of ['Left', 'Right']) Object.assign(NEXT, { [s + 'Arm']: s + 'ForeArm', [s + 'ForeArm']: s + 'Hand', [s + 'UpLeg']: s + 'Leg', [s + 'Leg']: s + 'Foot' }); const order = ['Hips', ...Object.keys(CH)], rows = D.clips.length * (K + 1), wide = D.cast.length * nb * 3, H = new Uint16Array(wide * rows * 4), half = THREE.DataUtils.toHalfFloat, vec = a => V(...a), clips = D.clips.map(c => ({ ...c, q: bytesOf(c.q, Int16Array), p: bytesOf(c.p, Int16Array) }));
  D.cast.forEach((c, ci) => {
    const R = c.rest.map(vec), stiff = ci === 1; clips.forEach((m, mi) => {
      const S = D.rest[m.src].map(vec), fit = {}; for (const b in NEXT) { const i = B(b), j = B(NEXT[b]); fit[b] = new THREE.Quaternion().setFromUnitVectors(sub(R[j], R[i]).normalize(), sub(S[j], S[i]).normalize()); } for (const s of ['Left', 'Right']) fit[s + 'Hand'] = fit[s + 'ForeArm'];
      for (let k = 0; k <= K; k++) {
        const f = k % K, o = f * nb * 4, dq = n => { const i = o + B(n) * 4; return new THREE.Quaternion(m.q[i], m.q[i + 1], m.q[i + 2], m.q[i + 3]).normalize(); }, q = {}, p = {}; for (const n of order) { q[n] = stiff && /Shoulder|Arm|Hand|Neck/.test(n) ? q.Spine2 : dq(n); if (fit[n] && !(stiff && /Arm|Hand/.test(n))) q[n].multiply(fit[n]); p[n] = n === 'Hips' ? V(m.p[f * 3], m.p[f * 3 + 1], m.p[f * 3 + 2]).multiplyScalar(R[0].y / 8192) : sub(R[B(n)], R[B(CH[n])]).applyQuaternion(q[CH[n]]).add(p[CH[n]]); }
        let low = 9; for (const s of ['LeftFoot', 'RightFoot']) low = Math.min(low, V(0, -R[B(s)].y, 0).applyQuaternion(q[s]).add(p[s]).y); // 낮은 쪽 발이 늘 눈을 딛는다
        for (const n of D.bones) { const M = new THREE.Matrix4().makeRotationFromQuaternion(q[n]).elements, r = R[B(n)], t = sub(V(p[n].x, p[n].y - low, p[n].z), r.clone().applyQuaternion(q[n])), at = ((mi * (K + 1) + k) * wide + (ci * nb + B(n)) * 3) * 4; [[M[0], M[4], M[8], t.x], [M[1], M[5], M[9], t.y], [M[2], M[6], M[10], t.z]].forEach((a, j) => a.forEach((x, e) => H[at + j * 4 + e] = half(x))); }
      }
    });
  });
  const T = CREW.move = new THREE.DataTexture(H, wide, rows, THREE.RGBAFormat, THREE.HalfFloatType); T.minFilter = T.magFilter = THREE.LinearFilter; T.needsUpdate = true; CREW.size = [wide, rows]; CREW.secs = D.clips.map(c => c.sec);
  const im = new Image(); await new Promise((ok, no) => { im.onload = ok; im.onerror = no; im.src = 'data:image/webp;base64,' + D.atlas; }); CREW.pic = im; const c = CREW.cv = document.createElement('canvas'); c.width = matchMedia('(pointer: coarse)').matches ? 1024 : 2048; c.height = c.width * 1.25; const x = CREW.x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(im, 0, 0, c.width, c.height); const t = CREW.map = new THREE.CanvasTexture(c); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  CREW.body = D.cast.map((c, i) => {
    const q = bytesOf(c.pos, Int16Array), u = bytesOf(c.uv, Uint16Array), e = i === 1 ? 4 : 0, n = c.m + e, P = new Float32Array(n * 3), N = new Float32Array(n * 3), U = new Float32Array(n * 2), W = new Float32Array(n * 4), nr = bytesOf(c.nor, Int8Array), bn = bytesOf(c.bn, Uint8Array); for (let j = 0; j < c.m; j++) { for (let a = 0; a < 3; a++) { P[j * 3 + a] = q[j * 3 + a] / 32767 * 2.2; N[j * 3 + a] = nr[j * 4 + a] / 127; } U[j * 2] = u[j * 2] / 65535; U[j * 2 + 1] = u[j * 2 + 1] / 65535; W.set([bn[j * 4], bn[j * 4 + 1], bn[j * 4 + 2] / 255, 0], j * 4); }
    const ix = [bytesOf(c.ix, Uint16Array), bytesOf(c.ixf, Uint16Array)].map(a => [...a]); if (e) { D.board.forEach((b, j) => { P.set(b, (c.m + j) * 3); N.set([0, 0, 1], (c.m + j) * 3); U.set([[0, 1], [1, 1], [1, 0], [0, 0]][j], (c.m + j) * 2); W.set([B('Spine2'), B('Spine2'), 0, 1], (c.m + j) * 4); }); for (const l of ix) l.push(c.m, c.m + 1, c.m + 2, c.m, c.m + 2, c.m + 3); }
    return { at: { position: new THREE.BufferAttribute(P, 3), normal: new THREE.BufferAttribute(N, 3), uv: new THREE.BufferAttribute(U, 2), aBn: new THREE.BufferAttribute(W, 4) }, ix: ix.map(l => new THREE.BufferAttribute(new Uint16Array(l), 1)), tall: Math.max(...P.filter((_, j) => j % 3 === 1)) };
  });
}
// 응원 판의 글씨 여섯 가지 (그림의 마지막 칸, 두 칸씩 세 줄)
function paintSigns(words) {
  if (CREW.told) return; CREW.told = true; const x = CREW.x, S = CREW.cv.width / 4, X = S * 3, Y = S * 3, w = S / 2, h = S / 4; words.forEach((t, i) => { const a = X + (i % 2) * w, b = Y + (i / 2 | 0) * h, dark = i % 3 === 1; x.fillStyle = dark ? '#132a4d' : i % 3 === 2 ? '#a3202e' : '#fbfaf6'; x.fillRect(a, b, w, h); x.fillStyle = i % 3 ? '#fbfaf6' : '#132a4d'; x.textAlign = 'center'; x.textBaseline = 'middle'; const L = t.split('\n'); x.save(); x.translate(a + w / 2, b + h * .53); x.scale(1, .75); const h2 = h / .75; let z = h2 * (L.length > 1 ? .40 : .46); do { x.font = `600 ${z}px Jost,"Avenir Next","Century Gothic",sans-serif`; z *= .95; } while (Math.max(...L.map(l => x.measureText(l).width)) > w * .88); L.forEach((l, j) => x.fillText(l, 0, (j - (L.length - 1) / 2) * z * 1.02)); x.restore(); }); CREW.map.needsUpdate = true;
}
const CREW_VS = () => { const [w, h] = CREW.size, f = n => n.toFixed(1); return `
    attribute vec4 aBn,iSelf,iMore,iTint;uniform highp sampler2D tMove;uniform float uT,uS;varying vec4 vTint;varying vec3 vRest;varying float vCast;
    const float SEC[${CREW.secs.length}]=float[](${CREW.secs.map(s => s.toFixed(3)).join()});
    vec4 cell(float x,float y){return textureLod(tMove,vec2((x+.5)/${f(w)},(y+.5)/${f(h)}),0.);}
    void crew(inout vec3 P,inout vec3 N){float d=uS-iSelf.x,hype=smoothstep(66.+20.*iSelf.y,20.,-d)*smoothstep(44.,12.,d),b0=(iMore.x*${f(PEOPLE.bones.length)}+aBn.x)*3.,b1=(iMore.x*${f(PEOPLE.bones.length)}+aBn.y)*3.;
      int k=int(iMore.y);float yi=fract(uT/SEC[0]*(.8+.4*iSelf.z)+iSelf.y*7.3)*${f(PEOPLE.K)},ya=iMore.y*${f(PEOPLE.K + 1)}+fract(uT/SEC[k]*(.9+.22*iSelf.z)+iSelf.y*3.7)*${f(PEOPLE.K)};vec4 r[3];
      for(int j=0;j<3;j++){float q=float(j);vec4 a=mix(cell(b0+q,yi),cell(b0+q,ya),hype),b=mix(cell(b1+q,yi),cell(b1+q,ya),hype);r[j]=mix(a,b,aBn.z);}
      vec4 p=vec4(P,1.);P=vec3(dot(r[0],p),dot(r[1],p),dot(r[2],p));N=normalize(vec3(dot(r[0].xyz,N),dot(r[1].xyz,N),dot(r[2].xyz,N)));
      float t=clamp(d*.07,-1.,1.)*.95*sign(iSelf.w)*smoothstep(70.,30.,abs(d)),c=cos(t),s=sin(t);P.xz=vec2(P.x*c-P.z*s,P.x*s+P.z*c);N.xz=vec2(N.x*c-N.z*s,N.x*s+N.z*c);}`; };
// groups: [{ s0, s1, side, rows, u, gap }]. ground(s, u) = 그 자리 눈의 높이. words: 응원 판의 글씨
function makeCrowd(scene, groups, ground, rand, thin = 1, own = 3) {
  paintSigns(['GO GO GO', 'FASTER!', "LET'S GO", 'HOP HOP!', 'YOU CAN\nDO IT', 'KEEP\nGOING', 'GO KOREA', 'GO JAPAN']); const uP = { value: own }, uT = { value: 0 }, uS = { value: -999 }, tMove = { value: CREW.move }, m = new THREE.MeshStandardMaterial({ map: CREW.map, roughness: .86, envMapIntensity: .85, side: THREE.DoubleSide }), all = [], spots = [];
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uT, uS, uP, tMove, seen: SEEN }); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uP;' + CREW_VS()).replace('#include <beginnormal_vertex>', 'vRest=position;vTint=vec4(iTint.rgb,aBn.w>.5?0.:iTint.a);vCast=iMore.w;vec3 cP=position,cN=normal;crew(cP,cN);vec3 objectNormal=cN;').replace('#include <begin_vertex>', 'vec3 transformed=cP;').replace('#include <uv_vertex>', '#include <uv_vertex>\nif(aBn.w>.5){float pick=floor(fract(iSelf.y*37.)*6.);if(pick==3.)pick=uP;vMapUv=vec2(.75,.6)+vec2(.25,.2)*(vec2(mod(pick,2.),floor(pick/2.))+clamp(uv,.012,.988))/vec2(2.,4.);}');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float seen;varying vec4 vTint;varying vec3 vRest;varying float vCast;').replace('#include <dithering_fragment>', '#include <dithering_fragment>\ngl_FragColor.a=mix(.52,1.,seen);').replace('#include <map_fragment>', '#include <map_fragment>\nif(vTint.a>.001){vec3 k=diffuseColor.rgb;float l=dot(k,vec3(.2126,.7152,.0722)),lo=floor(vCast)*.001,hi=fract(vCast);if(vRest.y>lo&&vRest.y<hi*2.&&k.r<k.g*1.35+.004)diffuseColor.rgb=vTint.rgb*clamp(l/vTint.a,.30,1.9);}');
  }; m.customProgramCacheKey = () => 'crew';
  const deep = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); deep.onBeforeCompile = s => { Object.assign(s.uniforms, { uT, uS, tMove }); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>' + CREW_VS()).replace('#include <begin_vertex>', 'vec3 transformed=position,cN=vec3(0.,1.,0.);crew(transformed,cN);'); }; deep.customProgramCacheKey = () => 'crewdeep';
  // 누가 어디에 설까: 바로 옆에 같은 사람이 서지 않게 고른다
  const last = [], n = CREW.body.length, tint = new THREE.Color(), order = [0, 1, 2, 3, 4, 5, 0, 1, 2, 3, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14], M = new THREE.Matrix4(), Q = new THREE.Quaternion();
  for (const q of groups) {
    let count = 0; for (let s = q.s0; s <= q.s1; s += q.gap || .95) for (let r = 0; r < (q.rows || 2); r++) {
      if (rand() > .80 * thin) continue; let c; do c = order[rand() * order.length | 0]; while (last.includes(c)); last.push(c); if (last.length > 6) last.shift(); const S = s + (rand() - .5) * .5 + r * .4, u = q.side * (q.u + r * .85 + (rand() - .5) * .28), p = place(S, u), y = ground(S, u), k = .965 + rand() * .07, w = COAT[c], self = [S, rand(), rand(), q.side], old = c === 7; Q.setFromAxisAngle(UP, -p.h - q.side * Math.PI / 2 + (rand() - .5) * .45); M.compose(V(p.x, y - .05, p.z), Q, V(k, k, k));
      const a = rand(), clip = c === 1 ? 3 : old ? (a < .6 ? 1 : 5) : a < .26 ? 1 : a < .52 ? 2 : a < .76 ? 3 : a < .88 ? 4 : 5, dye = w && rand() < .62, H = CREW.body[c].tall; tint.set(TINTS[rand() * TINTS.length | 0]);
      all.push({ c, s: S, x: p.x, y: y + 1, z: p.z, m: M.elements.slice(), self, more: [c, clip, 0, w ? Math.floor(w[0] * H * 1000) + w[1] * H / 2 : 0], tint: dye ? [tint.r, tint.g, tint.b, w[2]] : [1, 1, 1, 0] }); count++;
    }
    if (count) spots.push({ s: (q.s0 + q.s1) / 2, half: (q.s1 - q.s0) / 2, n: count, side: q.side });
  }
  all.sort((a, b) => a.s - b.s); const cap = new Array(n).fill(0); for (const p of all) cap[p.c]++;
  const mesh = CREW.body.map((b, i) => [0, 1].map(far => { const N = Math.max(1, cap[i]), g = new THREE.BufferGeometry(); for (const k in b.at) g.setAttribute(k, b.at[k]); g.setIndex(b.ix[far]); for (const k of ['iSelf', 'iMore', 'iTint']) { const a = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); } const t = new THREE.InstancedMesh(g, m, N); t.instanceMatrix.setUsage(THREE.DynamicDrawUsage); t.count = 0; t.frustumCulled = false; t.castShadow = !far && thin === 1; t.receiveShadow = true; t.customDepthMaterial = deep; scene.add(t); return t; }));
  const reach = thin === 1 ? 27 : 17, F = V(), num = mesh.map(() => [0, 0]);
  return {
    spots, all, step(t, s, cam) {
      uT.value = t; uS.value = s; cam.getWorldDirection(F); const c = cam.position; for (const q of num) q[0] = q[1] = 0;
      for (const p of all) { if (p.s < s - 60 || p.s > s + 185) continue; const dx = p.x - c.x, dy = p.y - c.y, dz = p.z - c.z, fw = dx * F.x + dy * F.y + dz * F.z; if (fw < -5) continue; const d = Math.hypot(dx, dz); if (fw < d * .25 && d > 14) continue; const f = d > reach ? 1 : 0, k = mesh[p.c][f], i = num[p.c][f]++; k.instanceMatrix.array.set(p.m, i * 16); const g = k.geometry.attributes; g.iSelf.array.set(p.self, i * 4); g.iMore.array.set(p.more, i * 4); g.iTint.array.set(p.tint, i * 4); }
      mesh.forEach((l, i) => l.forEach((k, f) => { const c = num[i][f]; k.count = c; k.visible = c > 0; if (c) { k.instanceMatrix.needsUpdate = true; const g = k.geometry.attributes; g.iSelf.needsUpdate = g.iMore.needsUpdate = g.iTint.needsUpdate = true; } }));
    },
    // near(s): 이 자리에서 들리는 환호의 크기와 쏠린 쪽
    near(s) { let a = 0, b = 0; for (const p of spots) { const d = Math.max(0, Math.abs(s - p.s) - p.half), v = p.n / (1 + (d / 11) ** 2); a += v; b += v * p.side; } return [Math.min(1, a / 70), a ? b / a : 0]; }
  };
}
