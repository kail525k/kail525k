{
const $=i=>document.getElementById(i),R=Math.random,PI=Math.PI,V=(x,y,z)=>new THREE.Vector3(x,y,z);
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),lerp=(a,b,t)=>a+(b-a)*t,ease=t=>t*t*(3-2*t),pick=a=>a[R()*a.length|0];
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;

/* ---------- 소리 ---------- */
let ac,out,sizz,noiseBuf,sound=true;
function audio(){
  if(ac)return ac.resume&&ac.resume();
  try{
    ac=new (window.AudioContext||window.webkitAudioContext)();out=ac.createGain();out.gain.value=sound?.7:0;
    const lim=ac.createDynamicsCompressor();lim.threshold.value=-9;lim.knee.value=6;lim.ratio.value=8;lim.attack.value=.002;lim.release.value=.12;loadSfx();out.connect(lim);lim.connect(ac.destination);
    noiseBuf=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate);const d=noiseBuf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=(R()*2-1)*(R()<.02?1:.45);
    const s=ac.createBufferSource(),f=ac.createBiquadFilter();s.buffer=noiseBuf;s.loop=true;f.type='highpass';f.frequency.value=3800;sizz=ac.createGain();sizz.gain.value=.05;s.connect(f);f.connect(sizz);sizz.connect(out);s.start();
  }catch(e){ac=null}
}
function tone(f,d,type='square',v=.12,to=f,at=0){if(!ac)return;const t=ac.currentTime+at,o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(Math.max(20,to),t+d);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g);g.connect(out);o.start(t);o.stop(t+d)}
function hiss(d=.4,v=.4,fq=3000,type='highpass'){if(!ac)return;const t=ac.currentTime,s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain();s.buffer=noiseBuf;f.type=type;f.frequency.value=fq;g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+d);s.connect(f);f.connect(g);g.connect(out);s.start(t,R());s.stop(t+d)}
// 녹음 기반 소리. 못 읽는 브라우저에서는 play()가 false를 돌려주고 아래 합성음이 대신 난다
const SB={},lastS={};
function loadSfx(){for(const k in SFX64){const b=atob(SFX64[k]),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);
  ac.decodeAudioData(u.buffer,B=>{const c=B.getChannelData(0);let i=0,m=0;for(const v of c)m=Math.max(m,Math.abs(v));while(i<c.length&&Math.abs(c[i])<m*.03)i++;SB[k]={B,at:Math.max(0,i/B.sampleRate-.001)}},()=>{})}}
function play(k,vol=1,rate=1,n=0){if(!ac)return true;if(n){let i;do i=1+(R()*n|0);while(n>1&&i===lastS[k]);lastS[k]=i;k+=i}const q=SB[k];if(!q)return false;
  const s=ac.createBufferSource(),g=ac.createGain();s.buffer=q.B;s.playbackRate.value=rate*(.97+R()*.06);g.gain.value=vol;s.connect(g);g.connect(out);s.start(0,q.at);return true}
const duck=()=>{if(sizz){const t=ac.currentTime;sizz.gain.cancelScheduledValues(t);sizz.gain.setValueAtTime(.008,t);sizz.gain.linearRampToValueAtTime(.05,t+.35)}};
const sfx={
  swing(){play('swing',.55,1,2)},
  big(){duck();if(!play('big',1.15,1,2)){sfx.boom0();sfx.head0()}play('boing',.4)},
  thud(){play('thud',1)||sfx.boom0()},
  fly(){play('fly',.7)||tone(300,.7,'sine',.3,1500)},
  slap(){duck();play('slap',1.05,1,2)||sfx.head0()},
  launch(){play('launch',1.2)||sfx.boom0()},
  pop(n=0){play('pop',.8,1+Math.min(n,14)*.05)||tone(660+n*40,.15,'triangle',.3,1300)},
  flip(){if(play('flip',.8,1,2)){hiss(.5,.38);return}tone(260,.12,'triangle',.25,620);hiss(.5,.45)},
  clang(){duck();if(play('clang',1,1,3))return;tone(1900,.35,'triangle',.3,1750);tone(2730,.5,'sine',.22,2600);hiss(.1,.4,5000)},
  head(c=0){duck();if(play('head',1.05,1+Math.min(c,12)*.032,6))return;sfx.head0()},
  head0(){tone(980,.09,'square',.2,520);tone(310,.22,'triangle',.4,130);hiss(.05,.4,2500)},
  bonk(){if(play('miss',.85))return;tone(170,.25,'square',.2,60)},
  talk(mad){for(let i=0;i<5;i++)tone((mad?150:210)+R()*90,.07,mad?'sawtooth':'triangle',mad?.12:.14,140,i*.075)},
  hit(){if(play('swat',1,1,2))return;tone(420,.16,'square',.16,900);hiss(.15,.4,900,'bandpass')},
  boom(){if(play('boom',1))return;sfx.boom0()},
  boom0(){tone(120,1,'sawtooth',.35,28);hiss(1,.7,500,'lowpass')},
  win(){play('tada',.8);[523,659,784,1047,1319].forEach((f,i)=>tone(f,.4,'triangle',.22,f,i*.11))}
};
const buzz=n=>{try{navigator.vibrate&&navigator.vibrate(n)}catch(e){}};
let song=0,beat=0,beatT=0; // 0 없음, 1 습격, 2 보스
function music(dt){if(!song||!ac)return;beatT-=dt;if(beatT>0)return;beatT+=song==1?.135:.15;const b=beat++%16;
  const bass=song==1?[98,0,98,0,147,0,98,0,110,0,110,0,165,0,147,0]:[55,55,0,55,65,0,55,0,55,55,0,55,49,0,46,0];
  if(bass[b])tone(bass[b],.16,song==1?'triangle':'sawtooth',song==1?.24:.15);
  if(b%8==0)tone(150,.12,'sine',.5,45);if(b%8==4)hiss(.12,.22,1800);if(b%2)hiss(.03,.08,7000);
  if(song==1&&[0,3,6,10,12].includes(b))tone([392,440,523,587,659][(beat*7>>3)%5],.12,'square',.05);
  if(song==2&&b%4==2)tone([220,233,207,220][(beat>>4)%4],.2,'square',.05)}

/* ---------- 무대 ---------- */
let VW=390,VH=780;const canvas=$('c');let ren;try{ren=new THREE.WebGLRenderer({canvas,antialias:true})}catch(e){$('load').textContent='이 브라우저는 3D를 못 켭니다. 크롬이나 사파리에서 열어 주세요';throw e}
ren.setPixelRatio(Math.min(devicePixelRatio||1,1.8));ren.shadowMap.enabled=true;ren.shadowMap.type=THREE.PCFSoftShadowMap;
const scene=new THREE.Scene();scene.background=new THREE.Color('#1f7a70');
const cam=new THREE.PerspectiveCamera(46,1,.05,60),eye=V(0,2.3,3.5),look=V(0,.25,-.7),eyeT=eye.clone(),lookT=look.clone();let camK=3,shake=0;
const hemi=new THREE.HemisphereLight('#fff6e0','#b98a78',.6),sun=new THREE.DirectionalLight('#fff0d2',.52);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);
Object.assign(sun.shadow.camera,{left:-5,right:5,top:6,bottom:-5,near:1,far:20});sun.shadow.bias=-.0015;sun.shadow.normalBias=.02;
const fire=new THREE.PointLight('#ff7a2a',.7,5,2);scene.add(hemi,sun,sun.target,fire);
const grad=new THREE.DataTexture(new Uint8Array([120,190,240,255]),4,1,THREE.LuminanceFormat);grad.minFilter=grad.magFilter=THREE.NearestFilter;grad.needsUpdate=true;
const mats={};const M=(c,o)=>o?new THREE.MeshToonMaterial({color:c,gradientMap:grad,...o}):mats[c]||(mats[c]=new THREE.MeshToonMaterial({color:c,gradientMap:grad}));
const glow=c=>new THREE.MeshBasicMaterial({color:c});
function add(p,geo,mat,x=0,y=0,z=0,sh=1){const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.castShadow=!!sh;m.receiveShadow=true;p.add(m);return m}
const cyl=(a,b,h,n=28)=>new THREE.CylinderGeometry(a,b,h,n),box=(x,y,z)=>new THREE.BoxGeometry(x,y,z),ball=(r,n=20)=>new THREE.SphereGeometry(r,n,n*.7|0);
function tex(w,h,f){const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.anisotropy=4;return t}

/* 삼겹살 결: 살코기와 비계가 길이 방향으로 층층이 */
function pork(lean,fat,edge,char){return tex(512,256,(g,w,h)=>{
  g.fillStyle=lean;g.fillRect(0,0,w,h);
  const band=(y,t,c,s)=>{g.fillStyle=c;g.beginPath();for(let x=0;x<=w;x+=8)g.lineTo(x,y+Math.sin(x*.018+s)*9+Math.sin(x*.05+s*3)*4);for(let x=w;x>=0;x-=8)g.lineTo(x,y+t+Math.sin(x*.021+s+1)*8);g.fill()};
  band(-14,40,edge,0);band(28,34,fat,1);band(98,24,fat,2.4);band(150,38,fat,4);band(222,40,fat,5.2);
  let q=7;const r=()=>(q=q*16807%2147483647)/2147483647;
  g.globalAlpha=.28;g.strokeStyle=fat;g.lineWidth=2.5;for(let i=0;i<46;i++){const x=r()*w,y=r()*h;g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+18,y+r()*12-6,x+36+r()*30,y+r()*10-5);g.stroke()}
  if(char){g.globalAlpha=char;g.strokeStyle='#3a1508';g.lineWidth=15;g.lineCap='round';for(let x=-60;x<w+80;x+=66){g.beginPath();g.moveTo(x,-10);g.lineTo(x+56,h+10);g.stroke()}
    g.globalAlpha=char*.5;for(let i=0;i<40;i++){g.fillStyle='#4a1c0a';g.beginPath();g.ellipse(r()*w,r()*h,5+r()*16,3+r()*8,0,0,7);g.fill()}}
})}
const porkT=[pork('#e8716c','#ffe9df','#f3c9ae',0),pork('#d08a68','#f7dcb4','#e2ac7a',.12),pork('#b4622c','#f0be6e','#cf8436',.62),pork('#5e2c17','#94602f','#4a2010',.9)];
const porkM=porkT.map(t=>M('#ffffff',{map:t})),rim=[M('#f2a093'),M('#e2ab7c'),M('#c9792f'),M('#5a2a14')];
const meatGeo=(()=>{const g=box(.84,.085,.36);const b=new THREE.BoxGeometry(.84,.085,.36,16,1,6),p=b.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i);p.setZ(i,z*(1+.09*Math.sin(x*9))+.025*Math.sin(x*6+1));p.setY(i,p.getY(i)+.014*Math.sin(x*14+z*8));p.setX(i,x+.02*Math.sin(z*18))}b.computeVertexNormals();return b})();
const cookIx=c=>c<.3?0:c<.75?1:c<2.6?2:3;
class Meat{
  constructor(p,x,z,rot){this.g=new THREE.Mesh(meatGeo,[rim[0],rim[0],porkM[0],porkM[0],rim[0],rim[0]]);this.g.castShadow=true;this.g.receiveShadow=true;this.g.rotation.order='YXZ';this.g.rotation.y=rot;this.g.position.set(x,.13,z);p.add(this.g);this.home=this.g.position.clone();this.cook=[0,.55+R()*.4];this.up=0;this.busy=0;this.n=0;this.paint()}
  paint(){const a=this.g.material,A=cookIx(this.cook[0]),B=cookIx(this.cook[1]);a[2]=porkM[A];a[3]=porkM[B];const s=rim[Math.min(3,(A+B)>>1)];a[0]=a[1]=a[4]=a[5]=s}
  step(dt){if(!this.busy){this.cook[1-this.up]+=dt*.2;this.paint();this.lift=lerp(this.lift||0,hover===this?.07:0,1-Math.exp(-dt*18));this.g.position.y=this.home.y+this.lift+Math.sin(T*22+this.home.x*9)*.0035}}
  flip(high=1){if(this.busy)return false;this.busy=1;this.n++;const from=this.up*PI,s=R()<.5?-1:1;this.up=1-this.up;
    tween(.42,t=>{this.g.rotation.x=from+PI*s*ease(t);this.g.position.y=this.home.y+Math.sin(t*PI)*.75*high},()=>{this.g.rotation.x=this.up*PI;this.g.position.copy(this.home);this.busy=0;const p=this.g.getWorldPosition(V());burst(p,7,'#ffd98a',1.5)});return true}
}

