/* Мини-игра «Башня» */
{
const {$,store,plural,tone,face,esc}=Core,cv=$('cv'),g=cv.getContext('2d');
const FH=110,BW=420,MINW=110,GOAL=30,PERF=16,CHARGE=3,calm=matchMedia('(prefers-reduced-motion:reduce)').matches;

/* ---------- Бонусы ---------- */
const ITEMS=[
 {id:'wind',atk:1,name:'Ветер',hit:'Ветер!',txt:'Кран соперника качается почти вдвое быстрее, 3 этажа.',p:'M3 9h11a3 3 0 1 0-3-3M3 13h15a3 3 0 1 1-3 3M3 17h7a2 2 0 1 1-2 2'},
 {id:'fog',atk:1,name:'Туман',hit:'Туман!',txt:'Облако закрывает верх башни соперника, 3 этажа.',p:'M7 15a4 4 0 0 1 .5-8 5 5 0 0 1 9.500 1.500A3.300 3.300 0 0 1 17 15zM5 19h10M18 19h1'},
 {id:'quake',atk:1,name:'Тряска',hit:'Тряска!',txt:'С башни соперника падает верхний этаж.',p:'M2 12h4l2-7 4 14 3-11 2 4h5'},
 {id:'glue',name:'Клей',txt:'Следующий этаж встанет ровно, если хотя бы заденет башню.',p:'M9 3h6v4l2 3v11H7V10l2-3zM7 14h10'},
 {id:'wide',name:'Ширина',txt:'Верхний этаж вашей башни сразу становится шире.',p:'M3 12h18M7 7l-5 5 5 5M17 7l5 5-5 5'},
 {id:'slow',name:'Тормоз',txt:'Ваш кран качается вдвое медленнее, 3 этажа.',p:'M12 7v5l3 2M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18'},
 {id:'shield',name:'Щит',txt:'Отразит следующую помеху соперника.',p:'M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z'}
];
const icon=i=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+ITEMS[i].p+'"/></svg>';
const HELP=ITEMS.map((t,i)=>'<dt class="'+(t.atk?'atk':'')+'">'+icon(i)+'</dt><dd><b>'+t.name+'.</b> '+t.txt+'</dd>').join('');


/* ---------- Башня одного игрока. S: n бросков, f этажи [x,w], s серия, c заряд, it бонусы, fx эффекты, d последний бросок, w время победы ---------- */
const fresh=()=>({n:0,f:[],s:0,c:0,it:[],fx:{wind:0,fog:0,glue:0,slow:0,shield:0},d:null,w:0});
const mk=()=>({S:fresh(),view:[],fall:null,next:null,bits:[],roof:null,swing:0,shake:0,cam:{y:-170,k:.3,pad:0,alt:0},bot:{}});
let B=[mk(),mk()];
let mode=null,ctx=null,raf=0,mini=1,out=[],aid=0,cd=0,T=0,W=0,H=0,D=1,clock=0,vps=[null,null];
const top_=b=>b.S.f.length?b.S.f[b.S.f.length-1]:[500,BW];
const winner=()=>{let r=-1;B.forEach((b,i)=>{const w=b.S.w;if(w&&(r<0||w<B[r].S.w||w===B[r].S.w&&b.ord<B[r].ord))r=i});return r};
// помеха летит в того из соперников, кто сейчас выше всех
const rival=(i=0)=>{let r=-1;B.forEach((b,j)=>{if(j!==i&&!(mode==='net'&&!ctx.present(b.id))&&(r<0||b.S.f.length>B[r].S.f.length))r=j});return r};
function play(S,x){
  const [px,pw]=S.f.length?S.f[S.f.length-1]:[500,BW],dx=x-px,o=pw-Math.abs(dx),fx={...S.fx};
  const r={...S,n:S.n+1,f:S.f.slice(),it:S.it.slice(),fx};let k;
  if(Math.abs(dx)<=PERF||fx.glue&&o>0){k=2;r.s++;r.f.push([px,Math.min(BW,pw+(r.s>1?26:0))]);if(Math.abs(dx)>PERF)fx.glue=0;r.c+=2}
  else if(o<26){k=0;r.s=0;r.f.pop()}
  else{k=1;r.s=0;r.f.push([Math.round(px+dx/2),Math.round(Math.max(MINW,o))]);r.c++}
  for(const e of['wind','fog','slow'])if(fx[e])fx[e]--;
  r.d=[x,pw,k];return r;
}
function charge(i){ // выдаём бонус, когда заряд полон
  const S=B[i].S;if(S.c<CHARGE)return;
  if(S.it.length>=2){S.c=CHARGE;return}
  S.c-=CHARGE;const behind=Math.max(...B.map(b=>b.S.f.length))-S.f.length>3;let k;
  do k=behind&&Math.random()<.5?Math.floor(Math.random()*3):Math.floor(Math.random()*ITEMS.length);while(S.it.includes(k));
  S.it.push(k);if(i===0||mode==='local')tone(880,.12,'sine',.1,.1);
}
function useItem(i,slot){
  const b=B[i],S=b.S,k=S.it[slot];if(k===undefined||cd>0||winner()>=0||!mode)return;
  const t=ITEMS[k];const to=t.atk?rival(i):-1;if(t.atk&&to<0)return note('Соперников сейчас нет');
  S.it.splice(slot,1);
  if(t.atk){if(mode==='net')out=[...out,[++aid,k,B[to].id]].slice(-6);else hit(to,k);pop(i,B.length>2?t.name+': '+B[to].name:'Лови: '+t.name.toLowerCase())}
  else if(t.id==='wide'){if(S.f.length){const f=S.f[S.f.length-1]=S.f[S.f.length-1].slice();f[1]=Math.min(BW,f[1]+170);if(!b.fall)b.view=S.f.slice()}pop(i,'Шире!')}
  else{S.fx[t.id]=t.id==='slow'?3:1;pop(i,t.name+'!')}
  tone(t.atk?240:620,.16,t.atk?'sawtooth':'triangle',.1);charge(i);if(i===0)send();ui();
}
function hit(i,k,by){
  const b=B[i],S=b.S,t=ITEMS[k];if(S.w)return;
  if(S.fx.shield){S.fx.shield=0;pop(i,'Щит спас!');tone(700,.2,'triangle',.14)}
  else if(t.id==='quake'){if(S.f.length){S.f=S.f.slice();const f=S.f.pop();debris(b,S.f.length,f,1);if(!b.fall)b.view=S.f.slice()}b.shake=.6;pop(i,by?t.name+' от: '+by:t.hit);tone(70,.5,'sawtooth',.16)}
  else{S.fx[t.id]=3;pop(i,by?t.name+' от: '+by:t.hit);tone(180,.4,'sawtooth',.08)}
  if(i===0)send();ui();
}

/* ---------- Бросок этажа ---------- */
const swingX=b=>top_(b)[0]+310*Math.sin((b.ph||0)+(b.S.n%2?Math.PI/2:-Math.PI/2));
const speed=S=>(1.5+Math.min(S.f.length*.03,.9))*(S.fx.wind?1.8:1)*(S.fx.slow?.5:1);
const hangY=(b,v)=>b.cam.y+(v.h-b.cam.pad-v.tp)/b.cam.k-315;
const canDrop=i=>{const b=B[i];return !!mode&&!b.fall&&cd<=0&&b.swing>.2&&winner()<0&&(mode!=='net'||i===0)};
function commit(b,next){
  const from=Math.round(swingX(b)),[tx,tw]=b.view.length?b.view[b.view.length-1]:[500,BW],i=b.view.length,y0=hangY(b,b.vp||{h:H,tp:0}),y1=i*FH;
  b.fall={x0:from,x:next.d[0],y0,y1,t:0,T:.24+Math.max(0,y0-y1)/3200,w:next.d[1],k:next.d[2],tx,tw,i};b.S=next;
}
function debris(b,i,f,s){b.bits.push({x:f[0],y:i*FH,w:f[1],i,vx:s*170,vy:120,r:0,vr:s*1.7})}
function land(b,i){
  const q=b.fall,loud=i===0||mode==='local',v=loud?1:.25,s=Math.sign(q.x-q.tx)||1;b.fall=null;b.swing=0;b.ph=0;
  if(q.k===0){b.bits.push({x:q.x,y:q.y1+20,w:q.w,i:q.i,vx:s*160,vy:-60,r:0,vr:s*1.6});if(b.view.length)debris(b,b.view.length-1,b.view[b.view.length-1],-s);b.shake=.35;tone(150,.4,'sawtooth',.1*v);tone(95,.5,'sawtooth',.1*v,.12);pop(i,'Мимо!')}
  else if(q.k===2){pop(i,b.S.s>1?'Точно! ×'+b.S.s:'Точно!');[0,4,7].forEach((n,j)=>tone(440*2**((n+Math.min(b.S.s,8))/12),.22,'triangle',.16*v,j*.06));
    if(!calm)for(let j=0;j<14;j++)b.bits.push({dot:1,x:q.tx+(j/13-.5)*q.tw,y:q.y1,vx:(j-6.5)*38,vy:200+Math.random()*220,c:j%4})}
  else{const cut=Math.abs(q.x-q.tx);b.bits.push({x:s>0?q.tx+q.tw/2+cut/2:q.tx-q.tw/2-cut/2,y:q.y1,w:cut,i:q.i,vx:s*90,vy:0,r:0,vr:s*2.2});tone(190,.12,'square',.08*v);tone(130,.16,'triangle',.2*v,.03)}
  b.view=b.S.f.slice();if(b.S.w)b.roof={t:-.3};
  if(b.next){const o=b.next;b.next=null;remote(i,o)}
  ui();
}
function drop(i,at){
  if(!canDrop(i))return;const b=B[i],x=Math.round(at??swingX(b)),next=play(b.S,x);
  if(next.f.length>=GOAL)next.w=Math.max(1,Math.round(T*1000));
  tone(330,.08,'sine',i===0||mode==='local'?.12:.03);commit(b,next);charge(i);if(i===0)send();ui();
}
function remote(i,o){ // свежее состояние башни соперника
  const b=B[i];if(b.fall){b.next=o;return}
  if(o.n===b.S.n+1&&o.d)commit(b,o);
  else{const less=o.f.length===b.S.f.length-1&&o.n===b.S.n;if(less){debris(b,o.f.length,b.S.f[o.f.length],1);b.shake=.6}b.S=o;b.view=o.f.slice();if(o.w&&!b.roof)b.roof={t:-.3}}
  ui();
}
function round(){for(const b of B)Object.assign(b,{S:fresh(),view:[],fall:null,next:null,bits:[],roof:null,swing:0,ph:0,shake:0,bot:{}});T=0;cd=3.2;endShown=false;out=[];aid=0;ui()}
let endShown=false;

/* бот */
function bot(dt,x0,x1){
  const b=B[1],o=b.bot;
  if(canDrop(1)){
    if(o.n!==b.S.n){o.n=b.S.n;o.wait=.5+Math.random()*1.3;const q=()=>Math.random()+Math.random()+Math.random()-1.5;o.x=top_(b)[0]+q()*88*(b.S.fx.wind?1.8:1)*(b.S.fx.fog?1.7:1)*(b.S.fx.slow?.5:1)}
    if((o.wait-=dt)<0&&(x0-o.x)*(x1-o.x)<=0)drop(1,o.x);
  }
  if(cd<=0&&b.S.it.length){o.use=(o.use??1+Math.random()*4)-dt;if(o.use<0){o.use=undefined;useItem(1,0)}}
}

/* ---------- Размеры и окна просмотра ---------- */
function size(){D=Math.min(devicePixelRatio||1,2.5);W=innerWidth;H=innerHeight;cv.width=W*D;cv.height=H*D;if(mode)ui()}
const probe=document.createElement('div');probe.style.cssText='position:fixed;visibility:hidden;padding:env(safe-area-inset-top,0px) 0 env(safe-area-inset-bottom,0px)';document.body.append(probe);
function layout(){
  const cs=getComputedStyle(probe),st=parseFloat(cs.paddingTop)||0,sb=parseFloat(cs.paddingBottom)||0,wide=W>H&&W>640;
  const full={x:0,y:0,w:W,h:H,tp:st+72,st:st+10,sb:sb+12};
  const one=v=>B.map((b,i)=>i===0?v[0]:i===mini?v[1]:null);
  if(wide){const h=W/2;return one([{...full,w:h},{...full,x:h,w:h}])}
  if(mode==='local'){const h=H/2;return[{x:0,y:h,w:W,h,tp:6,st:8,sb:sb+8},{x:0,y:0,w:W,h,tp:6,st:8,sb:st+8,rot:1}]}
  const mh=Math.min(180,H*.25),mw=100;return one([full,{x:W-mw-10,y:H-mh-sb-96,w:mw,h:mh,tp:0,st:0,sb:0,mini:1}]);
}

/* ---------- Рисование (мир: ширина 1000, y вверх) ---------- */
const hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
const mix=(a,b,t)=>{a=hex(a);b=hex(b);return'rgb('+a.map((v,i)=>Math.round(v+(b[i]-v)*t))+')'};
const SKY=[[0,'#6fcdf0','#d9f5ee'],[10,'#58b9f2','#fff0c4'],[18,'#7f9cf0','#ffd0b0'],[26,'#7a5fc4','#ff9fa0'],[34,'#3a2470','#c065a8']];
function sky(alt,j){let i=0;while(i<SKY.length-2&&SKY[i+1][0]<alt)i++;const a=SKY[i],b=SKY[i+1];return mix(a[j],b[j],Math.max(0,Math.min(1,(alt-a[0])/(b[0]-a[0]))))}
const R=(c,x,y,w,h)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};
const RR=(c,x,y,w,h,r)=>{g.fillStyle=c;g.beginPath();g.roundRect(x,y,w,h,r);g.fill()};
const C=(c,x,y,r)=>{g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,7);g.fill()};
const PAL=[['#ff5a52','#e0403f'],['#ffc72c','#f0a812'],['#19bfae','#0ea393'],['#ff7db6','#ec5c9b'],['#3f8efc','#2a72dd'],['#ff9130','#ec7415'],['#9670f2','#7a53d9'],['#5fcb58','#45af44']];
const FL=['#ff4f79','#ffd23c','#ffffff','#ff8a3c'];
function flowers(x,y,w,s){const n=Math.max(2,Math.round(w/14));for(let i=0;i<n;i++){const a=x+(i+.5)*w/n,b=y-7-(i*7+s)%3*4;C('#2f9e4f',a-3,y-3,6);C('#2f9e4f',a+4,y-2,5);const c=FL[(i+s)%4];C(c,a-3.500,b,4);C(c,a+3.500,b,4);C(c,a,b-4,4);C(c,a,b+3,4);C(c==='#ffd23c'?'#e8662a':'#ffb400',a,b,2.600)}}
function glass(x,y,w,h,r,lit){RR('#fff',x-w/2-5,y-5,w+10,h+10,r?[w/2+5,w/2+5,3,3]:5);g.save();g.beginPath();g.roundRect(x-w/2,y,w,h,r?[w/2,w/2,0,0]:2);g.clip();
  R(mix('#a9e6fb','#ffe083',lit),x-w/2,y,w,h);g.fillStyle='rgba(255,255,255,.5)';g.beginPath();g.moveTo(x-w*.4,y+h);g.lineTo(x+w*.1,y);g.lineTo(x+w*.34,y);g.lineTo(x-w*.16,y+h);g.fill()}
