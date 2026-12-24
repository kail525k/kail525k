// 맞은편에서 올라오는 차를 그린다. 움직임은 road.js 의 climb 이 정하고, 여기서는 그 값대로 바퀴를 굴리고 차체를 흔들고 눈을 뿌린다
// 바퀴 넷은 차체와 한 모델이라, 점마다 어느 축에 달렸는지(wh: 1 앞, 2 뒤) 적어 두고 그릴 때 돌린다. 차체와 바퀴를 잇던 작은 면은 뺀다
const rollGeo = () => PROP.roll ??= (() => { const a = PROP.car, p = a.attributes.position, w = new Float32Array(p.count), I = a.index.array, ix = []; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = Math.abs(p.getZ(i)); if (z > .235 && z < .372) [-.584, .538].forEach((c, k) => { if (Math.hypot(x - c, y + .168) < .1345) w[i] = k + 1; }); } for (let i = 0; i < I.length; i += 3) if (w[I[i]] === w[I[i + 1]] && w[I[i]] === w[I[i + 2]]) ix.push(I[i], I[i + 1], I[i + 2]); const g = new THREE.BufferGeometry(); for (const k of ['position', 'normal', 'uv']) g.setAttribute(k, a.attributes[k]); g.setAttribute('wh', new THREE.BufferAttribute(w, 1)); g.setIndex(ix); return g; })();
// 칠, 전조등, 와이퍼가 닦아 낸 앞유리, 빠르게 돌아 살이 보이지 않는 바퀴
const rollMat = (color, U) => { const m = new THREE.MeshStandardMaterial({ map: PROP.carC, normalMap: PROP.carN, roughnessMap: PROP.carR, metalnessMap: PROP.carR, metalness: .6, roughness: 1, envMapIntensity: 1 }); Object.assign(U, { paint: { value: new THREE.Color(color) }, roll: { value: V() }, lean: { value: V() }, lite: { value: new THREE.Vector4(1, 0, 0, 0) } });
  m.onBeforeCompile = s => { Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      attribute float wh;varying vec3 vRest;varying float vWh;uniform vec3 roll,lean;
      vec3 axle(vec3 v,float z){float a=wh<1.5?roll.x:roll.y,c=cos(a),s=sin(a);v.xy=vec2(v.x*c-v.y*s,v.x*s+v.y*c);if(wh<1.5){v.z-=z;c=cos(roll.z);s=sin(roll.z);v.xz=vec2(v.x*c+v.z*s,v.z*c-v.x*s);v.z+=z;}return v;}`)
      .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nif(wh>.5)objectNormal=axle(objectNormal,0.);')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
      vRest=position;vWh=wh;if(wh>.5){vec3 c=vec3(wh<1.5?-.584:.538,-.168,0.);transformed=axle(position-c,sign(position.z)*.306)+c;}else transformed.y+=lean.x*position.x+lean.y*position.z+lean.z;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vRest;varying float vWh;uniform vec3 paint;uniform vec4 lite;float coat,lamp,glass,fast;')
      .replace('#include <map_fragment>', `#include <map_fragment>
      {vec3 k=diffuseColor.rgb;coat=smoothstep(1.7,2.6,k.r/(max(k.g,k.b)+.003))*(1.-smoothstep(.2,.35,k.r));lamp=step(.6,vRest.x)*smoothstep(.3,.5,k.r)*smoothstep(3.,6.,k.r/(max(k.g,k.b)+.01));k=mix(k,paint*clamp(k.r/.102,0.,1.6),coat);
      vec2 q=vec2(vRest.x+.505,vRest.y-.09);float up=(q.x*.345+q.y*.157)/.379,off=abs(q.y*.345-q.x*.157)/.379;glass=(1.-smoothstep(.238,.252,distance(vec2(up,abs(vRest.z)),vec2(-.004,.126))))*step(0.,up)*step(off,.03)*step(vRest.x,-.1)*(1.-smoothstep(.25,.5,k.g));k=mix(k,vec3(.010,.013,.016),glass);
      float r=distance(vRest.xy,vec2(vWh<1.5?-.584:.538,-.168));fast=step(1.5,vWh)*step(.33,abs(vRest.z))*lite.w;float b=mix(.31,.41,smoothstep(.021,.028,r));b=mix(b,.255,smoothstep(.030,.037,r));b=mix(b,.47,smoothstep(.054,.067,r));b=mix(b,.008,smoothstep(.087,.093,r));k=mix(k,b*vec3(1.,1.03,1.08),fast*step(r,.112));diffuseColor.rgb=k;}`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(mix(roughnessFactor,.3,coat),.07,glass);')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor*=1.-glass;')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal=normalize(mix(normal,nonPerturbedNormal,glass));')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      vec3 h=vec3(abs(vRest.z),vRest.y,vRest.x);float a1=distance(h,vec3(.285,-.019,-.82)),a2=distance(h,vec3(.245,-.034,-.86)),a3=distance(h,vec3(.270,-.142,-.863)),a4=distance(h,vec3(.332,.004,-.735));
      totalEmissiveRadiance+=vec3(1.,.94,.84)*lite.x*(9.*exp(-a1*a1/.00042)+6.*exp(-a2*a2/.00022)+.9*exp(-a1*a1/.0040)+1.4*exp(-a3*a3/.0011))+vec3(1.,.30,.02)*lite.y*(3.4*exp(-a4*a4/.0007)+4.2*lamp)+vec3(1.,.03,.015)*lite.z*lamp*3.;`); }; m.customProgramCacheKey = () => 'roll'; return m; };