/* 사람 */
const skinA=['#f3bd94','#eaae84','#f7cba6'];
function person(o){
  const root=new THREE.Group(),g=new THREE.Group(),h=new THREE.Group(),skin=M(o.skin||pick(skinA),{}),dark=M('#1d1210');
  const pts=[[0,0],[.5,.02],[.6,.3],[.58,.7],[.42,1.08],[.17,1.22],[0,1.24]].map(a=>new THREE.Vector2(...a));
  const body=add(g,new THREE.LatheGeometry(pts,24),M(o.shirt),0,-1);body.scale.z=.78;
  add(g,cyl(.16,.18,.25,14),skin,0,.27,0);h.position.y=.72;g.add(h);
  const hd=add(h,ball(.44,26),skin);hd.scale.set(1,1.1,.95);
  for(const s of[-1,1]){add(h,ball(.1,10),skin,s*.44,-.02,0);}
  const eyes=[],brow=[],strand=[];let tie=null;
  for(const s of[-1,1]){const e=add(h,ball(.052,10),dark,s*.155,.05,.39,0);e.scale.y=1.35;eyes.push(e);const b=add(h,box(.19,.045,.05),M(o.hair||'#1d1210'),s*.17,.2,.4,0);brow.push(b)}
  add(h,ball(.062,10),skin,0,-.05,.44);
  const mouth=add(h,new THREE.TorusGeometry(.085,.02,8,16,PI),M('#7a2018'),0,-.2,.39,0);mouth.rotation.z=PI;
  const shout=add(h,ball(.11,14),M('#6a1410'),0,-.23,.35,0);shout.visible=false;
  const hair=M(o.hair||'#1d1210');
  if(o.bald){for(const s of[-1,1]){const x=add(h,ball(.2,14),hair,s*.36,.08,-.1);x.scale.set(.5,1,1.3)}for(let i=0;i<3;i++){const c=add(h,new THREE.TorusGeometry(.4,.012,6,18,PI*.8),hair,0,.1,.02+i*.07);c.rotation.z=.35;strand.push(c)}}
  else{const c=add(h,new THREE.SphereGeometry(.475,24,14,0,PI*2,0,PI*.5),hair,0,.09,-.05);c.rotation.x=-.28;if(o.long){const l=add(h,ball(.4,18),hair,0,-.2,-.2);l.scale.set(1.15,1.4,.7)}if(o.bun)add(h,ball(.2,14),hair,0,.6,-.08);if(o.perm)for(let i=0;i<11;i++){const a=i/10*PI;add(h,ball(.16,10),hair,Math.cos(a)*.44,.12+Math.sin(a)*.38,.02)}}
  root.add(g);const gl=new THREE.Group();h.add(gl);if(o.glasses)for(const s of[-1,1])add(gl,new THREE.TorusGeometry(.115,.018,8,20),dark,s*.16,.05,.43,0);
  if(o.tie){const t=add(g,box(.13,.55,.04),M('#d92b1f'),0,-.25,.47);t.rotation.x=-.1;tie=t}
  if(o.apron){add(g,box(.78,.85,.06),M('#ffd23e'),0,-.5,.46)}
  const band=add(h,new THREE.TorusGeometry(.455,.05,8,28),M('#d92b1f'),0,.27,0);band.rotation.x=PI/2;band.visible=false;const tail=add(band,box(.1,.42,.03),M('#d92b1f'),.4,.15,.25);tail.rotation.set(PI/2,0,.2);
  const arms=[];for(const s of[-1,1]){const a=new THREE.Group();a.position.set(s*.5,-.05,.05);const m=add(a,cyl(.13,.11,.75,12),M(o.shirt),0,-.3,0);add(a,ball(.14,12),skin,0,-.7,0);a.rotation.set(-1.0,0,s*.12);g.add(a);arms.push(a)}
  const lumps=[[0,.52,.12],[-.24,.46,.1],[.24,.46,.1],[0,.72,.1],[0,.89,.09],[0,1.03,.08]].map(a=>{const l=add(h,ball(.13,14),M('#ff6a55'),...a);l.visible=false;return l});
  const plaster=new THREE.Group();plaster.position.set(.2,.29,.37);plaster.rotation.set(-.55,.4,0);h.add(plaster);for(const a of[.7,-.7])add(plaster,box(.27,.085,.03),M('#fff6e2'),0,0,0,0).rotation.z=a;
  const shiner=add(h,ball(.12,14),M('#8a5aa8'),-.155,.05,.335,0);shiner.scale.z=.5;
  const orbit=new THREE.Group();orbit.position.y=.62;h.add(orbit);for(let i=0;i<4;i++){const a=i/4*PI*2;add(orbit,new THREE.OctahedronGeometry(.085),glow('#ffe25a'),Math.cos(a)*.6,0,Math.sin(a)*.6,0)}
  const me={strand,tie,gl,g:root,body:g,h,arms,lumps,hits:0,ko:0,koH:1,dizzy:0,spin:0,mute:0,ow:0,cool:0,side:1,band,eyes,mad:0,madT:0,talk:0,seed:R()*9,
    step(dt){this.mad=lerp(this.mad,this.madT,1-Math.exp(-dt*6));this.talk=Math.max(0,this.talk-dt);
      brow.forEach((b,i)=>{b.rotation.z=(i?1:-1)*this.mad*.55;b.position.y=.21-this.mad*.045});skin.color.set(o.skin||me.sk).lerp(red,this.mad*.62);
      const sp=this.talk>0&&Math.sin(T*26)>-.2;shout.visible=sp;mouth.visible=!sp;mouth.rotation.z=this.mad>.4?0:PI;mouth.position.y=this.mad>.4?-.26:-.2;
      h.rotation.z=Math.sin(T*1.5+this.seed)*.05+(this.mad>.8?Math.sin(T*50)*.02:0);h.rotation.x=.12+Math.sin(T*1.1+this.seed)*.04;
      this.ow=Math.max(0,this.ow-dt*1.7);this.cool-=dt;const k=this.ow,w=Math.sin((1-k)*24)*k;h.scale.set(1+k*k*.55+w*.1,1-k*k*.58-w*.12,1+k*k*.55);h.rotation.z+=w*.55*this.side;h.rotation.x+=k*k*.45;h.position.y=.72-k*k*.34;h.rotation.y=k*k*this.spin*this.side;
      this.mute-=dt;this.dizzy=Math.max(0,this.dizzy-dt);orbit.visible=this.dizzy>0;orbit.rotation.y+=dt*7;if(this.dizzy>0)h.rotation.z+=Math.sin(T*6)*.14;
      gl.rotation.z=this.hits>1?.42*this.side:0;gl.position.y=this.hits>1?-.05:0;shiner.visible=this.hits>3;plaster.visible=this.kos>0;
      // 의자에서 날아갔다가 기어 올라온다
      if(this.ko>0){this.ko-=dt;const t=2.7-this.ko,B=g;if(t<1){B.position.set(this.side*t*.35,Math.sin(t*PI)*1.5*this.koH+(this.y0||0)*(1-t)-t*t*1.7,-t*.9);B.rotation.set(-t*PI*2.5,0,this.side*t*2)}
        else if(t<1.8){if(!this.thud){this.thud=1;shake=Math.max(shake,.4);sfx.thud();burst(g.getWorldPosition(V()).add(V(0,1,0)),16,'#fff3d9',4)}B.position.set(this.side*.35,-1.7,-.9);B.rotation.set(-PI/2,0,0)}
        else{const u=ease(clamp((t-1.8)/.8));B.position.set(this.side*.35*(1-u),-1.7*(1-u),-.9*(1-u));B.rotation.set(-.5*(1-u),0,Math.sin(t*22)*.08*(1-u))}
        if(this.ko<=0){B.position.set(0,0,0);B.rotation.set(0,0,0)}}eyes.forEach(e=>e.scale.y=k>.25?.25:1.35);
      lumps.forEach((l,i)=>{l.visible=this.hits>i;l.scale.setScalar(Math.min(1.5,.6+(this.hits-i)*.15))})}};
  me.sk='#'+skin.color.getHexString();me.reset=()=>{strand.forEach(c=>c.visible=true);if(tie){tie.scale.y=1;tie.position.y=-.25}Object.assign(me,{hits:0,kos:0,ow:0,ko:0,dizzy:0,mute:0,cool:0});g.position.set(0,0,0);g.rotation.set(0,0,0)};me.kos=0;return me}
const red=new THREE.Color('#e8301c');

/* 집게 */
function tongs(col='#dfe6e8'){const g=new THREE.Group();g.arms=[];const m=M(col);for(const s of[-1,1]){const a=new THREE.Group();const b=add(a,box(.055,.02,1.15),m,0,0,.6);const t=add(a,box(.12,.03,.2),m,0,0,1.22);a.rotation.x=s*.1;a.position.y=s*.012;g.add(a);g.arms.push(a)}add(g,cyl(.045,.045,.12,12),M('#d92b1f'),0,0,.02).rotation.z=PI/2;return g}

/* 식탁 */
const steel=M('#c9d2d2'),white=M('#fbfaf3'),black=M('#2c2523');
const coalT=tex(256,256,(g,w)=>{g.fillStyle='#3a0d06';g.fillRect(0,0,w,w);for(let i=0;i<120;i++){const x=R()*w,y=R()*w,r=9+R()*17,k=g.createRadialGradient(x,y,1,x,y,r);k.addColorStop(0,pick(['#ffd23e','#ff8a1e','#ff5a14']));k.addColorStop(1,'rgba(120,20,5,0)');g.fillStyle=k;g.fillRect(x-r,y-r,r*2,r*2)}});
const coalM=new THREE.MeshBasicMaterial({map:coalT});
const tables=[],folks=[];
function table(x,z,drum,guests,main){
  const g=new THREE.Group();g.position.set(x,0,z);scene.add(g);
  add(g,cyl(1.05,1.05,2.1,32),M(drum),0,-1.17);for(const y of[-.6,-1.4]){const r=add(g,new THREE.TorusGeometry(1.06,.05,8,36),M(drum),0,y);r.rotation.x=PI/2}
  const top=add(g,new THREE.RingGeometry(1.03,1.95,56),steel);top.rotation.x=-PI/2;top.position.y=0;add(g,new THREE.CylinderGeometry(1.95,1.95,.1,56,1,true),M('#9aa6a6'),0,-.05);
  const co=add(g,new THREE.CircleGeometry(1.04,40),coalM,0,-.075,0,0);co.rotation.x=-PI/2;
  const rg=add(g,new THREE.TorusGeometry(1.06,.06,10,48),black,0,.03);rg.rotation.x=PI/2;
  for(let i=-6;i<=6;i++){const u=i*.155,l=2*Math.sqrt(1.1-u*u);add(g,box(.028,.028,l),black,u,.05,0,0)}
  const dish=(a,r,c,n)=>{const d=new THREE.Group();d.position.set(Math.cos(a)*1.5,.02,Math.sin(a)*1.5);g.add(d);add(d,cyl(r,r*.72,.12,22),white,0,.06);for(let i=0;i<n;i++){const q=add(d,ball(.075,8),M(pick(c)),(R()-.5)*r,.13+R()*.05,(R()-.5)*r);q.scale.y=.6}};
  dish(.55,.27,['#c8281a','#e04a26','#f3d9b8'],12);dish(1.12,.2,['#fff3d0','#f4e2ae'],9);dish(2.05,.2,['#8c3a16','#a64a1c'],5);dish(2.65,.27,['#c8281a','#5fa03a','#e8e6c4'],12);
  const b=new THREE.Group();b.position.set(Math.cos(-.35)*1.6,0,Math.sin(-.35)*1.6);g.add(b);
  add(b,new THREE.LatheGeometry([[0,0],[.14,.01],[.145,.42],[.06,.6],[.055,.76],[0,.77]].map(a=>new THREE.Vector2(...a)),20),M('#2f9e4f'));add(b,cyl(.15,.15,.2,20),white,0,.24,0,0);add(b,cyl(.06,.06,.05,12),steel,0,.78);
  const lf=new THREE.Group();lf.position.set(Math.cos(3.5)*1.55,.05,Math.sin(3.5)*1.55);g.add(lf);for(let i=0;i<6;i++){const l=add(lf,ball(.27,12),M(i%2?'#6fb23c':'#4f9632'),(R()-.5)*.2,.03+i*.03,(R()-.5)*.2);l.scale.set(1,.16,.8);l.rotation.set(R()*.5,R()*6,R()*.5)}
  for(const a of[-.75,3.95]){add(g,cyl(.1,.085,.24,16),M('#f6c23c'),Math.cos(a)*1.55,.12,Math.sin(a)*1.45);add(g,cyl(.1,.1,.06,16),white,Math.cos(a)*1.55,.26,Math.sin(a)*1.45)}
  const duct=new THREE.Group();duct.position.y=2.75;g.add(duct);add(duct,new THREE.CylinderGeometry(.18,.62,.5,28,1,true),M('#d8dfdf',{side:2}),0,0);for(let i=0;i<15;i++)add(duct,cyl(.19+(i%2)*.025,.19+(i%2)*.025,.28,16),M(i%2?'#c2cccc':'#dfe6e6'),0,.38+i*.26,0,0);
  const t={g,duct,x,z,meats:[],guests:[]};
  const spots=main?[[-.46,-.55],[.46,-.55],[-.5,0],[.5,0],[-.46,.55],[.46,.55]]:[[-.47,-.32],[.47,-.32],[-.47,.32],[.47,.32]];
  spots.forEach(([a,c])=>t.meats.push(new Meat(g,a,c,(R()-.5)*.25)));
  guests.forEach(([o,gx,gz,ry])=>{const p=person(o);p.g.position.set(gx,.42,gz);p.g.rotation.y=ry||0;g.add(p.g);p.base=p.g.position.clone();t.guests.push(p);folks.push(p);add(g,cyl(.42,.36,.16,20),M('#d92b1f'),gx,-.85,gz);add(g,cyl(.07,.07,1.3,8),black,gx,-1.5,gz)});
  tables.push(t);return t}
