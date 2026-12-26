// 달린 길을 가볍게 적어 두었다가 그대로 다시 달리게 한다. 두 분 남짓한 경기가 글자 몇백 개로 줄어들어 링크 하나에 통째로 들어간다
// 적는 것: 1/RUN_HZ 초마다의 자리(s 는 출발선부터, u 는 중앙선부터)와 몸짓(RUN_BITS). 화면은 전혀 모른다
const RUN_HZ = 3, RUN_CM = 10, RUN_VER = 1, RUN_ORDER = ['kr', 'ch', 'jp'], RUN_BITS = ['up', 'hand', 'skid', 'right', 'down'], RUN_ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
// 길이 바뀌면 예전 기록은 맞지 않는다. 도로의 모양에서 뽑은 번호로 알아본다
const roadMark = id => { const c = COURSES[id]; if (c.mark === undefined) { let h = c.fin * 31 + c.s0; for (const a of [c.k, c.g]) for (const x of a) h = (Math.imul(h, 33) ^ x) >>> 0; c.mark = (h ^ h >>> 11 ^ h >>> 22) & 1023; } return c.mark; };
// 구간 부호화: 자주 나오는 값일수록 짧게 적는다. 얼마나 자주 나오는지는 적으면서(읽으면서) 배운다
class Tight {
  constructor(text) { this.n = {}; this.range = 4294967295; if (text === undefined) { this.out = []; this.low = 0; this.keep = 0; this.wait = 1; } else { this.src = []; let a = 0, b = 0; for (const c of text) { const v = RUN_ABC.indexOf(c); if (v < 0) throw Error('text'); a = a << 6 | v; b += 6; if (b >= 8) { b -= 8; this.src.push(a >> b & 255); a &= (1 << b) - 1; } } this.i = 0; this.code = 0; for (let k = 0; k < 4; k++) this.code = this.code * 256 + this.next(); } }
  next() { this.i++; return this.src[this.i - 1] ?? 0; }
  push() { if (this.low < 4278190080 || this.low >= 4294967296) { const c = this.low >= 4294967296 ? 1 : 0; let t = this.keep; do { this.out.push(t + c & 255); t = 255; } while (--this.wait); this.keep = Math.floor(this.low / 16777216) & 255; } this.wait++; this.low = this.low % 16777216 * 256; }
  // 0 이나 1 하나. key 마다 따로 배운다. key 가 없으면 반반으로 본다
  bit(key, v) {
    const q = key === null ? null : this.n[key] ??= [1, 1], cut = Math.floor(this.range / 4096) * (q ? Math.min(4060, Math.max(36, Math.floor(4096 * q[0] / (q[0] + q[1])))) : 2048), read = !this.out; if (read) v = this.code < cut ? 0 : 1;
    if (v) { this.range -= cut; if (read) this.code -= cut; else this.low += cut; } else this.range = cut; while (this.range < 16777216) { this.range *= 256; if (read) this.code = this.code * 256 + this.next(); else this.push(); }
    if (q) { q[v] += 2; if (q[0] + q[1] > 160) { q[0] = q[0] + 1 >> 1; q[1] = q[1] + 1 >> 1; } } return v;
  }
  flat(bits, v) { let r = 0; for (let i = bits - 1; i >= 0; i--) r = r * 2 + this.bit(null, v === undefined ? 0 : Math.floor(v / 2 ** i) & 1); return r; }
  // 부호 있는 정수: 먼저 크기의 자릿수를, 그다음 나머지를 적는다
  int(key, v) { const m = v === undefined ? 0 : v > 0 ? v * 2 - 1 : -v * 2; let k = 0; while (k < 12 && this.bit(key + 'k' + k, +(m + 1 >= 2 ** (k + 1)))) k++; let r = 1; for (let i = k - 1; i >= 0; i--) r = r * 2 + this.bit(i > k - 3 ? key + 'r' + k + '_' + r : null, m + 1 >> i & 1); r--; return r & 1 ? r + 1 >> 1 : -(r >> 1) || 0; }
  text() { for (let k = 0; k < 5; k++) this.push(); const o = this.out.slice(1); while (o.length && !o.at(-1)) o.pop(); let s = '', a = 0, b = 0; for (const x of o) { a = a << 8 | x; b += 8; while (b >= 6) { b -= 6; s += RUN_ABC[a >> b & 63]; a &= (1 << b) - 1; } } return b ? s + RUN_ABC[a << 6 - b & 63] : s; }
}
// 적기와 읽기가 한 함수다: run 이 있으면 적고, 없으면 읽는다
function runCode(z, run) {
  const w = !!run, ver = z.flat(3, w ? RUN_VER : undefined); if (ver !== RUN_VER) throw Error('version'); const id = RUN_ORDER[z.flat(2, w ? RUN_ORDER.indexOf(run.id) : undefined)], team = TEAMS[z.flat(3, w ? TEAMS.indexOf(run.team) : undefined)]; if (!COURSES[id]) throw Error('course'); if (z.flat(10, w ? roadMark(id) : undefined) !== roadMark(id)) throw Error('road');
  const time = z.flat(16, w ? Math.round(run.time * 100) : undefined) / 100, n = z.flat(11, w ? run.S.length : undefined), S = w ? run.S : [], U = w ? run.U : [], F = w ? run.F : []; let D = 0, A = 0, E = 0, a = 0, b = 0;
  for (let i = 0; i < n; i++) {
    const f0 = F[i - 1] || 0; let f = 0; for (let k = 0; k < 5; k++) { if (k === 3 && !(f & 4)) continue; const on = z.bit('f' + k + (f0 >> k & 1) + ((F[i - 2] || 0) >> k & 1) + (k === 1 ? f & 1 : k === 3 ? f0 >> 2 & 1 : 0), w ? F[i] >> k & 1 : undefined); if (on) f |= 1 << k; } if (!w) F.push(f); const kind = f & 16 ? 2 : f & 1;
    const p = (S[i - 1] ?? 0) + D + Math.round(A * .5), r = z.int('s' + kind + Math.min(3, a), w ? S[i] - p : undefined), s = p + r, d = i ? s - S[i - 1] : 110; if (!w) S.push(s); A = i > 1 ? d - D : 0; D = d; a = Math.abs(r);
    const q = (U[i - 1] ?? 0) + Math.round(E * .75), x = z.int('u' + Math.min(3, b >> 1), w ? U[i] - q : undefined), u = q + x; if (!w) U.push(u); E = i ? u - U[i - 1] : 0; b = Math.abs(x);
  }
  return { id, team, time, S, U, F };
}
const runText = run => { const z = new Tight(); runCode(z, run); return z.text(); };
// 읽은 기록이 사람이 실제로 달린 것 같은지까지 본다. 이상하면 버린다
function runRead(text) { try { if (typeof text !== 'string' || text.length < 40 || text.length > 4000) return null; const r = runCode(new Tight(text)), c = COURSES[r.id], n = r.S.length, len = (c.fin - c.s0) * RUN_CM; if (n < 40 || n > 1600 || r.time < 20 || Math.abs(r.S[0]) > 30 || Math.abs(r.time * RUN_HZ - n) > RUN_HZ * 12) return null; for (let i = 0; i < n; i++) { if (Math.abs(r.U[i]) > 4.2 * RUN_CM) return null; const d = i ? r.S[i] - r.S[i - 1] : 0; if (d < -3 * RUN_CM / RUN_HZ * 2 || d > 42 * RUN_CM / RUN_HZ) return null; } const i = Math.min(n - 1, Math.round(r.time * RUN_HZ)); return Math.abs(r.S[i] - len) > 12 * RUN_CM ? null : r; } catch (e) { return null; } }
// 달리는 동안 적는다. t 는 내가 출발선을 지난 때부터의 시간
class Tape {
  constructor(id, team) { Object.assign(this, { id, team, S: [], U: [], F: [], t: 0, s: 0, u: 0, end: 0 }); }
  add(t, m) { const s = m.s - START, u = m.u; if (!this.S.length) { this.s = s - m.v * t; this.u = u; } const w = t - this.t; while (this.S.length / RUN_HZ <= t && this.S.length < 1600) { const k = w > 1e-9 ? (this.S.length / RUN_HZ - this.t) / w : 1; this.S.push(Math.round(mix(this.s, s, k) * RUN_CM)); this.U.push(Math.round(mix(this.u, u, k) * RUN_CM)); const sk = m.skid > .4; this.F.push((m.tuck > .5 ? 1 : 0) | (m.hand > .5 ? 2 : 0) | (sk ? 4 : 0) | (sk && m.skidO > 0 ? 8 : 0) | (m.down > 0 ? 16 : 0)); } this.t = t; this.s = s; this.u = u; }
  run(time) { return { id: this.id, team: this.team, time, S: this.S, U: this.U, F: this.F }; }
}
// 다시 달린다. 칸 사이는 매끄러운 곡선(3차 B-스플라인)으로 잇는다: 자리, 빠르기, 옆으로 받는 힘이 모두 끊기지 않는다
class Replay {
  constructor(run) { this.run = run; this.n = run.S.length; }
  bend(A, t, d) { const x = clamp(t * RUN_HZ, 0, this.n - 1.001), i = Math.floor(x), f = x - i, g = j => j < 0 ? 2 * A[0] - A[-j] : j >= this.n ? 2 * A[this.n - 1] - A[2 * this.n - 2 - j] : A[j], [a, b, c, e] = [g(i - 1), g(i), g(i + 1), g(i + 2)], h = RUN_HZ; return (d === 2 ? ((1 - f) * a + (3 * f - 2) * b + (1 - 3 * f) * c + f * e) * h * h : d ? (-.5 * (1 - f) ** 2 * a + (1.5 * f * f - 2 * f) * b + (-1.5 * f * f + f + .5) * c + .5 * f * f * e) * h : ((1 - f) ** 3 * a + (3 * f ** 3 - 6 * f * f + 4) * b + (-3 * f ** 3 + 3 * f * f + 3 * f + 1) * c + f ** 3 * e) / 6) / RUN_CM; }
  s(t, d = 0) { return this.bend(this.run.S, t, d); }
  u(t, d = 0) { return this.bend(this.run.U, t, d); }
  bits(t) { return this.run.F[clamp(Math.round(t * RUN_HZ), 0, this.n - 1)]; }
  // 출발선에서 s 미터를 지난 때
  when(s) { let a = 0, b = (this.n - 1) / RUN_HZ; if (this.s(b) < s) return null; for (let k = 0; k < 24; k++) { const m = (a + b) / 2; this.s(m) < s ? a = m : b = m; } return (a + b) / 2; }
}
if (typeof module !== 'undefined') module.exports = { Tight, runCode, runText, runRead, Tape, Replay, roadMark, RUN_HZ, RUN_CM };
