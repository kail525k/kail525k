// 여덟 나라의 국기. 가로 3, 세로 2로 맞춘 SVG 이고, 색과 자리는 나라마다 정한 규격을 따랐다
const FLAG = (() => {
  const box = (v, body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${v}">${body}</svg>`, rect = (x, y, w, h, c) => `<path fill="${c}" d="M${x} ${y}h${w}v${h}h${-w}z"/>`;
  // 별: 뾰족한 끝 하나가 a 쪽(도)을 본다
  const star = (x, y, r, a = -90) => 'M' + [0, 1, 2, 3, 4].map(i => { const t = (a + i * 144) * Math.PI / 180; return (x + r * Math.cos(t)).toFixed(2) + ' ' + (y + r * Math.sin(t)).toFixed(2); }).join('L') + 'Z';
  // 태극기의 괘: 가운데에서 모서리 쪽으로 막대 셋. b: 끊어진 막대(안쪽부터)
  const gwe = (deg, b) => `<g transform="rotate(${deg})">` + [19, 22, 25].map((y, i) => `<path stroke="#000" stroke-width="2" d="${b[i] ? `M-6-${y}H-.5M.5-${y}H6` : `M-6-${y}H6`}"/>`).join('') + '</g>';
  const S = {
    KOR: () => box('-36 -24 72 48', rect(-36, -24, 72, 48, '#fff') + gwe(-56.31, [0, 0, 0]) + gwe(56.31, [1, 0, 1]) + gwe(-123.69, [0, 1, 0]) + gwe(123.69, [1, 1, 1]) + '<g transform="rotate(-56.31)"><circle r="12" fill="#cd2e3a"/><path fill="#0047a0" d="M0-12A6 6 0 0 0 0 0A6 6 0 0 1 0 12A12 12 0 0 1 0-12Z"/></g>'),
    JPN: () => box('0 0 90 60', rect(0, 0, 90, 60, '#fff') + '<circle cx="45" cy="30" r="18" fill="#bc002d"/>'),
    CHN: () => box('0 0 30 20', rect(0, 0, 30, 20, '#ee1c25') + `<path fill="#ff0" d="${star(5, 5, 3) + [[10, 2], [12, 4], [12, 7], [10, 9]].map(([x, y]) => star(x, y, 1, Math.atan2(5 - y, 5 - x) * 180 / Math.PI)).join('')}"/>`),
    USA: () => { let s = ''; for (let r = 0; r < 9; r++) for (let c = 0; c < (r % 2 ? 5 : 6); c++) s += star(6.5 * (2 * c + 1 + r % 2), 7 * (r + 1), 4); return box('0 0 195 130', rect(0, 0, 195, 130, '#fff') + [0, 2, 4, 6, 8, 10, 12].map(i => rect(0, i * 10, 195, 10, '#b31942')).join('') + rect(0, 0, 78, 70, '#0a3161') + `<path fill="#fff" d="${s}"/>`); },
    CAN: () => box('0 0 7200 4800', rect(0, 0, 7200, 4800, '#fff') + rect(0, 0, 1750, 4800, '#d80621') + rect(5450, 0, 1750, 4800, '#d80621') + '<path fill="#d80621" transform="translate(3600 2400)scale(.86)translate(-4800 -2392)" d="M4890 4430l-45-863a95 95 0 0 1 111-98l859 151-116-320a65 65 0 0 1 20-73l941-762-212-99a65 65 0 0 1-34-79l186-572-542 115a65 65 0 0 1-73-38l-105-247-423 454a65 65 0 0 1-111-57l204-1052-327 189a65 65 0 0 1-91-27l-332-652-332 652a65 65 0 0 1-91 27l-327-189 204 1052a65 65 0 0 1-111 57l-423-454-105 247a65 65 0 0 1-73 38l-542-115 186 572a65 65 0 0 1-34 79l-212 99 941 762a65 65 0 0 1 20 73l-116 320 859-151a95 95 0 0 1 111 98l-45 863z"/>'),
    NED: () => box('0 0 3 2', rect(0, 0, 3, .67, '#ad1d25') + rect(0, .6667, 3, .67, '#fff') + rect(0, 1.3333, 3, .6667, '#1e4785')),
    ITA: () => box('0 0 3 2', rect(0, 0, 1.01, 2, '#008c45') + rect(1, 0, 1.01, 2, '#f4f9ff') + rect(2, 0, 1, 2, '#cd212a')),
    NOR: () => box('0 0 24 16', rect(0, 0, 24, 16, '#ba0c2f') + rect(6, 0, 4, 16, '#fff') + rect(0, 6, 24, 4, '#fff') + rect(7, 0, 2, 16, '#00205b') + rect(0, 7, 24, 2, '#00205b'))
  }, done = {};
  return code => done[code] ??= 'data:image/svg+xml,' + encodeURIComponent(S[code]());
})();
const flagImg = (code, alt = '') => { const i = new Image(); i.src = FLAG(code); i.alt = alt; i.draggable = false; return i; };