function win(x,w,v,lit,s){
  const y=-80,h=52;
  if(v===0||v===5){ // балкон с дверью и цветами
    glass(x,y-4,w*.8,72,v===5,lit);R('#fff',x-2,y-4,4,72);g.restore();
    const bw=w+26;RR('#fff',x-bw/2,-44,bw,6,3);for(let i=0;i<=5;i++)R('#fff',x-bw/2+2+i*(bw-8)/5,-42,4,32);RR('#e8dff2',x-bw/2-4,-13,bw+8,9,3);flowers(x-bw/2+3,-44,bw-6,s);return}
  glass(x,y,w,h,v===3,lit);
  if(v===2){g.fillStyle='#ff8fa6';for(const d of[-1,1]){g.beginPath();g.moveTo(x+d*w/2,y);g.lineTo(x+d*2,y);g.quadraticCurveTo(x+d*w*.36,y+h*.45,x+d*w*.3,y+h);g.lineTo(x+d*w/2,y+h);g.fill()}}
  if(v===1){const b=y+h,k='#4a3560';g.fillStyle=k;g.beginPath();g.ellipse(x+4,b-3,11,16,0,0,7);g.fill();C(k,x+4,b-23,9);g.beginPath();g.moveTo(x-5,b-25);g.lineTo(x-3,b-39);g.lineTo(x+4,b-30);g.lineTo(x+11,b-39);g.lineTo(x+13,b-25);g.fill();C('#ffd23c',x,b-24,2);C('#ffd23c',x+8,b-24,2)}
  else if(v!==2){R('#fff',x-2,y,4,h);R('#fff',x-w/2,y+h*.45,w,4)}
  g.restore();
  if(v===4||v===6){RR('#b4572e',x-w/2-8,y+h+1,w+16,13,3);flowers(x-w/2-4,y+h+2,w+8,s)}
  if(v===3){for(let i=0;i<4;i++)R(i%2?'#fff':'#ff5a52',x-w/2-8+i*(w+16)/4,y-11,(w+16)/4,12)}
}
const DECO=[[0,2,0,4],[4,1,4,3],[5,4,5,2],[3,3,3,3],[4,0,4,0],[2,5,1,5],[6,2,6,1],[0,3,0,3],[1,4,0,4]];
function floor(i,w,lit){ // начало координат: середина низа этажа
  const [c,d]=PAL[i%8];RR(c,-w/2,-FH,w,FH,7);
  if(w<60)return;
  g.save();g.beginPath();g.roundRect(-w/2,-FH,w,FH,7);g.clip();
  g.fillStyle='rgba(255,255,255,.13)';if(i%3===0)for(let x=-w/2+10;x<w/2;x+=36)g.fillRect(x,-FH,14,FH);if(i%3===1)for(let y=0;y<4;y++)g.fillRect(-w/2,-FH+18+y*26,w,8);
  if(i%3===2)for(let y=0;y<5;y++)for(let x=0;x<w/30;x++){g.beginPath();g.arc(-w/2+x*32+(y%2)*16,-FH+16+y*22,4,0,7);g.fill()}
  R(d,w/2-Math.min(26,w*.12),-FH,40,FH);R(d,-w/2,-10,w,10);R('rgba(255,255,255,.42)',-w/2,-FH,w,8);g.restore();
  const n=Math.max(1,Math.floor(w/98)),st=(w-14)/n,ww=Math.min(44,st*.46),q=DECO[(i*5)%9];
  for(let j=0;j<n;j++)win(-w/2+2+st*(j+.5),ww,q[j%4],lit,i+j);
}
function ground(lit){
  RR('#fff0d0',-210,-FH,420,FH,7);R('#ecd3a0',172,-FH,38,FH);RR('#c98a5e',-222,-15,444,15,4);
  for(let i=0;i<14;i++)RR(i%2?'#fff':'#ff5a52',-210+i*30,-FH-2,30,20,[0,0,9,9]);
  g.save();g.translate(0,4);win(-128,50,6,lit,1);win(128,50,4,lit,2);g.restore();
  RR('#fff',-38,-84,76,84,[38,38,0,0]);RR('#7a53d9',-30,-76,60,76,[30,30,0,0]);C('#ffd23c',18,-32,5);RR(mix('#a9e6fb','#ffe083',lit),-14,-62,28,22,[14,14,3,3]);R('#d9bd8c',-48,-6,96,10);
}
function drawRoof(w){
  const h=Math.min(190,70+w*.34),e=w/2+26;
  R('#ff9130',w*.16,-h*.98,Math.max(18,w*.09),h*.6);R('#fff',w*.16-4,-h*.98,Math.max(18,w*.09)+8,9);
  g.fillStyle='#ff4f79';g.beginPath();g.moveTo(-e,0);g.quadraticCurveTo(-w*.12,-h*.55,0,-h);g.quadraticCurveTo(w*.12,-h*.55,e,0);g.fill();
  g.fillStyle='#dd3563';g.beginPath();g.moveTo(0,-h);g.quadraticCurveTo(w*.12,-h*.55,e,0);g.lineTo(w*.12,0);g.fill();
  R('#fff',-e,-8,e*2,10);R('#fff',-3,-h-90,6,96);const f=Math.sin(clock*5)*8;g.fillStyle='#ffd23c';g.beginPath();g.moveTo(3,-h-90);g.quadraticCurveTo(40,-h-98+f,78,-h-68+f);g.lineTo(3,-h-46);g.fill();
}
function tree(x,s,c,d){R('#8f5a3c',x-6*s,-60*s,12*s,62*s);C(c,x,-105*s,52*s);C(c,x-34*s,-74*s,36*s);C(d,x+30*s,-76*s,38*s);C(c,x-6*s,-112*s,44*s)}
function hut(x,w,h,c,r){R(c,x,-h,w,h);R('rgba(51,32,74,.1)',x+w*.8,-h,w*.2,h);g.fillStyle=r;g.beginPath();g.moveTo(x-12,-h);g.lineTo(x+w/2,-h-w*.42);g.lineTo(x+w+12,-h);g.fill();for(let i=0;i<2;i++)R('#fff',x+w*(.2+i*.38),-h+26,w*.2,30)}
const CL=Array.from({length:12},(_,i)=>({x:(i*397)%1500-250,y:620+i*260+(i*131)%140,s:.7+(i*37%10)/12,v:6+(i*53%10)}));
function cloud(x,y,s,a){g.globalAlpha=a;g.fillStyle='#fff';g.beginPath();g.ellipse(x,-y,120*s,30*s,0,0,7);g.ellipse(x-34*s,-y-24*s,48*s,40*s,0,0,7);g.ellipse(x+36*s,-y-16*s,40*s,30*s,0,0,7);g.fill();g.globalAlpha=1}

