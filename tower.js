/* Мини-игра «Башня»: всё поле на одном экране, две башни, краны, огонь, лёд и молния.
   Экран: точки рисунка шириной 941 (D-точки). Башня: свои единицы, ось y вверх от постамента, финиш на высоте 1000. Физику считает planck.js. */
{
const {$,plural,tone,face}=Core,cv=$('cv'),g=cv.getContext('2d');
const GOAL=30,TOP=1000,UNIT=TOP/GOAL,M=50,AMP=115,GAP=85,GRAV=900,DRIFT=.35,PLINTH=148,CELL=45,PX=225,EMAX=9,FREEZE=3,HOLD=6,STAY=3,calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const MAGIC=[
  {name:'Огонь',cost:5,txt:'сбивает у соперника верхний этаж'},
  {name:'Лёд',cost:4,txt:'замораживает кран соперника на 3 секунды'},
  {name:'Молния',cost:3,txt:'кран соперника качается почти вдвое быстрее, 3 этажа'}];
const HUE=[null,352];

/* ---------- Картинки ---------- */
const IMG={},NAMES='rooms plate0 plate1 cup flag crane hook clamp base ice bolt fire panel g1 g2 g3 far ground'.split(' ');let loading=null,loaded=0;
const load=()=>loading??=Promise.all(NAMES.map(n=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>{IMG[n]=i;loaded++;ok()};i.onerror=()=>no(Error(n));i.src='art/'+n+'.webp'}))).catch(e=>{loading=null;throw e});
const dyed={};
function dye(name,c){ // синие крыши, флаги и гербы перекрашиваем в цвет игрока; 'ice' делает этаж заиндевевшим
  if(!c)return IMG[name];const key=name+c;if(dyed[key])return dyed[key];
  const im=IMG[name],q=document.createElement('canvas');q.width=im.width;q.height=im.height;const x=q.getContext('2d',{willReadFrequently:true});x.drawImage(im,0,0);
  const d=x.getImageData(0,0,q.width,q.height),a=d.data,ice=c==='ice',h=ice?0:HUE[c]/60;
  for(let i=0;i<a.length;i+=4){if(!a[i+3])continue;const r=a[i],G=a[i+1],b=a[i+2];
    if(ice){const l=(r*.35+G*.45+b*.2);a[i]=l*.62+38;a[i+1]=l*.78+62;a[i+2]=Math.min(255,l*.8+100);continue}
    const mx=Math.max(r,G,b),mn=Math.min(r,G,b),C=mx-mn;if(b!==mx||C<mx*.38||C<22||r>G*1.45+8)continue;
    const o=HUE[c]===46?mx*1.05:mx,m=o-C,X=C*(1-Math.abs(h%2-1)),t=h<1?[C,X,0]:h<2?[X,C,0]:h<3?[0,C,X]:h<4?[0,X,C]:h<5?[X,0,C]:[C,0,X];
    a[i]=t[0]+m;a[i+1]=t[1]+m;a[i+2]=t[2]+m}
  x.putImageData(d,0,0);return dyed[key]=q;
}

/* ---------- Формы из комнат. c: клетки [x,y вниз], t: комнаты (0 окно, 1 цветы, 2 луна, 3 книги, 4 кот, 5 лилия, 6 глобус), p: как часто выпадает ---------- */
const KINDS=[
  {name:'Прямоугольник',p:18,c:[[0,0],[1,0],[2,0]],t:[1,2,3]},
  {name:'Квадрат',p:18,c:[[0,0],[1,0],[0,1],[1,1]],t:[0,3,4,2]},
  {name:'Г-образный',p:15,c:[[0,0],[0,1],[0,2],[1,2]],t:[0,3,2,1]},
  {name:'Т-образный',p:15,c:[[0,0],[1,0],[2,0],[1,1]],t:[0,2,3,1]},
  {name:'Z-образный',p:10,hard:1,c:[[0,0],[1,0],[1,1],[2,1]],t:[0,2,3,1]},
  {name:'Ступенька',p:10,c:[[0,0],[0,1],[1,1],[0,2],[1,2],[2,2]],t:[0,3,2,1,4,6]},
  {name:'П-образный',p:8,hard:1,c:[[0,0],[1,0],[2,0],[0,1],[2,1]],t:[0,2,0,3,3]},
  {name:'Крест',p:6,hard:1,c:[[1,0],[0,1],[1,1],[2,1],[1,2]],t:[0,2,3,5,1]}];
for(const k of KINDS){ // клетки вокруг середины фигуры; соседние по горизонтали сливаются в один контур, чтобы блоки не цеплялись за стыки
  const w=Math.max(...k.c.map(a=>a[0]))+1,h=Math.max(...k.c.map(a=>a[1]))+1;k.f=[];
  k.m=k.c.map(([x,y])=>[(x+.5-w/2)*CELL,(h/2-y-.5)*CELL]);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(k.c.some(a=>a[0]===x&&a[1]===y)){const a=x;while(k.c.some(c=>c[0]===x+1&&c[1]===y))x++;const l=(a-w/2)*CELL,q=(x+1-w/2)*CELL,b=(h/2-y-1)*CELL;k.f.push([[l,b],[q,b],[q,b+CELL],[l,b+CELL]])}
}
for(const k of KINDS){
  // четыре поворота по часовой стрелке: контуры, габариты, центр тяжести
  k.r=[0,1,2,3].map(r=>{
    const c=[1,0,-1,0][r],n=[0,-1,0,1][r],f=k.f.map(q=>q.map(([x,y])=>[x*c-y*n,x*n+y*c])),P=f.flat(),xs=P.map(a=>a[0]),ys=P.map(a=>a[1]);let A=0,m=0;
    for(const q of f){let a=0,x=0;q.forEach((p,i)=>{const o=q[(i+1)%q.length],z=p[0]*o[1]-o[0]*p[1];a+=z;x+=(p[0]+o[0])*z});A+=Math.abs(a);m+=x/3*Math.sign(a)}
    const q=k.m.map(([x,y])=>[x*c-y*n,x*n+y*c]);
    return{f,m:q.map(([x,y])=>[x,y,q.some(o=>Math.abs(o[0]-x)<1&&Math.abs(o[1]-y-CELL)<1)?0:1]),x0:Math.min(...xs),x1:Math.max(...xs),y0:Math.min(...ys),y1:Math.max(...ys),com:m/A};
  });
}
// низ и верх выпуклого контура на вертикали x
function span(q,x){let lo=1e9,hi=-1e9;for(let i=0;i<q.length;i++){const a=q[i],b=q[(i+1)%q.length];if(Math.min(a[0],b[0])>x||Math.max(a[0],b[0])<x)continue;const y=a[0]===b[0]?[a[1],b[1]]:[a[1]+(b[1]-a[1])*(x-a[0])/(b[0]-a[0])];lo=Math.min(lo,...y);hi=Math.max(hi,...y)}return hi<lo?null:[lo,hi]}
const spanAll=(F,x)=>{let r=null;for(const q of F){const s=span(q,x);if(s)r=r?[Math.min(r[0],s[0]),Math.max(r[1],s[1])]:s}return r};
let order=[];
function makeOrder(seed){ // у всех игроков один и тот же порядок форм; сложные не идут подряд
  const R=Core.rng(seed),sum=KINDS.reduce((a,k)=>a+k.p,0);order=[];let hard=2;
  for(let i=0;i<400;i++){let k=0;if(i)do{let z=R()*sum;k=0;while((z-=KINDS[k].p)>0&&k<7)k++}while(KINDS[k].hard&&hard<2);hard=KINDS[k].hard?0:hard+1;order.push([k,Math.floor(R()*2)])}
}
const kindAt=n=>order[n%order.length];

