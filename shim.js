// 멍석말이 웹 배포용: Claude 전용 기능(room/db/user)을 Supabase로 대신하는 어댑터
(()=>{if(window.claude&&window.claude.use)return;if(!window.supabase||!supabase.createClient)return;
const SB=supabase.createClient('https://tozyoprymcvznkeqmrqp.supabase.co','sb_publishable_7FGPTjvPHWj-oF_EiiSjcg_MI63-mqE',{auth:{persistSession:false},realtime:{params:{eventsPerSecond:12}}});
const rid=()=>((crypto&&crypto.randomUUID)?crypto.randomUUID():Math.random().toString(36).slice(2)+Math.random().toString(36).slice(2)+Date.now().toString(36)).replace(/-/g,'');
const ls=(k,f)=>{try{let v=localStorage.getItem(k);if(!v){v=f();localStorage.setItem(k,v)}return v}catch(e){return f()}};
const UID=ls('ms-uid',rid),SECRET=ls('ms-sec',()=>rid()+rid()),TAB=rid().slice(0,16);
function mkRoom(name,lobby){
 const ch=SB.channel('ms-'+name,{config:{presence:{key:TAB},broadcast:{self:false}}});
 const peers=new Map();let cbs=[],mine=null,mineJ='',lastSent=0,lastJ='',timer=null,ready=false,closed=false,initDone=!lobby;
 const view=p=>({peer:p.peer,isMe:false,sameTab:false,kind:'viewer',presence:p.presence});
 const fire=(joined,updated,left)=>{if(!initDone)return;const list=[...peers.values()].map(view);list.push({peer:TAB,isMe:true,sameTab:true,kind:'viewer',presence:mine});cbs.forEach(f=>{try{f({peers:list,joined,updated,left})}catch(e){}})};
 function send(force){if(!ready||!mine||closed)return;const now=Date.now();if(!force&&mineJ===lastJ)return;if(!force&&now-lastSent<200){if(!timer)timer=setTimeout(()=>{timer=null;send(false)},200-(now-lastSent));return}
  lastSent=now;lastJ=mineJ;try{const r=ch.send({type:'broadcast',event:'p',payload:{id:TAB,s:mine}});if(r&&r.catch)r.catch(()=>{})}catch(e){}}
 ch.on('broadcast',{event:'p'},({payload})=>{if(!payload||typeof payload.id!=='string'||payload.id===TAB)return;const ex=peers.has(payload.id),p={peer:payload.id,presence:payload.s||{},seen:Date.now()};peers.set(payload.id,p);fire(ex?[]:[view(p)],ex?[view(p)]:[],[])});
 ch.on('presence',{event:'join'},({key})=>{if(key!==TAB&&mine)setTimeout(()=>send(true),Math.random()*400)});
 ch.on('presence',{event:'leave'},({key})=>{if(peers.has(key)){peers.delete(key);fire([],[],[{peer:key}])}});
 ch.subscribe(st=>{if(st==='SUBSCRIBED'){ready=true;try{ch.track({t:Date.now()})}catch(e){}if(mine)send(true);if(lobby)setTimeout(()=>{initDone=true;fire([],[],[])},1200);else fire([],[],[])}});
 const hb=setInterval(()=>{send(true);const now=Date.now();for(const[k,p]of peers)if(now-p.seen>14000){peers.delete(k);fire([],[],[{peer:k}])}},4000);
 return{presence(s){mine=s;try{mineJ=JSON.stringify(s)}catch(e){mineJ=String(Date.now())}send(false);return Promise.resolve()},
  onPeers(f){cbs.push(f);if(ready&&initDone)setTimeout(()=>fire([],[],[]),0)},emit(){return Promise.resolve()},on(){return()=>{}},
  join:async n=>mkRoom(n,false),leave(){closed=true;clearInterval(hb);try{SB.removeChannel(ch)}catch(e){}}}}
const db={doc(path){const[col,id]=String(path).split('/');return{
  async get(){if(col==='rank'){const{data}=await SB.from('ms_rank').select('id,nick,day,hits,got,ty,total,at').eq('id',id).maybeSingle();return{exists:!!data,data:()=>data||{}}}return{exists:false,data:()=>({})}},
  async set(v){v=v||{};if(col==='rank'){const{error}=await SB.rpc('ms_save_rank',{p_id:id,p_secret:SECRET,p_nick:String(v.nick||''),p_day:String(v.day||''),p_hits:v.hits|0,p_got:v.got|0,p_ty:v.ty|0,p_total:Math.floor(v.total||0)});if(error)throw error}
   else if(col==='reports'){const it=(v.list||[]).slice(-1)[0];if(it){const{error}=await SB.rpc('ms_report',{p_reporter:UID,p_why:String(it.why||''),p_reason:String(it.reason||''),p_type:String(it.type||''),p_nick:String(it.nick||''),p_day:String(it.day||'')});if(error)throw error}}}}},
 collection(col){const q={day:'',lim:300,where(f,op,v){if(f==='day')q.day=v;return q},limit(n){q.lim=n;return q},
  onSnapshot(cb,err){let stop=false;const run=async()=>{if(stop||document.hidden)return;const{data,error}=await SB.from('ms_rank').select('id,nick,day,hits,got,ty,total,at').eq('day',q.day).order('hits',{ascending:false}).limit(q.lim);if(error){err&&err(error)}else cb({docs:(data||[]).map(r=>({id:r.id,exists:true,data:()=>r}))})};run();const iv=setInterval(run,15000);return()=>{stop=true;clearInterval(iv)}}};return q}};
let lobbyRoom=null;
window.claude={use:async n=>n==='room'?(lobbyRoom||(lobbyRoom=mkRoom('lobby',true))):n==='db'?db:n==='user'?{id:async()=>UID}:null};
})();