function draw(b,v){
  const {k,y:cy,pad,alt}=b.cam,lit=Math.max(b.roof?1:0,Math.min(1,Math.max(0,(alt-14)/12))),w=v.w,h=v.h,S=b.S;b.vp=v;
  const home=()=>v.rot?g.setTransform(-D,0,0,-D,(v.x+w)*D,(v.y+h)*D):g.setTransform(D,0,0,D,v.x*D,v.y*D);
  g.save();home();g.beginPath();g.roundRect(0,0,w,h,v.mini?14:0);g.clip();
  const gr=g.createLinearGradient(0,0,0,h);gr.addColorStop(0,sky(alt,1));gr.addColorStop(1,sky(alt,2));g.fillStyle=gr;g.fillRect(0,0,w,h);
  const u=v.mini?.4:1,sy=h*(.24+Math.min(.6,alt/45));C('rgba(255,250,220,.4)',w*.84,sy,58*u);C(mix('#fff0a0','#ff9d6b',Math.min(1,alt/30)),w*.84,sy,40*u);
  const sh=b.shake>0&&!calm?Math.sin(clock*70)*14*b.shake*2:0,cx=w/2-500*k+sh*k;
  const world=(p=1)=>{home();g.translate(cx,h-pad+(p===1?cy:-170+(cy+170)*p)*k);g.scale(k,k)},L=-cx/k-50,RW=w/k+100;
  world(.45);g.fillStyle='#a6e0a8';g.beginPath();g.moveTo(L,400);for(let x=L;x<=L+RW+60;x+=60)g.lineTo(x,-190-70*Math.sin(x/210)-36*Math.sin(x/90));g.lineTo(L+RW+60,400);g.fill();
  world(.7);for(const c of CL){const span=RW+500,x=((c.x+clock*c.v)%span+span)%span+L-250;cloud(x,c.y,c.s,.85)}
  for(let x=Math.floor(L/1300)*1300;x<L+RW;x+=1300){hut(x+20,170,190,'#ffc98f','#ff7d6b');hut(x+215,120,270,'#ffe89a','#6fa8f5');hut(x+800,150,240,'#ffb9c9','#a184ee');hut(x+975,190,170,'#c9efb4','#ff9130')}
  world();R('#62c56a',L,-14,RW,1500);R('#4bb158',L,26,RW,1500);R('#ffe0a3',430,0,140,1500);R('#efc988',540,0,30,1500);
  for(let x=Math.floor(L/900)*900;x<L+RW;x+=900){tree(x+95,1.15,'#3fae5c','#2f974d');tree(x+835,1.35,'#58bd55','#41a448')}
  for(const x of[215,250,735,770])flowers(x-20,-8,40,x);
  g.fillStyle='rgba(51,32,74,.16)';g.beginPath();g.ellipse(520,4,270,16,0,0,7);g.fill();
  g.save();g.translate(500,0);ground(lit);g.restore();
  const F=b.view,lo=Math.max(0,Math.floor(cy/FH)-4),hi=Math.ceil((cy+h/k)/FH)+1;
  for(let i=lo;i<Math.min(F.length,hi);i++){g.save();g.translate(F[i][0],-(i+1)*FH);floor(i,F[i][1],lit);g.restore()}
  if(b.roof&&b.roof.t>0&&F.length){const t=Math.min(1,b.roof.t/.5),q=F[F.length-1];g.save();g.translate(q[0],-(F.length+1)*FH-(1-t*t)*900);drawRoof(q[1]);g.restore()}
  for(const q of b.bits){if(q.dot){C(['#ffd23c','#fff','#ff7db6','#19bfae'][q.c],q.x,-q.y-FH,9);continue}g.save();g.translate(q.x,-q.y-FH-FH/2);g.rotate(q.r);g.translate(0,FH/2);floor(q.i,q.w,lit);g.restore()}
  const fl=b.fall;if(fl){const t=fl.t/fl.T,m=Math.min(1,t*1.6);g.save();g.translate(fl.x0+(fl.x-fl.x0)*m,-(fl.y0+(fl.y1-fl.y0)*t*t)-FH);floor(fl.i,fl.w,lit);g.restore()}
  if(S.fx.fog&&!b.roof){const x=top_(b)[0],y=(F.length+1)*FH;for(const [dx,dy,s] of[[-190,-60,1.7],[170,-70,1.7],[-20,-10,2],[-60,-130,1.9],[110,-150,1.7]])cloud(x+dx+Math.sin(clock+dx)*14,y+dy,s,.97)}
  if(winner()<0||fl){
    const hg=hangY(b,v),by=hg+FH*2+95,[tx,tw]=top_(b),x=fl?fl.x0:swingX(b);
    if(S.fx.wind){g.strokeStyle='rgba(255,255,255,.8)';g.lineWidth=7;g.lineCap='round';g.beginPath();for(let i=0;i<7;i++){const a=((clock*1100+i*431)%(RW+300))+L-200,y=-hg-20+i*52-160;g.moveTo(a,y);g.lineTo(a+130+i*12,y)}g.stroke();g.lineCap='butt'}
    R('#ffc72c',L,-by-34,RW,10);R('#ffc72c',L,-by,RW,10);g.strokeStyle='#f0a812';g.lineWidth=6;g.beginPath();
    for(let i=Math.floor(L/70)*70;i<L+RW;i+=70){g.moveTo(i,-by+2);g.lineTo(i+35,-by-28);g.lineTo(i+70,-by+2)}g.stroke();
    RR('#33204a',x-38,-by+4,76,20,6);C('#33204a',x-22,-by+26,9);C('#33204a',x+22,-by+26,9);
    const hy=-hg-FH*2-28;g.strokeStyle='#33204a';g.lineWidth=5;g.beginPath();g.moveTo(x,-by+20);g.lineTo(x,hy);
    if(!fl){const q=tw*.38;g.moveTo(x-q,hy+30);g.lineTo(x,hy);g.lineTo(x+q,hy+30)}g.stroke();C('#d6304a',x,hy,10);
    if(!fl){g.save();g.translate(x,-hg-FH);floor(S.f.length,tw,lit);if(S.fx.glue){g.fillStyle='#fffbe0';g.beginPath();g.roundRect(-tw/2,-6,tw,14,7);for(let i=0;i<tw/50;i++)g.roundRect(-tw/2+14+i*50,0,16,22+(i%3)*9,8);g.fill()}g.restore()}
  }
  if(S.fx.shield){g.strokeStyle='rgba(25,191,174,.75)';g.lineWidth=12;g.beginPath();g.arc(top_(b)[0],-F.length*FH-90,300,Math.PI*1.08,Math.PI*1.92);g.stroke()}
  g.restore();
}
let last=0,cdN=0;
function frame(now){
  if(!mode)return;
  const dt=Math.min(.05,(now-last)/1000||0);last=now;clock+=dt;
  vps=layout();const vs=true,ended=!$('end').hidden;
  if(vs&&cd>0){cd-=dt;const n=Math.ceil(cd-.2);if(n!==cdN&&cd>.2){cdN=n;pop(0,String(n));if(mode==='local')pop(1,String(n));tone(440,.12)}if(cd<=0){cdN=0;pop(0,'Строим!');if(mode==='local')pop(1,'Строим!');tone(880,.25);ui()}}
  else if(vs&&winner()<0)T+=dt;
  B.forEach((b,i)=>{
    const x0=swingX(b);
    if(vs&&cd<=0&&!b.fall&&winner()<0){b.swing+=dt;b.ph=(b.ph||0)+dt*speed(b.S)}
    if(mode==='bot'&&i===1)bot(dt,x0,swingX(b));
    if(b.fall&&(b.fall.t+=dt)>=b.fall.T)land(b,i);
    b.shake=Math.max(0,b.shake-dt);
    if(b.roof){const t=b.roof.t;b.roof.t+=dt;if(t<.5&&b.roof.t>=.5)tone(110,.2,'triangle',.25);if(t<1&&b.roof.t>=1)finish()}
    for(const q of b.bits){q.vy-=1500*dt;q.x+=q.vx*dt;q.y+=q.vy*dt;if(q.vr)q.r+=q.vr*dt}
    b.bits=b.bits.filter(q=>q.y>b.cam.y-500);
    const v=vps[i];if(!v||v.mini&&ended)return;
    const n=b.view.length,hh=(n+1)*FH,sheet=ended?$('end'):null;
    const bk=v.mini?v.w/1000:Math.min(v.w/1000,v.h/(mode==='local'&&v.rot!==undefined||v.h<500?1080:1500));
    let k=bk,pad=0,y=Math.max(v.mini?-70:-170,hh-(v.h<500&&!v.mini?.36:.4)*v.h/k);
    if(sheet&&!v.mini&&(mode!=='local'||W>H)){pad=Math.min(sheet.offsetHeight-26,v.h*.75);y=-60;k=Math.min(bk,(v.h-pad-v.tp-10)/(hh+360))}
    const c=b.cam,ez=c.init===v.w?1-Math.exp(-dt*5):1;c.init=v.w;
    c.k+=(k-c.k)*ez;c.pad+=(pad-c.pad)*ez;c.y+=(y-c.y)*ez;c.alt+=(n-c.alt)*ez*.6;draw(b,v);
  });
  if(vps[mini]&&!vps[mini].mini){g.setTransform(D,0,0,D,0,0);W>H?R('#fff8e8',W/2-3,0,6,H):R('#fff8e8',0,H/2-3,W,6)}
  raf=requestAnimationFrame(frame);
}

