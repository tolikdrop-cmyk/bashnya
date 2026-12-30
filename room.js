/* Комната: имена, персонажи, приглашение, выбор игры, общий счёт.
   Каждый участник показывает остальным своё состояние целиком; раунд с большим номером главнее. */
{
const {$,store,tab,esc,face,NM,BG,tone,plural}=Core,MAXP=8,ID=/^[a-z0-9]{10}$/;
let link=null,joined=false,run=0,ready=false,lost=false,lostT=0,offs=[],join=0,ps=[],known=new Map(),had=new Set();
let R=null,cur=null,quit=0,rows=null,myState=null,alone=false,pick='tower';
const lobbyR=()=>({id:0,game:null,seed:0,pl:[],pts:{}});R=lobbyR();
let name=(store.get('igr-name')||'').slice(0,14),av=+(store.get('igr-av')??Math.floor(Math.random()*8));if(!(av>=0&&av<8))av=0;
const SELF='aaaaaaaaaa',BOT={id:'bbbbbbbbbb',name:'Бот'}; // комната для одного: соперник бот, связь не нужна
const me=()=>alone?SELF:link?.id||'';
const nm=()=>name.trim()||NM[av];

/* ---------- Участники ---------- */
const valid=p=>p&&p.v===2&&typeof p.name==='string'&&Number.isInteger(p.av)&&p.av>=0&&p.av<8&&Number.isFinite(p.t);
function people(){ // по времени входа: первый ведёт комнату
  if(alone)return[{id:SELF,name:nm(),av,t:0,q:quit},{...BOT,av:(av+3)%8,t:1,q:0}];
  const a=[{id:me(),name:nm(),av,t:join,q:quit},...ps.map(p=>({id:p.peer,name:p.presence.name.slice(0,14)||NM[p.presence.av],av:p.presence.av,t:p.presence.t,q:p.presence.q}))];
  return a.sort((x,y)=>x.t-y.t||(x.id<y.id?-1:1));
}
const host=()=>people()[0]?.id===me();
const present=id=>people().some(p=>p.id===id&&p.q!==R.id);
function push(){if(link)link.presence({v:2,name:nm(),av,t:join,q:quit,r:R,st:myState&&{r:R.id,d:myState}}).catch(()=>{})}
function okRound(r){
  if(!r||!Number.isInteger(r.id)||r.id<0||r.id>1e6||r.game!==null&&!Object.hasOwn(Games,r.game)||!Number.isInteger(r.seed)||!Array.isArray(r.pl)||r.pl.length>MAXP||!r.pl.every(i=>ID.test(i))||!r.pts||typeof r.pts!=='object')return null;
  const pts={};for(const [k,v] of Object.entries(r.pts).slice(0,40))if(ID.test(k)&&Number.isInteger(v)&&v>=0&&v<1e5)pts[k]=v;
  return{id:r.id,game:r.game,seed:r.seed,pl:r.pl,pts};
}
function sync(){
  if(!link||!ready)return;
  ps=link.peers().filter(p=>!p.sameTab&&valid(p.presence));
  const now=new Set(ps.map(p=>p.peer));for(const p of ps){known.set(p.peer,{name:p.presence.name.slice(0,14)||NM[p.presence.av],av:p.presence.av});if(!had.has(p.peer)&&!cur){tone(660,.1);tone(880,.14,'triangle',.12,.08)}}had=now;
  let best=null;for(const p of ps){const r=okRound(p.presence.r);if(r&&(r.id>(best||R).id||r.id===(best||R).id&&JSON.stringify(r)>JSON.stringify(best||R)))best=r}
  if(best)setRound(best);
  if(cur)for(const p of ps){const s=p.presence.st;if(s&&s.r===R.id&&R.pl.includes(p.peer))cur.on(p.peer,s.d)}
  cur?.refresh();ui();
}
function setRound(r){
  const same=r.id===R.id&&r.game===R.game&&r.seed===R.seed;R=r;if(same){push();return}
  stop();rows=null;myState=null;
  if(R.game&&R.pl.includes(me())&&quit!==R.id)play();
  push();ui();
}
function play(){
  let saved=null;try{const s=JSON.parse(tab.get('igr-st'));if(!alone&&s&&s.c===link.code&&s.r===R.id)saved=s.d}catch{}
  const P=people(),pl=R.pl.map(id=>{const p=P.find(q=>q.id===id)||known.get(id)||{name:'Игрок',av:0};return{id,name:p.name,av:p.av}});
  begin(R.game,{mode:alone?'bot':'net',me:me(),players:pl,seed:R.seed,saved,present,lost:()=>lost,
    lead:()=>{const a=people().filter(p=>R.pl.includes(p.id)&&p.q!==R.id);return a[0]?.id===me()},
    send(d){if(alone)return;myState=d;tab.set('igr-st',JSON.stringify({c:link?.code,r:R.id,d}));push()},end});
}
function begin(g,ctx){cur=Games[g];document.body.classList.add('play');ui();cur.start(ctx);ui()}
function stop(){const c=cur;cur=null;c?.stop();document.body.classList.remove('play')}
function end(r){rows=r;ui()}
const gain=r=>r.val==='0 очков'?0:Math.max(0,3-r.rank);
const totals=()=>{const p={...R.pts};if(rows&&R.pl.length>1)for(const r of rows)p[r.id]=(p[r.id]||0)+gain(r);return p};
const can=g=>alone?!Games[g].friends:people().length>=Games[g].min;
function launch(game){
  if(!host())return;const pl=game?people().slice(0,MAXP).map(p=>p.id):[];
  if(game&&!can(game))return;
  setRound({id:R.id+1,game,seed:Math.floor(Math.random()*2**31),pl,pts:totals()});
}
function back(){ // выйти из игры, но остаться в комнате
  if(R.game){quit=R.id}stop();rows=null;myState=null;push();ui();
}

/* ---------- Вход и выход ---------- */
const keep=()=>{name=$('nick').value.slice(0,14);store.set('igr-name',name);store.set('igr-av',av)};
function enterAlone(){keep();run++;alone=joined=ready=true;lost=false;R=lobbyR();ps=[];quit=0;rows=null;myState=null;if(!can(pick))pick='tower';note('');ui()}
async function enter(){
  keep();
  joined=true;const my=++run;ready=lost=false;R=lobbyR();ps=[];known.clear();had.clear();quit=0;rows=null;myState=null;const code=gameLink.code();
  join=0;try{const s=JSON.parse(tab.get('igr-in'));if(s?.c===code)join=s.t}catch{}if(!join)join=Date.now();tab.set('igr-in',JSON.stringify({c:code,t:join}));
  try{quit=tab.get('igr-quit')?.startsWith(code+':')?+tab.get('igr-quit').split(':')[1]:0}catch{}
  note('');ui();
  const l=await gameLink.open().catch(()=>null);if(my!==run){l?.close();return}
  if(!l){joined=false;note('Не получилось подключиться. Проверьте интернет и попробуйте ещё раз.');return ui()}
  link=l;l.code=code;let armed=false;
  offs=[l.onPeers(sync),l.onConnection(c=>{clearTimeout(lostT);
    if(c){lost=false;if(!armed){armed=true;push();setTimeout(()=>{if(my===run){ready=true;push();sync()}},1500)}cur?.refresh();ui()}
    else lostT=setTimeout(()=>{lost=true;cur?.refresh();ui()},armed?3000:9000)})];
  try{navigator.wakeLock?.request('screen').catch(()=>{})}catch{}
}
function leave(){const was=alone;run++;joined=alone=false;stop();offs.forEach(f=>f());offs=[];clearTimeout(lostT);link?.close();link=null;ps=[];rows=null;R=lobbyR();tab.set('igr-in','');if(!was)history.replaceState(null,'',location.pathname);note('');ui()}
let noteTxt='';const note=t=>{noteTxt=t};
async function invite(b){
  const url=gameLink.url(),old=b.textContent;
  if(navigator.share&&matchMedia('(pointer:coarse)').matches){try{await navigator.share({title:'Игротека',text:'Заходи ко мне в комнату, поиграем!',url});return}catch(e){if(e.name==='AbortError')return}}
  try{await navigator.clipboard.writeText(url);b.textContent='Ссылка скопирована';setTimeout(()=>b.textContent=old,2000)}catch{b.textContent=url;b.style.userSelect=b.style.webkitUserSelect='text';b.style.overflowWrap='anywhere'}
}

/* ---------- Экран ---------- */
const PIC={
  tower:'<svg viewBox="0 0 64 64"><path d="M14 20 33 4l19 16z" fill="#ff4f79"/><path d="M17 20h32v13H17z" fill="#ffc72c"/><path d="M13 33h34v13H13z" fill="#3f8efc"/><path d="M18 46h32v14H18z" fill="#19bfae"/><path d="M22 23h6v7h-6zM37 23h6v7h-6zM19 36h6v7h-6zM34 36h6v7h-6zM24 49h6v8h-6zM38 49h6v8h-6z" fill="#fff"/></svg>',
  cats:face(0),
  draw:'<svg viewBox="0 0 64 64"><rect x="6" y="8" width="46" height="48" rx="5" fill="#fff"/><path d="M13 44q8-22 15-8t16-14" fill="none" stroke="#e5304c" stroke-width="5" stroke-linecap="round"/><path d="M58 14 34 46l-5 9 9-5 25-31z" fill="#ffc72c"/><path d="M34 46l-5 9 9-5z" fill="#33204a"/></svg>'};
$('avs').innerHTML=NM.map((n,i)=>'<button type="button" data-a="'+i+'" style="background:'+BG[i]+'" aria-label="'+n+'">'+face(i)+'</button>').join('');
$('avs').querySelectorAll('button').forEach(b=>b.onclick=()=>{av=+b.dataset.a;ui()});
$('nick').value=name;
$('games').innerHTML=Object.keys(Games).map(k=>'<button data-g="'+k+'">'+PIC[k]+'<span><b>'+Games[k].name+'</b>'+Games[k].text+'<small hidden>Доступно в комнате с друзьями</small></span></button>').join('');
$('games').querySelectorAll('button').forEach(b=>b.onclick=()=>{pick=b.dataset.g;ui()});
function ui(){
  $('home').hidden=joined||!!cur;$('lobby').hidden=!joined||!!cur;$('end').hidden=!(cur&&rows);
  $('bar').style.display=cur&&!rows?'':'none';if(cur&&cur!==Games.tower){$('bar').hidden=false;$('bar').style.cssText='right:12px;top:calc(10px + env(safe-area-inset-top,0px))'}
  $('wave').style.display=Core.mute?'none':'';$('snd').setAttribute('aria-label',Core.mute?'Включить звук':'Выключить звук');
  if(!joined){
    const inv=gameLink.invited();$('hT').textContent=inv?'Вас ждут в комнате':'Игротека';$('enter').textContent=inv?'Войти в комнату':'Создать комнату';
    $('hP').textContent=noteTxt||(inv?'Выберите персонажа, напишите имя и заходите.':'Создайте комнату, позовите друзей по ссылке и играйте вместе с разных телефонов.');
    $('nick').placeholder=NM[av];$('avs').querySelectorAll('button').forEach((b,i)=>b.classList.toggle('on',i===av));
  }else if(!cur){
    const P=people(),h=host(),pts=totals(),full=P.findIndex(p=>p.id===me())>=MAXP,busy=R.game&&P.some(p=>p.id!==me()&&R.pl.includes(p.id)&&p.q!==R.id);
    $('rooms').innerHTML=Array.from({length:P.length>4?MAXP:4},(_,i)=>{const p=P[i];return'<div class="'+(p?'in':'')+'">'+(p?'<i style="background:'+BG[p.av]+'">'+face(p.av)+'</i><b>'+esc(p.id===me()?'Вы':p.name)+'</b><small>'+(ready?pts[p.id]?plural(pts[p.id],'балл','балла','баллов'):i===0&&!alone?'ведёт':' ':' ')+'</small>':'<i></i><b>&nbsp;</b><small>&nbsp;</small>')+'</div>'}).join('');
    $('lH').textContent=alone?'Против бота':'Комната';$('inv').hidden=alone;$('lT').textContent=alone?'Выберите игру и начинайте':lost?'Нет связи, подключаемся снова':!ready?'Подключаемся…':full?'Комната заполнена':busy?'Идёт игра «'+Games[R.game].name+'». Следующая начнётся вместе с вами':P.length<2?'Вы первый гость. Позовите друзей':h?'Выберите игру и начинайте':'Игру выбирает '+P[0].name;
    $('games').querySelectorAll('button').forEach(b=>{b.classList.toggle('on',b.dataset.g===pick);b.disabled=alone&&!can(b.dataset.g);b.querySelector('small').hidden=!b.disabled});
    $('rules').innerHTML=Games[pick].rules;
    const need=!can(pick);$('go').hidden=!h;$('go').disabled=!ready||need;$('go').textContent=need?'Нужен ещё один игрок':'Начать: '+Games[pick].name;
  }
  if(cur&&rows){
    const P=R.pl.map(id=>({id,...(people().find(p=>p.id===id)||known.get(id)||{name:'Игрок',av:0})})),pts=totals(),h=host();
    const win=rows.filter(r=>r.rank===0),w=P.find(p=>p.id===win[0].id);
    $('eT').textContent=rows.length===1?'Готово!':win.length>1?'Ничья!':win[0].id===me()?'Вы победили!':'Победа: '+w.name;
    $('eL').innerHTML=rows.map(r=>{const p=P.find(q=>q.id===r.id);return'<li><i style="background:'+BG[p.av]+'">'+face(p.av)+'</i><b>'+esc(r.id===me()?'Вы':p.name)+'</b><span>'+esc(r.val)+'</span>'+(rows.length<2?'':'<em>'+(pts[r.id]||0)+'</em>')+'</li>'}).join('');
    $('eP').textContent=rows.length<2?'':(alone?'Справа общий счёт.':'Справа общий счёт комнаты.')+(h?'':' Следующую игру запускает '+people()[0].name+'.');
    $('again').hidden=!h;$('other').textContent=h?'Другая игра':'Вернуться в комнату';
  }
}
$('hf').onsubmit=e=>{e.preventDefault();document.activeElement?.blur();enter()};
$('go').onclick=()=>launch(pick);
$('inv').onclick=e=>invite(e.currentTarget);
$('out').onclick=leave;
$('again').onclick=()=>launch(R.game);
$('other').onclick=()=>{if(!host())return back();launch(null)};
$('back').onclick=()=>{if(link)tab.set('igr-quit',link.code+':'+R.id);back()};
$('snd').onclick=()=>{Core.setMute(!Core.mute);ui()};
$('bSolo').onclick=enterAlone;
addEventListener('hashchange',()=>{if(joined&&gameLink.invited())leave();ui()});
ui();
window.__testRoom={get R(){return R},people,host,launch,get ready(){return ready},get rows(){return rows},totals};
}