/* ---------- Состояние. S: n бросков, s серия точных, c энергия, fx эффекты, h высота башни, rot поворот груза, up груз на кране, w время победы. L: блоки ---------- */
const fresh=()=>({n:0,s:0,c:0,fx:{ice:0,fast:0,shield:0},h:0,rot:0,up:1,w:0});
const mk=()=>({S:fresh(),L:[],W:null,acc:0,pend:null,hold:0,lost:0,warn:0,bits:[],anim:[],inc:[],end:-1,swing:0,ph:0,shake:0,ice:0,hy:GAP,ra:0,hook:0,bot:{}});
let B=[mk(),mk()],mode=null,ctx=null,raf=0,foe=1,out=[],aid=0,cd=0,cdN=0,T=0,W=0,H=0,D=1,clock=0,last=0,sent=0,paused=false,endShown=false,zoom=1,GY=0,s=1,ox=0,DH=1672,top=0,low=0,K=1;
const floors=b=>Math.min(GOAL,Math.floor(b.S.h/UNIT+.02));
const winner=()=>{let r=-1;B.forEach((b,i)=>{const w=b.S.w;if(w&&(r<0||w<B[r].S.w||w===B[r].S.w&&b.ord<B[r].ord))r=i});return r};
// магия летит в того из соперников, кто сейчас выше всех
const rival=(i=0)=>{let r=-1;B.forEach((b,j)=>{if(j!==i&&!(mode==='net'&&!ctx.present(b.id))&&(r<0||b.S.h>B[r].S.h))r=j});return r};

