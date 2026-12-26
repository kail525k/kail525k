// ---------- 나라마다 다른 스케이팅 버릇. 그 나라 으뜸 선수의 경기 영상을 보고 잰 것을 숫자로 옮겼다(이름과 얼굴은 쓰지 않는다)
// 팔은 네 각도로만 정한다. up: 위팔이 앞뒤로 간 각(0 = 아래로 늘어뜨림, 90 = 앞, -90 = 뒤, 그 너머는 등 위), out: 밖으로 벌린 각, bend: 팔꿈치를 굽힌 각, in: 굽힌 아래팔이 가슴 앞으로 돌아온 각
// at: 팔의 걸음 자리. 0 = 같은 쪽 다리를 끝까지 민 순간(손이 턱 앞), .5 = 반대쪽 다리를 민 순간(팔이 등 뒤로 높이)
const swing = ({ chin = [42, 98, 38], reach = [52, 80, 24], drop = [40, 36, 8], pass = 14, rear = [-125, 24, 4], wide = 20, lag = 0 }) => [
  { at: 0, up: chin[0], out: 8, bend: chin[1], in: chin[2] }, { at: .10, up: reach[0], out: 8, bend: reach[1], in: reach[2] }, { at: .20, up: drop[0], out: 10, bend: drop[1], in: drop[2] }, { at: .285, up: 3, out: pass, bend: 14, in: 0 },
  { at: .37, up: mix(0, rear[0], .47), out: mix(pass, rear[1], .6), bend: 7, in: 0 }, { at: .46, up: mix(0, rear[0], .90), out: rear[1], bend: rear[2] + 1, in: 0 }, { at: .56 + lag, up: rear[0], out: rear[1], bend: rear[2], in: 0 }, { at: .66 + lag, up: rear[0] * .93, out: mix(rear[1], wide, .4), bend: rear[2] + 4, in: 0 },
  { at: .755 + lag * .6, up: rear[0] * .52, out: wide, bend: 14, in: 0 }, { at: .84, up: -9, out: Math.max(mix(pass, wide, .7), pass + 8), bend: 30, in: 0 }, { at: .92, up: mix(0, chin[0], .62), out: 15, bend: mix(34, chin[1], .62), in: chin[2] * .5 }];
