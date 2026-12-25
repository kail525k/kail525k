// 카메라로 찍은 느낌: 장면을 먼저 그린 뒤 움직임 흐림, 빛 번짐, 가장자리 어둠, 필름 입자를 더한다
class Film {
  constructor(ren) {
    this.ren = ren; this.on = true; this.calm = 0; const half = { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }; this.a = new THREE.WebGLRenderTarget(4, 4, { ...half, samples: 4, depthTexture: new THREE.DepthTexture(4, 4, THREE.UnsignedIntType) }); this.b = new THREE.WebGLRenderTarget(4, 4, { ...half, depthBuffer: false }); this.c = this.b.clone();
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.scene = new THREE.Scene(); this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.quad.frustumCulled = false; this.scene.add(this.quad); const vs = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}', mk = (fs, u, x = {}) => new THREE.ShaderMaterial({ vertexShader: vs, fragmentShader: 'varying vec2 v;' + fs, uniforms: u, depthTest: false, depthWrite: false, ...x });
    this.bright = mk('uniform sampler2D t;uniform vec2 p;void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++){vec2 o=vec2(float(i&1)*2.-1.,float(i>>1)*2.-1.)*p;c+=min(texture2D(t,v+o).rgb,vec3(6.));}c*=.25;float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(.85,1.9,l),1.);}', { t: { value: null }, p: { value: new THREE.Vector2() } });
    this.blur = mk('uniform sampler2D t;uniform vec2 d;void main(){vec3 c=texture2D(t,v).rgb*.196;c+=(texture2D(t,v+d*1.41).rgb+texture2D(t,v-d*1.41).rgb)*.297;c+=(texture2D(t,v+d*3.29).rgb+texture2D(t,v-d*3.29).rgb)*.094;c+=(texture2D(t,v+d*5.2).rgb+texture2D(t,v-d*5.2).rgb)*.011;gl_FragColor=vec4(c,1.);}', { t: { value: null }, d: { value: new THREE.Vector2() } });
    // 각 점이 한 장 전에는 화면 어디에 있었는지를 깊이로 되짚어, 그 길을 따라 섞는다. 선수(알파 0)는 카메라와 함께 달리므로 또렷하게 둔다
    this.out = mk(`uniform sampler2D t,g,z;uniform mat4 inv,old;uniform float k,time,asp;
      float h(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
      void main(){float d=texture2D(z,v).x;vec4 w=inv*vec4(vec3(v,d)*2.-1.,1.);vec4 q=old*vec4(w.xyz/w.w,1.);vec2 m=(v-(q.xy/q.w*.5+.5))*k;float l=length(m*vec2(asp,1.));m*=min(1.,.075/max(l,1e-5));vec4 c0=texture2D(t,v);vec3 s=c0.rgb;float n=1.;float body=1.-c0.a;float j=h(gl_FragCoord.xy+fract(time)*61.)-.5;
      for(int i=0;i<10;i++){float f=(float(i)+.5+j)/10.-.5;vec4 c=texture2D(t,clamp(v+m*f,.001,.999));float a=c.a;s+=c.rgb*a;n+=a;}vec3 c=mix(s/n,c0.rgb,smoothstep(.15,.7,body));
      c+=texture2D(g,v).rgb*.26;vec2 e=(v-.5)*vec2(min(asp,1.15),min(1./asp,1.15));c*=1.-.62*dot(e,e);c=pow(max(c,0.)*1.04,vec3(1.16));c=mix(vec3(dot(c,vec3(.2126,.7152,.0722))),c,1.22)*vec3(1.02,1.,.985);gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      gl_FragColor.rgb+=(h(gl_FragCoord.xy*1.31+fract(time*7.)*113.)-.5)*.030;}`, { t: { value: this.a.texture }, g: { value: this.b.texture }, z: { value: this.a.depthTexture }, inv: { value: new THREE.Matrix4() }, old: { value: new THREE.Matrix4() }, k: { value: 0 }, time: { value: 0 }, asp: { value: 1 } }); this.old = null;
  }
  size(w, h) { this.a.setSize(w, h); const q = [Math.max(2, w >> 2), Math.max(2, h >> 2)]; this.b.setSize(...q); this.c.setSize(...q); this.old = null; }
  pass(m, to) { this.quad.material = m; this.ren.setRenderTarget(to); this.ren.render(this.scene, this.cam); }
  render(scene, cam, dt, time) {
    const r = this.ren; SEEN.value = this.on ? 0 : 1; const F = scene.userData.far, draw = () => { if (!F) return r.render(scene, cam); cam.updateMatrixWorld(); F.look(cam); r.autoClear = true; if (F.off) r.clear(); else r.render(F.scene, F.eye); r.autoClear = false; r.clearDepth(); r.render(scene, cam); r.autoClear = true; }; if (!this.on) { r.setRenderTarget(null); draw(); return; } r.setRenderTarget(this.a); draw(); cam.updateMatrixWorld(); const vp = new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse), u = this.out.uniforms, b = this.b, c = this.c;
    this.bright.uniforms.t.value = this.a.texture; this.bright.uniforms.p.value.set(1 / this.a.width, 1 / this.a.height); this.pass(this.bright, b); for (const s of [1, 2.2]) { this.blur.uniforms.t.value = b.texture; this.blur.uniforms.d.value.set(s / b.width, 0); this.pass(this.blur, c); this.blur.uniforms.t.value = c.texture; this.blur.uniforms.d.value.set(0, s / b.height); this.pass(this.blur, b); }
    u.inv.value.copy(vp).invert(); u.old.value.copy(this.old || vp); u.k.value = this.still ? 0 : .021 * (1 - .42 * this.calm) / Math.max(dt, .004); u.time.value = time; u.asp.value = this.a.width / this.a.height; this.pass(this.out, null); this.old = vp;
  }
}
