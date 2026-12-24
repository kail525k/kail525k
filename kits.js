// 여덟 나라의 유니폼. 실제 대표팀의 옷이나 상표를 옮기지 않고, 나라 색으로 새로 그린 것이다
// suit: 팔과 다리, side: 옆줄과 헬멧, base: 몸통 바탕, ink: 등의 나라 약자. art(x): 몸통 무늬(512 칸, 등과 가슴에 같은 높이로 이어진다)
const band = (x, c, a, b, w) => { x.fillStyle = c; x.beginPath(); x.moveTo(0, a); x.lineTo(512, b); x.lineTo(512, b + w); x.lineTo(0, a + w); x.fill(); }, wave = (x, c, y, w) => { x.fillStyle = c; x.beginPath(); x.moveTo(0, y); x.bezierCurveTo(170, y - 70, 330, y + 95, 512, y - 10); x.lineTo(512, y - 10 + w); x.bezierCurveTo(330, y + 95 + w, 170, y - 70 + w, 0, y + w); x.fill(); };
const KITS = {
  KOR: { suit: '#143a8c', side: '#f4f6f8', base: '#f6f7f9', ink: '#143a8c', y: 212, art(x) { wave(x, '#d3203a', 306, 50); wave(x, '#143a8c', 366, 50); } },
  NED: { suit: '#ef6417', side: '#1a2a57', base: '#f26a1b', ink: '#ffffff', y: 212, art(x) { band(x, '#b8202e', 306, 306, 26); band(x, '#ffffff', 332, 332, 26); band(x, '#1c3f8f', 358, 358, 26); } },
  JPN: { suit: '#1b2244', side: '#d1162c', base: '#f6f6f6', ink: '#1b2244', y: 330, art(x) { x.fillStyle = '#d1162c'; x.beginPath(); x.moveTo(0, 0); x.lineTo(512, 0); x.lineTo(512, 226); x.lineTo(0, 96); x.fill(); band(x, '#1b2244', 112, 242, 16); } },
  CHN: { suit: '#c3131b', side: '#ffd21c', base: '#d0141c', ink: '#ffd21c', y: 206, art(x) { x.strokeStyle = '#ffd21c'; x.lineWidth = 22; for (const y of [290, 336]) { x.beginPath(); x.moveTo(-10, y); x.lineTo(256, y + 74); x.lineTo(522, y); x.stroke(); } } },
  USA: { suit: '#1a2a5e', side: '#f2f4f7', base: '#f6f7f9', ink: '#1a2a5e', y: 246, art(x) { x.fillStyle = '#1a2a5e'; x.fillRect(0, 0, 512, 128); for (const y of [318, 366, 414]) band(x, '#c4203a', y + 34, y - 34, 24); } },
  CAN: { suit: '#17181c', side: '#d3182a', base: '#f6f6f6', ink: '#d3182a', y: 256, art(x) { x.fillStyle = '#d3182a'; x.fillRect(0, 0, 112, 512); x.fillRect(400, 0, 112, 512); band(x, '#17181c', 372, 372, 22); } },
  NOR: { suit: '#1c2b56', side: '#c8202f', base: '#c8202f', ink: '#ffffff', y: 212, art(x) { band(x, '#ffffff', 300, 300, 84); band(x, '#1c2b56', 318, 318, 48); } },
  ITA: { suit: '#0f57ad', side: '#f2f4f7', base: '#1267c4', ink: '#ffffff', y: 206, art(x) { band(x, '#118a4c', 330, 262, 34); band(x, '#ffffff', 364, 296, 34); band(x, '#cf2734', 398, 330, 34); } } };
const TEAMS = ['KOR', 'JPN', 'CHN', 'USA', 'CAN', 'NED', 'ITA', 'NOR'];
const panel = (x, code, k) => { x.save(); x.beginPath(); x.rect(0, 0, 512, 512); x.clip(); x.fillStyle = k.base; x.fillRect(0, 0, 512, 512); k.art(x); x.fillStyle = k.ink; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = 'italic 900 124px "Arial Black","Helvetica Neue",Roboto,Arial,sans-serif'; x.fillText(code, 252, k.y, 330); x.restore(); };
// 왼쪽 절반은 등, 오른쪽 절반은 가슴
const kitTex = code => KITS[code].tex ??= (() => { const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const x = c.getContext('2d'), k = KITS[code]; panel(x, code, k); x.translate(512, 0); panel(x, code, { ...k, y: k.y - 34 }); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; })();
