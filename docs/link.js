/* Grizzlys Arcade – 2 Handys verbinden (bis 8 Spieler)
   Handy 1 erstellt einen Raum mit 4-stelligem Code, Handy 2 tritt bei.
   Verbindung direkt von Handy zu Handy (WebRTC über PeerJS).
   Testmodus ohne Internet: ?linktest=1 (zwei Tabs im selben Browser, BroadcastChannel). */
window.Link=(()=>{
 const PEERJS='https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js',PREFIX='grizzlys-arcade-';
 const L={role:null,state:'off',code:'',err:'',remote:null,live:null,round:0,remoteRes:{},
  mySeats:()=>[],onChange:()=>{},onStart:()=>{}};
 let peer=null,conn=null,bc=null;const test=/[?&]linktest=1/.test(location.search);
 const set=(state,err)=>{L.state=state;L.err=err||'';try{L.onChange()}catch(e){console.error(e)}};
 const newCode=()=>String(1000+Math.floor(Math.random()*9000));
 function loadPeer(){return new Promise((res,rej)=>{if(window.Peer)return res();const s=document.createElement('script');s.src=PEERJS;s.onload=()=>res();s.onerror=()=>rej(new Error('load'));document.head.appendChild(s)})}
 function send(o){try{if(bc)bc.postMessage({from:L.role,code:L.code,d:o});else if(conn&&conn.open)conn.send(o)}catch(e){}}
 function hello(ack){send({t:'hello',ack:!!ack,seats:L.mySeats()})}
 function handle(m){if(!m||!m.t)return;
  if(m.t.slice(0,4)==='nah_'){try{L.onNet&&L.onNet(m)}catch(e){console.error(e)}return}
  if(m.t==='hello'){L.remote={seats:m.seats||[]};if(L.state!=='linked'){set('linked');}else L.onChange();if(!m.ack)hello(true);return}
  if(m.t==='seats'){if(L.remote){L.remote.seats=m.seats||[];L.onChange()}return}
  if(m.t==='start'){L.round=m.round;L.live=null;try{L.onStart(m)}catch(e){console.error(e)}return}
  if(m.t==='live'){L.live=m;return}
  if(m.t==='result'){L.remoteRes[m.round]=m;L.onChange();return}
  if(m.t==='bye'){cleanup();set('off','Das andere Handy hat die Verbindung getrennt.')}}
 function cleanup(){try{conn&&conn.close()}catch(e){}try{peer&&peer.destroy()}catch(e){}try{bc&&bc.close()}catch(e){}conn=null;peer=null;bc=null;L.remote=null;L.live=null}
 function attach(c){conn=c;c.on('open',()=>hello(false));c.on('data',handle);c.on('close',()=>{if(L.state==='linked'){cleanup();set('off','Verbindung verloren.')}});c.on('error',()=>{})}
 function useBC(){bc=new BroadcastChannel('ga-link-'+L.code);bc.onmessage=e=>{const m=e.data;if(m&&m.from!==L.role&&m.code===L.code)handle(m.d)}}
 L.host=async()=>{cleanup();L.role='host';L.code=newCode();L.remoteRes={};L.round=0;set('connecting');
  if(test){useBC();set('waiting');return}
  try{await loadPeer()}catch(e){set('off','Keine Internetverbindung: Die Verbindungs-Software konnte nicht geladen werden.');return}
  const start=tries=>{peer=new Peer(PREFIX+L.code);peer.on('open',()=>set('waiting'));
   peer.on('connection',c=>{if(conn&&conn.open){c.close();return}attach(c)});
   peer.on('error',e=>{if(e.type==='unavailable-id'&&tries<4){try{peer.destroy()}catch(_){}L.code=newCode();start(tries+1)}else if(L.state!=='linked')set('off','Raum konnte nicht erstellt werden ('+(e.type||'Fehler')+').')});
   peer.on('disconnected',()=>{try{peer.reconnect()}catch(_){}})};
  start(0)};
 L.join=async code=>{code=String(code||'').replace(/\D/g,'');if(code.length!==4){set('off','Bitte den 4-stelligen Code vom anderen Handy eingeben.');return}
  cleanup();L.role='guest';L.code=code;L.remoteRes={};L.round=0;set('connecting');
  if(test){useBC();hello(false);setTimeout(()=>{if(L.state==='connecting')set('off','Raum '+code+' nicht gefunden.')},2500);return}
  try{await loadPeer()}catch(e){set('off','Keine Internetverbindung: Die Verbindungs-Software konnte nicht geladen werden.');return}
  peer=new Peer();peer.on('open',()=>{attach(peer.connect(PREFIX+code,{reliable:true}))});
  peer.on('error',e=>{set('off',e.type==='peer-unavailable'?'Raum '+code+' nicht gefunden. Stimmt der Code?':'Verbindung fehlgeschlagen ('+(e.type||'Fehler')+').')});
  setTimeout(()=>{if(L.state==='connecting'){cleanup();set('off','Keine Antwort von Raum '+code+'. Sind beide Handys online?')}},15000)};
 L.leave=()=>{send({t:'bye'});cleanup();L.role=null;set('off')};
 L.linked=()=>L.state==='linked';
 L.isHost=()=>L.state==='linked'&&L.role==='host';
 L.startRound=(id,diff)=>{L.round++;L.live=null;send({t:'start',id,diff,round:L.round});return L.round};
 L.sendLive=(round,seats,scores)=>send({t:'live',round,seats,scores});
 L.sendResult=(round,id,seats,scores,display)=>send({t:'result',round,id,seats,scores,display});
 L.sendSeats=()=>send({t:'seats',seats:L.mySeats()});
 L.send=send;
 L.phone=()=>L.role==='host'?1:2;
 window.addEventListener('pagehide',()=>{if(L.state==='linked')send({t:'bye'})});
 return L})();