// arms: 흔드는 팔(2 = 두 팔, 1 = 왼손은 등에 얹고 오른팔만). pitch: 몸통을 더 숙이는 각(도), round: 등을 둥글게 마는 각, sit: 무릎을 더 굽히는 각, head: 고개를 드는 각, twist: 어깨가 팔을 따라 도는 각, cad: 한 걸음 두 바퀴를 1초에 몇 번(활주, 질주, 굽이), lift: 뻗는 다리를 옆으로 더 미는 각
const STYLE = {
  // 500m 두 번 금, 세계기록: 두 팔을 앞뒤로 크게, 손은 턱까지, 등은 눕히고 깊이 앉아 잦게 딛는다
  KOR: { arms: 2, pitch: 19, round: 0, sit: 11, head: 4, twist: 9, lift: 0, cad: [.36, .84, .76], keys: swing({ chin: [40, 101, 46], reach: [27, 86, 54], drop: [15, 46, 28], rear: [-131, 9, 4], wide: 14 }) },
  // 500m 금·세계기록: 여덟 나라 가운데 팔이 가장 크다. 뒤로는 거의 곧추 들고, 앞에서는 반대쪽 허벅지 앞까지 낮게 가로지른다. 고개를 든다
  NED: { arms: 2, pitch: 10, round: 0, sit: 5, head: 9, twist: 13, lift: 1, cad: [.36, .92, .80], keys: swing({ chin: [24, 62, 66], reach: [30, 52, 50], drop: [24, 26, 16], pass: 14, rear: [-143, 9, 3], wide: 15 }) },
  // 500m 세계선수권 금: 가장 잦은 발. 팔은 등 뒤로 곧게 세우고, 앞손은 턱 높이에서 반대쪽 어깨까지 건너간다
  CAN: { arms: 2, pitch: 11, round: 2, sit: 6, head: 7, twist: 12, lift: 3, cad: [.37, 1.00, .84], keys: swing({ chin: [58, 86, 62], reach: [62, 72, 42], drop: [40, 32, 14], pass: 16, rear: [-147, 7, 3], wide: 18 }) },
  // 500·1000m 금: 등을 납작하게 눕히고 가장 낮게 앉아 길게 민다. 왼손은 등에, 오른손은 턱 앞에서 곧추선다
  USA: { arms: 1, pitch: 23, round: -3, sit: 15, head: 2, twist: 6, lift: 4, cad: [.33, .72, .68], keys: swing({ chin: [51, 97, 34], reach: [57, 82, 20], drop: [42, 40, 6], pass: 13, rear: [-111, 16, 6], wide: 18 }) },
  // 1000m 금: 왼손은 등에. 오른팔은 작고 빠르게, 손이 얼굴 바로 앞까지 왔다가 곧장 뒤로 간다
  JPN: { arms: 1, pitch: 17, round: 1, sit: 9, head: 3, twist: 6, lift: 0, cad: [.36, .86, .78], keys: swing({ chin: [52, 99, 40], reach: [54, 86, 28], drop: [36, 44, 8], pass: 12, rear: [-116, 6, 5], wide: 13 }) },
  // 1500m 금: 등을 둥글게 말고 왼손은 등에. 오른팔을 앞으로 길게 뻗었다 당기고, 뒤에서는 옆으로 크게 돌아 나온다
  CHN: { arms: 1, pitch: 9, round: 9, sit: 6, head: -2, twist: 7, lift: 1, cad: [.35, .78, .74], keys: swing({ chin: [50, 98, 36], reach: [66, 46, 12], drop: [54, 14, 4], pass: 15, rear: [-116, 22, 5], wide: 26 }) },
  // 3000·5000m 금: 상체를 세우고 길게 미끄러진다. 막판에는 두 팔을 곧게 휘두른다
  ITA: { arms: 2, pitch: 2, round: 3, sit: -4, head: 1, twist: 8, lift: 2, cad: [.32, .72, .68], keys: swing({ chin: [42, 96, 40], reach: [50, 74, 26], drop: [36, 34, 10], pass: 14, rear: [-132, 7, 3], wide: 15 }) },
  // 5000m 금·세계기록: 다리는 세우고 등은 납작하게, 가장 느긋한 걸음. 오른팔만 낮게 흔든다
  NOR: { arms: 1, pitch: 17, round: -2, sit: -5, head: 2, twist: 5, lift: 1, cad: [.30, .63, .64], keys: swing({ chin: [34, 88, 32], reach: [40, 64, 18], drop: [30, 30, 6], pass: 12, rear: [-102, 14, 8], wide: 16 }) },
};
const D2R = Math.PI / 180;
// 굽이에서 바깥팔: 2018 매스스타트 금메달 경기의 옆모습에서 잰 것. 뒤로 갈 때는 팔꿈치가 먼저 등 위로 올라가고 아래팔은 늘어져 따라가다가, 끝에서 펴져 등과 나란해진다. 앞에서는 위팔이 거의 곧게 서고 손이 턱 앞에 온다
const BENDARM = (() => { const K = [[-.056, -5, 9, 105, 40], [0, 8, 8, 121, 46], [.056, 4, 8, 108, 40], [.13, -9, 9, 97, 30], [.205, -26, 12, 84, 16], [.28, -58, 17, 92, 4], [.336, -79, 20, 82, 0], [.373, -92, 21, 64, 0], [.41, -103, 21, 52, 0], [.485, -125, 19, 41, 0], [.54, -134, 18, 40, 0], [.616, -130, 19, 40, 0], [.67, -115, 21, 44, 0], [.728, -94, 23, 50, 0], [.80, -56, 24, 56, 4], [.87, -26, 17, 78, 18]], n = K.length, N = 96, T = new Float32Array(N * 4), A = j => K[(j + n) % n][0] + (j < 0 ? -1 : j >= n ? 1 : 0), G = (j, m) => K[(j + n) % n][m + 1];
  for (let i = 0; i < N; i++) { const a = i / N; let j = n - 1; while (j > 0 && A(j) > a) j--; const t0 = A(j), h = A(j + 1) - t0, t = (a - t0) / h; for (let m = 0; m < 4; m++) { const s = q => { const l = (G(q, m) - G(q - 1, m)) / (A(q) - A(q - 1)), r = (G(q + 1, m) - G(q, m)) / (A(q + 1) - A(q)), x = A(q) - A(q - 1), y = A(q + 1) - A(q); return (l * y + r * x) / (x + y); }, p0 = G(j, m), p1 = G(j + 1, m), m0 = s(j) * h, m1 = s(j + 1) * h; T[i * 4 + m] = (((2 * p0 - 2 * p1 + m0 + m1) * t + (-3 * p0 + 3 * p1 - 2 * m0 - m1)) * t + m0) * t + p0; } } return { tab: T }; })();
