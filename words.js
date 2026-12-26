const GAME = ['Speed Skating', 'Downhill'], PLACE = { kr: 'Daegwallyeong', ch: 'Furka Pass', jp: 'Shibu Pass' }, LAND = { kr: 'Korea', ch: 'Switzerland', jp: 'Japan' };
// 화면에 나오는 말. 게임의 글은 모두 영어다. 두 개가 묶인 말은 [글쇠로 할 때, 손가락으로 할 때]
const TH = r => ['st', 'nd', 'rd'][r - 1] || 'th', W = {
  load: 'Clearing the road', bad: 'The 3D view could not start. Please open this in an up-to-date Chrome or Safari.', scene: 'Ice road race. Steer with the left and right arrow keys',
  // 첫 화면
  how: ['Choose your country, then press an arrow key to start', 'Choose your country, then tap to start'], course: 'Choose a course', on: p => `Course: ${p}`, team: { KOR: 'Korea', JPN: 'Japan', CHN: 'China', USA: 'USA', CAN: 'Canada', NED: 'Netherlands', ITA: 'Italy', NOR: 'Norway' },
  help: [[['←', '→', 'steer'], ['↑', 'push hard, let go in bends'], ['space', 'tap to cut inside, hold to slow down']], [['R', 'start over'], ['N', 'another course'], ['C', 'film a clip'], ['H', 'hide this']]],
  // 달리는 동안
  steer: ['Steer with ← →', 'Press left or right to steer'], tipUp: ['Hold ↑ to push harder', 'Hold Push to go faster'], tipOff: ['Let go of ↑ before the bend', 'Let go of Push before the bend'], draft: ['Draft', 'Pass now'], tipSl: ['Tap SPACE to cut inside the bend', 'Tap Slide to cut inside the bend'], pad: ['Push', 'Slide'], off: 'START', dash: 'SPRINT', dashed: (n, p) => p ? `${n + TH(n)}  +${p}` : `Sprint ${n + TH(n)}`, close: 'Close!', fall: 'You fell', pass: n => `Passed ${n}`, rank: TH,
  // 결승과 멈춤
  result: r => r + TH(r), from: r => `You start ${r + TH(r)}`, pts: p => `+${p} points`, cup: n => `Tour, ${n} of 3`, champ: t => `${t} ${t === 'Netherlands' ? 'win' : 'wins'} the tour`, record: t => `${t}, your best time`, both: (t, b) => `${t}, your best is ${b}`,
  // 유령과 도전 링크
  mine: 'Your best run', foe: 'Your friend', gap: (g, friend) => `${Math.abs(g).toFixed(Math.abs(g) < .95 ? 2 : 1)} s ${g > 0 ? 'ahead of' : 'behind'} your ${friend ? 'friend' : 'best'}`, beat: (t, g) => `${t}, you beat your friend by ${g} s`, short: (t, g) => `${t}, your friend was ${g} s faster`,
  dare: 'Challenge a friend', back: 'Send your time back', again: 'Try again', copied: 'Link copied, send it to a friend', nocopy: 'This browser cannot copy the link', invite: (t, p) => `Can you beat my ${t} on ${p}?`, ghost: ['Ghost off', 'Ghost on'],
  foeHow: t => [`Your friend finished in ${t}. Press an arrow key to race them`, `Your friend finished in ${t}. Tap to race them`], oldHow: ['That challenge was set on an older road. Press an arrow key to race anyway', 'That challenge was set on an older road. Tap to race anyway'], next: 'Another course', menu: 'Title screen',
  hold: 'Paused', pause: 'Pause', go: 'Resume', re: 'Restart', view: ['View: skater', 'View: behind'], sound: ['Sound off', 'Sound on'], fine: 'The road follows the real pass, but the race is imaginary. Do not try it on a real road.',
  // 자료의 출처
  src: 'Road shape: © OpenStreetMap contributors. Terrain: SRTM (NASA, USGS); Copernicus DEM, © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018, provided under COPERNICUS by the European Union and ESA, all rights reserved; elevation tiles of the Geospatial Information Authority of Japan. All processed for this game. Sky, snow and rock scans: Poly Haven and ambientCG (CC0).',
  film: ['Film a clip', 'Filming', 'Stop', 'Clip ready', 'Save', 'This browser cannot film', 'Close']
};