/* ---------- Физика ---------- */
function world(b){
  const V=planck.Vec2,w=b.W=new planck.World({gravity:V(0,-GRAV/M),allowSleep:true});
  const st=(x,y,hx,hy)=>{const o=w.createBody();o.createFixture({shape:new planck.Box(hx/M,hy/M),friction:.95});o.setPosition(V(x/M,y/M));return o};
  st(0,-9,PLINTH,9);w.soil=st(0,-68,3000,50);
}
function put(b,id,x,y,a,rot=0,vx=0,vy=0){
  const [k,v]=kindAt(id),q={id,k,v,rot,x,y,a,dead:0,fz:0};b.L.push(q);
  if(b.W){q.o=b.W.createBody({type:'dynamic',position:{x:x/M,y:y/M},angle:a,linearDamping:.05,angularDamping:.6});for(const f of KINDS[k].f)q.o.createFixture({shape:new planck.Polygon(f.map(p=>({x:p[0]/M,y:p[1]/M}))),density:1,friction:.9,restitution:0});q.o.setLinearVelocity({x:vx/M,y:vy/M})}
  return q;
}
const kill=(b,q)=>{if(q.o){b.W.destroyBody(q.o);q.o=null}b.L=b.L.filter(z=>z!==q)};
const shapeOf=q=>{const c=Math.cos(q.a),n=Math.sin(q.a);return KINDS[q.k].f.map(f=>f.map(([x,y])=>[q.x+x*c-y*n,q.y+x*n+y*c]))};
const topOf=q=>Math.max(...shapeOf(q).flat().map(p=>p[1]));
const speedOf=q=>{const v=q.o.getLinearVelocity();return Math.hypot(v.x,v.y)*M+Math.abs(q.o.getAngularVelocity())*40};
const alive=b=>b.L.filter(q=>!q.dead);
const highest=b=>{let r=null,h=-1e9;for(const q of alive(b)){if(b.pend?.q===q&&!b.pend.hit)continue;const t=topOf(q);if(t>h){h=t;r=q}}return r&&{q:r,h}};
const tilt=a=>{const z=Math.PI/2;return Math.abs(a-Math.round(a/z)*z)};
function simulate(b,i,dt){
  b.acc=Math.min(.1,b.acc+dt);let moved=false;
  while(b.acc>=1/60){b.acc-=1/60;b.W.step(1/60,10,6)}
  for(const q of b.L.slice()){
    const p=q.o.getPosition();q.x=p.x*M;q.y=p.y*M;q.a=q.o.getAngle();if(q.o.isAwake()&&!q.fz)moved=true;
    let onSoil=false,touch=false;for(let e=q.o.getContactList();e;e=e.next)if(e.contact.isTouching()){touch=true;if(e.other===b.W.soil)onSoil=true}
    q.touch=touch;
    if(!q.dead&&(onSoil||q.y<-30)){q.dead=.01;puff(b,q.x,-14,9,['#6f8f3a','#4c6b2c','#8a6a4a'],90);if(b.pend?.q!==q)b.lost++}
    if(q.dead&&(q.dead+=dt)>1.1){puff(b,q.x,q.y,8,['#cbb7d6','#9c86b0'],90);kill(b,q);moved=true}
  }
  const p=b.pend,me=i===0,v=me?1:.2;
  if(p){
    p.t+=dt;const q=p.q;
    if(!p.hit&&(q.touch||q.dead)){p.hit=p.t;b.shake=.12;puff(b,q.x,Math.max(0,q.y+KINDS[q.k].r[p.rot].y0),9,['#cbb7d6','#9c86b0','#e8dcee'],100);tone(190,.12,'square',.08*v);tone(110,.2,'triangle',.22*v,.02)}
    if(p.hit&&p.t-p.hit>.35||p.t>3)ready(b);
    if(q.dead||!b.L.includes(q)){b.pend=null;ready(b);b.S.s=0;tone(150,.4,'sawtooth',.1*v);if(me&&winner()<0)pop('Мимо!')}
    else if(p.hit&&(speedOf(q)<9&&(p.still=(p.still||0)+dt)>.12||p.t-p.hit>1.6))settle(b,i);
  }
  if(b.lost){b.lostT=(b.lostT||0)+dt;if(b.lostT>.12){tone(95,.5,'sawtooth',.12*v);tone(55,.7,'square',.1*v,.2);b.shake=.4;b.S.s=0;if(me&&winner()<0)pop('Рухнуло!');b.lost=0;b.lostT=0}}
  // раствор схватывается: под шестью верхними блоками башня становится монолитной
  const A=alive(b).sort((a,c)=>c.y-a.y);A.forEach((q,n)=>{if(n>=HOLD&&!q.fz&&speedOf(q)<4&&tilt(q.a)<.5){q.fz=1;q.o.setStatic()}});
  if(me&&(b.warn-=dt)<0&&moved&&!b.pend&&A.slice(0,HOLD).some(q=>!q.fz&&tilt(q.a)>.06&&speedOf(q)>5)){b.warn=4;pop('Кренится!');tone(240,.5,'sawtooth',.04)}
  const still=A.every(q=>q.fz||speedOf(q)<14||p?.q===q&&!p.hit),h=highest(b);
  if(still||!h||h.h<b.S.h)b.S.h=h&&h.q.y>-20?Math.max(0,Math.round(h.h)):0;
  if(b.hold>=STAY&&winner()<0){b.S.w=Math.max(1,Math.round(T*1000));b.end=0;if(me)send();ui()}
  if(me&&mode==='net'&&(moved||b.moved)&&clock-sent>.2)send();
  b.moved=moved;
}
function ready(b){if(b.S.up)return;b.S.up=1;b.S.rot=0;b.ra=0;b.swing=0;b.ph=0}
function settle(b,i){ // блок лёг: считаем энергию и точность
  const {q}=b.pend,S=b.S,me=i===0;b.pend=null;ready(b);
  // точно: стоит ровно и почти весь низ лежит на других блоках без щелей
  const F=shapeOf(q),rest=alive(b).filter(z=>z!==q).flatMap(shapeOf);let all=0,on=0,ok=0;
  for(let x=q.x-70;x<=q.x+70;x+=4){const m=spanAll(F,x+.01);if(!m)continue;all++;let t=-1e4;for(const f of rest){const c=span(f,x+.01);if(c&&c[1]<m[0]+8)t=Math.max(t,c[1])}if(m[0]-t<4){ok++;on++}else if(m[0]<4)ok++}
  const good=tilt(q.a)<.035&&ok>=all*.88&&on>=all*.5;
  if(good){S.s++;S.c+=2;if(S.s%3===0)S.fx.shield=1;if(me)pop(S.s%3===0?'Точно! Щит готов':S.s>1?'Точно! ×'+S.s:'Точно!');[0,4,7].forEach((n,j)=>tone(440*2**((n+Math.min(S.s,8))/12),.22,'triangle',.16*(me?1:.2),j*.06));puff(b,q.x,q.y,14,['#ffe9a8','#ffc72c','#fff'],130)}
  else{S.s=0;S.c++}
  S.c=Math.min(EMAX,S.c);if(S.fx.fast)S.fx.fast--;if(me)send();ui();
}

/* ---------- Кран ---------- */
const speed=S=>(1.25+Math.min(S.h/TOP,1)*.6)*(S.fx.fast?1.85:1);
const phase=b=>b.ph+(b.S.n%2?Math.PI/2:-Math.PI/2);
const swingX=b=>AMP*Math.sin(phase(b));
const pivotY=()=>top+226,floorY=()=>DH-low-211-105,lineY=()=>top+395;
const load_=b=>KINDS[kindAt(b.S.n)[0]].r[b.S.rot%4];
function lift(b){const r=load_(b),t=b.S.h,PV=(floorY()-pivotY())/K;return Math.max(t+8,Math.min(t+GAP,PV-80-(r.y1-r.y0)))} // высота низа груза
function aim(b){const x=swingX(b),v=AMP*Math.cos(phase(b))*speed(b.S)*DRIFT,h=Math.max(0,b.hy-b.S.h),t=(-60+Math.sqrt(3600+2*GRAV*h))/GRAV;return{x,v,land:x+v*t}}
const canDrop=i=>{const b=B[i];return !!mode&&!paused&&b.S.up&&!b.hold&&cd<=0&&b.swing>.2&&!b.S.fx.ice&&winner()<0&&(mode!=='net'||i===0)};
function drop(i,at){
  if(!canDrop(i))return;const b=B[i],S=b.S,a=aim(b),r=load_(b);if(b.pend)settle(b,i);
  const q=put(b,S.n,at??a.x,b.hy-r.y0,-S.rot%4*Math.PI/2,S.rot%4,at===undefined?a.v:0,-60);b.pend={q,t:0,hit:0,rot:S.rot%4};b.hook=.5;
  S.n++;S.up=0;if(i===0){tone(330,.08,'sine',.12);send()}ui();
}
function turn(i,n=1){const b=B[i];if(!mode||paused||!b.S.up||b.S.fx.ice||winner()>=0)return;b.S.rot=(b.S.rot+n)%4;b.ra-=n;if(i===0){tone(520,.06,'triangle',.12);send()}}