// 나라마다 뒤로 드는 높이만 그 나라 버릇대로
for (const c in STYLE) STYLE[c].high = clamp(Math.min(...STYLE[c].keys.map(k => k.up)) / -131, .78, 1.08);
// 굽이에서 안쪽 팔: 바깥팔이 앞에 있는 동안은 팔꿈치를 뒤로 높이 두고 아래팔을 무릎 옆에 늘어뜨린다(손끝이 얼음 쪽). 바깥팔이 등 위로 올라가면 손이 허리 옆으로 따라 올라온다
// a: 바깥팔의 걸음 자리, sh: 어깨, n: 하늘 쪽, low: 어깨에서 얼음까지. 돌려주는 값: 손목의 자리와 팔꿈치가 향하는 쪽
function kneeHand(o, a, sh, n, low) { const e = sst(.10, .90, .5 + .5 * Math.cos((a - .08) * 2 * Math.PI)), L = clamp(low - .21, .16, .37), g = sh.clone().addScaledVector(n, -L).add(V(o * .045, 0, .10)); return { g: V(o * .222, .115, -.02).lerp(g, e).add(V(o * .06 * Math.sin(Math.PI * e), 0, 0)), pole: V(o * mix(.74, .50, e), mix(.52, .30, e), mix(.42, .80, e)) }; }
// 네 각도를 걸음 자리에 따라 매끈하게 잇는다(간격이 고르지 않은 자리를 지나는 닫힌 곡선). 한 번 풀어 96칸 표로 적어 둔다
for (const c in STYLE) {
  const S = STYLE[c], K = S.keys, n = K.length, N = 96, T = S.tab = new Float32Array(N * 4), X = ['up', 'out', 'bend', 'in'], A = j => K[(j + n) % n].at + (j < 0 ? -1 : j >= n ? 1 : 0), G = (j, x) => K[(j + n) % n][x];
  for (let i = 0; i < N; i++) { const a = i / N; let j = n - 1; while (j > 0 && A(j) > a) j--; const t0 = A(j), t1 = A(j + 1), h = t1 - t0, t = (a - t0) / h; X.forEach((x, m) => { const p0 = G(j, x), p1 = G(j + 1, x), slope = q => { const l = (G(q, x) - G(q - 1, x)) / (A(q) - A(q - 1)), r = (G(q + 1, x) - G(q, x)) / (A(q + 1) - A(q)), hl = A(q) - A(q - 1), hr = A(q + 1) - A(q); return (l * hr + r * hl) / (hl + hr); }, m0 = slope(j) * h, m1 = slope(j + 1) * h; T[i * 4 + m] = (((2 * p0 - 2 * p1 + m0 + m1) * t + (-3 * p0 + 3 * p1 - 2 * m0 - m1)) * t + m0) * t + p0; }); }
}
// 표를 읽는다: [앞뒤, 밖, 굽힘, 안쪽] 라디안. ex: 굽이에서 뒤로 갈수록 밖으로 더 벌리는 각
function armAt(S, a, ex) { const T = S.tab, N = T.length / 4, f = ((a % 1) + 1) % 1 * N, i = Math.floor(f) % N, j = (i + 1) % N, t = f - Math.floor(f), g = m => mix(T[i * 4 + m], T[j * 4 + m], t) * D2R; return [g(0), g(1) + ex * (.5 - .5 * Math.cos(a * 2 * Math.PI)) * D2R, g(2), g(3)]; }
// 네 각도 → 위팔·아래팔이 향하는 곳과, 팔꿈치가 가리키는 곳(위팔에서 정한 뒤 굽힌 만큼 같이 돌려 아래팔에 쓴다: 90도를 넘게 굽혀도 아래팔이 뒤집히지 않는다). o: 오른팔 1, 왼팔 -1
function armOut([up, out, bend, inn], o) {
  const u = V(o * Math.sin(out), -Math.cos(out) * Math.cos(up), -Math.cos(out) * Math.sin(up)), tip = V(0, u.z, -u.y).normalize(), mid = V(-o, 0, 0).addScaledVector(u, o * u.x).normalize(), e = tip.clone().multiplyScalar(Math.cos(inn)).addScaledVector(mid, -Math.sin(inn)), sb = Math.sin(bend), cb = Math.cos(bend);
  const side = V().crossVectors(u, e), pole = tip.multiplyScalar(.22).addScaledVector(e, sb).normalize(), low = u.clone().multiplyScalar(sb).addScaledVector(e, cb).multiplyScalar(pole.dot(e)).addScaledVector(side, pole.dot(side)); return { u, w: u.clone().multiplyScalar(cb).addScaledVector(e, -sb), pole, low };
}
// 거꾸로: 위팔·아래팔이 향하는 곳 → 네 각도
function armIn(u, w, o) { const tip = V(0, u.z, -u.y).normalize(), mid = V(-o, 0, 0).addScaledVector(u, o * u.x).normalize(); return [Math.atan2(-u.z, -u.y), Math.asin(clamp(o * u.x, -1, 1)), Math.acos(clamp(u.dot(w), -1, 1)), Math.atan2(w.dot(mid), -w.dot(tip))]; }
const PITCH = { Hips: .72, Spine: .88, Spine1: 1, Spine2: 1.06, Neck: .62 }, CURL = { Hips: -.9, Spine: -.4, Spine1: .35, Spine2: 1, Neck: .9 }, WRING = { Spine: .22, Spine1: .60, Spine2: 1 };
const byX = a => new THREE.Quaternion(Math.sin(a / 2), 0, 0, Math.cos(a / 2));
// live()가 부른다. Q: 뼈마다의 회전(세상 기준), d: 질주(0~1), c: 굽이(0~1). 돌려주는 값: 손이 등에 얹혀 있는 정도 [왼, 오]
function wearStyle(Q, sty, st, { ph, d, c, dir, side, tilt, f, dt, lean: bent = 0, jo }) {
  // 나라를 바꾸면 버릇도 0.6초에 걸쳐 넘어간다
  if (st.s1 !== sty) { st.s0 = st.s1 ?? sty; st.s1 = sty; st.sm = st.s0 === sty ? 1 : 0; } st.sm = Math.min(1, st.sm + dt / .6); const se = sst(0, 1, st.sm), S = {}; for (const n of ['pitch', 'round', 'sit', 'head', 'twist', 'lift']) S[n] = mix(st.s0[n], sty[n], se);
  const q = n => Q[MI[n]], keep = 1 - f, left = mix(st.s0.arms - 1, sty.arms - 1, se),  a0 = ph + .25 + (dir > 0 ? .5 : 0); // 오른다리를 끝까지 민 순간이 표의 .75
  // 두 손을 얹는 때는 편한 활주. 굽이에서는 안쪽 손, 한 팔만 흔드는 나라는 질주할 때도 왼손을 얹는다
  // 세게 도는 굽이에서는 안쪽 손도 등에서 떼어 무릎 옆으로 내린다
  const low_ = st.kh = [0, 1].map(i => ease(st.kh?.[i] ?? 0, (i ? 1 : -1) === dir ? c * Math.max(d, sst(.20, .38, Math.abs(bent))) : 0, 6, dt)), far_ = st.fa = [0, 1].map(i => ease(st.fa?.[i] ?? 0, (i ? 1 : -1) === dir ? 0 : c, 9, dt)), back = [0, 1].map(i => { const key = i ? 'br' : 'bl', to = 1 - mix(d * (i ? 1 : left), (i ? 1 : -1) === dir ? clamp(low_[i] * 1.6, 0, 1) : 1, c), b = st[key] ?? to; return st[key] = to + (b - to) * Math.exp(-6 * dt); });
  if (keep <= 0) return back;
  // 몸통: 더 숙이고, 등을 말고, 어깨를 팔과 함께 돌린다
  const w = mix(mix(.5, 1, d), .8, c), pit = -(S.pitch * w + 16 * c) * D2R * keep, rnd = -S.round * w * D2R * keep, turn = S.twist * D2R * keep * Math.cos(a0 * 2 * Math.PI) * mix(d, .55, c);
  const ax = V(0, 1, 0).applyQuaternion(q('Spine2')); for (const n in PITCH) { const b = q(n); if (WRING[n]) b.premultiply(new THREE.Quaternion().setFromAxisAngle(ax, turn * WRING[n])); b.premultiply(byX(pit * PITCH[n] + rnd * CURL[n])); }
  q('Head').premultiply(byX((S.head * w - 3) * D2R * keep + pit * .12));
  // 다리: 발은 그 자리에 두고 넓적다리와 정강이를 같이 굽힌다. 이미 뻗은 다리는 건드리지 않는다. 끝까지 미는 다리는 옆으로 조금 더
  for (const [s, o] of [['Left', -1], ['Right', 1]]) {
    const th = sub(REST[s + 'Leg'], REST[s + 'UpLeg']).applyQuaternion(q(s + 'UpLeg')), sh = sub(REST[s + 'Foot'], REST[s + 'Leg']).applyQuaternion(q(s + 'Leg')), k = th.clone().negate().angleTo(sh) / D2R, g = 1 - sst(132, 172, k), e = S.sit * mix(mix(.6, 1, d), .75, c) * g * D2R * keep;
    if (Math.abs(e) > 1e-4) { const t2 = th.clone().applyQuaternion(byX(e)), z = th.z + sh.z - t2.z, r = Math.hypot(sh.y, sh.z), a = Math.asin(clamp(z / r, -.98, .98)) - Math.asin(clamp(sh.z / r, -.98, .98)); q(s + 'UpLeg').premultiply(byX(e)); q(s + 'Leg').premultiply(byX(-a)); }
    if (S.lift) { const x = (th.x + sh.x) * o, y = S.lift * D2R * keep * Math.max(d * (1 - c), .4) * sst(.28, .62, x) * o; if (y) { const R = roll(y); q(s + 'UpLeg').premultiply(R); q(s + 'Leg').premultiply(R); q(s + 'Foot').premultiply(R.clone().slerp(new THREE.Quaternion(), .4)); } }
  }
  // 팔: 표에 있던 팔 대신 앞뒤로 흔든다. 등에 얹은 손과는 네 각도로 섞는다: 등 뒤에서 풀려 나올 때 팔이 몸 옆을 지나 내려온다
  const lean = roll(-side * Math.abs(MV.bend.lean) * c * .95 - .26 * Math.tanh(tilt * 3.1) * (1 - c)), flat = lean.clone().invert(), S1 = q('Spine1'), T = q('Spine2'), X = {}; // 굽이의 표는 몸이 이미 기울어 있다: 팔도 몸과 함께 기운다. 곧은 길에서는 몸이 기울어도 팔은 거의 곧게 앞뒤로 흔든다
  X.Hips = V(0, 0, 0); for (const [n, p] of [['Spine', 'Hips'], ['Spine1', 'Spine'], ['Spine2', 'Spine1']]) X[n] = sub(REST[n], REST[p]).applyQuaternion(q(p)).add(X[p]);
  [['Left', -1], ['Right', 1]].forEach(([s, o], i) => {
    const b = back[i], ja = jo.arm[i], W = Math.max(1 - sst(.55, 1, b), sst(0, .5, d), sst(0, .22, ja)) * keep; if (W <= 0) { if (st.sj) st.sj[i] = null; return; } const n0 = sub(REST[s + 'ForeArm'], REST[s + 'Arm']), f0 = sub(REST[s + 'Hand'], REST[s + 'ForeArm']), r = sst(0, 1, b); const at = i ? a0 : a0 + .5; let A4 = armAt(sty, at, 13 * c), C = null; if (se < 1) { const B4 = armAt(st.s0, at, 13 * c); A4 = A4.map((x, m) => mix(B4[m], x, se)); }
    const sh_ = () => sub(REST[s + 'Arm'], REST[s + 'Shoulder']).applyQuaternion(q(s + 'Shoulder')).add(sub(REST[s + 'Shoulder'], REST.Spine2).applyQuaternion(T)).add(X.Spine2);
    if (far_[i] > .002) { const hi = mix(st.s0.high, sty.high, se), B4 = armAt(BENDARM, at, 0); if (B4[0] < 0) B4[0] *= hi; A4 = A4.map((x, m) => mix(x, B4[m], far_[i] * .92)); }
    if (low_[i] > .002) { const S0 = sh_(), n = V(0, 1, 0).applyQuaternion(roll(-tilt)), foot = Math.min(...['Left', 'Right'].map(z => sub(REST[z + 'UpLeg'], REST.Hips).applyQuaternion(q('Hips')).add(sub(REST[z + 'Leg'], REST[z + 'UpLeg']).applyQuaternion(q(z + 'UpLeg'))).add(sub(REST[z + 'Foot'], REST[z + 'Leg']).applyQuaternion(q(z + 'Leg'))).dot(n))) - .115, { g, pole } = kneeHand(o, at + .5, S0, n, S0.dot(n) - foot), el = midJoint(S0, g, n0.length(), f0.length(), pole), B4 = armIn(sub(el, S0).normalize().applyQuaternion(flat), sub(g, el).normalize().applyQuaternion(flat), o), k = sst(0, .8, low_[i]); A4 = A4.map((x, m) => mix(x, B4[m], k)); }
    const bone = u => { const arc = new THREE.Quaternion().setFromUnitVectors(n0.clone().normalize().applyQuaternion(T), u); return new THREE.Quaternion().slerp(arc, .20).multiply(T); };
    if (r > .002) { const g = V(o * .052, i ? 1.085 : 1.045, i ? .158 : .118).sub(REST.Spine1).applyQuaternion(S1).add(X.Spine1), sh = sub(REST[s + 'Arm'], REST[s + 'Shoulder']).applyQuaternion(q(s + 'Shoulder')).add(sub(REST[s + 'Shoulder'], REST.Spine2).applyQuaternion(T)).add(X.Spine2), el = midJoint(sh, g, n0.length(), f0.length(), V(o, -.05, .25).applyQuaternion(T)), B4 = armIn(sub(el, sh).normalize().applyQuaternion(flat), sub(g, el).normalize().applyQuaternion(flat), o); A4 = A4.map((x, m) => mix(x, B4[m], r)); }
    if (ja > .002 || jo.calm > .002) A4 = jostleArm(A4, jo, i, st);
    const { u, w: v, pole, low } = armOut(A4, o); for (const x of [u, v, pole, low]) x.applyQuaternion(lean); C = bone(u); const A = turnTo(n0, BACK, u, pole), F = turnTo(f0, BACK, v, low), H = F.clone(); if (r > .002) H.slerp(turnTo(V(o * .57, -.80, -.19), V(-o * .78, -.60, .16), V(-o, .10, .06).applyQuaternion(S1), V(0, .15, 1).applyQuaternion(S1)), r * (1 - sst(.1, .7, ja)));
    const J = (st.sj ??= [null, null])[i] ??= {}, rel = (x, y) => y.clone().invert().multiply(x), old = ['Shoulder', 'Arm', 'ForeArm', 'Hand'].map(n => q(s + n).clone()), up0 = [T, old[0], old[1], old[2]], now = [C, A, F, H], up1 = [T, C, A, F]; let P = T.clone();
    ['Shoulder', 'Arm', 'ForeArm', 'Hand'].forEach((n, m) => { P = P.clone().multiply(steady(J, m, rel(old[m], up0[m]), rel(now[m], up1[m]), W)); q(s + n).copy(P); });
  });
  return back;
}

