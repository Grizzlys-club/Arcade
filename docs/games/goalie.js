(()=>{
/* Torwart-Panik – Live-Duell
   Jeder hat ein Tor an seiner Handy-Kante. Finger ziehen = Torwart bewegen, nach vorne wischen = schiessen.
   Tor = 2 Punkte, Parade = 1 Punkt. Aus der Mitte schiesst zusätzlich die Ballmaschine. */
const {Node,Sprite,A,Gfx,Theme,rgba,white,label}=SK;
const alpha=(c,a)=>c.replace(/[\d.]+\)$/,a+')');
const BALLR=9,MAXBALLS=9;
class GoalieGame extends MiniScene{
 static get layout(){return 'arena'}
 static get stripThickness(){return 66}
 setupGame(){this.duration=60;const a=this.arena;const rk=this.rink={x:a.x+6,y:a.y+6,w:a.w-12,h:a.h-12};rk.cx=rk.x+rk.w/2;rk.cy=rk.y+rk.h/2;rk.r=rk.x+rk.w;rk.t=rk.y+rk.h;
  this.goalW=Math.min(rk.w,rk.h)*(this.n>=3?.56:.5);this.balls=[];this.machineT=2.2;this.kp=[];this.bounceT=0;
  const iw=Math.floor(rk.w),ih=Math.floor(rk.h);
  const floor=new Sprite(Gfx.texture('gp_floor_'+iw+'x'+ih,iw,ih,1.5,c=>{const g=c.createLinearGradient(0,0,0,ih);g.addColorStop(0,'#0f2a2a');g.addColorStop(.5,'#123838');g.addColorStop(1,'#0c2222');c.fillStyle=g;c.fillRect(0,0,iw,ih);
   c.strokeStyle='rgba(255,255,255,.05)';c.lineWidth=1;c.beginPath();for(let x=0;x<iw;x+=24){c.moveTo(x,0);c.lineTo(x,ih)}c.stroke();
   c.strokeStyle='rgba(255,255,255,.14)';c.lineWidth=2;c.beginPath();c.moveTo(0,ih/2);c.lineTo(iw,ih/2);c.stroke();c.beginPath();c.arc(iw/2,ih/2,46,0,7);c.stroke()}),rk.w,rk.h);
  floor.x=rk.cx;floor.y=rk.cy;floor.z=-30;this.world.add(floor);
  const d=Math.min(rk.w,rk.h)*.42,logo=new Sprite(Gfx.logo,d,d);logo.x=rk.cx;logo.y=rk.cy;logo.alpha=.12;logo.z=-29;this.world.add(logo);
  const board=new Sprite(Gfx.pill(rk.w,rk.h,'rgba(0,0,0,0)','rgba(255,255,255,.55)',12,false),rk.w,rk.h);board.x=rk.cx;board.y=rk.cy;board.z=-10;this.world.add(board);
  /* Ballmaschine in der Mitte */
  const mc=new Node();mc.x=rk.cx;mc.y=rk.cy;mc.z=12;this.world.add(mc);this.machine=mc;
  const mg=new Sprite(Gfx.glow(),90,90);mg.color=Theme.orange;mg.cbf=1;mg.blend='add';mg.alpha=.35;mc.add(mg);this.machineGlow=mg;
  mc.add(new Sprite(Gfx.circle(17,'rgba(20,20,24,.95)',Theme.orange),34,34));const ml=new Sprite(Gfx.logo,24,24);ml.z=1;mc.add(ml);
  for(const s of this.seats){const u=s.dirToScene({dx:1,dy:0}),nrm=s.dirToScene({dx:0,dy:1}),gc=this.goalCenter(s);
   const k={u,n:nrm,gc,a:0,target:0,half:21,touch:null,samples:[],cool:0,cpuShot:1.5+Math.random()*1.5,cpuErr:0,cpuErrT:0,saves:0,goals:0};
   const horiz=s.edge==='bottom'||s.edge==='top';
   /* Torraum */
   const cr=Math.floor(this.goalW*.62),crease=new Sprite(Gfx.texture('gp_crease'+cr+s.color,cr*2+6,cr+6,2,c=>{c.beginPath();c.arc(cr+3,cr+3,cr,Math.PI,2*Math.PI);c.closePath();c.fillStyle=alpha(s.color,.08);c.fill();c.strokeStyle=alpha(s.color,.45);c.lineWidth=2;c.stroke()}),cr*2+6,cr+6);
   crease.ay=0;crease.x=gc.x;crease.y=gc.y;crease.rot=s.rotation;crease.z=-20;this.world.add(crease);
   /* Tor */
   const gh=Math.max(22,this.goalW*.18),goal=new Sprite(Gfx.goal(this.goalW,gh),this.goalW+16,gh+12);goal.x=gc.x-nrm.dx*(gh/2-4);goal.y=gc.y-nrm.dy*(gh/2-4);goal.rot=Math.atan2(nrm.dy,nrm.dx)+Math.PI/2;goal.z=-8;this.world.add(goal);k.goal=goal;
   /* Torwart */
   const bear=new BearNode(s.skin,40,false);bear.rot=s.rotation;bear.z=20;this.world.add(bear);k.bear=bear;
   const gl=new Sprite(Gfx.glow(),k.half*3.4,46);gl.color=s.color;gl.cbf=1;gl.blend='add';gl.alpha=.4;gl.y=18;gl.z=-1;bear.add(gl);
   this.placeKeeper(k);
   if(!s.isCPU){const h=label('ZIEHEN = HALTEN · NACH VORNE WISCHEN = SCHIESSEN',s.w>300?11:9,white(1,.7));h.y=-6;h.z=410;s.node.add(h);h.run(A.sequence([A.wait(7),A.fadeOut(.5),A.remove()]))}
   this.kp.push(k)}}
 goalCenter(s){const r=this.rink;return s.edge==='bottom'?{x:r.cx,y:r.y}:s.edge==='top'?{x:r.cx,y:r.t}:s.edge==='left'?{x:r.x,y:r.cy}:{x:r.r,y:r.cy}}
 placeKeeper(k){const p=this.ptOf(k,k.a,6);k.bear.x=p.x;k.bear.y=p.y}
 ptOf(k,a,d){return{x:k.gc.x+k.u.dx*a+k.n.dx*d,y:k.gc.y+k.u.dy*a+k.n.dy*d}}
 alongOf(k,p){return(p.x-k.gc.x)*k.u.dx+(p.y-k.gc.y)*k.u.dy}
 depthOf(k,p){return(p.x-k.gc.x)*k.n.dx+(p.y-k.gc.y)*k.n.dy}
 limit(k){return this.goalW/2-k.half*.6}
 /* --- Eingabe --- */
 began(seat,at,id){const k=this.kp[seat.index];k.touch=id;const p=seat.toScene(at);k.target=this.alongOf(k,p);k.samples=[{t:this.elapsed,p}]}
 moved(seat,at,id){const k=this.kp[seat.index];if(k.touch!==id)return;const p=seat.toScene(at);k.samples.push({t:this.elapsed,p});while(k.samples.length>2&&this.elapsed-k.samples[0].t>.14)k.samples.shift();
  const fl=this.flick(k);if(fl){this.shoot(seat,k,fl.dir,fl.speed);k.samples=[{t:this.elapsed,p}];return}k.target=this.alongOf(k,p)}
 ended(seat,at,id){const k=this.kp[seat.index];if(k.touch!==id)return;k.touch=null;const p=seat.toScene(at);k.samples.push({t:this.elapsed,p});const fl=this.flick(k,true);if(fl)this.shoot(seat,k,fl.dir,fl.speed);k.samples=[]}
 flick(k,release){if(k.samples.length<2)return null;const a=k.samples[0],b=k.samples[k.samples.length-1],dt=Math.max(.016,b.t-a.t),dx=b.p.x-a.p.x,dy=b.p.y-a.p.y,len=Math.hypot(dx,dy),vn=(dx*k.n.dx+dy*k.n.dy)/dt,dn=dx*k.n.dx+dy*k.n.dy;
  if(dn<(release?22:42)||vn<(release?260:420))return null;let dir={x:dx/len,y:dy/len};const fwd=dir.x*k.n.dx+dir.y*k.n.dy;if(fwd<.45){const m=.45-fwd;dir={x:dir.x+k.n.dx*m*1.4,y:dir.y+k.n.dy*m*1.4};const l=Math.hypot(dir.x,dir.y);dir.x/=l;dir.y/=l}
  return{dir,speed:Math.max(430,Math.min(800,len/dt*.6))}}
 shoot(s,k,dir,speed){if(this.phase!=='playing'||!s.alive||k.cool>0)return;if(this.balls.filter(b=>b.owner===s.index).length>=2)return;k.cool=.55;
  const o=this.ptOf(k,k.a,34);this.spawnBall(o,{x:dir.x*speed,y:dir.y*speed},s.index,s.color);Sfx.play('kick');if(!s.isCPU)Haptic.tap('medium');k.bear.squash();s.burst(s.local(o),s.color,6,60)}
 spawnBall(p,v,owner,color){if(this.balls.length>=MAXBALLS)return;const node=new Sprite(Gfx.ball(14),BALLR*2,BALLR*2);node.x=p.x;node.y=p.y;node.z=15;this.world.add(node);
  const glow=new Sprite(Gfx.glow(),BALLR*5,BALLR*5);glow.color=color;glow.cbf=1;glow.blend='add';glow.alpha=.55;glow.x=p.x;glow.y=p.y;glow.z=14;this.world.add(glow);
  node.setScale(.3);node.run(A.scaleTo(1,.12));this.balls.push({pos:{x:p.x,y:p.y},vel:v,owner,color,node,glow,age:0,trailT:0,done:false})}
 /* --- Ablauf --- */
 gameUpdate(dt){this.bounceT-=dt;
  for(const s of this.seats){const k=this.kp[s.index];if(k.cool>0)k.cool-=dt;if(s.isCPU)this.cpu(s,k,dt);const lim=this.limit(k),t=Math.max(-lim,Math.min(lim,k.target)),mx=(s.isCPU?260+520*s.skill:1900)*dt,d=t-k.a;k.a+=Math.max(-mx,Math.min(mx,d));
   if(Math.abs(d)>2)k.bear.setFacing((d>0)===(s.edge==='bottom'||s.edge==='left'));this.placeKeeper(k)}
  /* Ballmaschine */
  this.machineT-=dt;if(this.machineT<=0){this.machineT=Math.max(1.3,2.6-this.elapsed*.022)*(.8+Math.random()*.4);this.fireMachine()}
  const steps=3,sdt=dt/steps;for(let i=0;i<steps;i++)for(const b of this.balls)if(!b.done)this.stepBall(b,sdt);
  for(const b of this.balls){if(b.done)continue;b.age+=dt;b.node.x=b.pos.x;b.node.y=b.pos.y;b.glow.x=b.pos.x;b.glow.y=b.pos.y;b.node.rot+=dt*9;
   b.trailT-=dt;if(b.trailT<=0){b.trailT=.03;const q=new Sprite(Gfx.dot(),BALLR*1.3,BALLR*1.3);q.color=b.color;q.cbf=1;q.blend='add';q.alpha=.45;q.x=b.pos.x;q.y=b.pos.y;q.z=13;this.world.add(q);q.run(A.sequence([A.group([A.fadeOut(.25),A.scaleTo(.2,.25)]),A.remove()]))}
   if(b.age>6.5)this.killBall(b,true)}
  this.balls=this.balls.filter(b=>!b.done)}
 fireMachine(){const tg=this.seats.filter(s=>s.alive);if(!tg.length)return;const s=tg[Math.floor(Math.random()*tg.length)],k=this.kp[s.index],r=this.rink;
  const aim=this.ptOf(k,(Math.random()*2-1)*this.goalW*.42,0),dx=aim.x-r.cx,dy=aim.y-r.cy,l=Math.hypot(dx,dy),sp=330+Math.min(260,this.elapsed*4);
  this.spawnBall({x:r.cx,y:r.cy},{x:dx/l*sp,y:dy/l*sp},-1,'rgba(255,138,0,1)');this.machine.removeAction('pop');this.machine.run(A.sequence([A.scaleTo(1.3,.06),A.scaleTo(1,.15)]),'pop');this.machineGlow.alpha=.8;this.machineGlow.run(A.fadeTo(.35,.4));Sfx.play('tap')}
 stepBall(b,dt){const r=this.rink;b.pos.x+=b.vel.x*dt;b.pos.y+=b.vel.y*dt;
  for(const s of this.seats){const k=this.kp[s.index],dep=this.depthOf(k,b.pos),al=this.alongOf(k,b.pos),vn=b.vel.x*k.n.dx+b.vel.y*k.n.dy;
   if(vn<0&&dep<36&&dep>-2&&Math.abs(al)<this.goalW/2+BALLR&&Math.abs(al-k.a)<k.half+BALLR){this.save(s,k,b,al-k.a);return}
   if(dep<0&&Math.abs(al)<this.goalW/2-BALLR*.3){this.goal(s,k,b);return}}
  let hit=false;if(b.pos.x<r.x+BALLR){b.pos.x=r.x+BALLR;b.vel.x=Math.abs(b.vel.x)*.92;hit=true}if(b.pos.x>r.r-BALLR){b.pos.x=r.r-BALLR;b.vel.x=-Math.abs(b.vel.x)*.92;hit=true}
  if(b.pos.y<r.y+BALLR){b.pos.y=r.y+BALLR;b.vel.y=Math.abs(b.vel.y)*.92;hit=true}if(b.pos.y>r.t-BALLR){b.pos.y=r.t-BALLR;b.vel.y=-Math.abs(b.vel.y)*.92;hit=true}
  if(hit&&this.bounceT<=0){this.bounceT=.05;Sfx.play('bounce')}}
 save(s,k,b,off){const vn=b.vel.x*k.n.dx+b.vel.y*k.n.dy,sp=Math.max(380,Math.hypot(b.vel.x,b.vel.y)*1.05);
  let dir={x:b.vel.x-2*vn*k.n.dx+k.u.dx*off*9,y:b.vel.y-2*vn*k.n.dy+k.u.dy*off*9};const l=Math.hypot(dir.x,dir.y);b.vel={x:dir.x/l*sp,y:dir.y/l*sp};
  const p=this.ptOf(k,this.alongOf(k,b.pos),40);b.pos={x:p.x,y:p.y};
  if(b.owner!==s.index){k.saves++;this.addScore(s,1);this.addStat('balls',1,s);s.floatText('PARADE +1',s.local(b.pos),'#7fffd0',16)}
  b.owner=s.index;b.color=s.color;b.glow.color=s.color;k.bear.squash();this.burstAt(b.pos,s.color,10);Sfx.play('save');if(!s.isCPU)Haptic.tap('heavy')}
 goal(s,k,b){const sc=b.owner>=0?this.seats[b.owner]:null;this.killBall(b,false);k.goal.run(A.sequence([A.moveBy(k.n.dx*-4,k.n.dy*-4,.05),A.moveBy(k.n.dx*4,k.n.dy*4,.1)]));s.shake(6);s.flash('#ff3b3b',.18);this.burstAt(b.pos,'#ffffff',16);
  if(sc&&sc!==s){this.addScore(sc,2);this.kp[sc.index].goals++;this.addStat('goals',1,sc);sc.banner('TOR +2',sc.color,34,.6);sc.flash(sc.color,.12);Sfx.play('goal');if(!sc.isCPU)Haptic.good()}
  else{s.floatText(sc===s?'EIGENTOR':'GEGENTOR',{x:0,y:0},white(1,.85),16);Sfx.play('miss')}if(!s.isCPU)Haptic.bad()}
 killBall(b,fade){b.done=true;if(fade){b.node.run(A.sequence([A.fadeOut(.2),A.remove()]));b.glow.run(A.sequence([A.fadeOut(.2),A.remove()]))}else{b.node.removeFromParent();b.glow.removeFromParent()}}
 burstAt(p,color,n){for(let i=0;i<n;i++){const d=new Sprite(Gfx.dot(),6,6);d.color=color;d.cbf=1;d.blend='add';d.x=p.x;d.y=p.y;d.z=40;this.world.add(d);const a=Math.random()*6.28,r=30+Math.random()*60;d.run(A.sequence([A.group([A.moveBy(Math.cos(a)*r,Math.sin(a)*r,.35),A.fadeOut(.35)]),A.remove()]))}}
 /* --- Computer --- */
 cpu(s,k,dt){k.cpuErrT-=dt;if(k.cpuErrT<=0){k.cpuErrT=.6;k.cpuErr=(Math.random()*2-1)*(1-s.skill)*k.half*1.6}
  let best=null,bt=1e9;for(const b of this.balls){if(b.owner===s.index)continue;const vn=b.vel.x*k.n.dx+b.vel.y*k.n.dy;if(vn>=-1)continue;const t=(this.depthOf(k,b.pos)-30)/-vn;if(t<0||t>2.2)continue;if(t<bt){bt=t;best=b}}
  if(best){let a=this.alongOf(k,best.pos)+(best.vel.x*k.u.dx+best.vel.y*k.u.dy)*bt;k.target=a+k.cpuErr}else k.target*=.97;
  k.cpuShot-=dt;if(k.cpuShot<=0){k.cpuShot=1.4+Math.random()*1.8+(1-s.skill)*1.2;const opp=this.seats.filter(o=>o!==s);if(!opp.length)return;const o=opp[Math.floor(Math.random()*opp.length)],ko=this.kp[o.index];
   const side=ko.a>0?-1:1,tp=this.ptOf(ko,side*this.goalW*(.2+.22*Math.random())+(Math.random()*2-1)*this.goalW*.25*(1-s.skill),0),from=this.ptOf(k,k.a,34);let dir={x:tp.x-from.x,y:tp.y-from.y};const l=Math.hypot(dir.x,dir.y);dir.x/=l;dir.y/=l;
   if(dir.x*k.n.dx+dir.y*k.n.dy>.4)this.shoot(s,k,dir,480+260*s.skill)}}
}
Arcade.register('goalie',GoalieGame);
})();