/* ---------- Бот: ищет поворот и место, где у блока самая широкая опора ---------- */
function plan(b){
  const N=80,F=alive(b).flatMap(shapeOf),P=[];for(let c=-N;c<=N;c++){const x=c*2.5+.01,t=spanAll(F,x);P.push(Math.max(t?t[1]:-1e4,Math.abs(x)<=PLINTH?0:-1e4))}
  let best=null;const R=KINDS[kindAt(b.S.n)[0]].r;
  R.forEach((r,rot)=>{
    const pr=[];for(let c=-40;c<=40;c++)pr.push(spanAll(r.f,c*2.5+.01));
    for(let c=-34;c<=34;c++){
      let y=-1e4;pr.forEach((q,j)=>{if(q){const t=P[N+c+j-40]??-1e4;y=Math.max(y,t-q[0])}});if(y<-500)continue;
      let lo=1e9,hi=-1e9,up=-1e4;pr.forEach((q,j)=>{if(!q)return;const t=P[N+c+j-40]??-1e4,x=(c+j-40)*2.5;if(y+q[0]-t<1.5){lo=Math.min(lo,x);hi=Math.max(hi,x)}up=Math.max(up,y+q[1])});
      const cx=c*2.5+r.com,m=Math.min(cx-lo,hi-cx);let flat=0;pr.forEach(q=>{if(q&&up-y-q[1]<2)flat+=2.5});
      const v=Math.min(m,34)+Math.min(flat,90)*.3-Math.abs(cx)*.35+(rot===0?1:0);if(!best||v>best.v)best={v,rot,x:c*2.5};
    }
  });return best||{rot:0,x:0};
}
function bot(dt){
  const b=B[1],o=b.bot,x0=o.at??0,x1=o.at=aim(b).land;
  if(canDrop(1)){
    if(o.n!==b.S.n){o.n=b.S.n;o.wait=.7+Math.random()*1.2;const p=plan(b),q=()=>Math.random()+Math.random()+Math.random()-1.5;o.rot=p.rot;o.x=Math.max(-105,Math.min(105,p.x+q()*18*(b.S.fx.fast?1.8:1)))}
    o.wait-=dt;if(b.S.rot!==o.rot){if(o.wait<.5){turn(1);o.wait=.8}}
    else if(o.wait<0&&(x0-o.x)*(x1-o.x)<=0)drop(1);
  }
  if(cd<=0&&b.S.c>=(o.want??=3+Math.floor(Math.random()*3))){o.use=(o.use??1+Math.random()*3)-dt;if(o.use<0){const k=[0,1,2].filter(k=>MAGIC[k].cost<=b.S.c);cast(1,k[Math.floor(Math.random()*k.length)]);o.use=o.want=undefined}}
}
const send=()=>{if(mode==='net'){sent=clock;ctx.send({b:enc(B[0]),a:out})}};

/* ---------- Магия ---------- */
function cast(i,k){
  const S=B[i].S,m=MAGIC[k];if(!mode||paused||cd>0||winner()>=0||S.c<m.cost)return;
  const to=rival(i);if(to<0)return pop('Соперников сейчас нет');
  S.c-=m.cost;
  if(mode==='net'){out=[...out,[++aid,k,B[to].id]].slice(-6);foe=to;B[to].anim.push({k,t:0})}
  else hit(to,k);
  if(i===0){pop(B.length>2?m.name+': '+B[to].name:m.name+'!');send()}
  k===0?tone(200,.4,'sawtooth',.1):k===1?[0,1,2].forEach(j=>tone(1200+j*300,.15,'sine',.08,j*.07)):tone(90,.3,'square',.1);ui();
}
function hit(i,k,by){const b=B[i];if(b.S.w)return;b.anim.push({k,t:0});b.inc.push({k,by,t:k===0?.55:.2})} // удар приходит, когда долетит
function strike(i,k,by){
  const b=B[i],S=b.S,mine=i===0;if(S.w)return;const say=t=>{if(mine)pop(t+(by&&B.length>2?' от: '+by:''))};
  if(S.fx.shield){S.fx.shield=0;if(mine)pop('Щит спас!');tone(700,.2,'triangle',.14)}
  else if(k===0){
    const h=highest(b);if(h){if(b.pend?.q===h.q){b.pend=null;ready(b)}burst(b,h.q.x,h.q.y);kill(b,h.q);
      for(const q of alive(b))if(!q.fz&&h.q.y-q.y<110){q.o.setAwake(true);q.o.setLinearVelocity({x:(Math.random()-.5)*50/M,y:0})}}
    b.shake=.6;say('Огонь!');tone(70,.5,'sawtooth',.16)}
  else if(k===1){S.fx.ice=1;b.ice=FREEZE;say('Лёд!');tone(1500,.3,'sine',.08)}
  else{S.fx.fast=3;b.shake=.3;say('Молния!');tone(60,.5,'square',.12)}
  if(mine)send();ui();
}
function puff(b,x,y,n,c,w){if(calm)return;for(let j=0;j<n;j++){const u=j/(n-1)-.5;b.bits.push({x:x+u*w,y,vx:u*150,vy:40+Math.random()*90,c:c[j%c.length],z:4+Math.random()*4})}}
function burst(b,x,y){if(calm)return;for(let j=0;j<28;j++)b.bits.push({x:x+(Math.random()-.5)*110,y:y+(Math.random()-.5)*40,vx:(Math.random()-.5)*420,vy:80+Math.random()*260,c:['#ffd23c','#ff8a1c','#d9341c','#7a4a2a'][j%4],z:5+Math.random()*8})}