/* ---------- Связь: каждый показывает остальным свою башню целиком ---------- */
const enc=S=>({n:S.n,s:S.s,c:S.c,it:S.it,fx:S.fx,d:S.d,w:S.w,f:S.f.map(f=>f.join()).join(';')});
function dec(o){ // чужие данные: проверяем каждое число
  try{
    const N=(v,a,b)=>{v=Number(v);if(!Number.isFinite(v)||v<a||v>b)throw 0;return Math.round(v)};
    const f=o.f?String(o.f).split(';').slice(0,GOAL).map(q=>{const a=q.split(',');return[N(a[0],-3000,4000),N(a[1],1,BW)]}):[],fx={};
    for(const k in fresh().fx)fx[k]=N(o.fx?.[k]||0,0,9);
    return{n:N(o.n,0,1e5),s:N(o.s,0,1e4),c:N(o.c||0,0,9),it:Array.isArray(o.it)?o.it.slice(0,2).map(v=>N(v,0,ITEMS.length-1)):[],fx,d:o.d?[N(o.d[0],-4000,5000),N(o.d[1],1,BW),N(o.d[2],0,2)]:null,w:N(o.w||0,0,1e8),f};
  }catch{return null}
}
const send=()=>{if(mode==='net')ctx.send({b:enc(B[0].S),a:out})};

