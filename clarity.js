// 부드러움 맞추기. 한 장을 그리는 데 걸린 시간을 재어, 초당 60장이 나오는 가장 또렷한 화면을 찾아간다. 찾은 값은 적어 두고 다음에는 거기서 시작한다
// 한 단계는 [선명도, 나무를 자세히 그리는 반경, 움직임 흐림]. aim 까지는 60장을 위해 내려가고, 그 아래는 38장도 안 나오는 느린 기기만 내려간다
const ladder = (top, low, end, near) => { const L = [[top, near, true]]; let r = top; while (r > low * 1.03) L.push([r = Math.max(low, r * .86), near, true]); L.push([r, 17, true]); const aim = L.length - 1; while (r > end * 1.03) L.push([r = Math.max(end, r * .86), 17, r > .93]); return { L, aim }; };
class Clarity {
  // seen: 지난번에 찾아 둔 선명도. use: 단계를 화면에 적용하는 일, keep: 찾은 값을 적어 두는 일, free: 한 단계 올려 봐도 되는 때인가 (2 첫 화면, 1 굴 속, 0 달리는 중)
  constructor({ L, aim }, seen, use, keep, free) { const i = seen ? L.findIndex(q => q[0] <= seen * 1.01) : 0; Object.assign(this, { L, aim, use, keep, free, at: i < 0 ? L.length - 1 : i, list: [], skip: 50, dud: 0, home: 0, ok: 0, rest: 0, fail: [], tried: -1, prev: null, t: 0, stall: 0 }); }
  get now() { return this.L[this.at]; }
  // real: 앞 장면부터 지금까지의 시간[초]. away: 다른 창 뒤에 있는 동안은 브라우저가 일부러 늦추니 재지 않는다. busy: 다음 코스를 짓거나 영상을 찍느라 바빴던 장면은 뺀다
  add(real, busy, away) {
    if (away) { this.wait(12); return; } /* 막 돌아온 것이면 그냥 넘어가고, 여덟 장이나 이어서 이렇게 느리면 바로 가장 가벼운 단계로 */ if (real > .25) { if (real < .8 && ++this.stall > 7) this.go(this.L.length - 1); this.wait(6); return; } this.stall = 0; if (busy) return; if (this.skip > 0) { this.skip--; return; }
    const l = this.list; if (l.push(real) < 48) return; l.sort((a, b) => a - b); let t = 0; for (let i = 0; i < 43; i++) t += l[i]; l.length = 0; this.judge(t / 43); // 가끔 튀는 다섯 장은 뺀다
  }
  wait(n) { this.list.length = 0; this.skip = Math.max(this.skip, n); }
  judge(t) {
    this.t = t; /* 앞에서 한 단계 내린 것이 도움이 되었나 */ if (this.prev) { if (t > this.prev.t * .95) { if (!this.dud++) this.home = this.prev.at; } else this.dud = 0; this.prev = null; }
    if (t < 1 / 56) { this.dud = this.rest = 0; if (++this.ok === 3) this.keep(this.now[0]); if (this.ok > 8) this.tried = -1; /* 힘이 남을지 모르니 한참 부드러웠으면 한 단계 올려 본다. 첫 화면에서는 금방, 달리는 중에는 뜸하게. 두 번 버거웠던 단계는 다시 하지 않는다 */ if (this.at > 0 && this.ok >= [14, 8, 3][this.free()] && (this.fail[this.at - 1] || 0) < 2) { this.tried = this.at - 1; this.go(this.tried); } return; } this.ok = 0;
    if (this.tried === this.at) { this.go(this.at + 1); return; }
    /* 두 번 내려도 빨라지지 않으면 그림 탓이 아니다(화면이 초당 30장으로 묶였거나 계산이 느린 기기). 또렷한 화면으로 되돌리고 그만둔다 */ if (this.rest) { if (t < this.rest * 1.35) return; this.rest = 0; } if (this.dud > 1) { this.dud = 0; this.rest = t; this.go(this.home); this.keep(this.now[0]); return; }
    const end = t > 1 / 38 ? this.L.length - 1 : this.aim; if (this.at >= end) { /* 더 내릴 곳이 없으면 여기가 이 기기의 자리다 */ this.keep(this.now[0]); return; } this.prev = { t, at: this.at }; this.go(Math.min(end, this.at + (t > 1 / 34 ? 2 : 1)));
  }
  go(i) { if (i === this.at) return; /* 버거워서 내려온 자리는 세어 둔다. 막 올려 본 자리면 한 번, 잘 달리다 느려진 자리면 반 번 */ if (i > this.at) { this.fail[this.at] = (this.fail[this.at] || 0) + (this.tried === this.at ? 1 : .5); this.tried = -1; } this.at = i; this.ok = 0; this.list.length = 0; this.skip = 10; this.use(...this.now); }
}
if (typeof module !== 'undefined') module.exports = { ladder, Clarity };