/* ---------- Сцена ---------- */
const probe=document.createElement('div');probe.style.cssText='position:fixed;visibility:hidden;padding:env(safe-area-inset-top,0px) 0 env(safe-area-inset-bottom,0px)';document.body.append(probe);
function size(){
  D=Math.min(devicePixelRatio||1,2.5);W=innerWidth;H=innerHeight;cv.width=Math.round(W*D);cv.height=Math.round(H*D);
  const v=Math.min(W,H*.64),c=getComputedStyle(probe);s=v/941;ox=(W-v)/2;DH=H/s;top=(parseFloat(c.paddingTop)||0)/s;low=(parseFloat(c.paddingBottom)||0)/s*.7;K=(floorY()-lineY())/TOP;if(mode)ui();
}
const text=(t,x,y,z,a='center')=>{g.font='700 '+z+'px "Pixelify Sans",Rubik,sans-serif';g.textAlign=a;g.textBaseline='middle';g.lineJoin='round';g.lineWidth=z*.2;g.strokeStyle='#1c0b30';g.strokeText(t,x,y);g.fillStyle='#fff3cf';g.fillText(t,x,y)};
function rope(x0,y0,x1,y1,w){
  g.lineCap='round';g.strokeStyle='#2a1420';g.lineWidth=w+4;g.beginPath();g.moveTo(x0,y0);g.lineTo(x1,y1);g.stroke();
  g.strokeStyle='#d9a25a';g.lineWidth=w;g.stroke();g.lineCap='butt';g.setLineDash([3,5]);g.strokeStyle='#8f5a2c';g.stroke();g.setLineDash([]);
}
// комнаты стоят ровно при любом повороте фигуры: rot выбран до сброса, а всё, что сверх него, это уже падение
function block(k,v,rot,c,x,y,a,z){
  const im=dye('rooms',c),K_=KINDS[k],t=v?[...K_.t].reverse():K_.t,w=CELL*z;g.save();g.translate(x,y);g.rotate(a);
  K_.r[rot].m.forEach(([X,Y,roof],i)=>{const l=X*z-w/2,u=-Y*z-w/2;g.drawImage(im,t[i]*74,0,72,72,l,u,w+.4,w+.4);if(roof)g.drawImage(im,7*74,0,72,15,l,u,w+.4,w*15/72)});
  g.restore();
}
function tower(b,cx,c){
  const z=K*zoom,sh=b.shake>0&&!calm?Math.sin(clock*70)*7*b.shake*2:0,X=u=>cx+sh+u*z,Y=u=>GY-u*z,A=alive(b).sort((a,q)=>a.y-q.y),tq=highest(b),tx=X(tq?tq.q.x:0),ty=Y(b.S.h);
  const bw=PLINTH*2*z/.97;g.drawImage(IMG.base,cx-bw/2,GY-2*zoom,bw,bw*48/IMG.base.width+8*zoom);
  const cold=b.S.fx.ice?new Set(A.slice(-2)):null;
  for(const q of b.L){g.globalAlpha=q.dead>.6?Math.max(0,1-(q.dead-.6)/.5):1;block(q.k,q.v,q.rot,cold?.has(q)?'ice':c,X(q.x),Y(q.y),-q.a-q.rot*Math.PI/2,z)}g.globalAlpha=1;
  if(b.S.fx.ice){const q=.36*zoom;g.drawImage(IMG.ice,tx-190*q,ty-300*q+(calm?0:Math.sin(clock*2)*2),384*q,480*q)}
  if(b.S.fx.shield){g.globalAlpha=.55+.25*Math.sin(clock*4);g.strokeStyle='#ffd76b';g.lineWidth=6*zoom;for(let j=0;j<11;j++){g.beginPath();g.arc(tx,ty+36*zoom,88*zoom,Math.PI*(1.06+j*.08),Math.PI*(1.11+j*.08));g.stroke()}g.globalAlpha=1}
  if(b.end>.2){const p=Math.min(1,(b.end-.2)/.3),h=100*zoom*p,y=ty+3;g.fillStyle='#2a1420';g.fillRect(tx-4*zoom,y-h,8*zoom,h);g.fillStyle='#c98a3c';g.fillRect(tx-2*zoom,y-h,4*zoom,h);const f=IMG.flag;g.save();g.translate(tx,y-h);g.scale(1+Math.sin(clock*4)*.06,1);g.drawImage(f,8,4,74,44,0,0,74*zoom,44*zoom);g.restore()}
  for(const q of b.bits){g.fillStyle=q.c;const w=q.z*zoom;g.fillRect(X(q.x)-w/2,Y(q.y)-w/2,w,w)}
  const from=b===B[0]?1:-1;
  for(const a of b.anim){
    if(a.k===0&&a.t<.68){const p=Math.min(1,a.t/.55),x=tx+from*(1-p)*(941-2*PX),y=ty+20-Math.sin(p*Math.PI)*110-(1-p)*60,an=Math.atan2(-Math.cos(p*Math.PI)*Math.PI*110+60,941-2*PX);
      g.globalAlpha=a.t>.55?1-(a.t-.55)/.13:1;g.save();g.translate(x,y);g.scale(-from*.5,.5);g.rotate(an-.55);g.drawImage(IMG.fire,-305,-215);g.restore();g.globalAlpha=1}
    if(a.k===2&&a.t<.8){const p=a.t<.12?a.t/.12:1,q=.55;g.globalAlpha=a.t>.6?(.8-a.t)/.2:p;const im=IMG.bolt;if(a.t<.12||Math.sin(a.t*60)<-.6)g.drawImage(im,0,0,364,156,tx-178*q,ty-295*q,364*q,156*q);else g.drawImage(im,tx-178*q,ty-295*q,364*q,397*q);g.globalAlpha=1}
  }
}
function crane(b,cx,c){
  const im=dye('crane',c),q=.62,y=top+118,right=cx>470;
  g.save();if(right){g.translate(941,0);g.scale(-1,1)}
  for(let j=y+800*q;j<GY-4;j+=118)g.drawImage(im,0,610,80,190,0,j,80*q,Math.min(118,GY-4-j));
  g.drawImage(im,0,0,516,800,0,y,516*q,800*q);g.restore();
  if(winner()>=0)return;
  const py=pivotY(),S=b.S,wy=py+20;
  if(!S.up||b.hold){const h=Math.max(0,b.hook)/.5,y1=wy+60+h*60;rope(cx,wy,cx,y1-14,6);g.drawImage(IMG.hook,cx-15,y1-20,30,41);return}
  const [k,v]=kindAt(S.n),r=load_(b),x=cx+swingX(b)*K,t=-swingX(b)/AMP*.1*(calm?0:1),bot=GY-b.hy*K,cyy=bot+r.y0*K,ty=cyy-r.y1*K,hy=Math.max(wy+42,ty-46);
  const hx=cx+(x-cx)*Math.min(1,(hy-wy)/Math.max(1,cyy-wy));
  rope(cx+(hx-cx)*.02,wy,hx,hy-18,6);
  const w=(r.x1-r.x0)/2,mid=(r.x0+r.x1)/2;
  g.save();g.translate(x,cyy);g.rotate(t);
  const ends=[-1,1].map(u=>{for(let f=.7;f>=0;f-=.1){const X=mid+u*w*f,p=spanAll(r.f,X);if(p)return[X*K,-p[1]*K]}});
  g.restore();
  for(const [X,Y] of ends)rope(hx,hy+14,x+X*Math.cos(t)-Y*Math.sin(t),cyy+X*Math.sin(t)+Y*Math.cos(t),4);
  g.drawImage(IMG.hook,hx-15,hy-20,30,41);
  block(k,v,S.rot%4,S.fx.ice?'ice':c,x,cyy,t+b.ra*Math.PI/2,K);
  if(S.fx.fast&&!calm){g.strokeStyle='#ffe066';g.lineWidth=3;for(let j=0;j<4;j++){let X=x+(((clock*7|0)*37+j*91)%120-60),Y=cyy-30+(j*23)%60;g.beginPath();g.moveTo(X,Y);for(let n=0;n<3;n++){X+=(((clock*9|0)+n*7+j*3)%5-2)*6;Y+=8;g.lineTo(X,Y)}g.stroke()}}
  // золотая стрелка: куда опускать
  const ay=GY-b.S.h*K-26+(calm?0:Math.sin(clock*5)*4),ax=cx+(highest(b)?.q.x||0)*K;if(b===B[0]&&S.n<4&&cd<=0){g.lineJoin='miter';for(const [st,wd] of[['#6b3a12',9],['#ffd23c',5]]){g.strokeStyle=st;g.lineWidth=wd;for(const d of[0,12]){g.beginPath();g.moveTo(ax-13,ay-16+d);g.lineTo(ax,ay-6+d);g.lineTo(ax+13,ay-16+d);g.stroke()}}}
}
function finishLine(){
  const y1=GY-TOP*K*zoom;
  g.fillStyle='#6b3a12';g.fillRect(70,y1-4,801,9);g.fillStyle='#ffd23c';for(let j=70;j<871;j+=26)g.fillRect(j,y1-2.5,17,6);
  g.drawImage(IMG.flag,832-6,y1-54);g.save();g.translate(941,0);g.scale(-1,1);g.drawImage(IMG.flag,832-6,y1-54);g.restore();
  g.drawImage(IMG.cup,404,y1-100);
}
function countdown(b,x,c){ // сколько ещё простоять на финише
  if(!b.hold||winner()>=0)return;const y=GY-TOP*K*zoom+88,p=Math.min(1,b.hold/STAY);
  g.fillStyle='#2b1140';g.beginPath();g.arc(x,y,46,0,7);g.fill();g.lineWidth=11;g.strokeStyle='#1c0b30';g.stroke();
  g.strokeStyle=c;g.lineWidth=8;g.beginPath();g.arc(x,y,46,-Math.PI/2,-Math.PI/2+Math.PI*2*p);g.stroke();text(Math.max(1,Math.ceil(STAY-b.hold)),x,y+3,56);
}
function panel(b){
  const y=DH-low-211;g.fillStyle='#2b1140';g.fillRect(0,y+190,941,DH);g.drawImage(IMG.panel,0,y);
  MAGIC.forEach((m,k)=>{const x=SLOT[k],r=Math.min(1,b.S.c/m.cost),live=cd<=0&&winner()<0;
    if(r<1){g.fillStyle='rgba(24,8,44,.72)';const h=112*(1-r);g.fillRect(x-62,y+39,124,h);if(r>0){g.fillStyle='#ffe066';g.fillRect(x-62,y+39+h-3,124,4)}}
    else if(live){g.globalAlpha=calm?1:.75+.25*Math.sin(clock*5+k);g.drawImage(IMG['g'+(k+1)],x-102,y+6,204,178);g.globalAlpha=1}});
}
const SLOT=[247,468,692];
function draw(){
  g.setTransform(1,0,0,1,0,0);g.fillStyle='#1c0b30';g.fillRect(0,0,cv.width,cv.height);
  g.save();g.setTransform(s*D,0,0,s*D,ox*D,0);g.beginPath();g.rect(0,0,941,DH);g.clip();g.imageSmoothingQuality='high';
  if(loaded<NAMES.length){text('Загружаем: '+Math.round(loaded/NAMES.length*100)+'%',470,DH/2,54);g.restore();return}
  const b=B[0],r=B[foe],fy=Math.min(0,GY-2358);g.drawImage(IMG.far,0,fy);
  g.fillStyle='#2f4420';g.fillRect(0,GY+140,941,DH);g.drawImage(IMG.ground,0,GY-22);
  finishLine();
  if(!endShown){if(r)crane(r,941-PX,1);crane(b,PX,0)}
  if(r)tower(r,941-PX,1);tower(b,PX,0);countdown(b,PX+140,'#ffd23c');if(r)countdown(r,941-PX-140,'#ff5a6e');
  if(!endShown){panel(b);
    [[b,34,250],[r,574,790]].forEach(([q,x,t],j)=>{if(!q)return;g.drawImage(IMG['plate'+j],x,top+16);text(floors(q)+'/'+GOAL,x===34?t-8:t-4,top+75,46);if(j&&mode==='net')text(q.name,t-50,top+150,28)})}
  g.restore();
}
function frame(now){
  if(!mode)return;const dt=Math.min(.05,(now-last)/1000||0);last=now;raf=requestAnimationFrame(frame);
  if(loaded<NAMES.length){draw();return}
  if(!paused||mode==='net')step(dt);draw();
}
function step(dt){
  clock+=dt;
  if(cd>0){cd-=dt;const n=Math.ceil(cd-.2);if(n!==cdN&&cd>.2){cdN=n;pop(String(n));tone(440,.12)}if(cd<=0){cdN=0;pop('Строим!');tone(880,.25);ui()}}
  else if(winner()<0)T+=dt;
  B.forEach((b,i)=>{
    // финиш засчитывается, если башня простояла на золотой линии три секунды подряд
    if(b.S.h>=TOP&&winner()<0){const n=Math.ceil(STAY-b.hold);if(!b.hold){pop(i?(B.length>2?b.name:'Соперник')+' на финише!':'Держись!');if(i>0)foe=i;if(!i)send()}b.hold+=dt;if(Math.ceil(STAY-b.hold)!==n||b.hold===dt)tone(i?330:520,.14,'triangle',.14)}
    else if(b.hold&&winner()<0){b.hold=0;if(!i){pop('Не устояла!');send()}}
    if(b.W)simulate(b,i,dt);
    else for(const q of b.L){q.u=Math.min(1,(q.u??1)+dt/(q.dur||.2));if(q.to){q.x=q.fr[0]+(q.to[0]-q.fr[0])*q.u;q.y=q.fr[1]+(q.to[1]-q.fr[1])*q.u;q.a=q.fr[2]+(q.to[2]-q.fr[2])*q.u}if(q.dead)q.dead=Math.min(1.1,q.dead+dt)}
    if(cd<=0&&b.S.up&&winner()<0&&!b.S.fx.ice){b.swing+=dt;b.ph+=dt*speed(b.S)}
    if(b.S.up)b.hy+=(lift(b)-b.hy)*(1-Math.exp(-dt*7));b.hook-=dt;b.ra*=Math.exp(-dt*16);
    if(b.ice>0&&(b.ice-=dt)<=0){b.S.fx.ice=0;if(i===0)send();ui()}
    if(mode==='bot'&&i===1)bot(dt);
    for(const a of b.anim)a.t+=dt;b.anim=b.anim.filter(a=>a.t<1);
    for(const q of b.inc.slice())if((q.t-=dt)<=0){b.inc.splice(b.inc.indexOf(q),1);strike(i,q.k,q.by)}
    b.shake=Math.max(0,b.shake-dt);
    if(b.end>=0){const t=b.end;b.end+=dt;if(t<1.4&&b.end>=1.4)finish()}
    for(const q of b.bits){q.vy-=GRAV*.8*dt;q.x+=q.vx*dt;q.y+=q.vy*dt}b.bits=b.bits.filter(q=>q.y>-90).slice(-120);
  });
  const e=1-Math.exp(-dt*5);let gy=floorY(),z=1;
  if(endShown){gy=DH-$('end').offsetHeight/s-46;z=Math.min(1,(gy-top-130)/(TOP*K))}
  if(!GY){GY=gy;zoom=z}GY+=(gy-GY)*e;zoom+=(z-zoom)*e;
}

