// 앞사람 바로 뒤에는 바람이 잔잔한 자리가 생긴다. 거기에 들어가면, 앞사람을 타고 갈라진 눈바람이 내 양옆으로 흘러가는 것이 보인다
function makeWake() {
  const tall = touch ? 16 : 28, low = touch ? 6 : 10, N = tall + low, K = 26, P = new Float32Array(N * K * 6), A = new Float32Array(N * K * 8), ix = [], rnd = (a, b) => a + Math.random() * (b - a);
  // 몸 높이로 흐르는 줄기(tall)와 얼음 위를 기는 넓은 눈바람(low). 넷에 하나는 넓고 옅은 안개라 줄기들을 한 덩어리로 묶어 준다. b: 앞사람 한가운데에서 비켜난 정도
  const lines = Array.from({ length: N }, (_, i) => { const flat = i >= tall, n = flat ? low / 2 : tall / 2, r = (i / 2 | 0) % n, soft = !flat && r % 4 === 2; return { o: i % 2 ? 1 : -1, flat, b: flat ? Math.random() : .15 + .55 * Math.random(), y: flat ? rnd(.035, .06) : .12 + 1.24 * (r + .2 + .6 * Math.random()) / n, w: flat ? rnd(.12, .28) : soft ? rnd(.10, .17) : rnd(.015, .042), a: flat ? rnd(.22, .40) : soft ? rnd(.15, .21) : rnd(.62, 1), s: rnd(0, 60), f: rnd(.75, 1.3) }; });
  for (let i = 0; i < N; i++) for (let j = 0; j < K; j++) { const a = (i * K + j) * 2; if (j) ix.push(a - 2, a - 1, a, a - 1, a + 1, a); for (const e of [0, 1]) { const q = (a + e) * 4; A[q + 2] = e * 2 - 1; A[q + 3] = lines[i].s; } }
  const g = new THREE.BufferGeometry(), pa = new THREE.BufferAttribute(P, 3), aa = new THREE.BufferAttribute(A, 4); pa.setUsage(THREE.DynamicDrawUsage); aa.setUsage(THREE.DynamicDrawUsage); g.setAttribute('position', pa); g.setAttribute('a', aa); g.setIndex(ix);
  // 선수를 또렷하게 두는 표시(알파)는 건드리지 않는다. 흰 눈 위에서도 보이도록 해를 등진 가장자리는 푸르게 칠한다
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, uniforms: { run: { value: 0 } }, vertexShader: 'attribute vec4 a;varying vec4 v;void main(){v=a;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec4 v;uniform float run;
    void main(){float s=v.y+run,n=.5+.27*sin(s*1.13+v.w*4.1)+.19*sin(s*2.71+v.w*9.3)+.12*sin(s*6.3+v.w*1.7),d=smoothstep(.30,.86,n),e=1.-v.z*v.z,h=fract(sin(dot(floor(vec2(s*20.,v.z*3.)),vec2(12.9898,78.233)))*43758.5453);
      gl_FragColor=vec4(mix(vec3(.46,.60,.82),vec3(1.16,1.18,1.22),smoothstep(-.35,.75,v.z*.5+d*1.1-.25)),v.x*e*(.46+.54*d)*(.88+.12*h));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` }), q = new THREE.Mesh(g, m); q.frustumCulled = false; q.visible = false; q.renderOrder = 6; scene.add(q);
  let k = 0, run = 0, gap = 3, lead = null, du = 0; const F = Array.from({ length: K }, () => ({})), X = new Float32Array(K * 3);
  return { get k() { return k; }, clear() { k = 0; run = 0; lead = null; q.visible = false; }, step(dt, m_, eye) {
    const on = m_.drafting && m_.lead && race.began && !m_.done && m_.down <= 0 && m_.v > 8; /* 앞사람이 바뀌면 잦아들었다가 새 앞사람에게서 다시 인다 */ if (on && lead !== m_.lead && k < .15) { lead = m_.lead; gap = lead.s - m_.s; du = clamp(m_.u - lead.u, -1.1, 1.1); } const same = on && lead === m_.lead; /* 옆으로 빠져나올수록 옅어져, 앞사람을 가리지 않는다 */ k = ease(k, same ? sst(.04, .45, m_.tow) * (1 - .7 * sst(.55, 1.05, Math.abs(m_.u - lead.u))) : 0, same ? 6 : 8, dt); run += m_.v * .85 * dt; q.visible = k > .012 && !!lead; if (!q.visible) return;
    gap = ease(gap, clamp(lead.s - m_.s, .9, 7), 6, dt); du = ease(du, clamp(m_.u - lead.u, -1.1, 1.1), 8, dt); m.uniforms.run.value = run;
    const front = 1.7, back = gap + 1.5; for (let j = 0; j < K; j++) { const t = j / (K - 1), z = front - t * (front + back), p = at(clamp(lead.s + z, 0, LEN - 1)), w = sst(0, -gap, z), f = F[j]; f.z = z; f.x = p.x; f.y = p.y; f.zz = p.z; f.c = Math.cos(p.h); f.s = Math.sin(p.h); f.u = lead.u + du * w; { const l = clamp(mix(lead.lean, m_.lean, w), -1, 1) * .92; f.ls = Math.sin(l); f.lc = Math.cos(l); } f.open = sst(1.3, -.05, z); f.wide = sst(-.1, -Math.min(gap, 2.6), z); f.tail = sst(-gap - .2, -back, z); f.a = k * sst(0, .16, t) * sst(1, .70, t); }
    for (let i = 0; i < N; i++) { const l = lines[i], R0 = l.flat ? .50 : .38;
      for (let j = 0; j < K; j++) { const f = F[j], x = l.o * (mix(.05 + .36 * l.b, R0 + .22 * l.b, f.open) + (l.flat ? .42 : .26 + .16 * l.b) * f.wide - .30 * f.tail) + (.012 + .055 * f.wide) * Math.sin(f.z * 1.9 * l.f + clock * 5.5 * l.f + l.s), y0 = l.y + (l.flat ? 0 : .10 * f.open * (1 - f.wide) + (.012 + .05 * f.wide) * Math.sin(f.z * 1.3 * l.f + clock * 4.1 + l.s * 2)), /* 몸이 기운 만큼 바람의 단면도 함께 기운다 */ y = l.flat ? y0 : Math.max(.04, y0 * f.lc - x * f.ls), u = f.u + (l.flat ? x : x * f.lc + y0 * f.ls); X[j * 3] = f.x + f.c * u; X[j * 3 + 1] = f.y + y; X[j * 3 + 2] = f.zz + f.s * u; }
      for (let j = 0; j < K; j++) { const f = F[j], a = Math.max(0, j - 1) * 3, b = Math.min(K - 1, j + 1) * 3, x = X[j * 3], y = X[j * 3 + 1], z = X[j * 3 + 2], ex = eye.x - x, ey = eye.y - y, ez = eye.z - z, far = Math.hypot(ex, ey, ez), o = (i * K + j) * 2; let sx = f.c, sy = 0, sz = f.s;
        if (!l.flat) { const tx = X[b] - X[a], ty = X[b + 1] - X[a + 1], tz = X[b + 2] - X[a + 2]; sx = ty * ez - tz * ey; sy = tz * ex - tx * ez; sz = tx * ey - ty * ex; const r = 1 / (Math.hypot(sx, sy, sz) || 1); sx *= r; sy *= r; sz *= r; }
        const w = l.w * (.55 + .75 * f.wide), al = f.a * l.a * sst(1.9, 3.3, far); for (const e of [0, 1]) { const c = (e * 2 - 1) * w, n = (o + e) * 3; P[n] = x + sx * c; P[n + 1] = y + sy * c; P[n + 2] = z + sz * c; A[(o + e) * 4] = al; A[(o + e) * 4 + 1] = f.z * l.f; } } }
    pa.needsUpdate = aa.needsUpdate = true;
  } };
}