// 두 토막이 가장 가까워지는 두 점
function closest(a, b, c, d) {
  const u = sub(b, a), v = sub(d, c), r = sub(a, c), A = u.dot(u), E = v.dot(v), F = v.dot(r), C = u.dot(r), B = u.dot(v), D = A * E - B * B; let s = D > 1e-9 ? clamp((B * F - C * E) / D, 0, 1) : 0, t = (B * s + F) / E; if (t < 0) { t = 0; s = clamp(-C / A, 0, 1); } else if (t > 1) { t = 1; s = clamp((B - C) / A, 0, 1); }
  return [u.multiplyScalar(s).add(a), v.multiplyScalar(t).add(c)];
}
// 늘어뜨린 팔이 같은 쪽 다리를 파고들지 않게: 모자라는 만큼 어깨에서 밖으로 벌릴 각도
function clearLeg(sh, u, w, a0, f0, hip, kn, an, o, hips) {
  const e = a0.clone().applyQuaternion(u).add(sh), f = f0.clone().applyQuaternion(w), m = e.clone().addScaledVector(f, 1.36), lat = V(o, 0, 0).applyQuaternion(hips), gap = (c, d, R) => { const [p, q] = closest(e, m, c, d), x = lat.dot(sub(p, q)), len = Math.hypot(p.x - sh.x, p.y - sh.y); g = p.distanceTo(q); return (x < 0 ? (R + g) * (1 - sst(.3, .9, g / R)) : R - g) / Math.max(.25, len) * sst(.10, .28, p.distanceTo(sh)); }, n = Math.max(gap(hip, kn, .140), gap(kn, an, .108)); return Math.min(.5, Math.log(1 + Math.exp(n * 40)) / 40);
}