/* ---------- Обмен состоянием ---------- */
const enc=b=>{const S=b.S;return{n:S.n,s:S.s,c:S.c,fx:S.fx,h:S.h,r:S.rot,u:S.up,w:S.w,p:Math.round(b.ph*100),q:b.L.map(q=>[q.id,Math.round(q.x*10),Math.round(q.y*10),Math.round(q.a*1000),q.dead?1:0,q.rot].join()).join(';')}};
function dec(o){ // чужие данные: проверяем каждое число
  try{
    const N=(v,a,b)=>{v=Number(v);if(!Number.isFinite(v)||v<a||v>b)throw 0;return Math.round(v)},fx={};
    for(const k in fresh().fx)fx[k]=N(o.fx?.[k]||0,0,9);
    const L=o.q?String(o.q).split(';').slice(0,90).map(t=>{const a=t.split(',');return{id:N(a[0],0,1e5),x:N(a[1],-1e5,1e5)/10,y:N(a[2],-1e5,1e5)/10,a:N(a[3],-1e6,1e6)/1000,dead:N(a[4],0,1),rot:N(a[5]||0,0,3)}}):[];
    return{S:{n:N(o.n,0,1e5),s:N(o.s,0,1e4),c:N(o.c||0,0,EMAX),fx,h:N(o.h||0,0,2000),rot:N(o.r||0,0,3),up:N(o.u||0,0,1),w:N(o.w||0,0,1e8)},ph:N(o.p||0,0,1e7)/100,L};
  }catch{return null}
}
function remote(b,o){
  const fire=o.S.n===b.S.n&&!o.S.w,P=b.S;b.S=o.S;if(o.S.rot!==P.rot&&o.S.n===P.n)b.ra-=(o.S.rot-P.rot+4)%4;if(Math.abs(b.ph-o.ph)>.25||!P.up)b.ph=o.ph;if(P.up&&!o.S.up)b.hook=.5;
  const now=clock,dur=Math.max(.06,Math.min(.3,now-(b.at??now)));b.at=now;
  for(const q of o.L){let z=b.L.find(a=>a.id===q.id);if(!z){z=put(b,q.id,q.x,q.y,q.a,q.rot);z.dead=q.dead;continue}z.fr=[z.x,z.y,z.a];z.to=[q.x,q.y,q.a];z.u=0;z.dur=dur;if(q.dead&&!z.dead)z.dead=.01}
  for(const z of b.L.slice())if(!o.L.some(q=>q.id===z.id)){if(!z.dead&&fire){burst(b,z.x,z.y);b.shake=.6}kill(b,z)}
  if(o.S.w&&b.end<0)b.end=0;ui();
}