/* ---------- Интерфейс ---------- */
for(const i of[0,1]){$('s'+i).innerHTML='<div class="sc"><span></span> <b></b></div><div class="fx"></div><div class="pop" aria-live="polite"></div><div class="sl">'+[0,1].map(j=>'<button data-s="'+j+'"></button>').join('')+'</div>';
  $('s'+i).querySelectorAll('button').forEach(b=>b.onclick=()=>useItem(i,+b.dataset.s))}
function pop(i,t){if(i>1||i===1&&mode!=='local')return;const e=$('s'+i).querySelector('.pop');e.textContent=t;e.classList.remove('go');void e.offsetWidth;e.classList.add('go')}
let noteT=0;function note(t){$('note').textContent=t;$('note').hidden=!t;clearTimeout(noteT);noteT=setTimeout(()=>mode&&ui(),1800)}
function finish(){
  if(endShown)return;endShown=true;const w=winner();if(w!==0&&mode!=='local')tone(196,.5);else Core.chord();
  // победитель первый, остальные по высоте
  const o=B.map((b,i)=>({b,i,n:i===w?1e3:b.S.f.length})).sort((a,c)=>c.n-a.n);
  ctx.end(o.map(q=>({id:q.b.id,rank:o.findIndex(z=>z.n===q.n),val:plural(q.b.S.f.length,'этаж','этажа','этажей')})));ui();
}
const FXN={wind:'Ветер',fog:'Туман',slow:'Тормоз',glue:'Клей',shield:'Щит'};
function ui(){
  const w=winner(),ended=endShown;
  if(mode==='net'&&B.length>2){const r=rival();if(r>0&&(!B[mini]||!ctx.present(B[mini].id)||B[r].S.f.length>B[mini].S.f.length+1))mini=r}
  vps=layout();const loc=mode==='local',wide=W>H&&W>640;
  $('bar').hidden=ended;
  Object.assign($('bar').style,wide?{left:'50%',top:'10px',right:'',transform:'translateX(-50%)'}:loc?{left:'10px',right:'',top:(H/2-56)+'px',transform:''}:{left:'',right:'12px',top:vps[0].st+'px',transform:''});
  $('riv').hidden=ended||mode!=='net'||B.length<3;$('riv').style.bottom=(vps[0].sb+90)+'px';
  if(!$('riv').hidden)$('riv').innerHTML=B.slice(1).sort((a,b)=>b.S.f.length-a.S.f.length).map(b=>'<span class="'+(ctx.present(b.id)?'':'off')+'">'+face(b.av)+b.view.length+'</span>').join('');
  for(const i of[0,1]){
    const e=$('s'+i),n=i?mini:0,v=vps[n],b=B[n];e.hidden=!v||ended;if(e.hidden)continue;const S=b.S;
    e.className='side'+(v.rot?' rot':'')+(v.mini?' mini':'')+(wide&&i?' far':'');Object.assign(e.style,{left:v.x+'px',top:v.y+'px',width:v.w+'px',height:v.h+'px'});e.style.setProperty('--t',v.st+'px');e.style.setProperty('--b',v.sb+'px');
    const [sc,fx,,sl]=e.children;sc.children[0].textContent=b.name;sc.children[1].textContent=b.view.length;const sm=document.createElement('small');sm.textContent=' из '+GOAL;sc.children[1].append(sm);
    fx.innerHTML=Object.keys(FXN).filter(k=>S.fx[k]).map(k=>'<span class="'+(k==='wind'||k==='fog'?'bad':'')+'">'+FXN[k]+(S.fx[k]>1?' '+S.fx[k]:'')+'</span>').join('');
    sl.hidden=i===1&&!loc;
    [...sl.children].forEach((q,j)=>{const k=S.it[j],key=k===undefined?'c'+(j===S.it.length?S.c:0):'i'+k;if(q.dataset.k===key)return;q.dataset.k=key;
      q.className=k===undefined?'none':ITEMS[k].atk?'atk':'help';q.innerHTML=k===undefined?'<i><u style="width:'+(j===S.it.length?Math.min(100,S.c/CHARGE*100):0)+'%"></u></i>бонус':icon(k)+ITEMS[k].name});
  }
  const m=mode==='net'&&ctx.lost()?'Связь пропала, подключаемся снова':mode==='net'&&B.length>1&&rival()<0?'Соперники вышли':'';
  $('note').textContent=m;$('note').hidden=!m;$('note').style.top=(vps[0].st+(wide?60:58))+'px';
}
cv.addEventListener('pointerdown',e=>{e.preventDefault();if(!mode)return;const v=vps[1];drop(mode==='local'&&v&&e.clientX>=v.x&&e.clientX<v.x+v.w&&e.clientY<v.y+v.h?1:0)});
addEventListener('keydown',e=>{if(!mode||cv.offsetParent===null&&!cv.getClientRects().length||e.repeat||e.target.closest?.('.sheet'))return;const l=mode==='local';
  if(e.code==='Space'){e.preventDefault();drop(0)}else if(e.code==='Enter'&&l){e.preventDefault();drop(1)}
  else if(e.code==='Digit1')useItem(0,0);else if(e.code==='Digit2')useItem(0,1);else if(l&&e.code==='Digit9')useItem(1,0);else if(l&&e.code==='Digit0')useItem(1,1)});