const SIDE=[-1.22,-2.2,.32],SIDE2=[1.22,-2.2,-.32];
const main=table(0,0,'#2c62a8',[[{shirt:'#f6f7fb',bald:1,glasses:1,tie:1,skin:'#f0b48a'},0,-2.55],[{shirt:'#e9a13a',long:1},...SIDE],[{shirt:'#5a6fb8',glasses:1},...SIDE2]],1);
const boss=main.guests[0];
table(8.4,-1,'#d2542c',[[{shirt:'#f29ab0',long:1},-.95,-2.3,.3],[{shirt:'#2f3d5c'},.95,-2.3,-.3]]);
table(8.4,-9,'#2f8f5a',[[{shirt:'#7d8a55',hair:'#6b6b6b'},0,-2.5]]);
table(0,-9.4,'#c8a52e',[[{shirt:'#b06bc0',perm:1,hair:'#d9d6d2'},-.95,-2.3,.3],[{shirt:'#ff8a5a',bun:1},.95,-2.3,-.3]]);
table(-8.4,-9,'#a83a5e',[[{shirt:'#ff4f7a',hair:'#f2c14a',long:1},0,-2.5]]);
table(-8.4,-1,'#4a4fa0',[[{shirt:'#ffffff',tie:1},-1.2,-2.15,.4],[{shirt:'#dfe8ff',tie:1,glasses:1},0,-2.55],[{shirt:'#ffffff',tie:1,hair:'#4a2a18'},1.2,-2.15,-.4]]);
const raid=[
  {n:'소개팅 중인 테이블',l:['저희… 소개팅 중인데요?','오빠 아는 사람이야?','이분 누구세요?!'],e:'…저분이 더 재밌으신데요'},
  {n:'혼자 온 아저씨',l:['하루의 유일한 낙이었는데','…말로 하시죠','거긴 제 비상금 같은 고기요'],e:'오늘은 일기 써야겠다'},
  {n:'할머니 테이블',l:['총각, 잘 뒤집네~','옳지! 더 높이!','우리 손주 하자'],e:'다음 테이블도 싹 뒤집어!'},
  {n:'먹방 찍는 테이블',l:['여러분 이거 실화예요?','지금 채팅창 난리 났어요!','구독자 늘고 있어요 계속해요'],e:'오늘 영상 제목 나왔다'},
  {n:'옆 회사 회식',l:['어느 회사세요?!','저 사람 우리 팀으로 데려와','신입, 저게 실행력이다'],e:'명함 하나만 주고 가세요!'}];
const owner=person({shirt:'#d9efe9',apron:1,perm:1,hair:'#3a2018',skin:'#f0b48a'});owner.g.visible=false;scene.add(owner.g);folks.push(owner);

/* 가게 */
const tile=tex(256,256,(g,w)=>{g.fillStyle='#f4e6c8';g.fillRect(0,0,w,w);g.fillStyle='#d98b6a';g.fillRect(0,0,w/2,w/2);g.fillRect(w/2,w/2,w/2,w/2)});tile.wrapS=tile.wrapT=THREE.RepeatWrapping;tile.repeat.set(14,14);
const fl=add(scene,new THREE.PlaneGeometry(34,34),M('#ffffff',{map:tile}),0,-2.2,-4,0);fl.rotation.x=-PI/2;
const wt=tex(256,256,(g,w)=>{g.fillStyle='#fff6e2';g.fillRect(0,0,w,w);g.strokeStyle='#d9c9a4';g.lineWidth=5;for(let i=0;i<=4;i++){g.beginPath();g.moveTo(0,i*64);g.lineTo(w,i*64);g.moveTo(i*64,0);g.lineTo(i*64,w);g.stroke()}});wt.wrapS=wt.wrapT=THREE.RepeatWrapping;wt.repeat.set(14,1.4);
function wall(x,z,ry,w){const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=ry;scene.add(g);add(g,new THREE.PlaneGeometry(w,26),M('#2a9486'),0,10.8,0,0);add(g,new THREE.PlaneGeometry(w,3),M('#ffffff',{map:wt}),0,-.7,.02,0);add(g,box(w,.14,.1),M('#d92b1f'),0,.85,.05,0);return g}
const back=wall(0,-14.5,0,34);wall(-14,-4,PI/2,30);wall(14,-4,-PI/2,30);
const sign=(txt,bg,fg,w=768,h=192,s=96)=>tex(w,h,(g)=>{g.fillStyle=bg;g.fillRect(0,0,w,h);g.strokeStyle=fg;g.lineWidth=9;g.strokeRect(13,13,w-26,h-26);g.fillStyle=fg;g.textAlign='center';g.textBaseline='middle';const L=txt.split('\n');L.forEach((l,i)=>{g.font=s+"px 'Black Han Sans',sans-serif";while(g.measureText(l).width>w-70){s-=4;g.font=s+"px 'Black Han Sans',sans-serif"}g.fillText(l,w/2,h/2+(i-(L.length-1)/2)*s*1.15+6)})});
let bigSign;function signs(){
  const put=(t,x,y,w,h,z=-14.3)=>add(scene,box(w,h,.12),[white,white,white,white,new THREE.MeshBasicMaterial({map:t}),white],x,y,z,0);
  bigSign=put(sign('고기는 한 번만 뒤집으세요','#d92b1f','#fff3d9',1400,230,128),0,4.6,9.6,1.6);
  put(sign('삼겹살','#fff3d9','#2a1410',256,512,92),-6.6,3.4,1.1,2.2);put(sign('된장찌개','#fff3d9','#2a1410',512,200,92),7.4,3.6,2.7,1.1);put(sign('집게 공유 금지','#ffd23e','#2a1410',700,200,96),-10,3.6,3.6,1.05);put(sign('물은 셀프\n뒤집기도 셀프?','#ffd23e','#2a1410',640,330,84),11.2,3.4,2.9,1.5)}

/* 연기와 불똥 */
const smT=tex(64,64,g=>{const k=g.createRadialGradient(32,32,2,32,32,31);k.addColorStop(0,'rgba(255,255,255,.85)');k.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=k;g.fillRect(0,0,64,64)});
const smoke=[...Array(16)].map((_,i)=>{const s=new THREE.Sprite(new THREE.SpriteMaterial({map:smT,transparent:true,depthWrite:false}));s.l=i/16;scene.add(s);return s});
const bits=[...Array(70)].map(()=>{const m=new THREE.Mesh(new THREE.TetrahedronGeometry(.045),glow('#fff'));m.visible=false;m.v=V();m.l=0;scene.add(m);return m});let bi=0;
function burst(p,n,c,pw=2){for(let i=0;i<n;i++){const m=bits[bi++%bits.length];m.position.copy(p);m.material.color.set(c);m.v.set((R()-.5)*pw,R()*pw*.9+.5,(R()-.5)*pw);m.l=.5+R()*.3;m.visible=true}}
const mine=tongs(),his=tongs('#ffd98a');his.scale.setScalar(1.45);scene.add(mine);scene.add(his);his.visible=false;
let grabT=1,grabP=V(0,0,0);
let full=0;const poke=p=>{grabT=0;full=0;grabP.copy(p)};

/* 삼겹살 대왕 */
const king=new THREE.Group(),kp=new THREE.Group();king.add(kp);king.visible=false;scene.add(king);
const kT=porkT.map(t=>{const c=t.clone();c.center.set(.5,.5);c.rotation=PI/2;c.needsUpdate=true;return M('#ffffff',{map:c})});
const kg=new THREE.BoxGeometry(2.5,4.3,.55,10,20,2);{const p=kg.attributes.position;for(let i=0;i<p.count;i++){const y=p.getY(i),x=p.getX(i);p.setX(i,x*(1+.07*Math.sin(y*2.6))+.1*Math.sin(y*1.7));p.setZ(i,p.getZ(i)+.07*Math.sin(y*3+x*2))}kg.computeVertexNormals()}
const kb=add(kp,kg,[rim[0],rim[0],rim[0],rim[0],kT[0],kT[1]]);
const faces=[1,-1].map(d=>{const f=new THREE.Group();f.rotation.y=d>0?0:PI;if(d<0)f.rotation.z=PI;kp.add(f);const fx={e:[],b:[]};for(const s of[-1,1]){const w=add(f,ball(.36,20),white,s*.52,.75,.32,0);w.scale.z=.55;const q=add(f,ball(.15,14),M('#1d1210'),s*.46,.7,.52,0);fx.e.push(q);const b=add(f,box(.8,.2,.18),M('#5a2a14'),s*.55,1.2,.42,0);b.rotation.z=s*.38;fx.b.push(b)}
  const m=add(f,ball(.52,20),M('#5a0f0c'),0,-.25,.24,0);m.scale.set(1,.62,.35);for(const s of[-1,0,1])add(f,box(.17,.15,.08),white,s*.24,-.06,.42,0);fx.m=m;return fx});
const crown=new THREE.Group();crown.position.y=2.25;kp.add(crown);for(let i=0;i<7;i++){const a=i/7*PI*2,l=add(crown,new THREE.ConeGeometry(.33,.95,8),M(i%2?'#5fa63a':'#79bd48'),Math.cos(a)*.75,.3,Math.sin(a)*.25);l.scale.z=.35;l.rotation.z=-Math.cos(a)*.3}
const kArm=[-1,1].map(s=>{const a=new THREE.Group();a.position.set(s*1.25,.3,.1);king.add(a);add(a,cyl(.17,.22,1.3,12),M('#efb0a0'),s*.45,-.35,.1).rotation.z=s*.95;const t=tongs();t.scale.setScalar(1.25);t.position.set(s*.95,-.65,.15);t.rotation.set(-.9,s*.35,0);a.add(t);return a});

/* ---------- 상사 고르기 ---------- */
const SUR=['','김','이','박','최','정','강','조','윤','장','임','한','오','서','신','권','황','안','송','류','홍'],RK=['부장','팀장','과장','실장','이사','대표'];
const TY=[{n:'꼰대형',d:'정석대로 묵직하게 칩니다.',hi:'고기는 내가 구울게. 딱 한 번만 뒤집는 거야~',c:['어쭈?','20년 구웠다, 내가!','제, 제법이군'],m:['고기도 원래대로 뒤집어 놨다!','느리다, 박 대리!','연차가 다르지!'],cry:'내 머리 세 가닥!!!',shirt:'#f6f7fb'},
 {n:'회식 강요형',d:'치는 척하다 반대쪽을 칩니다.',hi:'오늘 다들 2차 가는 거지~? 고기는 내가 굽고!',c:['2차 가야지!','어딜 도망가!','한 곡만 더 하고 가!'],m:['속았지? 2차 가자!','집에 왜 가?','막차는 내가 끊었다!'],cry:'내 가발!!! …아니, 내 머리!!!',shirt:'#f7b7c4'},
 {n:'낙하산형',d:'빠르게 연속으로 칩니다.',hi:'이런 데는 처음인데~ 고기는 내가 구울게?',c:['나 누군지 몰라?','우리 삼촌이 회장이야!','이거 어떻게 잡는 거야?'],m:['유학 때 배운 거야','삼촌한테 이른다!','이 회사 내 거 될 건데?'],cry:'이 머리 30만 원짜린데!!!',shirt:'#3a3f55'}];
let who=[0,0,0],sent=false;const okW=a=>a.length===3&&a.every(Number.isInteger)&&TY[a[0]]&&RK[a[1]]&&SUR[a[2]]!==undefined;
try{const p=(new URLSearchParams(location.search).get('b')||'').split('-').map(Number);if(okW(p)){who=p;sent=true}else{const l=JSON.parse(localStorage.getItem('gogi_who')||'[]');if(okW(l))who=l}}catch(e){}
const BN=()=>(SUR[who[2]]?SUR[who[2]]+' ':'')+RK[who[1]]+'님',N=t=>String(t).replace(/부장님/g,BN()),URL0=()=>'https://gogi-flip.vercel.app'+(who.some(v=>v)?'/?b='+who.join('-'):'');
const looks=[];function wear(p){const mk=(c,perm)=>{const g=new THREE.Group();p.h.add(g);const m=M(c),a=add(g,new THREE.SphereGeometry(.485,24,14,0,PI*2,0,PI*.5),m,0,.09,-.05);a.rotation.x=-.28;if(perm)for(let i=0;i<9;i++){const q=i/8*PI;add(g,ball(.15,10),m,Math.cos(q)*.4,.2+Math.sin(q)*.36,.06)}else{const f=add(g,box(.5,.09,.2),m,.06,.42,.3);f.rotation.set(.5,0,-.12)}g.visible=false;return g};
  const cap=[null,mk('#17100e'),mk('#9a4f24',1)],lens=new THREE.Group();p.gl.add(lens);for(const s of[-1,1]){const l=add(lens,ball(.115,14),M('#1d1210'),s*.16,.05,.42,0);l.scale.z=.25}looks.push({p,cap,lens})}