/* ---------- Кнопки и подписи ---------- */
function pop(t){const e=$('tpop');e.textContent=t;e.classList.remove('go');void e.offsetWidth;e.classList.add('go')}
function finish(){
  if(endShown)return;endShown=true;pause(false);const w=winner();if(w!==0){tone(196,.5);if(w>0)foe=w}else Core.chord();
  const o=B.map((b,i)=>({b,n:i===w?1e3:floors(b)})).sort((a,c)=>c.n-a.n);
  ctx.end(o.map(q=>({id:q.b.id,rank:o.findIndex(z=>z.n===q.n),val:plural(floors(q.b),'этаж','этажа','этажей')})));ui();
}
function pause(v){paused=v;$('tmenu').hidden=!v;$('tsnd').textContent=Core.mute?'Включить звук':'Выключить звук';$('tnote').textContent=mode==='net'?'Соперники продолжают строить, игра не остановится.':'Игра на паузе.'}
$('mg').innerHTML=MAGIC.map((m,k)=>'<button data-k="'+k+'" aria-label="'+m.name+': '+m.txt+'"></button>').join('');
$('mg').querySelectorAll('button').forEach(b=>b.addEventListener('pointerdown',e=>{e.preventDefault();cast(0,+b.dataset.k)}));
$('mg').addEventListener('click',e=>{if(e.detail===0&&e.target.dataset.k)cast(0,+e.target.dataset.k)});
$('tp').onclick=()=>pause(true);$('tgo').onclick=()=>pause(false);$('tsnd').onclick=()=>{$('snd').click();pause(true)};$('tout').onclick=()=>{pause(false);$('back').click()};
function ui(){
  if(!mode)return;
  if(B.length>2){const r=rival();if(r>0&&(!B[foe]||!ctx.present(B[foe].id)||B[r].S.h>B[foe].S.h+60))foe=r}
  const S=B[0].S,px=v=>v*s+'px';
  $('mg').hidden=$('tp').hidden=$('trot').hidden=endShown;
  $('mg').querySelectorAll('button').forEach((b,k)=>{Object.assign(b.style,{left:ox+(SLOT[k]-84)*s+'px',top:(DH-low-211+12)*s+'px',width:px(168),height:px(168)});b.disabled=S.c<MAGIC[k].cost});
  Object.assign($('tp').style,{left:ox+470*s-24+'px',top:(top+70)*s-24+'px'});
  {const z=Math.max(52,112*s);Object.assign($('trot').style,{width:z+'px',height:z+'px',left:ox+470*s-z/2+'px',top:(DH-low-211-6)*s-z+'px'})}
  $('tpop').style.top=(top+500)*s+'px';
  const v=$('riv');v.hidden=endShown||mode!=='net'||B.length<3;Object.assign(v.style,{left:ox+'px',width:941*s+'px',top:(top+158)*s+'px'});
  if(!v.hidden)v.innerHTML=B.slice(1).filter((b,i)=>i+1!==foe).sort((a,b)=>b.S.h-a.S.h).map(b=>'<span class="'+(ctx.present(b.id)?'':'off')+'">'+face(b.av)+floors(b)+'</span>').join('');
  const m=mode==='net'&&ctx.lost()?'Связь пропала, подключаемся снова':mode==='net'&&B.length>1&&rival()<0?'Соперники вышли':'';$('note').textContent=m;$('note').hidden=!m;$('note').style.top=(top+420)*s+'px';
}
$('trot').addEventListener('pointerdown',e=>{e.preventDefault();turn(0)});$('trot').addEventListener('click',e=>{if(e.detail===0)turn(0)});
cv.addEventListener('pointerdown',e=>{e.preventDefault();drop(0)});
addEventListener('keydown',e=>{if(!mode||e.repeat||e.target.closest?.('.sheet'))return;if(e.code==='Space'){e.preventDefault();drop(0)}else if(e.code==='KeyR'||e.code==='ArrowRight')turn(0);else if(e.code==='ArrowLeft')turn(0,3);else if(/^Digit[123]$/.test(e.code))cast(0,+e.code[5]-1)});
addEventListener('resize',size);
Games.tower={
  name:'Башня',min:1,text:'Стройте из разных форм до золотой линии. Огонь, лёд и молния мешают соперникам.',
  rules:'<p>Нажмите на экран, чтобы кран отпустил блок. Кнопка со стрелкой в центре поворачивает его на четверть оборота.</p><p>Достройте башню до золотой линии на 30 этаже и продержитесь там 3 секунды. Кто сделает это первым, тот победил. Одну и ту же фигуру можно положить низко и надёжно или поставить стоймя, чтобы вырасти быстрее.</p><p>Смотрите на форму предыдущего блока и на баланс: верхние шесть блоков могут съехать и упасть. То, что ниже, уже схватилось и стоит крепко.</p><p>Каждый блок даёт энергию для магии, поставленный без щелей даёт вдвое больше. Три точных блока подряд дают щит от одного удара.</p>'+MAGIC.map((m,k)=>'<p class="mr"><img src="art/g'+(k+1)+'.webp" alt="" loading="lazy"><span><b>'+m.name+'</b> '+m.txt+'.</span></p>').join(''),
  preload:()=>load().catch(()=>{}),
  start(c){
    ctx=c;mode=c.mode;foe=1;paused=endShown=false;out=[];aid=0;T=0;cd=3.2;cdN=0;GY=0;
    const me=c.players.find(p=>p.id===c.me)||c.players[0];
    makeOrder(c.seed);sent=0;clock=0;
    B=[me,...c.players.filter(p=>p!==me)].map((p,i)=>{const b=Object.assign(mk(),{id:p.id,av:p.av,name:p===me?'Вы':p.name,ord:c.players.indexOf(p),seen:0,last:null});if(!i||mode==='bot')world(b);return b});
    $('tower').hidden=false;pause(false);size();
    const o=c.saved&&dec(c.saved.b||{});if(o&&!o.S.w&&o.S.n){const b=B[0];o.S.fx.ice=0;o.S.up=1;b.S=o.S;for(const q of o.L)if(!q.dead)put(b,q.id,q.x,q.y,q.a,q.rot);cd=.5;if(Array.isArray(c.saved.a)){out=c.saved.a;aid=Math.max(0,...out.map(a=>+a[0]||0))}}
    load().catch(()=>{$('note').textContent='Не загрузились картинки. Проверьте интернет и зайдите снова.';$('note').hidden=false});
    send();last=performance.now();cancelAnimationFrame(raf);raf=requestAnimationFrame(frame);
  },
  stop(){mode=null;paused=false;cancelAnimationFrame(raf);$('tower').hidden=true},
  on(pid,st){
    const i=B.findIndex(b=>b.id===pid),b=B[i];if(i<1||!st)return;
    const j=JSON.stringify(st.b);if(j!==b.last){b.last=j;const o=dec(st.b||{});if(o)remote(b,o)}
    if(Array.isArray(st.a))for(const a of st.a.slice(-6))if(Array.isArray(a)&&Number.isInteger(a[0])&&a[0]>b.seen&&a[0]<1e6){b.seen=a[0];if(!MAGIC[a[1]])continue;if(a[2]===ctx.me)hit(0,a[1],b.name);else B.find((q,n)=>n&&q.id===a[2])?.anim.push({k:a[1],t:0})}
  },
  refresh(){if(mode)ui()}
};
window.__test?.({get B(){return B},put,KINDS,swingX,aim,canDrop,drop,turn,plan,cast,hit,winner,floors,ui,get mode(){return mode}});
}
