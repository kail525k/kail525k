// 내 기록 유령: 가장 빨랐던 내가 얼음으로 된 몸으로 옆에서 같이 달린다. 도전 링크로 들어왔을 때는 친구가 그 자리에 선다
// 적어 둔 길(run.js)에서 자리와 빠르기를 읽고, 몸의 기울기와 발놀림은 road.js 의 선수와 같은 식으로 다시 만든다
const HOME_URL = 'https://speed-skating-downhill.vercel.app/', GHOST_U = { gA: { value: 0 }, gC: { value: new THREE.Color(.008, .25, .43) }, caveM: CAVE_U.m, caveE: CAVE_U.e };
const runs = (() => { try { return JSON.parse(localStorage.getItem('dgr-runs')) || {}; } catch (e) { return {}; } })(), keepRuns = () => { try { localStorage.setItem('dgr-runs', JSON.stringify(runs)); } catch (e) { } };
// 얼음 몸: 가운데는 비치고 가장자리는 하얗게 빛난다
const glass = skin => { const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .13, metalness: 0, normalMap: skin ? SHARED.nrm : null, envMapIntensity: 1.1, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.ZeroFactor }); if (skin) m.normalScale.set(.6, .6);
  m.onBeforeCompile = s => { Object.assign(s.uniforms, GHOST_U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vIce;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvIce=position;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
    uniform float gA;uniform vec3 gC;varying vec3 vIce;vec3 h3(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}
    // 얼음 속의 금: 가까운 두 알갱이까지의 거리가 비슷한 곳
    float vein(vec3 p){vec3 i=floor(p),f=p-i;float a=9.,b=9.;for(int x=-1;x<2;x++)for(int y=-1;y<2;y++)for(int z=-1;z<2;z++){vec3 o=vec3(x,y,z);float d=length(o+h3(i+o)-f);if(d<a){b=a;a=d;}else b=min(b,d);}return b-a;}`).replace('#include <opaque_fragment>', `
    {float e=1.-clamp(abs(dot(normal,normalize(vViewPosition))),0.,1.),r=smoothstep(.42,.98,e),up=.5+.5*normal.y,v=1.-smoothstep(.0,.075,vein(vIce*vec3(8.,5.5,8.)+3.));vec3 s=reflectedLight.directSpecular+reflectedLight.indirectSpecular;
    vec3 c=mix(gC*(.45+1.1*up*up),vec3(.78,.97,1.10),clamp(r+v*.38,0.,1.))+s*.8;gl_FragColor=vec4(c,gA*clamp(mix(.62,.96,r)+v*.2+dot(s,vec3(.33))*.6,0.,1.));}`); }; m.customProgramCacheKey = () => 'glass' + +skin; return m; };
class Ghost {
  constructor() {
    const r = this.rider = new Rider(scene), b = r.body, m = b.mesh, pre = this.pre = new THREE.SkinnedMesh(SHARED.geo, new THREE.MeshBasicMaterial({ colorWrite: false, transparent: true })); m.material = glass(true); pre.bindMode = 'attached'; pre.frustumCulled = false; b.g.add(pre); pre.bind(m.skeleton, new THREE.Matrix4()); pre.renderOrder = 20; m.renderOrder = 21; m.castShadow = false;
    const g = glass(false); for (const s of b.blades) for (const q of s.children) { q.material = g; q.castShadow = false; q.renderOrder = 22; } r.shade.material.opacity = 0; r.shade.renderOrder = 1; r.root.visible = false; r.dress = c => { r.team = c; }; this.a = 0; this.k = null; this.play = null; this.foe = null; this.tag = $('tag');
  }
  // 새 경기. 겨룰 상대: 아직 이기지 못한 친구, 없으면 내 가장 빠른 기록
  meet(race) { const was = this.race; this.race = race; this.keep(was); race.tape = new Tape(COURSE, save.team); this.a = 0; this.rider.root.visible = false; this.tag.style.opacity = 0; this.seen = 0; const r = dare && dare.id === COURSE && !dare.won ? dare : runRead(runs[COURSE]); this.friend = r === dare && !!dare; this.foe = r && r.id === COURSE ? r : null; this.play = this.foe ? new Replay(this.foe) : null; if (this.play) { this.k = new Skater(START, 0, 1); this.rider.dress(this.foe.team); this.rider.st = {}; } }
  // 결승선에서 바로 적어 두고(early), 조금 더 달린 뒤에 마무리한다
  keep(race, early) { if (!race?.mine || race.kept || !race.tape) return; race.kept = !early; const t = race.me.done, run = race.tape.run(t), text = runText(run), old = runRead(runs[race.tape.id]); if (!old || run.time <= old.time + .005) { runs[run.id] = text; keepRuns(); } if (!early && race === this.race && mode === 'race') pill.offer(run.id, this.friend && !dare.won, this.friend && dare.won); }
  get spot() { const t = this.race?.time, P = this.play; return P && mode === 'race' && save.ghost !== 0 && this.race.began && t < this.foe.time + 1 ? START + P.s(t) : null; }
  // 이 자리에서 유령보다 얼마나 앞서 있나(초, + 면 내가 빠르다)
  gap(s, t) { const w = this.play?.when(s - START); return w === null || w === undefined ? null : w - t; }
  step(dt, m) {
    const race = this.race, t = race.time, P = this.play, k = this.k; if (race.mine && !race.kept && race.over > 2.4) this.keep(race); const root = this.rider.root, end = P ? this.foe.time + 2.2 : 0; if (!P || mode !== 'race' || save.ghost === 0 || !race.began || t > end) { this.a = ease(this.a, 0, 6, dt); if (this.a < .02 || !P || mode !== 'race') { root.visible = false; this.tag.style.opacity = 0; return; } }
    const T = Math.min(t, end), s = START + P.s(T), u = clamp(P.u(T), -HALF, HALF), v = Math.max(0, P.s(T, 1)), vu = P.u(T, 1), au = P.u(T, 2), F = P.bits(T), p = at(s), near = bendAt(s), inBend = near && s > near.from - 1 && s < near.to - 4, hand = F & 2 ? 1 : 0, skid = F & 4 ? 1 : 0; Object.assign(k, { s, u, v, vu, down: 0 });
    k.hand = ease(k.hand, hand, hand ? 15 : 9, dt); k.tuck = ease(k.tuck, F & 1, 6, dt); if (skid && k.skid < .3) k.skidO = F & 8 ? 1 : -1; k.skid = ease(k.skid, skid, skid ? 10 : 6.5, dt);
    const need = v * v * p.k / Math.max(.6, 1 - p.k * u), grip = mix(mix(TUNE.gripPush, TUNE.gripHand, k.hand), 19, k.skid) + 4, hold = clamp(need + clamp(au, -9, 9), -grip, grip); k.bank = ease(k.bank || 0, Math.atan2(clamp(need, -grip, grip), 9.81) * .95, 6, dt); k.leanV = (k.leanV + (Math.atan2(hold, 9.81) * 1.02 - k.lean) * 110 * dt) / (1 + 21 * dt); k.lean += k.leanV * dt;
    if (inBend) k.want = Math.sign(near.k); const flip = k.want && k.want !== k.dir; k.turn = ease(k.turn, inBend && !flip && Math.abs(p.k) > .012 ? 1 : 0, flip ? 14 : 8, dt); if (flip && k.turn < .25) { k.dir = k.want; k.phase += .5; } k.phase += dt * (inBend ? (k.sty?.cad[2] ?? .66) * mix(.91, 1, k.tuck) : mix(k.sty?.cad[0] ?? .34, k.sty?.cad[1] ?? .60, k.tuck)) * clamp(v / 12, .5, 1.1);
    // 나와 겹치거나 카메라에 너무 가까우면 비켜 준다. 넘어져 있는 동안은 보이지 않는다
    const d = s - m.s, third = C.eye < .55, eye = cam.position.distanceTo(V().copy(place(s, u, .8))), show = +(t > 1.2 && t < end - .8 && !(F & 16) && d > (third ? -6 : -.5) && d < 170) * sst(.55, 1.7, Math.hypot(d, (u - m.u) * 1.2)) * sst(1.7, 3.0, eye); this.a = ease(this.a, show, show > this.a ? 2.6 : 7, dt); const on = this.a > .02; root.visible = on; GHOST_U.gA.value = this.a; this.rider.shade.material.opacity = this.a * .42; if (on) { this.rider.pose(k, dt); const g = root.position.distanceToSquared(cam.position) > 90 ? SHARED.far : SHARED.geo; this.rider.body.mesh.geometry = this.pre.geometry = g; }
    // 처음 보일 때 몇 초 동안만 누구인지 적어 준다
    const e = this.tag.style; if (this.a > .5) this.seen += dt; const w = this.seen > 0 && this.seen < 4.5 ? this.a * sst(0, .4, this.seen) * sst(4.5, 3.9, this.seen) : 0; if (w > .02) { const q = V().copy(place(s, u, 1.72)).project(cam); if (Math.abs(q.x) < .92 && q.z < 1) { e.transform = `translate(-50%,-100%) translate(${((q.x + 1) / 2 * innerWidth).toFixed(1)}px,${((1 - q.y) / 2 * innerHeight).toFixed(1)}px)`; this.tag.textContent = this.friend ? W.foe : W.mine; e.opacity = w; return; } } e.opacity = 0;
  }
}
let ghost = null;
// ---------- 도전 링크. 기록 하나가 주소 뒤에 통째로 들어 있어서 서버가 필요 없다
const dare = (() => { const t = /^#r=([\w-]+)$/.exec(location.hash)?.[1]; return t ? runRead(t) : null; })(), stale = !dare && /^#r=/.test(location.hash); addEventListener('hashchange', () => { if (/^#r=/.test(location.hash)) location.reload(); });
const linkOf = text => (/^https:\/\/[\w-]+\.vercel\.app$/.test(location.origin) ? location.origin + '/' : HOME_URL) + '#r=' + text;
// 손전화에서는 공유 창을 열고, 컴퓨터에서는 주소를 복사한다. 화면에 띄울 말을 돌려준다
async function sendDare(id) {
  const r = runRead(runs[id]); if (!r) return ''; const url = linkOf(runs[id]), text = W.invite(clockOf(r.time), PLACE[id]); if (touch && navigator.share) { try { await navigator.share({ title: document.title, text, url }); return ''; } catch (e) { if (e.name === 'AbortError') return ''; } }
  const all = text + ' ' + url; let ok = false; try { await navigator.clipboard.writeText(all); ok = true; } catch (e) { const a = document.createElement('textarea'); a.value = all; a.style.cssText = 'position:fixed;left:-999px;top:0;user-select:text;-webkit-user-select:text'; document.body.append(a); a.select(); try { ok = document.execCommand('copy'); } catch (e) { } a.remove(); } if (ok) snd.good(); return ok ? W.copied : W.nocopy;
}
// 결승을 지난 뒤 다음 출발선까지, 아래 가운데에 단추 하나만 둔다: 친구에게 도전 보내기, 졌으면 다시 겨루기
const pill = {
  id: null, again: false, text: '', off: 0,
  offer(id, again, won) { Object.assign(this, { id, again, off: 0, text: again ? W.again : won ? W.back : W.dare }); this.show(this.text, true); },
  show(t, key) { const b = $('dare'); b.replaceChildren(...(key && !touch ? [Object.assign(document.createElement('kbd'), { textContent: this.again ? 'R' : 'L' })] : []), t); b.classList.add('on'); }, hide() { $('dare').classList.remove('on'); this.id = null; this.off = 0; },
  step() { if (!this.id) return; if (mode !== 'race' || race.began && !race.me.done) this.hide(); else if (this.off && clock > this.off) { this.off = 0; this.show(this.text, true); } },
  async press() { if (!this.id) return; if (this.again) { rematch(); return; } const t = await sendDare(this.id); if (t && this.id) { this.off = clock + 3; this.show(t); } }
};
// 친구에게 졌을 때: 이미 다음 코스로 넘어갔더라도 그 코스로 돌아가 다시 겨룬다
async function rematch() { if (COURSE !== dare.id) { rec?.stop(); await toCourse(dare.id); } if (mode === 'title') start(); else over(); }