function dress(){M('#f6f7fb').color.set(TY[who[0]].shirt);for(const l of looks){l.cap.forEach((c,i)=>{if(c){c.visible=i===who[0];c.position.set(0,0,0);c.rotation.set(0,0,0)}});l.lens.visible=who[0]===2;l.p.strand.forEach(c=>c.visible=!who[0])}}
function names(){$('pickb').textContent=`상대: ${BN()} (${TY[who[0]].n}) 바꾸기`;$('dn').textContent=N('부장님 기세');$('sub').textContent=N(sent?'친구가 부장님을 보냈습니다. 혼내 주세요.':'집게는 부장님이 잡았습니다. 원칙적으로는.');[...$('pt').children].forEach((b,i)=>b.setAttribute('aria-pressed',i===who[0]))}
function setWho(i,v){who[i]=v;sent=false;try{localStorage.setItem('gogi_who',JSON.stringify(who))}catch(e){}dress();names();if(i===0){boss.ow=.7;say(boss,TY[v].c[0],1,1.3)}}
$('ps').innerHTML=SUR.map((t,i)=>`<option value="${i}">${t||'없음'}</option>`).join('');$('pk').innerHTML=RK.map((t,i)=>`<option value="${i}">${t}</option>`).join('');$('pt').innerHTML=TY.map(t=>`<button><b>${t.n}</b><span>${t.d}</span></button>`).join('');
$('ps').value=who[2];$('pk').value=who[1];$('ps').onchange=e=>setWho(2,+e.target.value);$('pk').onchange=e=>setWho(1,+e.target.value);[...$('pt').children].forEach((b,i)=>b.onclick=()=>{audio();setWho(0,i)});
$('pickb').onclick=()=>{$('pickb').blur();show('title',0);show('pick',1);view(0,2.0,3.1,0,-.3,-1.9,5)};$('pok').onclick=()=>{$('pok').blur();show('pick',0);show('title',1);seat(main,5)};

/* ---------- 진행 ---------- */
let T=0,tws=[],waits=[],phase='title',S,run=0;
function tween(d,f,done){tws.push({t:0,d,f,done})}
function after(d,f){const id=run;waits.push({t:d,f:()=>id===run&&f()})}
const bubs=[];
function say(p,txt,mad=0,d=2.2){for(const b of bubs)if(b.p===p)b.t=0;const el=document.createElement('div');el.className='bub'+(mad?' mad':'');el.textContent=N(txt);$('bubs').append(el);bubs.push({p,el,t:d});if(p.talk!==undefined)p.talk=Math.min(d,.9);sfx.talk(mad)}
let callT=0;function call(t,d=1.2){const c=$('call');c.textContent=N(t);c.hidden=false;c.classList.remove('pop');void c.offsetWidth;c.classList.add('pop');callT=d}
const goal=t=>{$('goal').textContent=N(t)};const hint=t=>{$('hint').hidden=!t;$('hint').textContent=N(t||'')};
function addFlip(){S.flips++;$('n').textContent=S.flips;if(!calm)$('n').animate([{transform:'scale(1.5)'},{transform:'none'}],180)}
function view(ex,ey,ez,lx,ly,lz,k=3){eyeT.set(ex,ey,ez);lookT.set(lx,ly,lz);camK=k}
const seat=(t,k)=>view(t.x,2.3,t.z+3.5,t.x,cam.aspect>1?.62:.25,t.z-.7,k);
const show=(i,v)=>$(i).hidden=!v;

function reset(){run++;tws=[];waits=[];bubs.forEach(b=>b.el.remove());bubs.length=0;shots.forEach(s=>scene.remove(s.m));shots.length=0;document.querySelectorAll('.oil,.pow,.cut').forEach(e=>e.remove());
  S={flips:0,t:0,block:0,caught:0,hurt:0,mash:0,heads:0,combo:0,comboT:0,best:0,idle:0,ti:0,hp:5,stage:0};song=0;$('n').textContent=0;
  tables.forEach(t=>t.meats.forEach(m=>{m.busy=0;m.n=0;m.up=0;m.cook=[0,.55+R()*.4];m.g.rotation.x=0;m.g.scale.setScalar(1);m.g.position.copy(m.home);m.g.visible=true}));
  folks.forEach(p=>{p.madT=0;p.reset();p.band.visible=false;if(p.base){p.g.position.copy(p.base)}p.g.rotation.x=0;p.arms.forEach(a=>a.rotation.x=-1)});
  king.visible=false;his.visible=false;owner.g.visible=false;boss.g.visible=true;F.on=false;F.mode=0;bits.forEach(b=>b.visible=false);$('again').textContent='또 뒤집기';$('alt').textContent=N('부장님 날려 보내기');dress();['dist','tap','pw'].forEach(i=>show(i,0));main.duct.visible=true;main.duct.position.y=2.75;mood(0);callT=0;mine.visible=true;
  ['boss','own','call','mash','end','title','dw','ink','pick'].forEach(i=>show(i,0));hint('');seat(main,3);if(bigSign)bigSign.visible=true}
let moodV=0,moodT=0;const mood=v=>moodT=v;

function begin(){audio();reset();phase='flip';show('hud',1);goal('부장님이 고기를 굽는 중');say(boss,TY[who[0]].hi,0,3.4);hint('고기는 뒤집고, 머리는 아무 때나')}
const scold=[['어? 방금 뒤집은 건데?',0,.25],['박 대리, 육즙 다 빠진다~',0,.45],['…지금 나랑 장난해?',0,.7],['야.',1,.9],['집게 내려놔!!!',1,1]];
function doFlip(m){if(!m||!m.flip())return;poke(m.g.getWorldPosition(V()));sfx.flip();buzz(12);addFlip();S.idle=0;
  if(phase==='flip'){hint('');const i=S.flips-1,s=scold[i];if(!s)return;after(.25,()=>{say(boss,s[0],s[1],1.9);boss.madT=s[2]});goal(`금기를 어긴 횟수 ${S.flips}/5`);if(i==1)after(1,()=>say(main.guests[1],'왜 저래…',0,1.4));if(i==3)after(.9,()=>say(main.guests[2],'(눈을 피한다)',0,1.4));if(i==4){phase='wait';after(1.5,duel)}}
  else if(phase==='raid'){const t=tables[S.ti+1],r=raid[S.ti];const left=t.meats.filter(q=>!q.n).length;goal(`${r.n} ${t.meats.length-left}/${t.meats.length}`);const k=S.flips%2;if(t.meats.filter(q=>q.n).length%2)say(pick(t.guests),r.l[S.li++%r.l.length],0,1.5);t.guests.forEach(g=>g.madT=S.ti==2?0:.6);if(!left){phase='wait';S.raided+=t.meats.length;say(t.guests[0],r.e,0,1.3);owner.g.visible=false;show('own',0);after(.95,()=>{S.ti++;S.ti<5?raidNext():birth()})}}}

/* 머리 때리기 */
const ouch={boss:['아야!','…지금 내 머리 쳤어?','머리는 고기가 아니야!!','이거 산재다!','야!!!'],late:['또 나야?!','왜 나를 때려! 저놈을 때려!','혹 위에 혹 났다!'],owner:['아이고 머리야!','손님, 그건 제 머리예요!','파마 어제 했는데!'],
  mates:['저는 왜요?!','부장님을 치셔야죠!','저 먼저 퇴근할게요…'],any:['아얏!','집게로 사람을요?!','방금 누구예요?','고기랑 헷갈리셨어요?','한 대 더 치면 신고해요']};
function headAt(x,y){let b,bd=11;for(const p of folks){if(!p.g.visible)continue;const w=p.h.getWorldPosition(V()),d=w.distanceTo(cam.position);if(d>=bd)continue;const c=sp(w);if(c[2]>1)continue;const rad=Math.max(20,.5/(d*Math.tan(cam.fov*PI/360))*VH/2);if(Math.hypot(c[0]-x,c[1]-y)<rad){b=p;bd=d}}return b}
const talks=['title','flip','raid','boss','mash'];
function pow(at,txt,big){const c=sp(at),e=document.createElement('div');e.className='pow';e.textContent=txt;if(big)e.style.fontSize='clamp(46px,14cqw,72px)';$('ui').append(e);const W=e.offsetWidth,X=clamp(big?c[0]-W/2:c[0]+(R()<.5?-W-45:45),6,VW-W-6),Y=clamp(c[1]+(big?-70:10),70,VH-90);e.animate([{transform:`translate(${X}px,${Y}px) scale(.4)`},{transform:`translate(${X}px,${Y-26}px) scale(1.15)`,offset:.25},{transform:`translate(${X}px,${Y-60}px) scale(1)`,opacity:0}],{duration:big?1000:700,fill:'forwards'}).onfinish=()=>e.remove()}
function combo(){S.heads++;S.combo++;S.comboT=1.3;S.best=Math.max(S.best,S.combo);shake=Math.max(shake,Math.min(.5,.18+S.combo*.025))}
// 결투·연출 중인 부장님과 보스전 준비는 의자에서 날리지 않고 머리만 돌린다
const canFly=p=>p!==boss||['title','flip','boss','mash'].includes(phase);
function bonkHead(p){if(p.cool>0)return;p.cool=.09;const at=p.h.getWorldPosition(V());at.y+=.42;poke(at);full=1;sfx.swing();S.idle=0;
  after(.045,()=>{p.hits++;combo();p.ow=1;p.side=R()<.5?-1:1;p.spin=p.hits>2?PI*(p.hits%3?2:4):0;p.dizzy=p.hits>2?2.5:0;{const hard=p.hits%5===0||p.ko>1.75;hard?sfx.big():sfx.head(S.combo);freeze=hard?.085:.035}buzz(25+Math.min(40,S.combo*4));burst(at,14+Math.min(16,S.combo),'#ffe25a',4+S.combo*.2);p.madT=Math.min(1,p.madT+.3);
    const air=p.ko>1.75,fly=canFly(p)&&(air||p.hits%5===0);
    if(fly){p.koH=air?Math.min(1.9,p.koH+.18):1;p.y0=air?Math.max(0,p.body.position.y):0;p.ko=2.7;p.thud=0;p.kos++;p.air=air?p.air+1:0;after(.12,sfx.fly);pow(at,air?`공중 ${p.air+1}단!`:'슈웅~!',1);for(const q of folks)if(q!==p&&q.g.visible&&q.g.position.distanceTo(p.g.position)<2&&q.g.parent===p.g.parent){q.ow=.8;q.side=p.side}}
    else pow(at,pick(['깡!','딱!','뎅~','콩!','빡!'])+(S.combo>2?` ${S.combo}연타`:''),0);
    if(p===owner&&phase==='raid'){S.own=fly?-.45:Math.max(-.2,S.own-.28)}
    if(p.mute>0||(p===boss&&!talks.includes(phase)))return;p.mute=.9;
    const L=p===owner?ouch.owner:p===boss?(phase==='boss'||phase==='mash'?ouch.late:ouch.boss):main.guests.includes(p)?ouch.mates:ouch.any;
    say(p,fly?pick(['으아아아악!','사람 살려~!','나 날아간다!!']):L[L===ouch.any?R()*L.length|0:(p.hits-1)%L.length],fly||p.hits>3,1.2)})}
function bonkKing(x,y){const at=V((x/VW-.5)*3,clamp(4.4-y/VH*4.4,1,4),-3.1);poke(at);full=1;combo();king.hit=.35;sfx.slap();freeze=.04;burst(at,14,'#ff8a7a',4);pow(at,pick(['찰싹!','철썩!','퍽!']),0);if(!(king.mute>T)){king.mute=T+1.4;say(kHead,pick(['간지럽다!','짐을 때리다니!','육질이 부드러워진다…']),1,1)}}

/* 집게 칼싸움: 오는 쪽에 집게를 대서 막고, 빈틈에 긋고, 맞물리면 비비고, 마지막에 크게 한 번 긋는다 */
const SP={'-1':V(-.42,1.45,.2),'1':V(.42,1.45,.2),'0':V(0,2.0,.1)},shard=add(scene,box(.13,.36,.04),M('#d92b1f'),0,0,0);shard.visible=false;
function duel(){phase='wait';boss.ko=0;boss.body.position.set(0,0,0);boss.body.rotation.set(0,0,0);call('집게 결투',1.3);sfx.boom();shake=.3;boss.band.visible=true;boss.madT=1;his.visible=true;his.P=null;Object.assign(S,{ph:'rest',gi:100,rd:0,q:[],tm:.1,cd:0,fast:-9,cuts:0,lkd:0,side:1,w:0,wd:1});
  tween(.5,t=>{boss.g.position.y=boss.base.y+.45*ease(t);boss.g.position.z=boss.base.z+.35*t});view(0,2.35,3.1,0,1.0,-2,4);goal('부장님 기세를 꺾으세요');hint('집게가 오는 쪽을 내 집게로 막기');gise(0);after(1.6,()=>{if(phase==='wait'){phase='duel';S.d0=S.t;show('dw',1);song=2}})}
function gise(n){S.gi=clamp(S.gi-n*(S.rd>8?2.5:S.rd>5?1.7:1)*(who[0]===2?1.25:1),0,100);$('dg').style.width=S.gi+'%';if(phase==='duel'&&S.gi<=0&&S.ph!=='slash'&&S.ph!=='done')lastCut()}
const guard=()=>S.side<0?aim.x<.43:S.side>0?aim.x>.57:aim.y<.37;
function wind(){if(!S.q.length){S.rd++;const n=who[0]===2?Math.min(4,1+S.rd):Math.min(3,1+(S.rd>>1));for(let i=0,l=S.side;i<n;i++){const c=(S.rd<2?[-1,1]:[-1,0,1]).filter(v=>v!==l);S.q.push(l=pick(c))}S.first=1}
  S.side=S.q.shift();S.w=0;S.oh=S.wh=0;S.wd=S.first?Math.max(.62,1.02-S.rd*.07):who[0]===2?.36:.46;S.first=0;S.real=null;if(who[0]===1&&S.rd>1&&R()<.55){S.real=S.side;S.side=pick([-1,0,1].filter(v=>v!==S.real));S.wd=Math.max(S.wd,.7)+.2;S.sw=S.wd*.5}S.gl=0;S.ph='wind'}
