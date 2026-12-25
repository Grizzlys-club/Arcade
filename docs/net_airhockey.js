/* Grizzlys Arcade – Air-Hockey XXL über 2 Handys
   Ein gemeinsames Spielfeld über beide Bildschirme. Handy 1 (Host) rechnet die Physik,
   Handy 2 zeigt seine Hälfte und schickt nur die Finger-Positionen.
   Welt: x 0..1 (Breite), y 0..2H (unten Handy 1, oben Handy 2). Pro Handy 1–4 Spieler. */
window.NetAH=(()=>{
 const H=1.9,PR=.075,KR=.042,GW=.42,DUR=90,COUNT=3.2,MAXV=4.2;
 let st=null;
 const clamp=(v,a,b)=>v<a?a:v>b?b:v;
 const snd=n=>{try{Sfx.play(n)}catch(e){}},hap=n=>{try{navigator.vibrate&&navigator.vibrate(n)}catch(e){}};

 function lanesFor(k,guest){const out=[];for(let j=0;j<k;j++){let x0=j/k,x1=(j+1)/k;if(guest){const a=1-x1,b=1-x0;x0=a;x1=b}out.push([x0,x1])}return out}
 function makePaddles(hs,gs){const P=[];const add=(seats,guest)=>{const k=seats.length,L=lanesFor(k,guest);seats.forEach((s,j)=>{const cx=(L[j][0]+L[j][1])/2,y=guest?2*H-.32:.32;P.push({team:guest?1:0,lane:j,x0:L[j][0],x1:L[j][1],x:cx,y,vx:0,vy:0,tx:null,ty:null,name:s.name,color:(guest?['#40ccff','#40ff73','#a78bff','#7fffd0']:['#ff8a00','#ffd61a','#ff4d4d','#ff6fc8'])[j],home:{x:cx,y},idle:9})})};add(hs,false);add(gs,true);return P}
 function newPuck(toward){return{x:.5,y:H+(toward===0?-.35:.35),vx:(Math.random()-.5)*.3,vy:0}}

 /* ---------- Darstellung ---------- */
 function buildUI(){const ov=document.createElement('div');ov.id='netah';ov.style.cssText='position:fixed;inset:0;z-index:9000;background:#05070c;touch-action:none;user-select:none;-webkit-user-select:none';
  const cv=document.createElement('canvas');cv.style.cssText='position:absolute;inset:0;width:100%;height:100%';ov.appendChild(cv);
  const x=document.createElement('button');x.textContent='✕';x.setAttribute('aria-label','Beenden');x.style.cssText='position:absolute;top:calc(env(safe-area-inset-top) + 8px);right:10px;width:40px;height:40px;border-radius:20px;border:1px solid rgba(255,255,255,.3);background:rgba(0,0,0,.5);color:#fff;font:700 18px system-ui;z-index:2';ov.appendChild(x);
  document.body.appendChild(ov);return{ov,cv,x}}
 function floor(c,w,h){const g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,'#0f2a4c');g.addColorStop(.5,'#15365e');g.addColorStop(1,'#0e284a');c.fillStyle=g;c.fillRect(0,0,w,h);
  const r=c.createRadialGradient(w/2,h*.55,0,w/2,h*.55,Math.max(w,h)*.7);r.addColorStop(0,'rgba(255,246,225,.1)');r.addColorStop(1,'rgba(0,0,12,.45)');c.fillStyle=r;c.fillRect(0,0,w,h)}
 function render(){const s=st,c=s.c,dpr=s.dpr,W=s.cv.width/dpr,Hp=s.cv.height/dpr;c.setTransform(dpr,0,0,dpr,0,0);
  const top=58,bottom=Hp-14,sc=Math.min(W*.94,(bottom-top)/H),fx=(W-sc)/2,fh=sc*H,fy=bottom-fh;s.view={sc,fx,fy,fh,W,Hp};
  c.fillStyle='#05070c';c.fillRect(0,0,W,Hp);c.save();c.translate(fx,fy);floor(c,sc,fh);
  const g=s.guest,toS=(x,y)=>g?[(1-x)*sc,(y-H)*sc]:[x*sc,(H-y)*sc];
  /* Linien: eigene Torlinie unten, Mittelnaht oben */
  c.strokeStyle='rgba(255,255,255,.22)';c.lineWidth=2;c.strokeRect(sc*(.5-GW/2-.06),fh-sc*.42,sc*(GW+.12),sc*.42);
  c.beginPath();c.arc(sc/2,0,sc*.17,0,Math.PI);c.stroke();
  c.setLineDash([8,8]);c.strokeStyle='rgba(255,215,120,.55)';c.beginPath();c.moveTo(0,1);c.lineTo(sc,1);c.stroke();c.setLineDash([]);
  /* Banden */
  c.strokeStyle='rgba(255,255,255,.75)';c.lineWidth=5;c.beginPath();c.moveTo(2,0);c.lineTo(2,fh-2);c.lineTo(sc*(.5-GW/2),fh-2);c.moveTo(sc*(.5+GW/2),fh-2);c.lineTo(sc-2,fh-2);c.lineTo(sc-2,0);c.stroke();
  /* Tor */
  const gx=sc*(.5-GW/2),gw=sc*GW;c.fillStyle='rgba(0,0,0,.55)';c.fillRect(gx,fh-2,gw,14);c.strokeStyle='#ff3b3b';c.lineWidth=4;c.beginPath();c.moveTo(gx,fh-2);c.lineTo(gx,fh+12);c.lineTo(gx+gw,fh+12);c.lineTo(gx+gw,fh-2);c.stroke();
  c.strokeStyle='rgba(255,255,255,.25)';c.lineWidth=1;for(let i=1;i<10;i++){c.beginPath();c.moveTo(gx+gw*i/10,fh);c.lineTo(gx+gw*i/10,fh+12);c.stroke()}
  /* Hinweis auf das andere Handy */
  c.fillStyle='rgba(255,215,120,.7)';c.font='800 11px system-ui';c.textAlign='center';c.fillText('▲ HANDY '+(g?1:2)+' ▲',sc/2,16);
  /* Spuren-Grenzen der eigenen Spieler */
  const mine=s.pads.filter(p=>p.team===(g?1:0));if(mine.length>1){c.strokeStyle='rgba(255,255,255,.07)';c.lineWidth=2;mine.forEach(p=>{const [a]=toS(p.x1,0);if(a>4&&a<sc-4){c.beginPath();c.moveTo(a,fh*.08);c.lineTo(a,fh);c.stroke()}})}
  /* Pucks */
  for(const k of s.pucks){const kx=k.rx??k.x,ky=k.ry??k.y,[px,py]=toS(kx,ky);if(py<-30||py>fh+30)continue;c.save();c.translate(px,py);const R=KR*sc;
   const gl=c.createRadialGradient(0,0,R*.4,0,0,R*2.6);gl.addColorStop(0,'rgba(255,138,0,.45)');gl.addColorStop(1,'rgba(255,138,0,0)');c.fillStyle=gl;c.beginPath();c.arc(0,0,R*2.6,0,7);c.fill();
   c.fillStyle='#111317';c.beginPath();c.arc(0,0,R,0,7);c.fill();c.strokeStyle='#ff8a00';c.lineWidth=R*.28;c.beginPath();c.arc(0,0,R*.78,0,7);c.stroke();c.fillStyle='rgba(255,255,255,.18)';c.beginPath();c.arc(-R*.3,-R*.35,R*.3,0,7);c.fill();c.restore()}
  /* Schläger */
  for(const p of s.pads){const [px,py]=toS(p.rx??p.x,p.ry??p.y);if(py<-60||py>fh+60)continue;const R=PR*sc;c.save();c.translate(px,py);
   c.fillStyle='rgba(0,0,0,.35)';c.beginPath();c.ellipse(3,5,R,R*.9,0,0,7);c.fill();
   const b=c.createRadialGradient(-R*.3,-R*.3,R*.1,0,0,R);b.addColorStop(0,'#fff');b.addColorStop(.25,p.color);b.addColorStop(1,shade(p.color));c.fillStyle=b;c.beginPath();c.arc(0,0,R,0,7);c.fill();
   c.strokeStyle='rgba(255,255,255,.85)';c.lineWidth=2.5;c.beginPath();c.arc(0,0,R*.55,0,7);c.stroke();c.fillStyle='#fff';c.font='900 '+Math.round(R*.5)+'px system-ui';c.textAlign='center';c.textBaseline='middle';
   c.fillText(String(p.name||'').slice(0,1).toUpperCase(),0,1);c.restore();
   c.fillStyle=p.color;c.font='800 11px system-ui';c.textAlign='center';c.fillText(String(p.name||'').slice(0,10),px,py+R+13)}
  /* Effekte */
  s.fx=s.fx.filter(f=>(f.t-=s.dtR)>0);for(const f of s.fx){const [px,py]=toS(f.x,f.y);c.globalAlpha=Math.min(1,f.t*3);c.fillStyle=f.col;c.beginPath();c.arc(px,py,(1-f.t/f.T)*40+6,0,7);c.fill();c.globalAlpha=1}
  c.restore();
  /* Anzeige oben */
  const my=g?1:0,ot=1-my;c.fillStyle='rgba(0,0,0,.55)';c.fillRect(0,0,W,52);c.textAlign='center';c.textBaseline='middle';
  c.font='900 30px system-ui';c.fillStyle='#ff8a00';c.fillText(String(s.score[0]),W/2-44,28);c.fillStyle='#40ccff';c.fillText(String(s.score[1]),W/2+44,28);c.fillStyle='#fff';c.fillText(':',W/2,26);
  c.font='800 11px system-ui';c.fillStyle='rgba(255,255,255,.7)';c.fillText('HANDY 1',W/2-44,48);c.fillText('HANDY 2',W/2+44,48);
  const tl=Math.max(0,Math.ceil(s.tl));c.textAlign='left';c.font='900 18px system-ui';c.fillStyle=tl<=10&&s.phase==='play'?'#ff3b3b':'#ffd98a';c.fillText(Math.floor(tl/60)+':'+String(tl%60).padStart(2,'0'),12,26);
  /* Grosse Meldungen */
  let big=null;if(s.phase==='count')big=s.tl>DUR+.4?String(Math.ceil(s.tl-DUR)):'LOS!';if(s.msgT>0){big=s.msg;s.msgT-=s.dtR}
  if(s.phase==='end'){big=s.score[my]>s.score[ot]?'SIEG!':s.score[my]<s.score[ot]?'NIEDERLAGE':'UNENTSCHIEDEN'}
  if(big){c.textAlign='center';c.font='900 '+(big.length>6?42:72)+'px system-ui';c.lineWidth=6;c.strokeStyle='rgba(0,0,0,.6)';c.strokeText(big,W/2,Hp*.45);c.fillStyle=s.msgCol||'#ffd98a';c.fillText(big,W/2,Hp*.45)}
  if(s.phase==='end'){c.font='800 15px system-ui';c.fillStyle='rgba(255,255,255,.8)';c.fillText('Handy 1 '+s.score[0]+' : '+s.score[1]+' Handy 2',W/2,Hp*.45+48);c.fillText('Tippe auf ✕ zum Beenden',W/2,Hp*.45+74)}
  if(s.waiting){c.font='800 13px system-ui';c.fillStyle='rgba(255,255,255,.6)';c.textAlign='center';c.fillText('Warte auf Handy 1 …',W/2,Hp-30)}}
 function shade(col){return col.startsWith('#')&&col.length===7?'#'+[1,3,5].map(i=>Math.round(parseInt(col.substr(i,2),16)*.45).toString(16).padStart(2,'0')).join(''):'#222'}

 /* ---------- Eingabe ---------- */
 function screenToWorld(px,py){const v=st.view;if(!v)return null;const lx=(px-v.fx)/v.sc,ly=(py-v.fy)/v.sc;return st.guest?{x:1-lx,y:H+ly}:{x:lx,y:H-ly}}
 function myLanes(){return st.pads.filter(p=>p.team===(st.guest?1:0))}
 function onTouch(e){e.preventDefault();const s=st;if(!s)return;const r=s.cv.getBoundingClientRect(),lanes=myLanes(),act=new Set();
  for(const t of e.touches||[]){const w=screenToWorld(t.clientX-r.left,t.clientY-r.top);if(!w)continue;let p=lanes.find(q=>w.x>=q.x0&&w.x<q.x1)||lanes[0];if(!p)continue;p.tx=w.x;p.ty=w.y;p.idle=0;act.add(p)}
  if(e.type==='mousedown'||e.type==='mousemove'&&e.buttons){const w=screenToWorld(e.clientX-r.left,e.clientY-r.top);const p=lanes.find(q=>w.x>=q.x0&&w.x<q.x1)||lanes[0];if(p){p.tx=w.x;p.ty=w.y;p.idle=0;act.add(p)}}
  if(e.type==='mouseup'){lanes.forEach(p=>{p.tx=null;p.ty=null});return}lanes.forEach(p=>{if(!act.has(p)&&e.type!=='mousemove'){p.tx=null;p.ty=null}})}

 /* ---------- Physik (nur Handy 1) ---------- */
 function ai(p,dt){const k=st.pucks.reduce((b,q)=>Math.hypot(q.x-p.x,q.y-p.y)<Math.hypot(b.x-p.x,b.y-p.y)?q:b,st.pucks[0]),own=p.team===0?k.y<H:k.y>H,inLane=k.x>p.x0-.05&&k.x<p.x1+.05,dir=p.team===0?-1:1;
  if(own&&inLane){const behind=(k.y-p.y)*dir<0;if(behind){p.tx=k.x+(Math.random()-.5)*.03;p.ty=k.y-dir*.1;p.strike=1}else{p.tx=k.x+(k.x<.5?.09:-.09);p.ty=k.y+dir*.12;p.strike=0}}else{p.tx=p.home.x+(k.x-.5)*.25*(p.x1-p.x0);p.ty=p.home.y}}
 function physics(dt){const s=st;for(const p of s.pads){p.idle+=dt;if(p.tx==null&&p.idle>.6)ai(p,dt);
   const ox=p.x,oy=p.y;if(p.tx!=null){const dx=p.tx-p.x,dy=p.ty-p.y,d=Math.hypot(dx,dy),mx=(p.idle<.6?7:p.strike?3.6:2.4)*dt;if(d>mx){p.x+=dx/d*mx;p.y+=dy/d*mx}else{p.x=p.tx;p.y=p.ty}}
   const ylo=p.team===0?PR:H+PR*.6,yhi=p.team===0?H-PR*.6:2*H-PR;p.x=clamp(p.x,Math.max(PR,p.x0+PR*.4),Math.min(1-PR,p.x1-PR*.4));p.y=clamp(p.y,ylo,yhi);p.vx=(p.x-ox)/dt;p.vy=(p.y-oy)/dt}
  for(const k of s.pucks){if(Math.hypot(k.vx,k.vy)<.06&&!(k.wait>0)){k.still=(k.still||0)+dt;if(k.still>3){k.still=0;const a=Math.random()*6.28;k.vx=Math.cos(a)*.9;k.vy=Math.sin(a)*.9}}else k.still=0;
   k.x+=k.vx*dt;k.y+=k.vy*dt;const f=Math.pow(.62,dt);k.vx*=f;k.vy*=f;
   if(k.x<KR){k.x=KR;k.vx=Math.abs(k.vx)*.9;bump(k)}if(k.x>1-KR){k.x=1-KR;k.vx=-Math.abs(k.vx)*.9;bump(k)}
   const inGoal=Math.abs(k.x-.5)<GW/2-KR*.2;
   if(k.y<KR&&!inGoal){k.y=KR;k.vy=Math.abs(k.vy)*.9;bump(k)}if(k.y>2*H-KR&&!inGoal){k.y=2*H-KR;k.vy=-Math.abs(k.vy)*.9;bump(k)}
   if(k.y<-KR){goal(1,k);continue}if(k.y>2*H+KR){goal(0,k);continue}
   for(const p of s.pads){const dx=k.x-p.x,dy=k.y-p.y,d=Math.hypot(dx,dy),m=PR+KR;if(d<m&&d>1e-6){const nx=dx/d,ny=dy/d;k.x=p.x+nx*m;k.y=p.y+ny*m;const rv=(k.vx-p.vx)*nx+(k.vy-p.vy)*ny;
     if(rv<0){k.vx-=1.9*rv*nx;k.vy-=1.9*rv*ny;s.ev.push(['hit',p.team]);hap(8)}const sp=Math.hypot(k.vx,k.vy);if(sp>MAXV){k.vx*=MAXV/sp;k.vy*=MAXV/sp}}}}}
 function bump(k){if(Math.hypot(k.vx,k.vy)>.6)st.ev.push(['wall'])}
 function goal(team,k){const s=st;s.score[team]++;s.ev.push(['goal',team,k.x,k.y<H?0:2*H]);Object.assign(k,newPuck(1-team));k.wait=1.1}

 /* ---------- Ereignisse (beide Handys) ---------- */
 function events(list){for(const e of list){if(e[0]==='wall')snd('bounce');else if(e[0]==='hit')snd('tap');
  else if(e[0]==='goal'){const my=st.guest?1:0,mine=e[1]===my;snd('goal');hap(mine?[40,40,80]:[120]);st.msg='TOR!';st.msgT=1.1;st.msgCol=e[1]===0?'#ff8a00':'#40ccff';st.fx.push({x:e[2],y:e[3],t:.6,T:.6,col:'rgba(255,255,255,.5)'})}}}

 /* ---------- Schleife ---------- */
 function loop(ts){const s=st;if(!s)return;const now=ts/1000,dt=Math.min(.05,now-(s.last||now));s.last=now;s.dtR=dt;
  if(!s.guest){if(s.phase==='count'){s.tl-=dt;if(s.tl<=DUR){s.phase='play';snd('whistle')}}else if(s.phase==='play'){s.tl-=dt;const n=4,sdt=dt/n;for(let i=0;i<n;i++){physics(sdt);for(const k of s.pucks)if(k.wait>0){k.wait-=sdt;k.vx=0;k.vy=0}}
    if(s.tl<=0){s.phase='end';snd('fanfare');s.ev.push(['end'])}}
   events(s.ev.splice(0));s.sendT-=dt;if(s.sendT<=0){s.sendT=1/30;Link.send({t:'nah_s',ph:s.phase,tl:+s.tl.toFixed(2),sc:s.score,k:s.pucks.map(k=>[+k.x.toFixed(4),+k.y.toFixed(4),+k.vx.toFixed(3),+k.vy.toFixed(3)]),p:s.pads.map(p=>[+p.x.toFixed(4),+p.y.toFixed(4)]),e:s.evOut.splice(0)})}}
  else{/* Handy 2: Puck weiterrechnen bis zum nächsten Paket, Eingaben senden */
   for(const k of s.pucks){k.x+=k.vx*dt;k.y+=k.vy*dt;k.rx=k.rx==null?k.x:k.rx+(k.x-k.rx)*Math.min(1,dt*18);k.ry=k.ry==null?k.y:k.ry+(k.y-k.ry)*Math.min(1,dt*18)}
   for(const p of s.pads){if(p.team===1&&p.tx!=null){p.rx=p.tx;p.ry=p.ty}else{p.rx=p.rx==null?p.x:p.rx+(p.x-p.rx)*Math.min(1,dt*20);p.ry=p.ry==null?p.y:p.ry+(p.y-p.ry)*Math.min(1,dt*20)}}
   if(s.phase==='count'||s.phase==='play')s.tl-=dt;s.sendT-=dt;if(s.sendT<=0){s.sendT=1/30;Link.send({t:'nah_i',p:myLanes().map(p=>p.tx==null?null:[+p.tx.toFixed(4),+p.ty.toFixed(4)])})}}
  render();s.raf=requestAnimationFrame(loop)}
 function resize(){const s=st;if(!s)return;s.dpr=Math.min(2,window.devicePixelRatio||1);s.cv.width=innerWidth*s.dpr;s.cv.height=innerHeight*s.dpr}

 /* ---------- Start / Netz ---------- */
 function setup(guest,hs,gs){stop(true);const ui=buildUI();st={...ui,c:ui.cv.getContext('2d'),guest,pads:makePaddles(hs,gs),pucks:[],score:[0,0],phase:'count',tl:DUR+COUNT,ev:[],evOut:[],fx:[],msgT:0,sendT:0,waiting:guest};
  const np=hs.length+gs.length>4?2:1;for(let i=0;i<np;i++){const k=newPuck(i);k.x=np>1?(i?.7:.3):.5;k.y=i?H+.45:H-.45;st.pucks.push(k)}
  const ev=st.ev;st.ev=new Proxy(ev,{get:(a,k)=>k==='push'?(...x)=>{st.evOut.push(...x);return a.push(...x)}:a[k]});
  resize();addEventListener('resize',resize);['touchstart','touchmove','touchend','touchcancel','mousedown','mousemove','mouseup'].forEach(n=>ui.cv.addEventListener(n,onTouch,{passive:false}));
  ui.x.onclick=()=>{if(!st.guest)Link.send({t:'nah_x'});stop()};st.raf=requestAnimationFrame(loop);snd('whistle')}
 function stop(silent){if(!st)return;cancelAnimationFrame(st.raf);removeEventListener('resize',resize);st.ov.remove();st=null;if(!silent&&NetAH.onExit)NetAH.onExit()}
 function onNet(m){if(m.t==='nah_go'){setup(true,m.hs,m.gs);return}if(!st)return;
  if(m.t==='nah_s'&&st.guest){st.waiting=false;st.phase=m.ph;st.tl=m.tl;st.score=m.sc;m.k.forEach((a,i)=>{const k=st.pucks[i]||(st.pucks[i]={});k.x=a[0];k.y=a[1];k.vx=a[2];k.vy=a[3]});m.p.forEach((a,i)=>{const p=st.pads[i];if(p){p.x=a[0];p.y=a[1]}});events(m.e||[])}
  else if(m.t==='nah_i'&&!st.guest){const g=st.pads.filter(p=>p.team===1);(m.p||[]).forEach((a,i)=>{const p=g[i];if(!p)return;if(a){p.tx=a[0];p.ty=a[1];p.idle=0}else if(p.idle<.6){p.tx=null;p.ty=null}})}
  else if(m.t==='nah_x'){stop()}}
 function hostStart(hs,gs){Link.send({t:'nah_go',hs,gs});setup(false,hs,gs)}
 return{hostStart,onNet,stop,onExit:null,active:()=>!!st,_st:()=>st}})();