// ---------- 몸싸움과 결승 뒤. 느린 화면의 실제 경기(2018 매스스타트 결승, 쇼트트랙 추월)에서 옮겼다
// 선수는 부딪혀도 일어서지 않는다: 낮은 자세 그대로 어깨와 옆구리로 버티고, 가까운 팔은 가슴 앞으로 접는다. 밀 때는 팔꿈치를 펴며 손으로 상대의 위팔을 누른다(손은 제 어깨보다 낮다). 밀린 사람은 먼 쪽 팔을 낮게 벌리고 그쪽 발을 넓게 딛는다
const D4 = (...a) => a.map(x => x * D2R), FOLD4 = D4(24, 9, 94, 42), LOAD4 = D4(6, 22, 112, 40), PRESS4 = D4(24, 44, 66, 6), CATCH4 = D4(20, 40, 22, 6), OPEN4 = D4(-40, 40, 30, 0), EVEN4 = D4(-6, 28, 38, 4), COAST4 = [D4(-10, 36, 24, 0), D4(3, 23, 34, 12)];
const SPELL = { step: [.11, .22, .62], back: [.11, .20, .58], reel: [.14, .48, 1.15], trip: [.14, .42, 1.10], save: [.14, .54, 1.22] }; // 휘청임이 올라오고, 머물고, 돌아오는 때(초)
const mix4 = (A, B, t) => A.map((x, m) => mix(x, B[m], t));
const hush = (d, c, L) => d * (1 - c) + c * L * (1 - Math.exp(-d / L));
function jostle(k, st, dt) {
  const J = st.jos ??= { near: [0, 0], load: [0, 0], press: [0, 0], arm: [0, 0], wide: [0, 0], bal: 0, big: 0, o: 1, W: 0, t: 9, T: SPELL.step, pt: 9, pi: 0, wind: .2, off: 0, co: 0, rest: 0, peek: 0, calm: 0, src: k.act }, live_ = k.down <= 0 && !k.done ? 1 : 0;
  if (k.act && k.act !== J.src) { J.src = k.act; const n = k.act.n; if (SPELL[n]) { J.t = 0; J.T = SPELL[n]; J.W = k.act.W * (n === 'step' ? .85 : n === 'back' ? .6 : 1); J.o = k.act.o || 1; J.big = k.tot > SHAKY ? 1 : 0; } else if (n === 'shove') { J.pt = 0; J.pi = k.act.mir ? 1 : 0; J.wind = (SHOVE_AT - k.act.t) / k.act.r; } }
  J.t += dt; J.pt += dt; J.tip = ease(J.tip || 0, clamp(k.sway / .26, -1, 1) + J.big * J.o * .75 * Math.exp(-J.t / .75) * Math.sin(J.t * 8.6), 13, dt); const T = J.T, w = J.wind, held = k.tot > SHAKY ? .95 : 0;
  J.bal = ease(J.bal, live_ * Math.max(J.W * sst(0, T[0], J.t) * (1 - sst(T[1], T[2], J.t)), held), 22, dt); if (J.bal < .02) J.big = 0;
  const l = live_ * sst(0, w * .7, J.pt) * (1 - sst(w - .08, w + .02, J.pt)), p = live_ * sst(w - .10, w + .04, J.pt) * (1 - sst(w + .20, w + .52, J.pt)), po = J.pi ? 1 : -1;
  for (const i of [0, 1]) { const o = i ? 1 : -1, n = live_ * sst(.08, .95, k.reach[i]) * (k.dir === o ? 1 - .92 * k.hand * k.turn : 1); J.near[i] = ease(J.near[i], n, n > J.near[i] ? 9 : 4.5, dt); J.load[i] = J.pi === i ? l : 0; J.press[i] = J.pi === i ? p : 0; }
  const cl = Math.max(J.near[0], J.near[1], l, p); J.calm = ease(J.calm, cl, cl > J.calm ? 12 : 3, dt);
  // 결승 뒤: 1등은 조금 더 오래, 조금 더 세우고 미끄러지며 옆을 돌아본다. 나머지는 곧 무릎을 짚는다
  J.off = k.done ? J.off + dt : 0; J.first = k.place === 1; const c = k.done && J.off < (J.first ? 3.2 : 1.1) ? 1 : 0, r = k.done && J.off > (J.first ? 2.9 : .9) && J.off < 6.8 ? 1 : 0;
  J.co = ease(J.co, c, c ? 2.6 : 2.2, dt); J.rest = ease(J.rest, r, 2.2, dt); J.peek = J.first ? sst(.55, 1.15, J.off) * (1 - sst(2.0, 2.8, J.off)) * (k.peek || 1) : 0; J.look = ease(J.look || 0, .34 * Math.max(l, p) * po + .13 * (J.near[1] - J.near[0]) * live_, 7, dt);
  J.up = .30 * J.bal * (J.big ? 1.25 : 1) - .10 * J.calm * (1 - J.bal) + J.co * (J.first ? .74 : .46) + J.rest * .20; J.lean = .13 * J.big * J.bal * J.o * Math.exp(-J.t / .75) * Math.sin(J.t * 8.6) + (.105 * p - .035 * l) * po + .030 * (J.near[1] - J.near[0]) * (1 - J.bal); J.yaw = (.15 * p - .08 * l) * po;
  for (const i of [0, 1]) { const o = i ? 1 : -1; J.wide[i] = Math.max(J.bal * (o === J.o ? 1 : .30), p * (o === po ? .10 : .55)); J.arm[i] = Math.max(J.near[i] * .9, J.load[i], J.press[i], J.bal, J.co, J.rest); }
  return J;
}
// 네 각도 위에 겹친다. 팔은 늘 몸 옆을 지나 오가므로 몸통을 뚫지 않는다
function jostleArm(A4, J, i, st) {
  const o = i ? 1 : -1, n = J.near[i], wob = m => drift((st.tt || 0) * m, 61 + i);
  // 몸이 닿아 있을 때는 바깥팔도 뒤로 낮게만, 가슴을 가로지르지 않고 흔든다. 끝에 다다를수록 부드럽게 느려진다
  if (J.calm > .002) { const c = J.calm, bk = Math.max(0, -.70 - A4[0]), fw = Math.max(0, A4[0] - .18), bd = Math.max(0, A4[2] - 1.15); A4 = [A4[0] + bk - hush(bk, c * .92, .44) - fw + hush(fw, c * .80, .26), A4[1], A4[2] - bd + hush(bd, c * .85, .20) + .24 * c * sst(0, .9, bk), A4[3] * (1 - .55 * c)]; }
  if (n > .002) A4 = mix4(A4, FOLD4, n * .80 * (1 - J.bal * .55));
  if (J.load[i] > .002) A4 = mix4(A4, LOAD4, J.load[i]); if (J.press[i] > .002) A4 = mix4(A4, PRESS4, J.press[i]);
  if (J.bal > .002) { const x = J.tip * o, B = mix4(EVEN4, x > 0 ? CATCH4 : OPEN4, sst(0, .85, Math.abs(x))); B[0] += .06 * wob(1.3); B[1] += .05 * wob(1.7); A4 = mix4(A4, B, J.bal * (o === J.o ? 1 : 1 - .80 * n)); } // 기우는 쪽 손은 앞으로 낮게 얼음을 향하고, 반대쪽 팔은 뒤로 벌려 균형을 잡는다. 몸이 되돌아오면 두 팔이 자리를 바꾼다
  if (J.co > .002) { const B = [...COAST4[i]]; B[0] += .05 * wob(.55); B[1] += .05 * wob(.7); B[2] += .06 * wob(.6); A4 = mix4(A4, B, J.co); }
  return A4;
}
