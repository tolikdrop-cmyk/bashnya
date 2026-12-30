/* Мини-игра «Рисуй и угадывай»: по очереди один рисует, остальные выбирают слово из шести */
{
const {$,rng,tone,face,esc,plural}=Core,DRAW=45,SHOW=5,root=$('draw');
const WORDS='кот,собака,жираф,слон,рыба,улитка,паук,бабочка,змея,черепаха,пингвин,зебра,ёжик,краб,осьминог,дом,замок,палатка,маяк,мост,лестница,дверь,окно,кровать,стул,лампа,зонт,очки,шляпа,ботинок,носок,корона,кольцо,сердце,звезда,луна,солнце,радуга,облако,молния,снеговик,ёлка,кактус,гриб,цветок,дерево,лист,яблоко,банан,арбуз,вишня,морковь,пицца,мороженое,торт,яйцо,чайник,кружка,ложка,ножницы,молоток,ключ,велосипед,машина,поезд,корабль,самолёт,ракета,воздушный шар,робот,привидение,гитара,барабан,телефон,часы,подарок,мяч,якорь,рыцарь,пират'.split(',');
const COL=['#33204a','#e5304c','#ff9130','#ffc72c','#2f9e4f','#2f7dea','#9670f2','#8a5a3c'];
let ctx=null,tick=0,order=[],turns=[],k=-1,ph=0,t0=0,strokes=[],cur=null,color=0,gs={},st={},dirty=false,ended=false,lastSent=0,gone=0,seenInk='';
root.innerHTML='<div class="top"><div id="dW"></div><div id="dT"></div></div><div id="dP"></div><canvas id="dC" aria-label="Лист для рисования"></canvas><div id="dTools"></div><div id="dOpt"></div>';
const cv=$('dC'),g=cv.getContext('2d');
$('dTools').innerHTML=COL.map((c,i)=>'<button data-c="'+i+'" style="background:'+c+'" aria-label="Цвет '+(i+1)+'"></button>').join('')+'<button id="dU" class="tx">Отменить</button><button id="dX" class="tx">Стереть</button>';
const drawer=()=>order[k%order.length],mine=()=>drawer()===ctx.me&&ph===0;
const left=()=>(ph?SHOW:DRAW)-(performance.now()-t0)/1000;
const E=v=>Math.max(0,Math.min(1295,Math.round(v*1000)+100)).toString(36).padStart(2,'0'),I=s=>(parseInt(s,36)-100)/1000;
const enc=()=>strokes.map(s=>s.c+s.p.map(q=>E(q[0])+E(q[1])).join('')).join(';');
function dec(v){if(typeof v!=='string'||v.length>12000||!/^[0-9a-z;]*$/.test(v))return null;
  return v?v.split(';').map(s=>{const p=[];for(let i=1;i+4<=s.length;i+=4)p.push([I(s.slice(i,i+2)),I(s.slice(i+2,i+4))]);return{c:+s[0]%8||0,p}}):[]}
function paint(){
  const n=cv.width;g.fillStyle='#fff';g.fillRect(0,0,n,n);g.lineCap=g.lineJoin='round';g.lineWidth=n*.017;
  for(const s of strokes){g.strokeStyle=COL[s.c];g.beginPath();const p=s.p;if(!p.length)continue;g.moveTo(p[0][0]*n,p[0][1]*n);
    if(p.length===1)g.lineTo(p[0][0]*n+.1,p[0][1]*n);
    for(let i=1;i<p.length-1;i++)g.quadraticCurveTo(p[i][0]*n,p[i][1]*n,(p[i][0]+p[i+1][0])/2*n,(p[i][1]+p[i+1][1])/2*n);
    if(p.length>1)g.lineTo(p[p.length-1][0]*n,p[p.length-1][1]*n);g.stroke()}
}
function fit(){if(!ctx)return;const s=Math.max(160,Math.min(root.clientWidth-24,innerHeight-(innerHeight<620?300:350),560));cv.style.width=cv.style.height=s+'px';cv.width=cv.height=Math.round(s*Math.min(2,devicePixelRatio||1));paint()}
addEventListener('resize',fit);
const pos=e=>{const r=cv.getBoundingClientRect();return[(e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height]};
cv.addEventListener('pointerdown',e=>{e.preventDefault();if(!ctx||!mine()||cur)return;try{cv.setPointerCapture(e.pointerId)}catch{}cur={c:color,p:[pos(e)],id:e.pointerId};strokes.push(cur);dirty=true;paint()});
cv.addEventListener('pointermove',e=>{if(!cur||e.pointerId!==cur.id)return;const p=pos(e),l=cur.p[cur.p.length-1];if(Math.hypot(p[0]-l[0],p[1]-l[1])<.014)return;if(strokes.reduce((a,s)=>a+s.p.length,0)>2600)return;cur.p.push(p);dirty=true;paint()});
for(const n of['pointerup','pointercancel','lostpointercapture'])cv.addEventListener(n,()=>{cur=null});
$('dU').onclick=()=>{if(ctx&&mine()){strokes.pop();dirty=true;paint()}};$('dX').onclick=()=>{if(ctx&&mine()){strokes=[];dirty=true;paint()}};
root.querySelectorAll('[data-c]').forEach(b=>b.onclick=()=>{color=+b.dataset.c;ui()});
/* состояние: ведущий раунда ведёт счёт ходов c=[ход, фаза], рисующий показывает рисунок, остальные ответы */
function push(){lastSent=performance.now();dirty=false;ctx.send({c:[k,ph],gs,...(drawer()===ctx.me?{ink:enc(),ik:k}:{})})}
function go(n,p){
  if(n===k&&p===ph)return;const nk=n!==k;k=n;ph=p;t0=performance.now();gone=0;
  if(nk){strokes=[];cur=null;seenInk=''}else if(p){cur=null;tone(gs[k]?.[0]===turns[k]?.a?784:300,.25)}
  if(k>=turns.length){finish();return}
  if(nk&&drawer()===ctx.me){tone(660,.15);tone(880,.2,'triangle',.16,.12)}
  push();paint();ui();for(const [id,s] of Object.entries(st))ink(id,s);
}
const guess=(id,n)=>{const q=id===ctx.me?gs[n]:st[id]?.gs?.[n];return Array.isArray(q)&&Number.isInteger(q[0])&&Number.isFinite(q[1])?q:null};
function points(){
  const r={};order.forEach(i=>r[i]=0);
  turns.forEach((u,n)=>{if(n>k||n===k&&!ph)return;const d=order[n%order.length];
    const ok=order.filter(i=>i!==d&&guess(i,n)?.[0]===u.a).sort((a,b)=>guess(a,n)[1]-guess(b,n)[1]||(a<b?-1:1));
    ok.forEach((i,j)=>r[i]+=Math.max(1,3-j));r[d]+=Math.min(3,ok.length)});
  return r;
}
function finish(){
  if(ended)return;ended=true;ctx.send({c:[k,0],gs});
  setTimeout(()=>{if(!ctx)return;const p=points(),r=order.map(id=>({id,n:p[id]})).sort((a,b)=>b.n-a.n);Core.chord();
    ctx.end(r.map(q=>({id:q.id,rank:r.findIndex(z=>z.n===q.n),val:plural(q.n,'очко','очка','очков')})))},700);
}
function ink(id,s){if(!s||id!==drawer()||s.ik!==k||id===ctx.me||s.ink===seenInk)return;const d=dec(s.ink);if(d){seenInk=s.ink;strokes=d;paint()}}
function answer(i){if(!ctx||ph||drawer()===ctx.me||gs[k])return;gs[k]=[i,Math.round(performance.now()-t0)];tone(520,.1);push();ui()}
function ui(){
  if(!ctx||k<0||k>=turns.length)return;const u=turns[k],d=drawer(),me=d===ctx.me,p=ctx.players.find(q=>q.id===d),my=gs[k];
  $('dW').innerHTML=ph?'Это <b>'+esc(WORDS[u.w])+'</b>':me?'Нарисуйте: <b>'+esc(WORDS[u.w])+'</b>':face(p.av)+'<span>Рисует <b>'+esc(p.name)+'</b></span>';
  const pt=points();$('dP').innerHTML=ctx.players.map(q=>'<span class="'+(ctx.present(q.id)?'':'off')+(q.id!==d&&guess(q.id,k)?' done':'')+'">'+face(q.av)+pt[q.id]+'</span>').join('');
  $('dTools').hidden=!me||!!ph;$('dOpt').hidden=me||false;
  root.querySelectorAll('[data-c]').forEach(b=>b.classList.toggle('on',+b.dataset.c===color));
  if(!$('dOpt').hidden){$('dOpt').innerHTML=u.o.map((w,i)=>'<button data-o="'+i+'" class="'+(ph&&i===u.a?'right':my?.[0]===i?(ph?'wrong':'pick'):'')+'"'+(ph||my?' disabled':'')+'>'+esc(WORDS[w])+'</button>').join('');$('dOpt').querySelectorAll('button').forEach(b=>b.onclick=()=>answer(+b.dataset.o))}
}
function loop(){
  if(!ctx||ended)return;const l=left();$('dT').textContent=Math.max(0,Math.ceil(l))+' с';$('dT').classList.toggle('hot',!ph&&l<10);
  if(dirty&&performance.now()-lastSent>170)push();
  if(ctx.lead()){
    const d=drawer(),wait=order.filter(i=>i!==d&&ctx.present(i));
    gone=ctx.present(d)?0:gone+1;
    if(ph?l<=0:l<=0||gone>30||wait.length&&wait.every(i=>guess(i,k))){if(ph)go(k+1,0);else go(k,1)}
  }else if(l<-6&&!ph)$('dT').textContent='…';
}
Games.draw={
  name:'Рисуй и угадывай',min:2,friends:true,text:'Один рисует слово, остальные угадывают. От двух игроков.',
  rules:'<p>Рисуют по очереди, на рисунок 45 секунд. Остальные выбирают слово из шести, попытка только одна. Кто угадал быстрее, получает больше очков. Рисующий получает по очку за каждого угадавшего, но не больше трёх.</p>',
  start(c){
    ctx=c;const r=rng(c.seed),sh=a=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
    order=sh(c.players.map(p=>p.id));const w=sh(WORDS.map((_,i)=>i)),n=order.length<4?order.length*2:order.length;
    turns=Array.from({length:n},(_,i)=>{const o=sh([w[i],...sh(w.slice(n)).slice(0,5)]);return{w:w[i],o,a:o.indexOf(w[i])}});
    gs=c.saved?.gs&&typeof c.saved.gs==='object'?c.saved.gs:{};st={};k=-1;ph=0;ended=false;color=0;strokes=[];dirty=false;
    root.hidden=false;fit();clearInterval(tick);tick=setInterval(loop,100);
    const q=c.saved?.c;go(Array.isArray(q)&&q[0]>=0&&q[0]<n?q[0]:0,0);
  },
  stop(){ctx=null;clearInterval(tick);root.hidden=true},
  on(pid,s){
    if(!s||typeof s!=='object')return;st[pid]=s;const c=s.c;
    if(!ended&&Array.isArray(c)&&Number.isInteger(c[0])&&(c[1]===0||c[1]===1)&&c[0]<=turns.length&&c[0]*2+c[1]>k*2+ph)go(c[0],c[1]);
    if(!ended){ink(pid,s);ui()}
  },
  refresh(){if(ctx&&!ended)ui()}
};
window.__testDraw=()=>({k,ph,turns,drawer:drawer(),strokes:strokes.length,gs,points:points(),answer});
}