function clash(){const c=SP[S.side],fast=T-S.fast<.24;if(fast)S.par=(S.par||0)+1;S.block++;poke(c);full=0;sfx.clang();buzz(30);burst(c,fast?34:20,'#ffe25a',fast?7:5);shake=fast?.5:.32;flash(fast?.7:.4);freeze=fast?.1:.05;
  for(const m of fast?main.meats:[pick(main.meats)])if(m.flip(fast?1:.6))addFlip();
  if(S.q.length){pow(c,pick(['챙!','채앵!','깡!']),0);S.ph='rest';S.tm=.1;gise(4);return}
  call(fast?'받아치기!!':pick(['챙!','채앵!!','챙그랑!!']),.6);S.ph='open';S.tm=fast?1.6:1.15;boss.dizzy=S.tm;if(S.rd<3)hint('지금! 마구 그으세요');if(S.rd!==2)say(boss,pick(TY[who[0]].c),1,.9);gise(fast?12:8)}
function missed(){S.ph='rest';S.q=[];S.tm=1.25;sfx.slap();S.hurt++;shake=.45;flash(.35);buzz(60);S.gi=Math.min(100,S.gi+(S.rd>4?0:3));gise(0);pow(V(0,1.2,0),'퍽!',1);const m=pick(main.meats);if(m.flip())sfx.flip();say(boss,pick(TY[who[0]].m),1,1.2);if(S.hurt%2)hint('집게가 오는 쪽을 내 집게로 막기')}
function trail(a,b,c,d,big){const e=document.createElement('div'),l=Math.hypot(c-a,d-b)*1.5,t=Math.atan2(d-b,c-a),x=a-(c-a)*.25,y=b-(d-b)*.25-(big?15:8);e.className='cut'+(big?' big':'');e.style.width=l+'px';$('ui').append(e);const f=k=>`translate(${x}px,${y}px) rotate(${t}rad) scale(${k})`;e.animate([{transform:f('.1,1')},{transform:f('1,1'),offset:.35},{transform:f('1,.05'),opacity:.6}],{duration:big?520:230,fill:'forwards'}).onfinish=()=>e.remove()}
function cut(a,b,c,d){if(phase!=='duel'||T<S.cd)return;S.cd=T+.12;S.fast=T;S.cuts++;
  if(S.ph==='slash'){finalCut();return}
  trail(a,b,c,d);sfx.swing();
  if(S.ph!=='open')return;const p=boss.h.getWorldPosition(V());p.y-=.25;poke(p);boss.hits++;boss.ow=.8;boss.side=c<a?-1:1;combo();sfx.head(S.combo);freeze=.035;buzz(20);burst(p,12,'#ffe25a',4);pow(p,pick(['촤악!','슥!','챡!','서걱!'])+(S.combo>2?` ${S.combo}연타`:''),0);const dm=Math.min(5,20-(S.oh||0));S.oh=(S.oh||0)+dm;gise(dm)}
function tapDuel(x,y,key){if(S.ph==='lock'){rub(.075);return}if(S.ph==='slash'){cut();return}
  if(S.ph==='open'){const a=R()*PI,l=VW*.3;x=key?VW/2:x;y=key?VH*.42:y;cut(x-Math.cos(a)*l,y-Math.sin(a)*l,x+Math.cos(a)*l,y+Math.sin(a)*l);return}
  if(key&&S.ph==='wind'){aim.x=S.side<0?.25:S.side>0?.75:.5;aim.y=S.side?.5:.25}}
function lockUp(){S.ph='lock';S.lkd=1;S.lk=.45;S.tm=0;boss.dizzy=0;sfx.clang();shake=.4;flash(.5);call('힘겨루기',.8);hint('마구 비비세요!');show('mash',1);view(0,1.95,1.9,0,1.45,-2,6);say(boss,'으으으으윽!!',1,1.4)}
function rub(k){S.lk=Math.min(1,S.lk+k);if(R()<.4)burst(V((R()-.5)*.3,1.5,lerp(.3,-1,S.lk)),3,'#ffe25a',4)}
function lockEnd(win){show('mash',0);view(0,2.35,3.1,0,1.0,-2,5);hint('');if(win){sfx.big();sfx.clang();flash(.8);shake=.6;freeze=.12;boss.hits++;boss.ow=1;for(const m of main.meats)if(m.flip())addFlip();call('밀어냈다!!',.8);S.ph='open';S.tm=1.5;boss.dizzy=1.5;gise(16)}else missed()}
function lastCut(){S.ph='slash';S.tm=7;S.q=[];song=0;hint('옆으로 크게 한 번 그으세요');show('dw',0);show('ink',1);show('mash',0);boss.dizzy=0;goal('');for(const b of bubs)b.t=0;view(0,2.0,2.3,0,1.45,-2,5);hiss(1.6,.25,500,'bandpass');play('fly',.35,.5)}
function finalCut(){S.ph='done';phase='wait';S.d1=S.t-S.d0;hint('');trail(VW*.02,VH*.5,VW*.98,VH*.36,1);trail(VW*.02,VH*.5,VW*.98,VH*.36,1);sfx.swing();play('clang',.9,1.35,3);flash(1.4);freeze=.16;buzz(90);S.cut=1;for(const e of[...bubs])e.t=0;
  // 정적 → 뒤늦게 잘려 나간다
  after(1.15,()=>say(boss,'…안 맞았는데?',0,1.1));
  after(2.5,()=>{show('ink',0);sfx.thud();shake=.35;const p=boss.tie.getWorldPosition(V());boss.tie.scale.y=.38;boss.tie.position.y=-.08;shard.visible=true;const v=his.position.clone();his.fly=1;const cp=looks[0].cap[who[0]];if(cp){boss.strand.forEach(c=>c.visible=true);tween(1.2,t=>{cp.position.set(-t*2.2,t*3-t*t*1.6,t*.6);cp.rotation.set(t*6,t*4,t*7)},()=>cp.visible=false)}else for(const c of boss.strand)c.visible=false;const h=boss.h.getWorldPosition(V());h.y+=.5;burst(h,16,'#1d1210',3);burst(p,14,'#d92b1f',4);call('싹둑',.9);sfx.pop();view(0,2.35,3.1,0,1.0,-2,4);
    tween(1.1,t=>{shard.position.set(p.x+t*.5,p.y+t*.9-t*t*3.4,p.z+.2+t*.5);shard.rotation.set(t*7,t*3,t*5);his.position.set(v.x+t*2,v.y+t*4-t*t*2,v.z-t*2);his.rotation.x+=.4},()=>{shard.visible=false;his.visible=false;his.fly=0})});
  after(3.5,()=>{boss.madT=0;say(boss,'내 넥타이…',0,1.2)});after(4.7,()=>{boss.madT=1;boss.ow=.6;say(boss,TY[who[0]].cry,1,1.5)});if(F.mode===2){after(6.6,endDuel);return}after(6.1,()=>say(boss,'그래! 다 뒤집어! 다 뒤집어라!!',1,1.8));after(7.4,()=>{call('허락받았다',1.2);sfx.win()});after(8.5,()=>{boss.madT=.3;raidNext()})}
function beginDuel(){audio();reset();F.mode=2;show('hud',1);duel()}
function endDuel(){phase='end';song=0;hint('');show('hud',0);show('end',1);sfx.win();const t=Math.round(S.d1*10)/10,k='gogi_duel'+who[0];let b=0;try{b=+localStorage.getItem(k)||0}catch(e){}const rec=!b||t<b;if(rec){b=t;try{localStorage.setItem(k,b)}catch(e){}}
  $('e0').textContent=rec?'신기록':'집게 칼싸움 기록';$('e1').textContent=t.toFixed(1)+'초';$('e2').textContent=`상대: ${BN()} (${TY[who[0]].n})`;show('e4',0);
  const rows=[['막은 횟수',S.block+'번'],['받아치기',(S.par||0)+'번'],['벤 횟수',S.cuts+'번'],['맞은 횟수',S.hurt+'번'],['내 최고 기록',b.toFixed(1)+'초']];$('e3').innerHTML=rows.map(r=>`<dt>${r[0]}</dt><dd>${r[1]}</dd>`).join('');
  S.txt=N(`[고깃집에서 부장님과 집게 칼싸움]\n부장님을 ${t.toFixed(1)}초 만에 이겼습니다. 몇 초 걸리나 해 보세요.\n`)+URL0();$('copy').textContent='기록 복사';$('again').textContent='다시 싸우기';$('alt').textContent='고기 뒤집기 하러 가기'}
function duelStep(dt){if(phase==='duel'){
    if(S.ph==='rest'){if((S.tm-=dt)<=0)wind()}
    else if(S.ph==='wind'){S.w+=dt;if(S.real!=null&&S.w>S.sw){S.side=S.real;S.real=null;hiss(.12,.3,2500)}if(!S.gl&&S.w>S.wd-.14){S.gl=1;hiss(.22,.45,900,'bandpass');if(S.rd<3||S.q.length)tone(2400,.16,'sine',.1,3000)}if(S.w>S.wd+.08&&guard())clash();else if(S.w>S.wd+.3)missed()}
    else if(S.ph==='open'){if((S.tm-=dt)<=0){S.oh=0;if(!S.lkd&&S.gi<=55)lockUp();else{S.ph='rest';S.tm=.35;hint('')}}}
    else if(S.ph==='lock'){S.tm+=dt;if(S.lk<1)S.lk-=dt*(.17+S.tm*.05);$('mg').style.width=clamp(S.lk)*100+'%';shake=Math.max(shake,.12);if(S.lk>=1)lockEnd(1);else if(S.lk<=0)lockEnd(0)}
    else if(S.ph==='slash'){if((S.tm-=dt)<=0)cut()}}
  if(!his.visible||his.fly||his.eat)return;
  const b=boss.g.position,ph=phase==='duel'||S.ph==='done'?S.ph:'',s=S.side||0,P=q.set(.55,b.y+.6,b.z+.6),L=dir;let k=10,lean=-.05,arm=-2.2;L.set(.1,3.0,-1.3);
  if(ph==='wind'){const hit=S.w>S.wd-.02;if(hit){k=34;lean=.36;arm=-1.35;s?(P.set(s*.62,1.5,-1.0),L.set(-s*.25,1.42,1.1)):(P.set(.12,1.75,-1.1),L.set(0,1.75,1.1))}else{k=13;lean=-.2;arm=-2.9;const sh=Math.sin(T*45)*.05*clamp(S.w/S.wd);s?(P.set(s*.8+sh,b.y+.75,b.z+.55),L.set(s*2.1+sh*3,2.75,-2.1)):(P.set(.15+sh,b.y+1.0,b.z+.4),L.set(.1+sh*3,4.4,-2.7))}}
  else if(ph==='open'){k=20;lean=-.34;arm=-2.7;P.set(s*.9||.8,b.y+.7,b.z+.3);L.set((s||1)*2.6,2.6+Math.sin(T*20)*.3,-3)}
  else if(ph==='lock'){k=30;const z=lerp(.1,-1.0,S.lk),j=Math.sin(T*60)*.03;lean=lerp(.35,-.15,S.lk);arm=-1.6;P.set(.6+j,1.2,z-.75);L.set(-.5+j,1.85,z+.3)}
  else if(ph==='slash'||ph==='done'){k=6;lean=.05;P.set(.5,b.y+.45,b.z+.7);L.set(-.6,2.9,-1.0)}
  if(!his.P){his.P=P.clone();his.L=L.clone()}const u=1-Math.exp(-dt*k);his.P.lerp(P,u);his.L.lerp(L,u);his.position.copy(his.P);his.lookAt(his.L);boss.g.rotation.x=lerp(boss.g.rotation.x,lean,u);boss.arms[1].rotation.x=lerp(boss.arms[1].rotation.x,arm,u);boss.arms[0].rotation.x=-1.4}

/* 옆 테이블 습격 */
function raidNext(){phase='wait';if(!S.ti)S.raided=0;S.li=0;const t=tables[S.ti+1];seat(t,3.4);song=1;S.own=0;call(S.ti?raid[S.ti].n:'옆 테이블도 뒤집자',1);goal(`${raid[S.ti].n} 0/${t.meats.length}`);after(.75,()=>{phase='raid';owner.g.visible=true;show('own',1);owner.madT=.8;if(!S.ti)hint('사장님이 오기 전에 전부 뒤집으세요')})}
function caught(){phase='wait';S.caught++;sfx.bonk();shake=.3;say(owner,'손님!!! 뭐 하세요!!!',1,1.3);call('걸렸다',1);after(1.4,()=>{S.own=0;phase='raid'})}