let flareT; const flare = () => flareT ??= (() => { const c = document.createElement('canvas'), x = c.getContext('2d'), n = c.width = c.height = 64, r = x.createRadialGradient(32, 32, 0, 32, 32, 32); for (const [a, k] of [[0, 1], [.10, .75], [.22, .28], [.45, .09], [.75, .02], [1, 0]]) r.addColorStop(a, `rgba(255,255,255,${k})`); x.fillStyle = r; x.fillRect(0, 0, n, n); return new THREE.CanvasTexture(c); })();
// 차 밑의 짙은 그늘
let darkT; const darkUnder = () => { const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = 64; c.height = 128; x.shadowColor = 'rgba(12,24,44,.95)'; x.shadowBlur = 15; x.shadowOffsetX = 200; x.fillRect(-184, 15, 32, 98); return new THREE.CanvasTexture(c); };
class Traffic {
  constructor(out) {
    const C = [0x1d3f6e, 0xb3560e, 0x7a1420, 0x16191e, 0x17503c], k = 2.365; this.box = new THREE.Group(); out.add(this.box); this.shadeM = new THREE.MeshBasicMaterial({ map: darkT ??= darkUnder(), transparent: true, depthWrite: false }); this.shadeG = new THREE.PlaneGeometry(2.9, 5.5);
    this.list = CLIMB.map((q, i) => { const U = {}, g = new THREE.Group(), o = new THREE.Mesh(rollGeo(), rollMat(C[(i + COURSE.charCodeAt(0)) % 5], U)); o.scale.setScalar(k); o.position.y = .299 * k - .03; o.rotation.y = Math.PI / 2; o.castShadow = o.receiveShadow = true; g.add(o); const L = [-1, 1].map(j => { const p = new THREE.Sprite(new THREE.SpriteMaterial({ map: flare(), color: 0xfff1dc, transparent: true, depthWrite: false, fog: false, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor })); p.material.color.multiplyScalar(1.8); p.position.set(j * .285 * k, .63, 2.32); g.add(p); return p; }); const u = new THREE.Mesh(this.shadeG, this.shadeM); u.rotation.x = -Math.PI / 2; u.position.y = .032; g.add(u); this.box.add(g); return { q, i, g, o, U, L, f: 0, r: 0, l: 0, lv: 0, p: 0, pv: 0, hit: 0 }; });
  }
  free() { this.box.removeFromParent(); this.shadeM.dispose(); this.shadeG.dispose(); for (const c of this.list) { c.o.material.dispose(); c.L.forEach(p => p.material.dispose()); } }
  // 한 장면만큼. me: 내 선수, loud: 소리를 낼 때인지
  step(t, dt, me, loud) {
    let near = null, nd = 1e9; const X = V(1, 0, 0), Y = V(0, 1, 0), Q = new THREE.Quaternion(), z = () => Math.random() - .5;
    for (const c of this.list) {
      const { q, g, U } = c, p = place(q.s, q.u), S = Math.sin(q.a), C_ = Math.cos(q.a); g.position.set(p.x, p.y, p.z); const far = g.position.distanceTo(cam.position), ahead = q.s - me.s; if (Math.abs(ahead) < nd) { nd = Math.abs(ahead); near = c; } g.visible = far < 330; if (!g.visible) continue;
      g.quaternion.setFromAxisAngle(Y, -p.h).multiply(Q.setFromAxisAngle(X, -Math.atan(p.g))).multiply(Q.setFromAxisAngle(Y, q.a));
      const go = q.vu * S - q.vc * C_; c.f = (c.f + go / .31 * dt) % 6.2832; c.r = (c.r + q.w / .31 * dt) % 6.2832; U.roll.value.set(c.f, c.r, q.st);
      // 차체: 밟으면 뒤가 주저앉고, 꼬리가 돌면 바깥으로 기울고, 부딪히면 출렁인다. 바퀴가 겉돌 때는 잘게 떤다
      if (q.hit > c.hit + .2) { c.lv += .55 * q.hit; c.pv += .30 * q.hit; } c.hit = q.hit; for (let n = Math.max(1, Math.ceil(dt * 120)), h = dt / n; n > 0; n--) { c.lv += ((-q.va * .030 - c.l) * 88 - c.lv * 5.5) * h; c.l += c.lv * h; c.pv += ((-.016 * q.gas * q.slip + .012 * q.brake - c.p) * 70 - c.pv * 6) * h; c.p += c.pv * h; } const j = calm ? 0 : q.slip * q.gas; U.lean.value.set(c.p + j * .0022 * Math.sin(t * 61), c.l + j * .0030 * Math.sin(t * 74 + 1), j * .0016 * Math.sin(t * 87));
      const blink = q.haz && (t + c.i * .3) % .84 < .44 ? 1 : 0; U.lite.value.set(1, blink, q.brake ? 1 : .22, sst(5, 11, q.w) * .94);
      g.updateMatrixWorld(true); const N = V(0, 0, 1).applyQuaternion(g.quaternion), R = V(1, 0, 0).applyQuaternion(g.quaternion), eye = cam.position.clone().sub(g.position).normalize(), face = sst(.45, .97, N.dot(eye)); for (const s of c.L) { s.material.opacity = .85 * face * sst(5, 16, far); s.scale.setScalar(.55 + .022 * Math.min(far, 110)); s.visible = s.material.opacity > .01; }
      if (!q.go || far > 110 || dt <= 0) continue; const at_ = (l, o, y = .05) => V(g.position.x + N.x * l + R.x * o, g.position.y + N.y * l + R.y * o + y, g.position.z + N.z * l + R.z * o), k = dt * 60, less = far > 60 ? .5 : 1;
      // 뒷바퀴가 얼음을 긁어 눈을 뒤로 뿜는다: 굵은 알갱이와 길게 피어오르는 눈보라
      const s = q.slip * q.gas; if (s > .1) for (const o of [-1, 1]) { for (let j = 2.7 * s * k * less + Math.random() | 0; j > 0; j--) { const b = 2.5 + 7.5 * Math.random(), w = z() * 2.6, v = .7 + 3.4 * Math.random() ** 1.5; (Math.random() < .4 ? spray.clod : spray.add)(at_(-1.55, o * (.72 + z() * .18)), V(-N.x * b + R.x * w, v, -N.z * b + R.z * w)); } for (let j = (touch ? .5 : .85) * s * k + Math.random() | 0; j > 0; j--) { const e = Math.random(), b = 1.2 + 6.0 * e, w = z() * 3.4; spray.fume(at_(-1.75, o * (.72 + z() * .3), .2), V(-N.x * b + R.x * w, 1.2 + 4.4 * Math.random() * (1 - .4 * e), -N.z * b + R.z * w), .5 + .7 * Math.random(), .34 + .28 * s); } }
      // 옆으로 미끄러지는 바퀴는 넷 다 눈을 옆으로 밀어낸다
      for (const l of [1.38, -1.27]) { const side = q.vu * C_ + q.vc * S + q.va * l, n = Math.abs(side); if (n < .9) continue; for (const o of [-1, 1]) { if (Math.random() < .30 * n * k * less) { const v = side * (.7 + .8 * Math.random()); spray.add(at_(l + z() * .3, o * .72), V(R.x * v + z(), .4 + 1.1 * Math.random(), R.z * v + z())); } if (Math.random() < .11 * n * k) { const v = side * (.5 + .5 * Math.random()); spray.fume(at_(l, o * .72, .12), V(R.x * v + z(), .4 + .9 * Math.random(), R.z * v + z()), .45 + .5 * Math.random(), .40); } } }
      // 타이어가 지나간 자국
      for (const [w, l, o] of [[0, 1.38, -.72], [1, 1.38, .72], [2, -1.27, -.72], [3, -1.27, .72]]) { const a = q.s - l * C_ + o * S, b = q.u + l * S + o * C_, side = Math.abs(q.vu * C_ + q.vc * S + q.va * l); marks.tyre(c.i * 4 + w, place(a, b), Math.min(.85, .16 + (w > 1 ? .55 * s : 0) + .22 * side), world.ice(a, b)); }
    }
    if (loud && near && near.q.go) { const q = near.q, d = Math.hypot(q.s - me.s, q.u - me.u); snd.motor(1.25 / (1 + (d / 14) ** 1.7) * sst(85, 50, d), clamp((q.u - me.u) / Math.max(2.2, Math.abs(q.s - me.s)) * 1.1, -.9, .9), q, Math.sign(q.s - me.s) * (me.v - q.vc)); } else snd.motor();
  }
  // 꼬리가 눈 벽에 박히는 순간
  dent(q) { const c = this.list.find(c => c.q === q); if (!c) return; const g = c.g, z = () => Math.random() - .5; c.lv += .5; c.pv -= .35; if (!g.visible) return; const N = V(0, 0, 1).applyQuaternion(g.quaternion), P = g.position.clone().addScaledVector(N, -2.2); for (let j = 0; j < 46; j++) spray.add(V(P.x + z() * 1.8, P.y + .1 + Math.random() * .8, P.z + z() * 1.8), V(z() * 5 - N.x * 1.5, .8 + 3 * Math.random(), z() * 5 - N.z * 1.5)); for (let j = 0; j < 16; j++) spray.fume(V(P.x + z() * 1.6, P.y + .2 + Math.random() * .7, P.z + z() * 1.6), V(z() * 3, .5 + 2 * Math.random(), z() * 3), .6 + .6 * Math.random(), .45); }
}
