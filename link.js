/* Связь двух игроков через открытые MQTT-серверы. Тот же набор вызовов, что у комнаты: onPeers, onConnection, peers, presence.
   Подключаемся сразу ко всем серверам: если один недоступен, игра идёт через другой. */
{
const URLS=window.__brokers||['wss://broker.emqx.io:8084/mqtt','wss://broker.hivemq.com:8884/mqtt'];
const rnd=n=>Array.from(crypto.getRandomValues(new Uint8Array(n)),b=>'abcdefghjkmnpqrstuvwxyz23456789'[b%31]).join('');
const fromUrl=()=>(location.hash.match(/^#([a-z0-9]{10,20})$/)||[])[1];
let lib=null;
const load=()=>lib??=new Promise((ok,no)=>{const s=document.createElement('script');s.src='mqtt.min.js';s.onload=()=>ok(window.mqtt);s.onerror=()=>{lib=null;no(Error('lib'))};document.head.append(s)});
window.gameLink={
  invited:()=>!!fromUrl(),
  code(){let c=fromUrl();if(!c){c=rnd(12);history.replaceState(null,'','#'+c)}return c},
  url(){return location.origin+location.pathname+'#'+this.code()},
  async open(){
    const mqtt=await load(),inst=rnd(8),born=Date.now(),base='chya-bashnya-vyshe/r2/'+this.code()+'/',P=new Map(),cs=[],hp=new Set(),hc=new Set();
    let me=Core.tab.get('igr-id');if(!/^[a-z0-9]{10}$/.test(me||'')){me=rnd(10);Core.tab.set('igr-id',me)}
    let mine={},seq=0,up=false,closed=false,timer=0,lastSent=0;
    const self=()=>({peer:me,sameTab:true,isMe:true,kind:'viewer',presence:mine});
    const peers=()=>[self(),...[...P].map(([peer,p])=>({peer,sameTab:false,isMe:false,kind:'viewer',presence:p.presence}))];
    const fire=()=>{if(!closed)hp.forEach(h=>h({peers:peers()}))};
    const put=()=>{timer=0;lastSent=Date.now();const m=JSON.stringify({q:seq=Math.max(seq+1,Date.now()),i:inst,b:born,p:mine});cs.forEach(c=>c.connected&&c.publish(base+me,m,{qos:0}))};
    const send=()=>{if(!timer)timer=setTimeout(put,Math.max(0,60-(Date.now()-lastSent)))};
    const state=()=>{const n=cs.some(c=>c.connected);if(n!==up){up=n;hc.forEach(h=>h(up))}};
    for(const u of URLS){
      const c=mqtt.connect(u,{clientId:'bashnya_'+rnd(12),reconnectPeriod:2500,connectTimeout:8000,keepalive:20,will:{topic:base+me+'/bye',payload:'1',qos:0}});cs.push(c);
      c.on('connect',()=>c.subscribe([base+'+',base+'+/bye'],{qos:0},()=>{state();send()}));
      c.on('close',state);c.on('error',()=>{});
      c.on('message',(t,b)=>{
        const [id,bye]=t.slice(base.length).split('/');if(!/^[a-z0-9]{10}$/.test(id))return;
        if(id===me){ // та же вкладка скопирована: более поздняя берёт себе новый номер
          if(bye)return;try{const m=JSON.parse(b);if(m.i!==inst&&(m.b<born||m.b===born&&m.i<inst)){me=rnd(10);Core.tab.set('igr-id',me);send();fire()}}catch{}return}
        const old=P.get(id);
        if(bye){ // один сервер мог отвалиться у друга, а другой ещё работает: ждём тишины
          if(b.toString()==='now'){if(old){P.delete(id);fire()}}else if(old)old.at=Math.min(old.at,Date.now()-5000);return}
        if(b.length>16000)return;let m;try{m=JSON.parse(b)}catch{return}
        if(!m||!Number.isInteger(m.q)||typeof m.p!=='object'||!m.p)return;
        if(old){if(m.q<=old.q)return;old.q=m.q;old.at=Date.now();const j=JSON.stringify(m.p);if(j===old.j)return;old.j=j;old.presence=m.p}
        else{if(P.size>=16)return;P.set(id,{q:m.q,at:Date.now(),j:JSON.stringify(m.p),presence:m.p});send()}
        fire();
      });
    }
    // раз в 2 секунды напоминаем о себе; молчащего больше 9 секунд считаем вышедшим
    const beat=setInterval(()=>{send();let gone=false;for(const [id,p] of P)if(Date.now()-p.at>9000){P.delete(id);gone=true}if(gone)fire()},2000);
    const wake=()=>{if(!document.hidden)cs.forEach(c=>c.connected||c.reconnect())};document.addEventListener('visibilitychange',wake);
    const bye=()=>cs.forEach(c=>c.connected&&c.publish(base+me+'/bye','now'));addEventListener('pagehide',bye);
    return{
      peers,
      async presence(p){const n={...mine,...p};for(const k in n)if(n[k]===null)delete n[k];mine=n;send();fire()},
      onPeers(h){hp.add(h);setTimeout(()=>hp.has(h)&&h({peers:peers()}));return()=>hp.delete(h)},
      onConnection(h){hc.add(h);setTimeout(()=>hc.has(h)&&h(up));return()=>hc.delete(h)},
      get id(){return me},
      close(){closed=true;bye();clearInterval(beat);clearTimeout(timer);document.removeEventListener('visibilitychange',wake);removeEventListener('pagehide',bye);cs.forEach(c=>c.end())}
    };
  }
};
}