/* 대왕 탄생 */
function birth(){phase='wait';song=0;hint('');seat(main,2.6);goal('…무슨 소리 안 들려요?');say(boss,'야, 불판이 이상해…',0,2.2);
  after(1.3,()=>{shake=.25;sfx.boom();mood(1);tween(1.1,t=>{main.meats.forEach((m,i)=>{m.busy=1;const a=t*9+i;m.g.position.set(Math.cos(a)*(1-t)*.9,.2+t*2,Math.sin(a)*(1-t)*.9);m.g.rotation.x+=.35})},()=>{main.meats.forEach(m=>m.g.visible=false);flash(1);king.visible=true;king.position.set(0,2.4,-3.6);kp.rotation.set(0,0,0);main.duct.visible=false;kb.material[4]=kT[0];kb.material[5]=kT[1];sfx.boom();shake=.6;burst(V(0,2,0),40,'#ff8a1e',7);main.guests.forEach((p,i)=>{p.madT=0;tween(.6,t=>{p.g.position.x=lerp(p.base.x,[-2.05,-2.3,2.05][i],ease(t));p.g.position.z=lerp(p.base.z,[-.5,-1.75,-.6][i],t);p.g.position.y=p.base.y-.5+Math.abs(Math.sin(t*9))*.3})});view(0,2.6,6.3,0,2.05,-2,3);tween(.7,t=>king.scale.setScalar(Math.max(.05,ease(t)*(1+.25*Math.sin(t*PI)))));
      after(.7,()=>{say(kHead,'왜… 나를… 계속… 뒤집었느냐…',1,2.4);call('삼겹살 대왕',2)});after(2.9,()=>{S.stage=0;S.hp=5;song=2;show('boss',1);round()})})})}
const kHead={get g(){return king},talk:0,off:2.9};
const shots=[];
function hearts(){$('hp').innerHTML=[0,1,2,3,4].map(i=>`<i class="${i<S.hp?'':'x'}"></i>`).join('')}
function round(){phase='boss';S.need=[4,5,7][S.stage];S.got=0;S.sp=.5;S.stun=0;hearts();barK();goal('날아오는 걸 쳐내세요');hint('기름과 마늘을 눌러 되받아치기')}
const barK=()=>$('bh').style.width=(100-(S.stage+S.got/(S.need||1)*.6)/3*100)+'%';
const sG=[()=>{const m=new THREE.Mesh(ball(.26,16),M('#ffc22e'));add(m,ball(.09,8),white,-.1,.12,.18,0);return m},()=>{const m=new THREE.Mesh(ball(.24,14),M('#fff1cf'));m.scale.set(1,1.25,1);add(m,new THREE.ConeGeometry(.09,.2,8),M('#e9cf96'),0,.27,0);return m},()=>{const m=new THREE.Mesh(cyl(.27,.22,.2,18),M('#8c3a16'));add(m,cyl(.29,.27,.1,18),white,0,-.1,0);return m}];
function shoot(){const m=pick(sG)();m.castShadow=true;const w=cam.aspect<.8?.62:1.35;const s={m,t:0,d:[1.75,1.5,1.22][S.stage]*(.92+R()*.2),a:V((R()-.5)*1.6,3+R()*.6,-3),b:V((R()*2-1)*w,1.35+R()*1.5,4.7),h:.6+R()*.9,back:0};m.position.copy(s.a);scene.add(m);shots.push(s);tone(500,.15,'sine',.1,250);const a=pick(kArm);tween(.3,t=>a.rotation.x=-Math.sin(t*PI)*1.1)}
function swat(s){s.back=1;s.t=0;s.a.copy(s.m.position);poke(s.a);sfx.hit();buzz(15);burst(s.a,8,'#ffd23e',3)}
function hurt(){S.hp--;S.hurt++;hearts();shake=.4;sfx.bonk();hiss(.6,.5);buzz(60);for(let i=0;i<3;i++){const e=document.createElement('div'),z=70+R()*150;e.className='oil';e.style.cssText=`width:${z}px;height:${z*.9}px;left:${R()*80}%;top:${15+R()*60}%`;$('ui').prepend(e);setTimeout(()=>e.style.opacity=0,250);setTimeout(()=>e.remove(),2000)}
  if(S.hp<=0){phase='wait';shots.forEach(s=>scene.remove(s.m));shots.length=0;say(kHead,'육즙의… 복수다…',1,1.8);call('기름 범벅',1.6);hint('');after(1.8,()=>{S.hp=5;say(boss,'일어나! 네가 시작했잖아!',1,1.6);after(.8,round)})}}
function stun(){phase='mash';S.g=0;shots.forEach(s=>scene.remove(s.m));shots.length=0;show('mash',1);call('뒤집어!!!',1);goal(['앞면부터','뒷면도','마지막 한 번 더'][S.stage]);hint('아무 데나 마구 연타!');$('mg').style.width='0%';faces.forEach(f=>f.m.scale.y=.25)}
function mash(){S.mash++;S.g+=[.105,.085,.068][S.stage];poke(V((R()-.5)*1.2,1.4+R()*.8,-2.6));tone(200+S.g*500,.07,'square',.1);shake=Math.max(shake,.08);buzz(8);if(S.g>=1)bigFlip()}
function bigFlip(){phase='wait';show('mash',0);hint('');addFlip();sfx.flip();sfx.boom();flash(.8);const r0=S.stage*PI,last=S.stage==2;call(['뒤집었다!','또 뒤집었다!','하늘로!!!'][S.stage],1.1);faces.forEach(f=>f.m.scale.y=.62);
  kb.material[S.stage%2?5:4]=kT[2];if(S.stage==1)kb.material[4]=kT[2];
  if(!last){tween(.9,t=>{kp.rotation.x=r0-PI*ease(t);king.position.y=2.4+Math.sin(t*PI)*1.6;king.position.z=-3.6},()=>{kp.rotation.x=(S.stage+1)*PI%(2*PI);king.position.y=2.4;shake=.6;sfx.boom();burst(V(0,.8,-3),20,'#ffd98a',5);S.stage++;S.hp=Math.min(5,S.hp+1);say(kHead,S.stage==1?'앞뒤로 이러기냐!!':'그만 좀 뒤집어!!!',1,1.6);barK();after(1.2,round)})}
  else{$('bh').style.width='0%';song=0;view(0,2.4,5.6,0,3.2,-2,3);tween(1.7,t=>{kp.rotation.x+=.42;king.position.y=2.4+t*t*9;king.scale.setScalar(1-t*.55)},()=>{king.visible=false;finale()})}}
function finale(){show('boss',0);mood(0);goal('');seat(main,2.2);main.guests.forEach(p=>tween(.6,t=>p.g.position.lerp(p.base,t)));boss.madT=0;
  const m=main.meats[2];after(.9,()=>{const h=V(0,.13,0);m.g.visible=true;m.cook=[1,1];m.paint();tween(.8,t=>{m.g.position.set(0,.13+(1-t*t)*5,0);m.g.rotation.x=t*PI*6;m.g.scale.setScalar(1.9)},()=>{shake=.3;sfx.flip();burst(h,20,'#ffd98a',3);m.g.position.copy(h)})});
  after(2.6,()=>{his.visible=true;his.eat=1;tween(1,t=>{m.g.position.set(0,.13+t*.85,-t*1.95);m.g.scale.setScalar(1.9-t*1.5)},()=>{m.g.visible=false;his.eat=0;his.visible=false;boss.talk=1})});
  after(4.2,()=>say(boss,'…야. 잘 구웠네?',0,1.9));after(6.2,()=>{say(boss,'근데 한 번만 뒤집었어야지.',0,2.4)});const sore=boss.hits>0;if(sore)after(8.4,()=>say(boss,'그리고 내 머리는 왜 때렸어.',1,2));after(sore?10.4:8.3,()=>finish(0))}
function finish(normal){phase='end';hint('');goal('');show('hud',0);show('end',1);sfx.win();const s=Math.round(S.t),time=`${s/60|0}분 ${String(s%60).padStart(2,'0')}초`;let rk,ds;
  if(normal){rk='정상인';ds='끝까지 고기를 안 뒤집었습니다. 부장님이 고기를 제일 많이 주셨습니다.'}
  else if(S.heads>=40){rk='고깃집 무법자';ds='고기는 핑계였습니다.'}
  else if(S.heads>=15){rk='집게 난타범';ds='고기보다 사람이 더 익었습니다.'}
  else{const bad=S.hurt+S.caught;rk=bad==0?'인간 회전문':bad<=3?'집게 강탈범':bad<=7?'육즙 파괴범':'기름 범벅 신입';ds=bad==0?'한 번도 안 당했습니다. 고기만 당했습니다.':bad<=3?'집게를 다시 돌려주지 않을 것 같습니다.':bad<=7?'다음 회식 자리는 끝자리로 배정됐습니다.':'셔츠는 버리세요.'}
  $('e0').textContent=normal?'숨은 엔딩':N('부장님과의 회식 기록');$('e1').textContent=rk;$('e2').textContent=N(ds);
  const rows=normal?[['뒤집은 횟수','0번'],['참은 시간',time],[N('부장님 만족도'),'100%']]:[['뒤집은 횟수',S.flips+'번'],['남의 테이블 고기',S.raided+'점'],['때린 머리',`${S.heads}번 (최고 ${S.best}연타)`],['대왕 뒤집기 연타',S.mash+'번'],['사장님께 걸림',S.caught+'번'],['당한 횟수',S.hurt+'번'],['걸린 시간',time]];
  $('e3').innerHTML=rows.map(r=>`<dt>${r[0]}</dt><dd>${r[1]}</dd>`).join('');$('e4').textContent=normal?'이제 뒤집어 볼까요?':'';show('e4',normal);
  S.txt=`[고깃집에서 남이 굽는 고기 계속 뒤집기]\n칭호: ${rk}\n`+rows.map(r=>r.join(' ')).join(' · ')+'\n'+URL0();$('copy').textContent='기록 복사';$('again').focus({preventScroll:true})}
let fl2=0;const flash=v=>fl2=calm?v*.2:v;

/* ---------- 부장님 날려 보내기 ---------- */
const F={on:false,mode:0},sky=new THREE.Scene();sky.fog=new THREE.Fog('#8fd0d6',45,150);sky.background=new THREE.Color('#8fd0d6');
{const l=new THREE.DirectionalLight('#fff0d2',.55);l.position.set(4,9,8);sky.add(new THREE.HemisphereLight('#fff6e0','#b98a78',.62),l)}
const zone=[[0,'#8fd0d6','#a08f86','가게 앞 골목'],[60,'#8fd0d6','#a08f86','2차 노래방'],[130,'#9ad3de','#94877f','막차 끊긴 지하철역'],[240,'#a5dcef','#3f8fcc','한강'],[340,'#b4e2d2','#74b352','남산'],[520,'#ffd9a8','#d9a860','고속도로 휴게소'],[750,'#93cdf2','#2f7fc0','서해 바다'],[1050,'#ffcf9a','#7fbf5a','제주도'],[1500,'#2a2150','#6a5a9a','대기권 밖'],[2300,'#120e28','#cfc9bd','달']];
zone.forEach((z,i)=>{const len=(zone[i+1]?zone[i+1][0]:z[0]+6000)-z[0],back=i?0:60,g=add(sky,new THREE.PlaneGeometry(400,len+back),M(z[2]),0,-.02,-(z[0]+(len-back)/2),0);g.rotation.x=-PI/2});
const flyer=person({shirt:'#f6f7fb',bald:1,glasses:1,tie:1,skin:'#f0b48a'});sky.add(flyer.g);wear(boss);wear(flyer);dress();names();const blob=add(sky,new THREE.CircleGeometry(1,24),new THREE.MeshBasicMaterial({color:'#2a1410',transparent:true,opacity:.3}),0,.03,0,0);blob.rotation.x=-PI/2;
const gates=[];function skySigns(){zone.slice(1).forEach(z=>{const g=new THREE.Group();g.position.z=-z[0];sky.add(g);for(const k of[-1,1])add(g,cyl(.25,.25,9),M('#d92b1f'),k*8,4.5,0,0);const m=new THREE.MeshBasicMaterial({map:sign(`${z[3]}  ${z[0]}m`,'#fff3d9','#d92b1f',1024,170,110)});add(g,box(17,2.8,.3),[white,white,white,white,m,white],0,9.6,0,0);gates.push(g)})}
const mk=n=>f=>[...Array(n)].map((_,i)=>{const g=new THREE.Group();sky.add(g);f(g,i);g.i=i;return g});
const pads=mk(9)(g=>{add(g,cyl(2.1,2.1,.3,28),black,0,.15,0,0);add(g,cyl(1.8,1.8,.1,28),coalM,0,.31,0,0);for(let i=-3;i<=3;i++)add(g,box(.09,.07,3.4-Math.abs(i)*.35),black,i*.5,.4,0,0)});
const snacks=mk(12)(g=>{const m=new THREE.Mesh(meatGeo,[rim[2],rim[2],porkM[2],porkM[2],rim[2],rim[2]]);m.scale.setScalar(3);m.rotation.x=1.1;g.add(m)});
const dashes=mk(22)(g=>{add(g,box(.35,.02,3.4),M('#fff6e2'),0,.01,0,0)});
const props=mk(34)((g,i)=>{const h=6+R()*13,b=new THREE.Group(),t=new THREE.Group(),o=new THREE.Group();g.add(b,t,o);add(b,box(6,h,6),M(pick(['#e98b6d','#f2c14a','#5a9fb0','#e9dcc0','#c95f7a'])),0,h/2,0,0);for(let y=1.6;y<h-1;y+=2)add(b,box(4.6,.8,.1),M('#fff3d9'),0,y,3.05,0);add(t,cyl(.4,.5,2,8),M('#7a4a2a'),0,1,0,0);add(t,new THREE.ConeGeometry(2.6,6,9),M(i%2?'#4f9632':'#6fb23c'),0,5,0,0);add(o,ball(1+R()*1.6,14),M(pick(['#ffd23e','#ff8a7a','#fff3d9'])),0,3+R()*12,0,0)});
const placePad=g=>{g.position.set((R()*2-1)*5.5,0,-(38+g.i*46+R()*14))},placeSnack=g=>{g.position.set((R()*2-1)*6,3+R()*13,-(24+g.i*21+R()*8));g.visible=true},placeProp=g=>{const z=8+Math.floor(g.i/2)*13;g.position.set((g.i%2?1:-1)*(15+R()*9),0,-z);const k=zone.filter(q=>q[0]<=z).length-1;g.children[0].visible=k<3;g.children[1].visible=k==4||k==5||k==7;g.children[2].visible=k==3||k==6||k>=8};
let best=0;try{best=+localStorage.getItem('gogi_best')||0}catch(e){}
function beginFly(){audio();reset();F.mode=1;F.on=false;F.n=0;F.pull=0;F.drag=null;F.left=5;phase='charge';show('hud',1);show('pw',1);$('pg').style.width='0%';goal('고기를 뒤집어 힘을 모으세요');say(boss,'설마 나를 날리려는 건 아니지?',0,2);hint('5초 동안 고기를 마구 뒤집기');song=1}
function chargeFlip(m){if(!m||!m.flip(.7))return;poke(wp(m));sfx.flip();buzz(12);F.n++;S.flips=F.n;$('n').textContent=F.n;$('pg').style.width=Math.min(100,F.n/18*100)+'%'}
function toPull(){phase='pull';song=0;goal('이제 당겨서 놓으세요');hint('부장님을 아래로 쭉 당겼다가 놓기');call('당겨!',.9);boss.madT=.4;say(boss,'어어? 뭐 하는 거야!',1,2);view(0,2.4,3.6,0,.9,-2,4)}
function release(){const p=F.pull;F.drag=null;if(p<.15){F.pull=0;return}phase='shot';hint('');show('pw',0);sfx.launch();buzz(80);shake=.6;flash(.7);call('발사!!!',.8);main.duct.visible=false;const z0=boss.g.position.z,y0=boss.g.position.y;
  tween(.55,t=>{boss.g.position.set(0,y0+t*t*7,z0-t*9);boss.g.rotation.x=-t*7},()=>{flash(1);launch(p)})}
