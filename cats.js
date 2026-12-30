/* Мини-игра «Коты в окнах»: у всех одинаковое расписание, побеждает самый ловкий */
{
const {$,rng,tone,face,esc,plural}=Core,LEN=30,N=12;
let ctx=null,raf=0,ev=[],t=0,last=0,score=0,over=false,oth=new Map(),open=[],sent=0,sum=false,shownT=-1;
const root=$('cats');
const HOUSE=['#ff5a52','#ffc72c','#19bfae','#ff7db6'];
const cat=(c,d,gold)=>'<svg viewBox="0 0 64 64" aria-hidden="true">'+(gold?'<path d="M18 16V3l8 6 6-8 6 8 8-6v13z" fill="#ffc72c" stroke="#c27a00" stroke-width="2"/>':'')+`<path d="M12 34 11 13 27 23zM52 34 53 13 37 23z" fill="${c}"/><ellipse cx="32" cy="40" rx="23" ry="19" fill="${c}"/><path d="M29 21h6l-3 9zM20 24l6-1-2 7zM44 24l-6-1 2 7z" fill="${d}"/><circle cx="21" cy="37" r="4" fill="#33204a"/><circle cx="43" cy="37" r="4" fill="#33204a"/><path d="M29 43h6l-3 4z" fill="#ff7da0"/><path d="M8 42l10 1M8 49l10-2M56 42l-10 1M56 49l-10-2" stroke="${d}" stroke-width="2"/><ellipse cx="18" cy="60" rx="7" ry="5" fill="${c}"/><ellipse cx="46" cy="60" rx="7" ry="5" fill="${c}"/></svg>`;
const cactus='<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M25 48V18a7 7 0 0 1 14 0v30zM12 24v8a9 9 0 0 0 9 9h5v-7h-4a3 3 0 0 1-3-3v-7a3.500 3.500 0 0 0-7 0zM52 20v8a9 9 0 0 1-9 9h-5v-7h4a3 3 0 0 0 3-3v-7a3.500 3.500 0 0 1 7 0z" fill="#2f9e4f"/><path d="M32 16v28M28 24h-2M38 30h-2M28 36h-2" stroke="#bff0b0" stroke-width="2"/><circle cx="32" cy="10" r="6" fill="#ff4f79"/><path d="M18 47h28l-4 17H22z" fill="#c9632f"/></svg>';
const ART=[cat('#ff9130','#c9600c'),cat('#d9d3e6','#8f83a6'),cat('#ffe9a8','#d99a1c',1),cactus],PTS=[1,1,3,-2];
root.innerHTML='<div class="top"><div class="sc"><span>Вы</span> <b id="cS">0</b></div><div id="cT"></div></div><div id="cO"></div><div id="cH"><svg class="roof" viewBox="0 0 300 50" preserveAspectRatio="none" aria-hidden="true"><path d="M0 50 40 4h220l40 46z" fill="#7a53d9"/><path d="M0 50h300v-7H7z" fill="#5f3bbd"/></svg>'+Array.from({length:4},(_,r)=>'<div class="fl" style="background:'+HOUSE[r]+'">'+[0,1,2].map(c=>'<button class="wd" data-w="'+(r*3+c)+'" aria-label="Окно"><i></i><em></em></button>').join('')+'</div>').join('')+'</div>';
const W=[...root.querySelectorAll('.wd')];
W.forEach((b,i)=>b.addEventListener('pointerdown',e=>{e.preventDefault();tap(i)}));
function plan(seed){
  const r=rng(seed),busy=Array(N).fill(0),a=[];
  for(let q=.4;q<LEN-1;){const d=1.25-.5*q/LEN,free=busy.map((b,i)=>b<q?i:-1).filter(i=>i>=0);
    if(free.length){const w=free[Math.floor(r()*free.length)],z=r(),k=z<.09?2:z<.3?3:z<.65?0:1,l=k===2?d*.75:d;a.push({q,w,k,e:q+l});busy[w]=q+l+.25}
    q+=.62-.33*q/LEN}
  return a;
}
function tap(w){
  const o=open[w];if(!o||over||t<0)return;open[w]=null;o.hit=true;const p=PTS[o.k];score=Math.max(0,score+p);
  const b=W[w];b.className='wd '+(p>0?'good':'bad');b.children[1].textContent=(p>0?'+':'−')+Math.abs(p);
  p<0?tone(120,.25,'sawtooth',.12):tone(p===3?990:620+score*4%300,.12,'triangle',.16);
  $('cS').textContent=score;push();
}
const push=()=>{sent=t;ctx.send({s:score,e:Math.round(Math.max(0,t)*10)/10,d:over?1:0})};
function others(){$('cO').innerHTML=ctx.players.filter(p=>p.id!==ctx.me).map(p=>'<span class="'+(ctx.present(p.id)?'':'off')+'">'+face(p.av)+(oth.get(p.id)?.s||0)+'</span>').join('')}
function frame(now){
  if(!ctx)return;const dt=Math.min(.25,(now-last)/1000||0);last=now;t+=dt;
  const s=Math.ceil(t<0?-t:Math.max(0,LEN-t));if(s!==shownT){shownT=s;$('cT').textContent=t<0?'Готовьтесь: '+s:s+' с';if(t<0)tone(440,.1)}
  if(t>=0&&!over){
    for(const o of ev){if(!o.on&&t>=o.q&&t<o.e){o.on=true;open[o.w]=o;const b=W[o.w];b.className='wd up';b.children[0].innerHTML=ART[o.k];b.children[1].textContent=''}
      if(o.on&&!o.off&&t>=o.e){o.off=true;if(open[o.w]===o){open[o.w]=null;W[o.w].className='wd'}}}
    if(ctx.mode==='bot')for(const o of ev)if(o.bot&&t>=o.bot){o.bot=0;const v=[...oth.values()][0];v.s=Math.max(0,v.s+PTS[o.k]);others()}
    if(t-sent>1.5)push();
    if(t>=LEN){over=true;open=[];W.forEach(b=>b.className='wd');push()}
  }
  if(over&&!sum&&(t>LEN+5||t>LEN+.8&&ctx.players.every(p=>p.id===ctx.me||!ctx.present(p.id)||oth.get(p.id)?.d))){
    sum=true;const r=ctx.players.map(p=>({id:p.id,n:p.id===ctx.me?score:oth.get(p.id)?.s||0})).sort((a,b)=>b.n-a.n);
    Core.chord();ctx.end(r.map(q=>({id:q.id,rank:r.findIndex(z=>z.n===q.n),val:plural(q.n,'очко','очка','очков')})));
  }
  raf=requestAnimationFrame(frame);
}
Games.cats={
  name:'Коты в окнах',min:1,text:'Ловите котов, пока они не спрятались. 30 секунд.',
  rules:'<p>Нажимайте на котов, которые выглядывают из окон. Кот даёт 1 очко, кот в короне 3 очка, а кактус отнимает 2. У всех игроков коты появляются одинаково.</p>',
  start(c){ctx=c;ev=plan(c.seed);oth=new Map();
    if(c.mode==='bot'){const b=c.players.find(p=>p.id!==c.me);oth.set(b.id,{s:0,d:1});for(const o of ev)if(PTS[o.k]>0?Math.random()<.68:Math.random()<.08)o.bot=o.q+.35+Math.random()*.4}
    open=[];score=0;over=sum=false;shownT=-1;t=-3;sent=0;
    const o=c.saved;if(o&&Number.isInteger(o.s)&&o.e>0){score=o.s;t=o.e;sent=t}
    W.forEach(b=>b.className='wd');$('cS').textContent=score;root.hidden=false;others();last=performance.now();cancelAnimationFrame(raf);raf=requestAnimationFrame(frame)},
  stop(){ctx=null;cancelAnimationFrame(raf);root.hidden=true},
  on(pid,st){if(!st)return;const s=Number(st.s);if(Number.isInteger(s)&&s>=0&&s<500)oth.set(pid,{s,d:st.d===1});others()},
  refresh(){if(ctx)others()}
};
window.__testCats=()=>({open,tap,get score(){return score},get t(){return t}});
}