addEventListener('resize',size);
Games.tower={
  name:'Башня',min:1,text:'Кто первым построит 30 этажей. Можно мешать друг другу.',
  rules:'<p>Нажмите на экран, чтобы кран отпустил этаж. Кто первым построит 30 этажей, тот победил. После промаха падает и верхний этаж.</p><p>Ровные этажи быстрее приносят бонусы. Красные мешают тому, чья башня выше, зелёные помогают вам.</p><dl>'+HELP+'</dl>',
  start(c){
    ctx=c;mode=c.mode;mini=1;
    const me=c.players.find(p=>p.id===c.me)||c.players[0];
    B=[me,...c.players.filter(p=>p!==me)].map(p=>Object.assign(mk(),{id:p.id,av:p.av,name:p===me&&mode!=='local'?'Вы':p.name,ord:c.players.indexOf(p),seen:0,last:null}));
    $('tower').hidden=false;size();round();
    const o=c.saved&&dec(c.saved.b||{});if(o&&!o.w&&o.n){B[0].S=o;B[0].view=o.f.slice();cd=.5;if(Array.isArray(c.saved.a)){out=c.saved.a;aid=Math.max(0,...out.map(a=>+a[0]||0))}}
    send();last=performance.now();cancelAnimationFrame(raf);raf=requestAnimationFrame(frame);
  },
  stop(){mode=null;cancelAnimationFrame(raf);clearTimeout(noteT);$('tower').hidden=true},
  on(pid,st){
    const i=B.findIndex(b=>b.id===pid),b=B[i];if(i<1||!st)return;
    const j=JSON.stringify(st.b);if(j!==b.last){b.last=j;const o=dec(st.b||{});if(o)remote(i,o)}
    if(Array.isArray(st.a))for(const a of st.a.slice(-6))if(Array.isArray(a)&&Number.isInteger(a[0])&&a[0]>b.seen&&a[0]<1e6){b.seen=a[0];if(a[2]===ctx.me&&ITEMS[a[1]]?.atk)hit(0,a[1],b.name)}
  },
  refresh(){if(mode)ui()}
};
window.__test?.({get B(){return B},swingX,top_,canDrop,drop,hit,useItem,winner,ui,get mode(){return mode}});
}