function launch(p){const f=Math.min(1,F.n/18),v=19+33*(.62*f+.38*p);Object.assign(F,{on:true,x:0,y:6,z:0,vx:0,vy:v*.66,vz:v*.8,hits:3,ate:0,top:6,bounce:0,done:0,spin:0,gate:0});phase='fly';song=2;flyer.reset();flyer.hits=boss.hits;flyer.madT=.7;boss.g.visible=false;for(const b of bubs)b.t=0;show('dist',1);show('tap',1);$('hud').hidden=true;aim.x=.5;
  pads.forEach((g,i)=>{g.i=i;placePad(g)});snacks.forEach((g,i)=>{g.i=i;placeSnack(g)});props.forEach((g,i)=>{g.i=i;placeProp(g)});dashes.forEach((g,i)=>g.i=i);hint('좌우로 움직이고, 누르면 집게 타격');after(3.5,()=>hint(''));eye.set(0,9,7);say(flyer,'으아아아아악!!',1,1.6)}
function smack(){if(F.done||F.hits<=0)return;F.hits--;F.vy=Math.max(F.vy,0)+12;F.vz+=9;flyer.hits++;flyer.ow=1;flyer.side=R()<.5?-1:1;sfx.big();buzz(40);shake=.4;flash(.35);freeze=.07;const at=V(F.x,F.y+1,F.z);burst(at,20,'#ffe25a',8);pow(at,'빡!!',1);say(flyer,pick(['또 때려?!','박 대리!!','월급 깎는다!!']),1,1)}
function landed(){F.done=1;song=0;S.d=Math.round(-F.z);const rec=S.d>best;if(rec){best=S.d;try{localStorage.setItem('gogi_best',best)}catch(e){}}sfx.win();const pl=zone.filter(q=>q[0]<=S.d).pop()[3];call(S.d+'m',1.6);say(flyer,pick(['…여기 어디야.','내일 아침에 보자…','택시 불러 줘…']),0,1.8);
  after(1.9,()=>{phase='end';['dist','tap','hud'].forEach(i=>show(i,0));hint('');show('end',1);$('e0').textContent=rec?'신기록':N('부장님 비행 기록');$('e1').textContent=S.d.toLocaleString()+'m';$('e2').textContent=N(`부장님이 ${pl}에 떨어졌습니다.`);
    const rows=[['고기 뒤집기',F.n+'번'],['최고 높이',Math.round(F.top)+'m'],['공중에서 먹은 고기',F.ate+'점'],['불판에 튕김',F.bounce+'번'],['내 최고 기록',best.toLocaleString()+'m']];$('e3').innerHTML=rows.map(r=>`<dt>${r[0]}</dt><dd>${r[1]}</dd>`).join('');show('e4',0);
    S.txt=N(`[고깃집에서 부장님 날려 보내기]\n부장님을 ${S.d.toLocaleString()}m 날렸습니다. 도착지: ${pl}\n`)+URL0();$('copy').textContent='기록 복사';$('again').textContent='또 날리기';$('alt').textContent='고기 뒤집기 하러 가기'})}
let freeze=0;
function flyStep(dt){const f=F;if(!f.done){const tx=(aim.x*2-1)*7.5;f.vx=lerp(f.vx,(tx-f.x)*3.2,1-Math.exp(-dt*6));f.x+=f.vx*dt;f.vy-=15*dt;f.y+=f.vy*dt;f.z-=f.vz*dt;f.top=Math.max(f.top,f.y);f.spin+=dt*(3+f.vz*.12);
    for(const g of snacks)if(g.visible&&Math.abs(g.position.z-f.z)<2.2+f.vz*dt&&Math.hypot(g.position.x-f.x,g.position.y-f.y-.4)<2.5){g.visible=false;f.ate++;f.vy=Math.max(f.vy,2)+5;f.vz+=3;sfx.pop(f.ate);burst(g.position,12,'#ffb84a',6);pow(g.position,'냠!',0)}
    if(f.y<=.4){f.y=.4;const pad=pads.find(g=>Math.hypot(g.position.x-f.x,g.position.z-f.z)<3+f.vz*dt*.6),at=V(f.x,.3,f.z);if(pad){f.bounce++;f.vy=Math.max(19,-f.vy*.8+6);f.vz+=8;flash(.4);shake=.5;freeze=.05;sfx.flip();sfx.thud();burst(at,26,'#ff8a1e',9);pow(at,'치이익!!',1);say(flyer,pick(['앗 뜨거!!','나 삼겹살 아니야!!']),1,.9)}
      else{f.vy=-f.vy*.5;f.vz*=.66;flyer.hits++;flyer.ow=1;shake=.35;sfx.thud();buzz(30);burst(at,14,'#fff3d9',5);if(f.vy<3.2){f.vy=0;f.vz*=.5}if(f.vz<4&&f.vy<3.5){f.vy=0;landed()}}}
    }else f.y=lerp(f.y,.0,1-Math.exp(-dt*8));
  flyer.g.position.set(f.x,f.y+.7,f.z);flyer.g.rotation.set(f.done?-1.35:-f.spin,0,f.done?0:Math.sin(f.spin*.6)*.5);flyer.dizzy=f.done?1:0;flyer.step(dt);flyer.arms.forEach((a,i)=>a.rotation.x=f.done?-1:-2.6+Math.sin(T*24+i*2)*.7);
  blob.position.set(f.x,.05,f.z);blob.scale.setScalar(clamp(1.5-f.y*.04,.35,1.5));
  const cz=f.z+9;pads.forEach(g=>{if(g.position.z>cz){g.i+=pads.length;placePad(g)}});snacks.forEach(g=>{if(g.position.z>cz){g.i+=snacks.length;placeSnack(g)}g.children[0].rotation.y+=dt*3});props.forEach(g=>{if(g.position.z>cz+4){g.i+=props.length;placeProp(g)}});dashes.forEach((g,i)=>{const b=Math.floor(-cz/8)+i;g.position.set(0,0,-b*8)});
  const d=-f.z,k=zone.filter(q=>q[0]<=d).length-1;if(k>f.gate&&!f.done){f.gate=k;call(zone[k][3],.9);tone(784,.25,'triangle',.25,1047)}sky.background.lerp(cS.set(zone[Math.max(0,k)][1]),1-Math.exp(-dt*2));sky.fog.color.copy(sky.background);
  $('dist').textContent=Math.max(0,Math.round(d)).toLocaleString()+'m';$('tap').textContent=f.done?'도착':f.hits?`집게 타격 ${f.hits}번 남음`:'집게 다 씀';
  const q2=1-Math.exp(-dt*18);eye.set(lerp(eye.x,f.x*.75,q2),lerp(eye.y,f.y+3.1,q2),f.z+(f.done?6:8.5));shake=Math.max(0,shake-dt*.9);const j=calm?0:shake*.5;cam.position.set(eye.x+(R()-.5)*j,eye.y+(R()-.5)*j,eye.z);cam.lookAt(f.x*.8,f.done?.8:f.y*.965+1.9,f.z-7);cam.updateMatrixWorld();
  for(const m of bits)if(m.visible){m.l-=dt;m.v.y-=9*dt;m.position.addScaledVector(m.v,dt);if(m.l<=0)m.visible=false}}
const cS=new THREE.Color();

/* ---------- 입력 ---------- */
const sp=(p,o=V())=>{o.copy(p).project(cam);return[(o.x+1)/2*VW,(1-o.y)/2*VH,o.z]};
function near(list,get,x,y,max){let b,bd=max;for(const m of list){const s=sp(get(m));if(s[2]>1)continue;const d=Math.hypot(s[0]-x,s[1]-y);if(d<bd){bd=d;b=m}}return b}
const wp=m=>m.g.getWorldPosition(V());
function act(x,y,key){
  if(phase==='fly'){smack();return}if(phase==='pull'){if(key){F.pull=.85;release()}return}if(phase==='shot')return;
  // 머리는 언제나 때릴 수 있다. 날아오는 기름과 결투의 막는 순간만 우선한다
  if(!key&&phase!=='end'){const h=headAt(x,y),open=phase==='duel'&&(S.ph==='lock'||S.ph==='slash'||(S.ph==='wind'&&S.w>=S.wd-.1));
    if(h&&!open&&!(phase==='boss'&&near(shots.filter(s=>!s.back&&s.t>.12),s=>s.m.position,x,y,60))){if(h===boss&&phase==='duel'&&h.cool<=0){const d=S.ph==='open'?Math.min(5,20-(S.oh||0)):Math.min(2,6-(S.wh||0));if(S.ph==='open')S.oh=(S.oh||0)+d;else S.wh=(S.wh||0)+d;gise(d)}if(phase!=='duel'||S.ph!=='slash')bonkHead(h);if(phase==='mash')mash();return}}
  if(phase==='charge'){const free=main.meats.filter(m=>!m.busy);chargeFlip(key?free.sort((a,b)=>a.n-b.n)[0]:near(free,wp,x,y,Math.max(110,VH*.2)));return}
  if(phase==='flip'||phase==='raid'){const t=phase==='flip'?main:tables[S.ti+1],free=t.meats.filter(m=>!m.busy);doFlip(key?free.sort((a,b)=>a.n-b.n)[0]:near(free,wp,x,y,Math.max(110,VH*.2)))}
  else if(phase==='duel')tapDuel(x,y,key);
  else if(phase==='boss'){const l=shots.filter(s=>!s.back&&s.t>.12);const s=key?l.sort((a,b)=>b.t/b.d-a.t/a.d)[0]:near(l,s=>s.m.position,x,y,Math.max(95,VH*.14));if(s)swat(s);else{const k=sp(king.position);Math.abs(k[0]-x)<VW*.24&&Math.abs(k[1]-y)<VH*.2?bonkKing(x,y):poke(V((x/VW-.5)*2,2,2))}}
  else if(phase==='mash')mash()}
const aim={x:.62,y:.66},at0=e=>{const b=canvas.getBoundingClientRect();return[e.clientX-b.left,e.clientY-b.top]},point=e=>{const p=at0(e);aim.x=clamp(p[0]/VW);aim.y=clamp(p[1]/VH)};let hover=null;
let pts=[];function swipe(e){if(phase!=='duel'){pts.length=0;return}const p=at0(e),n=performance.now(),l=pts[pts.length-1];if(l&&S.ph==='lock')rub(Math.hypot(p[0]-l[0],p[1]-l[1])/VW*.13);pts.push([p[0],p[1],n]);while(pts.length&&n-pts[0][2]>130)pts.shift();const a=pts[0];if(Math.hypot(p[0]-a[0],p[1]-a[1])>VW*(S.ph==='slash'?.3:.2)){cut(a[0],a[1],p[0],p[1]);pts.length=0}}
addEventListener('pointermove',e=>{point(e);swipe(e);if(F.drag!=null&&phase==='pull')F.pull=clamp((at0(e)[1]-F.drag)/(VH*.26))});for(const n of['pointerup','pointercancel'])addEventListener(n,()=>{if(F.drag!=null&&phase==='pull')release()});
canvas.addEventListener('pointerdown',e=>{e.preventDefault();point(e);if(phase==='pull'){F.drag=at0(e)[1];F.pull=0}audio();pts.length=0;act(...at0(e))});
addEventListener('keydown',e=>{if(e.target.tagName==='BUTTON'&&!e.target.closest('#hud'))return;if((e.code==='Space'||e.code==='Enter')){e.preventDefault();if(!e.repeat)act(VW/2,VH/2,1)}});
$('start').onclick=()=>{begin();$('start').blur()};$('again').onclick=()=>{$('again').blur();[begin,beginFly,beginDuel][F.mode]()};$('alt').onclick=()=>{$('alt').blur();F.mode?begin():beginFly()};$('duel1').onclick=()=>{$('duel1').blur();beginDuel()};$('fly1').onclick=()=>{$('fly1').blur();beginFly()};
$('snd').onclick=()=>{sound=!sound;if(out)out.gain.value=sound?.7:0;$('snd').textContent=sound?'소리 켬':'소리 끔';$('snd').setAttribute('aria-pressed',sound);$('snd').blur()};
$('copy').onclick=async()=>{try{await navigator.clipboard.writeText(S.txt);$('copy').textContent='복사됐어요'}catch(e){$('copy').textContent='화면을 캡처해 주세요'}};

/* ---------- 매 프레임 ---------- */
function fit(){const w=VW=$('app').clientWidth||390,h=VH=$('app').clientHeight||780;ren.setSize(w,h,false);cam.aspect=w/h;cam.fov=clamp(2*Math.atan(Math.max(.425,.355/cam.aspect))*180/PI,46,80);cam.updateProjectionMatrix()}
addEventListener('resize',fit);
const cA=new THREE.Color('#1f7a70'),cR=new THREE.Color('#7a1410'),hA=new THREE.Color('#fff6e0'),hR=new THREE.Color('#ff9a7a'),dir=V(),q=V(),tip=V();
function step(dt){
  T+=dt;music(dt);
  for(const w of waits)w.t-=dt;const due=waits.filter(w=>w.t<=0);waits=waits.filter(w=>w.t>0);due.forEach(w=>w.f());
  const run0=tws;tws=[];const keep=[];for(const w of run0){w.t+=dt;const k=clamp(w.t/w.d);w.f(k);if(k<1)keep.push(w);else w.done&&w.done()}tws=keep.concat(tws);
  if(phase!=='title'&&phase!=='end')S.t+=dt;
  if((S.comboT-=dt)<=0)S.combo=0;
  if(phase==='charge'){F.left-=dt;goal(`힘 모으는 중 ${Math.max(0,Math.ceil(F.left))}초`);if(F.left<=0)toPull()}
  if(phase==='pull'){const p=F.pull;boss.g.position.set((R()-.5)*p*.06,boss.base.y-p*.45,boss.base.z+p*.75);boss.g.rotation.x=p*.5;boss.madT=.4+p*.6;main.guests.slice(1).forEach(g=>g.h.rotation.y=0);$('pg').style.width=Math.min(100,F.n/18*62+p*38)+'%'}
  if(phase==='flip'){S.idle+=dt;if(!S.flips&&!S.heads){const t=S.idle;if(t>7&&t-dt<=7)say(boss,'박 대리는 가만히 있어~',0,2.2);if(t>13&&t-dt<=13){say(boss,'절대 건드리지 마?',0,2.2);hint('…정말 안 뒤집을 거예요?')}if(t>20)finish(1)}}
  if(phase==='raid'){S.own+=dt/(6.8-S.ti*.35);if(S.own>=1)caught()}
  if(owner.g.visible){const t=tables[Math.min(5,S.ti+1)];const ox=t.x+lerp(4,1.25,Math.pow(Math.max(0,S.own),.6));owner.px=S.own===0||Math.abs(ox-(owner.px||0))>6?ox:lerp(owner.px,ox,1-Math.exp(-dt*5));owner.g.position.set(owner.px,.35+(owner.ko>0?0:Math.abs(Math.sin(T*11))*.16),t.z-1.5);owner.g.rotation.y=-.9;owner.arms.forEach((a,i)=>a.rotation.x=-1.6+Math.sin(T*13+i*PI)*.8);$('own').textContent=`사장님 ${Math.max(0,Math.ceil((1-S.own)*9))}m`}else show('own',0);
  if(phase==='boss'){S.sp-=dt;if(S.sp<=0&&shots.filter(s=>!s.back).length<3){shoot();S.sp=[1.05,.8,.62][S.stage]}
    for(const s of[...shots]){if(phase!=='boss')break;s.t+=dt;const k=s.t/(s.back?.33:s.d);if(s.back){s.m.position.lerpVectors(s.a,q.set(0,2.5,-3.3),k);if(k>=1){scene.remove(s.m);shots.splice(shots.indexOf(s),1);S.got++;burst(q,12,'#ff8a7a',4);sfx.bonk();shake=.18;king.hit=.25;barK();if(S.got>=S.need)stun()}}
      else{s.m.position.lerpVectors(s.a,s.b,k);s.m.position.y+=Math.sin(k*PI)*s.h;s.m.rotation.x+=dt*5;s.m.rotation.z+=dt*4;if(k>=1){scene.remove(s.m);shots.splice(shots.indexOf(s),1);hurt()}}}}
  if(phase==='mash'){S.g=Math.max(0,S.g-dt*.16);$('mg').style.width=S.g*100+'%';kp.rotation.x=(S.stage%2)*PI-S.g*.75+Math.sin(T*30)*.04}
  if(king.visible){king.hit=Math.max(0,(king.hit||0)-dt);king.position.x=phase==='boss'?Math.sin(T*1.3)*.35:king.position.x*.94;king.rotation.z=Math.sin(T*2)*.05+(king.hit?Math.sin(T*60)*.07:0);kArm.forEach((a,i)=>a.rotation.z=Math.sin(T*3+i*2)*.2);faces.forEach(f=>f.e.forEach((e,i)=>{e.position.x=(i?.46:-.46)+(phase==='mash'?Math.cos(T*14+i)*.12:0);e.position.y=.7+(phase==='mash'?Math.sin(T*14+i)*.12:0)}))}
  if(F.on){flyStep(dt);uiStep(dt);return}
  tables.forEach(t=>{if(Math.abs(t.x-eye.x)<6&&Math.abs(t.z+3.5-eye.z)<6)t.meats.forEach(m=>m.step(dt))});
  folks.forEach(p=>p.step(dt));
  // 카메라
  const k=1-Math.exp(-dt*camK);eye.lerp(eyeT,k);look.lerp(lookT,k);shake=Math.max(0,shake-dt*.9);const j=calm?0:shake*.22;
  cam.position.set(eye.x+(R()-.5)*j+Math.sin(T*.7)*.03,eye.y+(R()-.5)*j+Math.sin(T*.9)*.02,eye.z);cam.lookAt(look.x+(R()-.5)*j,look.y+(R()-.5)*j,look.z);cam.updateMatrixWorld();
  sun.position.set(look.x-3.5,8,look.z+5);sun.target.position.set(look.x,0,look.z);
  moodV=lerp(moodV,moodT,1-Math.exp(-dt*3));scene.background.copy(cA).lerp(cR,moodV);hemi.color.copy(hA).lerp(hR,moodV*.85);hemi.intensity=.6-.1*moodV;
  let near0=tables[0];for(const t of tables)if(Math.hypot(t.x-look.x,t.z-look.z)<Math.hypot(near0.x-look.x,near0.z-look.z))near0=t;
  fire.position.set(near0.x,.6,near0.z);fire.intensity=.6+Math.sin(T*17)*.1+Math.sin(T*7.3)*.12+moodV*1.4;coalM.color.setScalar(.86+Math.sin(T*5)*.1);
  smoke.forEach((s,i)=>{s.l+=dt*.42;if(s.l>1){s.l-=1;s.x=(R()-.5)*1.4;s.z=(R()-.5)*1.2}const c=1-s.l*.75;s.position.set(near0.x+(s.x||0)*c,.2+s.l*2.4,near0.z+(s.z||0)*c);s.scale.setScalar(.35+s.l*.55);s.material.opacity=.2*Math.sin(s.l*PI)});
  for(const m of bits)if(m.visible){m.l-=dt;m.v.y-=9*dt;m.position.addScaledVector(m.v,dt);m.rotation.x+=dt*9;if(m.l<=0)m.visible=false}
  // 내 집게: 화면 오른쪽 아래에서 목표까지 뻗는다
  // 집게 끝은 항상 포인터 자리: 고기를 뒤집을 땐 불판 높이, 그 밖엔 눈앞 공중
  grabT=Math.min(1,grabT+dt/.3);const g=Math.sin(grabT*PI),tb=phase==='flip'||phase==='raid'||phase==='charge',th=Math.tan(cam.fov*PI/360),ax=aim.x*2-1,ay=1-aim.y*2;
  dir.set(ax*th*cam.aspect,ay*th,-1).normalize().transformDirection(cam.matrixWorld);
  let far=3.4;if(tb&&dir.y<-.05)far=Math.min(5.2,(cam.position.y-.36)/-dir.y);
  reach=lerp(reach,far,1-Math.exp(-dt*14));tip.copy(cam.position).addScaledVector(dir,reach);if(grabT<1){tip.lerp(grabP,Math.min(1,g*1.3)*(full?1:.85));if(full)tip.y+=(1-Math.min(1,g*1.3))*.9}
  if(phase==='duel'&&S.ph==='lock')tip.set((aim.x-.5)*.35-.2,1.6+(.5-aim.y)*.3,lerp(.1,-1.0,S.lk)-.2);
  const w=Math.min(.62,th*cam.aspect*1.05);q.set(w*.75+ax*w*.45,-1.3*th*1.12,-1.3).applyMatrix4(cam.matrixWorld);
  mine.position.copy(q);mine.lookAt(tip);const fat=1+Math.min(12,S.combo)*.13;mine.scale.set(fat,fat,q.distanceTo(tip)/1.32);const op=.1-.06*g;mine.arms[0].rotation.x=-op;mine.arms[1].rotation.x=op;mine.visible=phase!=='end';
  hover=tb&&!headAt(aim.x*VW,aim.y*VH)?near((phase!=='raid'?main:tables[S.ti+1]).meats.filter(m=>!m.busy),wp,aim.x*VW,aim.y*VH,Math.max(110,VH*.2)):null;
  if(his.visible&&his.eat){const b=boss.g.position;his.position.set(.35,b.y+.35,b.z+.7);his.lookAt(0,main.meats[2].g.position.y,main.meats[2].g.position.z)}else duelStep(dt);
  if((!his.visible||his.fly||his.eat)&&phase!=='pull'&&phase!=='shot')boss.g.rotation.x*=Math.exp(-dt*8);
  uiStep(dt)}
function uiStep(dt){
  fl2=Math.max(0,fl2-dt*3);$('flash').style.opacity=fl2;if(callT>0&&(callT-=dt)<=0)show('call',0);
  const put=[];for(let i=bubs.length;i--;){const b=bubs[i];b.t-=dt;if(b.t<=0){b.el.remove();bubs.splice(i,1);continue}b.p.g.getWorldPosition(q);q.y+=b.p.off||1.4;const s=sp(q),W=b.w||(b.w=b.el.offsetWidth),H=b.h||(b.h=b.el.offsetHeight);const x=clamp(s[0]-W/2,8,VW-W-8);let y=clamp(s[1]-H-12,F.on?VH*.27:phase==='boss'||king.visible?160:88,VH-H-90);for(const o of put)if(x<o[0]+o[2]+6&&x+W+6>o[0]&&y<o[1]+o[3]+10&&y+H+10>o[1])y=o[1]-H-14>=70?o[1]-H-14:o[1]+o[3]+14;put.push([x,y,W,H]);b.el.style.transform=`translate(${x}px,${y}px)`}
}
let reach=3.4,last=0,stop=false;function loop(t){if(!stop)requestAnimationFrame(loop);const dt=Math.min(.05,(t-last)/1000||.016);last=t;if(freeze>0)freeze-=dt;else step(dt);ren.render(F.on?sky:scene,cam)}
window.game={beginDuel,setWho,N,cut,rub,boss,SB,sfx,step,heads:()=>folks.filter(p=>p.g.visible).map(p=>[...sp(p.h.getWorldPosition(V())),p.hits]),tip:()=>sp(tip),get hover(){return hover&&sp(wp(hover))},F,aim,want:()=>{const f=F,c=[...pads,...snacks.filter(q=>q.visible)].filter(q=>q.position.z<f.z-1).sort((a,b)=>b.position.z-a.position.z)[0];return c?c.position.x:0},beginFly,release,flyer,draw:()=>ren.render(F.on?sky:scene,cam),halt:()=>stop=true,get S(){return S},get phase(){return phase},shots,act,begin,birth};
const boot=()=>{signs();skySigns();reset();phase='title';fit();view(0,2.15,3.9,0,cam.aspect>1?1.35:.95,-1,2);bigSign.visible=false;show('load',0);show('title',1);requestAnimationFrame(loop)};
Promise.race([document.fonts?document.fonts.load("40px 'Black Han Sans'",'고기는 한 번만 뒤집으세요 삼겹살 된장찌개 집게 공유 금지 물은 셀프 가게 앞 골목 2차 노래방 막차 끊긴 지하철역 한강 남산 고속도로 휴게소 서해 바다 제주도 대기권 밖 달 0123456789m'):0,new Promise(r=>setTimeout(r,2500))]).then(boot,boot);
}
