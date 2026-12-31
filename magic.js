/* Действия: рыцарь, дракон, катапульта, молния, призрак, проклятие, защита и заклинания. Правила: «Механика игры».
   Башню и физику даёт tower.js через объект T. Попадания считает тот, чья башня; остальные получают готовый ход атаки (enc/dec).
   at: атака; cost: цена в мане. Без цены действие есть только в режиме «Проверка». */
window.ACTS=[
  {id:'ghost',name:'Призрак',at:1,cost:2},{id:'curse',name:'Проклятие',at:1,cost:3},{id:'cart',name:'Катапульта',at:1,cost:4},{id:'bolt',name:'Молния',at:1,cost:5},{id:'knight',name:'Рыцарь',at:1,cost:8},{id:'dragon',name:'Дракон',at:1,cost:10},
  {id:'shield',name:'Щит',cost:3},{id:'rain',name:'Дождь',cost:3},
  {id:'wind',name:'Ветер',at:1},{id:'nomag',name:'Анти\u00adмагнит',at:1},{id:'fast',name:'Уско\u00adрение',at:1},{id:'ice',name:'Замо\u00adрозка',at:1},{id:'sure',name:'Точ\u00adность'}];
window.Magic=T=>{
  const {IMG,dye,pop,tone,text}=T,cl=x=>Math.max(0,Math.min(1,x)),sm=x=>cl(x)**2*(3-2*cl(x)),mix=(x,y,t)=>x+(y-x)*t,pi=Math.PI;
  const LONG={nomag:10,fast:10,ice:3,rain:4},HIT=4.95,GONE=9.5,FIRE=10.33,AIM=7.5,STRIKE=8.5,LOCK=5.88,sky=Dragon((n,c)=>T.dye(n,c)),A=Attacks(IMG,(n,c)=>T.dye(n,c)),LAND=A.SHOT+A.FLIGHT,VEIL=A.CONTACT+.33;
  let X=[],clock=0,uid=0,sent={},wish=null,think=0;
  const fresh=()=>({wind:0,nomag:0,fast:0,ice:0,shield:0,sure:0,rain:0,curse:0});
  const act=id=>ACTS.find(z=>z.id===id),nameOf=id=>act(id).name.replace(/\u00ad/g,'');
  const inTower=b=>T.alive(b).filter(q=>b.pend?.q!==q||b.pend.hit),down=b=>inTower(b).sort((a,c)=>c.y-a.y),find=(b,id)=>b.L.find(q=>q.id===id&&!q.dead);
  const any=L=>L[Math.floor(Math.random()*L.length)];
  // щит гасит одно вражеское действие, кроме дракона
  const guard=to=>{const f=T.B()[to].fx;if(!f.shield)return false;f.shield=0;pop(to?'Соперник закрылся щитом!':'Щит помог!');tone(700,.25,'triangle',.14);return true};
  const coming=(to,id)=>X.find(x=>x.id===id&&x.to===to);
  const start=(id,by,to,k)=>{const x={k,id,by,to,c:by?1:0,t:id==='cart'?-1.4:0};if(id==='dragon')x.burn=5;if(id==='cart')x.fall=Math.random()<.1?1:0;X.push(x);T.sync()};
  // free: без маны (режим «Проверка»)
  function cast(by,id,free){
    const B=T.B(),a=act(id),b=B[by],to=by?0:T.foe(),me=b.fx,say=t=>{if(!by)pop(t);return false};if(!a||a.at&&!B[to])return say('Некого атаковать');
    if(!free){
      if(!a.cost)return false;if(b.S.c<a.cost)return say(nameOf(id)+': нужно '+a.cost+' маны');
      if(id==='shield'&&me.shield)return say('Щит уже стоит');if(id==='rain'&&!coming(by,'dragon'))return say('Дождь нужен от дракона');
    }
    const big=a.at&&a.cost;if(big&&(coming(to,id)||clock<(sent[id]||0)))return say('Уже в пути');
    if(!free)b.S.c-=a.cost;
    pop((by?'Бот: ':'')+nameOf(id)+'!');tone(by?300:480,.18,'triangle',.14);
    if(big){if(B[to].W)start(id,by,to,'l'+ ++uid);else{sent[id]=clock+2;T.emit(id,to)}}
    else if(id==='shield')me.shield=1;
    else if(id==='sure')me.sure=3;
    else if(id==='rain'){const d=coming(by,'dragon');me.rain=d&&d.t<FIRE?Math.max(LONG.rain,FIRE-d.t+1):LONG.rain;if(d&&d.t>=FIRE&&d.t<sky.stop(d))quench(d)}
    else{
      // лёд задерживает идущих к вам рыцаря и катапульту, ветер сдувает валун и молнию
      if(id==='ice')for(const x of X)if(x.to===by&&(x.id==='knight'&&x.t<HIT||x.id==='cart'&&x.t<A.SHOT))x.ice=LONG.ice;
      if(id==='wind')for(const x of X)if(x.to===by&&!x.miss&&(x.id==='cart'&&x.t<LAND||x.id==='bolt'&&x.t<STRIKE))x.miss=x.id==='cart'&&x.t>A.SHOT?Math.max(.01,(x.t-A.SHOT)/A.FLIGHT):.3;
      if(!guard(to))B[to].fx[id]=LONG[id]||1;
    }
    T.sync();return true;
  }
  // чужая атака по своей башне
  function take(by,id,k){if(!act(id)?.at||!act(id).cost||coming(0,id))return;start(id,by,0,k);pop(T.B()[by].name+': '+nameOf(id)+'!');tone(300,.18,'triangle',.14)}
  const quench=x=>{x.burn=Math.max(0,x.t-FIRE);x.wet=1;pop('Огонь потушен!');T.sync()};
  // сторона, с которой приходит рыцарь: к левой башне слева, к правой справа
  const side=to=>to?1:-1;
  function base(to){ // ближайший к рыцарю блок, который стоит на платформе
    const b=T.B()[to],d=side(to);let best=null;
    for(const q of inTower(b)){const P=T.shapeOf(q).flat();if(Math.min(...P.map(p=>p[1]))>12)continue;const e=Math.max(...P.map(p=>p[0]*d));if(!best||e>best.e)best={q,e}}
    return best;
  }
  const near=(q,d)=>Math.max(...T.shapeOf(q).flat().map(p=>-p[0]*d)); // вылет блока в сторону середины поля
  const strike=(x,b,q)=>{if(guard(x.to))x.block=1;else{x.hit=1;T.crush(b,q);tone(75,.35,'sawtooth',.13)}T.sync()};
  const END={knight:()=>GONE,dragon:x=>sky.stop(x)+sky.AWAY,cart:()=>13.4,bolt:()=>10.5,ghost:x=>x.list?22.4:18,curse:x=>x.off?x.off+7.1:1e9};
  const RUN={
    knight(x,b,dt,was,own){
      const g=base(x.to),e=g?g.e:68;x.edge??=e;if(x.t<4.6)x.edge+=(e-x.edge)*(1-Math.exp(-dt*4));
      for(let n=0;n<13;n++){const z=n<6?n*.51+.45:GONE-3.54+(n-6)*.51+.45;if(was<z&&x.t>=z)tone(58,.16,'square',.07)}
      if(was<HIT&&x.t>=HIT){tone(48,.5,'sawtooth',.16);if(own&&g)strike(x,b,g.q)}
    },
    dragon(x,b,dt,was,own){
      if(was<FIRE&&x.t>=FIRE){tone(90,.6,'sawtooth',.1);if(own){x.list=down(b).slice(0,5).map(q=>q.id);x.burn=x.list.length;if(b.fx.rain>0)quench(x);T.sync()}}
      if(own&&!x.wet&&x.list)x.list.forEach((id,i)=>{const z=FIRE+i+1,q=find(b,id);if(was<z&&x.t>=z&&q){T.crush(b,q);tone(75,.35,'sawtooth',.13)}});
      // высота облёта следует за башней, пока огонь не начался; 2.4 точки ролика на единицу высоты
      if(x.t<FIRE)rise(x,b,dt);
      const V=80/T.UNIT,q=x.list?find(b,x.list.slice(Math.max(0,Math.floor(x.t-FIRE))).find(id=>find(b,id))):down(b)[0],y=q?261+(x.h-q.y)*V:x.ay??301;
      sky.step(x,dt,{x:800+(q?q.x*V*side(x.to):0),y});x.jobs=null;
    },
    cart(x,b,dt,was,own){
      if(was<A.SHOT&&x.t>=A.SHOT){tone(120,.3,'square',.1);if(own){ // случайный блок верхней половины башни
        const L=inTower(b),h=T.high(b)||0,q=any(L.filter(q=>q.y*2>=h))||any(L);if(q){x.list=[q.id];x.tx=-side(x.to)*near(q,side(x.to));x.ty=q.y}else{x.tx=0;x.ty=60;x.miss||=.9}T.sync()}}
      if(was<LAND&&x.t>=LAND&&!x.miss){tone(60,.4,'sawtooth',.14);if(own){const q=find(b,x.list?.[0]);if(q)strike(x,b,q);else{x.miss=1;T.sync()}}}
    },
    bolt(x,b,dt,was,own){
      if(x.t<AIM)rise(x,b,dt);
      const pick=()=>{const q=any(inTower(b));if(q)x.list=[q.id];T.sync()};if(own&&was<AIM&&x.t>=AIM)pick();
      if(was<STRIKE-.09&&x.t>=STRIKE-.09){if(own&&!find(b,x.list?.[0]))pick();const q=!x.miss&&find(b,x.list?.[0]);x.tx=q?q.x:-side(x.to)*120;x.ty=q?q.y:0;if(own)T.sync()}
      if(was<STRIKE&&x.t>=STRIKE){tone(1500,.12,'square',.1);tone(70,.9,'sawtooth',.16,.05);const q=find(b,x.list?.[0]);if(own&&q&&!x.miss)strike(x,b,q)}
    },
    ghost(x,b,dt,was,own){
      if(x.t<15.4)rise(x,b,dt);const q=down(b)[0];if(q&&x.t<VEIL)x.wall=near(q,side(x.to));
      if(was<A.CONTACT&&x.t>=A.CONTACT)tone(620,.4,'sine',.12);
      if(own&&was<VEIL&&x.t>=VEIL){if(guard(x.to))x.block=1;else x.list=down(b).slice(0,3).map(q=>q.id);T.sync()}
    },
    curse(x,b,dt,was,own){
      const a=x.t-4.36,n=b.fx.curse;if(was<1&&x.t>=1)tone(180,.2,'square',.08);if(was<LOCK-.4&&x.t>=LOCK-.4)tone(260,.15,'square',.1);
      if(own&&was<LOCK&&x.t>=LOCK){if(guard(x.to)){x.block=1;x.off=a}else b.fx.curse=3;T.sync()}
      else if(own&&x.t>LOCK&&!x.off&&!n){x.off=a;T.sync()}
      if(x.n!==n){x.n=n;x.since=a}
    }
  };
  function rise(x,b,dt){const h=Math.max(130,T.high(b)||0);x.h??=h;x.h+=(h-x.h)*(1-Math.exp(-dt*3))}
  function step(dt){
    clock+=dt;const B=T.B();
    for(const b of B){for(const k of['nomag','fast','ice','rain'])b.fx[k]=Math.max(0,b.fx[k]-dt);for(const q of b.L)q.veil=0}
    for(const x of X){
      const b=B[x.to],was=x.t;if(x.ice>0){x.ice-=dt;continue}
      x.t+=dt;RUN[x.id](x,b,dt,was,!!b.W);
      if(x.id==='ghost'&&x.list){const d=x.t-VEIL,p=sm(d/.19)*(1-sm((d-5.19)/.33));for(const id of x.list){const q=find(b,id);if(q)q.veil=p}}
    }
    X=X.filter(x=>x.t<END[x.id](x));
  }
  // проклятие считает установленные блоки
  function placed(b){if(b.W&&b.fx.curse){b.fx.curse--;T.sync()}}
  function tap(i){const x=coming(i,'curse');if(x){(x.taps||=[]).push(x.t-4.36+.05);x.taps=x.taps.slice(-3)}tone(130,.12,'square',.1);if(!i)pop('Кнопка заперта!')}
  // бот копит на загаданную атаку и защищается, если хватает маны
  function bot(dt){
    if((think-=dt)>0)return;think=.8+Math.random();const b=T.B()[1],c=b.S.c,d=coming(1,'dragon');
    if(d&&d.t<sky.stop(d)-1&&!b.fx.rain){if(d.t>6&&c>=act('rain').cost)cast(1,'rain');return}
    if(X.some(x=>x.to===1&&x.id!=='dragon')&&!b.fx.shield&&c>=act('shield').cost&&Math.random()<.3)return cast(1,'shield');
    wish||=any(['ghost','ghost','curse','curse','cart','cart','bolt','bolt','knight','dragon']);if(c>=act(wish).cost&&T.B()[0].L.length>2&&cast(1,wish))wish=null;
  }

  /* ---------- Обмен: действующие на башню эффекты и ход атак ---------- */
  const NUM=['ice','edge','hit','block','wet','burn','h','fall','miss','tx','ty','off'],r3=v=>Math.round(v*1000)/1000;
  const enc=()=>{const B=T.B(),f={};for(const k in B[0].fx)if(B[0].fx[k])f[k]=r3(B[0].fx[k]);
    return{f,x:X.filter(x=>x.to===0).map(x=>{const o={k:x.k,i:x.id,b:B[x.by].id,t:r3(x.t)};for(const n of NUM)if(x[n])o[n]=r3(x[n]);if(x.list)o.l=x.list;return o})}};
  function dec(to,o){ // чужие данные: берём только числа в разумных пределах
    const B=T.B(),b=B[to],num=(v,a,z)=>{v=Number(v);return Number.isFinite(v)?Math.max(a,Math.min(z,v)):0};if(!o||typeof o!=='object')return;
    for(const k in b.fx)b.fx[k]=num(o.f?.[k]||0,0,20);b.fx.curse=Math.min(3,Math.round(b.fx.curse));b.fx.sure=Math.min(3,Math.round(b.fx.sure));
    const L=Array.isArray(o.x)?o.x.slice(0,8):[],seen=new Set();
    for(const q of L){
      if(!q||!RUN[q.i]||seen.has(q.i))continue;const by=B.findIndex(z=>z.id===q.b);if(by<0||by===to)continue;seen.add(q.i);
      let x=coming(to,q.i);const k=String(q.k).slice(0,24),t=num(q.t,-2,1e6);if(x&&x.k!==k){X=X.filter(z=>z!==x);x=null}
      if(!x){x={k,id:q.i,by,to,c:by?1:0,t};X.push(x)}else if(Math.abs(t-x.t)>.4)x.t=t;
      const had=x.block;for(const n of NUM)if(n in q&&!(n==='h'||n==='edge')||x[n]===undefined&&n in q)x[n]=num(q[n],-3000,1e6);if(x.id==='dragon')x.burn=num(q.burn||0,0,5);
      if(Array.isArray(q.l))x.list=q.l.slice(0,5).map(v=>Math.round(num(v,0,1e5)));if(!by&&x.block&&!had)pop('Соперник закрылся щитом!');
    }
    X=X.filter(x=>x.to!==to||seen.has(x.id));
  }

  /* ---------- Рыцарь: утверждённая анимация v5, перенесена из knight-v5/v5.cjs. Начало координат: место остановки, до блока 279 точек ---------- */
  function knight(g,t,c){
    const P=dye('knight',c),part=(l,t,r,b,px,py,x,y,s,rot=0,sy=s)=>{g.save();g.translate(x,y);g.rotate(rot);g.scale(s,sy);g.drawImage(P,l/2,t/2,(r-l)/2,(b-t)/2,l-px,t-py,r-l,b-t);g.restore()};
    const seg=(box,px,py,x,y,X,Z,len,w,off=0)=>part(...box,px,py,x,y,w,Math.atan2(y-Z,x-X)+pi/2+off,Math.hypot(X-x,Z-y)/len);
    const back=t>=5.96,tm=back?t-5.96:t,n=Math.min(back?7:6,tm/.51),i=Math.floor(n),q=n-i,st=sm((q-.06)/.81),ph=cl((q-.06)/.81);
    const x=back?-80*(i+q):Math.min(0,-480+80*n),stomp=Math.max(0,1-Math.abs(q-.9)*8),sw=sm((t-4.63)/.32),reset=sm((t-5.27)/.69),low=sw*(1-reset);
    g.save();g.translate(x,0);const face=t>=3.23&&t<4.85,turn=sm((t-3.06)/.28)*(1-sm((t-4.68)/.26)),hold=sm((t-3.74)/.42);
    g.scale(back?-1:1,1);g.fillStyle='#180e35aa';g.beginPath();g.ellipse(0,0,110,9,0,0,7);g.fill();
    const pace=Math.sin(pi*n),load=turn*hold,drive=sw*(1-reset),hip=-153+stomp*4+load*3+drive*10,lean=(.065+.016*pace)*(1-turn)-.045*load+.18*drive,shift=-9*load+17*drive,sh=shift+Math.sin(lean)*70,sy=hip-Math.cos(lean)*70;
    const lift=sm((t-4.18)/.34)*(1-sm((t-4.67)/.21)),grip=hold*(1-sm((t-5.3)/.51));
    let hx=-223+29*turn+454*sw+5*reset,hy=-41-75*turn*hold-48*lift,gx=-66+21*turn+117*drive,gy=hip+50-14*load-8*drive-26*lift;if(back){hx=-223;gx=-66}
    const vx=hx-gx,vy=hy-gy;
    part(659,88,1256,560,1173,159,sh-45,sy-6,.46,.18-.06*Math.sin(n*pi)-.41*low-.52*turn);
    for(const id of[1,0]){const m=i%2===id,fx=m?-40+160*st-80*q:40-80*q,fy=m?-15*Math.sin(pi*ph):0,s0=shift+(id?19:-19),ky=fy-77+low*4,kx=fx+8+low*8+(m?15*Math.sin(pi*ph):0);
      seg([66,580,250,835],159,640,s0,hip+7,kx,ky,111,.55);g.save();if(face&&!id){g.translate(fx*2,0);g.scale(-1,1)}part(399,581,633,836,488,824,fx,fy,.49,.004+(m?.13*Math.sin(pi*ph):0));g.restore()}
    const arm=far=>{const ax=sh+(far?47+15*turn+12*drive:-51-11*turn)*Math.cos(lean),ay=sy+(far?54:-51)*Math.sin(lean);
      let wx=far?mix(sh+77-pace*15,gx+Math.max(40+39*turn,vx*.32),grip):gx,wy=far?mix(sy+129+pace*4,gy+vy*(.32*sw-(.16+.36*turn)*(1-sw)),grip):gy,dx=wx-ax,dy=wy-ay,r=Math.hypot(dx,dy);const L=68,F=74;
      if(r>141){dx*=141/r;dy*=141/r;r=141;wx=ax+dx;wy=ay+dy}
      const a=(L*L-F*F+r*r)/(2*r),h=Math.sqrt(Math.max(0,L*L-a*a))*(far?-.42-.58*grip:1);return{ax,ay,ex:ax+(dx*a-dy*h)/r,ey:ay+(dy*a+dx*h)/r,wx,wy}};
    const A=arm(false),E=arm(true),upper=z=>seg([727,569,974,842],850,690,z.ax,z.ay,z.ex,z.ey,122,.42),fore=z=>part(1075,587,1256,834,1155,650,z.ex,z.ey,.478,Math.atan2(z.ey-z.wy,z.ex-z.wx)+pi/2+Math.atan2(26,133),.548);
    upper(E);if(grip<.1)fore(E);upper(A);
    if(face){g.save();g.translate(shift,hip);g.rotate(lean);g.drawImage(dye('knight-front',c),-121,-177,242,296);g.restore()}else part(109,2,551,566,345,366,shift,hip,.495,lean);
    part(310,973,1270,1090,310,1034,hx-vx*.115,hy-vy*.115,(Math.hypot(vx,vy)*.885+29+(30*turn+52*grip)*(1-sw))/940,Math.atan2(-vy,-vx),.315);
    part(34,846,310,1195,194,1024,hx,hy,.353+.043*Math.sin(sw*pi),0,.25);
    if(grip>=.1)fore(E);fore(A);g.restore();
  }
  function dust(g,d){ // облако пыли на месте блока
    if(d<0||d>1.5)return;const C=['#785148','#977163','#bc9070','#dfb98b','#f2d0a0'];
    for(let i=0;i<48;i++){const z=d-(i%6)*.041;if(z<0)continue;const x=290+(i*83%235)+((i*37%300)-150)*sm(z/.8),h=-12-(i*13%61)-z*(25+i*17%95),R=(20+i*7%29)*sm(z/.23)*(1+.36*z);g.globalAlpha=.91*cl(1-(z-.28)/.85);
      for(let k=0;k<3;k++){g.fillStyle=C[(i%3)+k];const r=R*(1-.16*k);for(let j=-5;j<=5;j++){const w=Math.round(r*Math.sqrt(1-j*j/31)/4)*4;g.fillRect(Math.round((x-w)/4)*4,Math.round((h+j*r*.17-k*R*.22)/4)*4,w*2,Math.ceil(.19*r)+2)}}}
    g.globalAlpha=1;
  }

  // дракон облетает башню: back рисует то, что за ней, до самих башен
  const seen=x=>x.to===0||x.to===T.foe(),at=x=>T.X(x.to);
  const fly=(g,x,front)=>sky.draw(g,x,front,at(x),T.GY()-(x.h||0)*T.K(),T.UNIT/80*T.K(),side(x.to));
  const back=g=>{for(const x of X)if(seen(x)){
    if(x.id==='dragon')fly(g,x,false);
    if(x.id==='bolt'){g.fillStyle='rgba(33,17,62,'+.32*sm(x.t/2.7)*(1-sm((x.t-8.73)/1.4))+')';g.fillRect(0,0,941,T.GY()+20)}}};
  function scorch(g,x){ // блок, который сейчас горит, темнеет
    const i=Math.floor(x.t-FIRE),b=T.B()[x.to],q=find(b,x.list?.[i]),k=T.K();if(!q||x.t>=sky.stop(x))return;
    g.fillStyle='rgba(40,10,10,'+(x.t-FIRE-i)*.65+')';for(const P of T.shapeOf(q)){g.beginPath();for(const p of P)g.lineTo(at(x)+p[0]*k,T.GY()-p[1]*k);g.fill()}
  }
  const ring=(g,x,y,u)=>{if(u<0||u>.5)return;g.save();g.globalAlpha=1-u*2;g.strokeStyle='#ffd76b';g.lineWidth=8;g.beginPath();g.arc(x,y,24+u*150,0,7);g.stroke();g.restore()};
  // система координат ролика: точка (vx,vy) ролика в точке (sx,sy) поля, этаж ролика fl точек
  function film(g,x,fl,vx,vy,sy,fn){const z=T.UNIT/fl*T.K(),d=side(x.to);g.save();g.translate(at(x),sy);g.scale(d*z,z);g.translate(-vx,-vy);fn(z,d);g.restore()}
  const SHOW={
    dragon(g,x){scorch(g,x);fly(g,x,true)},
    knight(g,x,k,GY){
      const d=side(x.to),z=4*T.UNIT/320*k; // рост четыре этажа
      g.save();g.translate(at(x)+d*(x.edge||68)*k+d*279*z,GY);g.scale(-d*z,z);const c=x.ice>0?'ice':x.c;
      if(x.t>4.6&&x.t<HIT)for(const [o,a] of[[.075,.18],[.05,.25],[.025,.35]]){g.globalAlpha=a;knight(g,x.t-o,c)}g.globalAlpha=1;
      knight(g,x.t,c);if(x.hit)dust(g,x.t-HIT);g.restore();if(x.block)ring(g,at(x)+d*(x.edge||68)*k,GY-25*k,x.t-HIT);
    },
    cart(g,x,k,GY){
      const foot=GY+26,d=side(x.to);film(g,x,74,1041,640,foot,z=>A.cart(g,x.t,{c:x.ice>0?'ice':x.c,fall:x.fall,miss:x.miss,block:x.block,hit:x.hit,aim:x.ty===undefined?null:[1041+d*x.tx*k/z,640-(x.ty*k+26)/z]}));
      if(x.hit)puffs(g,x,x.t-LAND);if(x.block)ring(g,at(x)+x.tx*k,GY-x.ty*k,x.t-LAND);
    },
    bolt(g,x,k,GY){
      const top=GY-(x.h||130)*k,d=side(x.to),q=x.t>=AIM&&x.t<STRIKE&&!x.miss&&find(T.B()[x.to],x.list?.[0]);
      if(q){const P=T.shapeOf(q).flat(),X=P.map(p=>at(x)+p[0]*k),Y=P.map(p=>GY-p[1]*k);A.mark(g,Math.min(...X),Math.min(...Y),Math.max(...X),Math.max(...Y),x.t-AIM,T.UNIT/72*k)}
      film(g,x,72,934,224,top,z=>A.bolt(g,x.t,{aim:x.ty===undefined?null:[934+d*x.tx*k/z,224+(GY-x.ty*k-top)/z]}));
      if(x.hit)puffs(g,x,x.t-STRIKE);if(x.block)ring(g,at(x)+x.tx*k,GY-x.ty*k,x.t-STRIKE);
    },
    ghost(g,x,k,GY){
      const z=72/T.UNIT,yEnd=Math.min(500,656-(x.h||130)*z+110);film(g,x,72,904,656,GY,()=>A.ghost(g,x.t,{wall:904-(x.wall??40)*z,lift:yEnd-334}));
      if(x.block)ring(g,at(x)-side(x.to)*(x.wall||0)*k,GY-(x.h||130)*k+45*k,x.t-VEIL);
      if(x.list){g.save();g.lineWidth=2;for(const id of x.list){const q=find(T.B()[x.to],id);if(!q?.veil)continue;g.globalAlpha=q.veil;for(const P of T.shapeOf(q)){g.beginPath();for(const p of P)g.lineTo(at(x)+p[0]*k,GY-p[1]*k);g.closePath();g.setLineDash([]);g.strokeStyle='#adfbffbb';g.stroke();g.fillStyle='#6ce5ff18';g.fill();g.setLineDash([5,5]);g.lineDashOffset=-x.t*14;g.strokeStyle='#d3ffff';g.stroke()}}g.restore()}
    }
  };
  const puffs=(g,x,t)=>{const z=T.UNIT/74*T.K();g.save();g.translate(at(x)+(x.hx??=x.tx)*T.K(),T.GY()-x.ty*T.K());g.scale(z,z);A.dust(g,t);g.restore()};
  // замки рисуются поверх нижней панели: у своей башни замок держит настоящую кнопку поворота
  function over(g){for(const x of X)if(x.id==='curse'&&seen(x)){
    const o=x.to?{x:560,y:T.GY()-62*T.K(),z:.72}:T.button(),z=o.z;g.save();g.translate(o.x,o.y);g.scale(z,z);g.translate(-352,-421);A.curse(g,x.t,{sky:Math.max(0,o.y/z-421)+30,off:x.off,n:x.n||0,since:x.since||0,taps:x.taps,own:o.own,block:x.block});g.restore();if(x.block)ring(g,o.x,o.y,x.t-LOCK)}}

  function draw(g){
    const B=T.B(),k=T.K(),GY=T.GY(),PAIR=[B[0],B[T.foe()]];
    PAIR.forEach((b,i)=>{if(!b)return;
      const cx=T.X(i),f=b.fx,ty=GY-b.S.h*k;
      if(f.shield){g.strokeStyle='#ffd76b';g.lineWidth=7;g.globalAlpha=.6+.25*Math.sin(clock*4);for(let j=0;j<13;j++){g.beginPath();g.ellipse(cx,GY+4,168*k,Math.max(150,b.S.h*k+66),0,pi*(1.02+j*.074),pi*(1.065+j*.074));g.stroke()}g.globalAlpha=1}
      const say=[];if(f.shield)say.push('Щит');if(f.sure)say.push('Точность: '+f.sure);if(f.ice)say.push('Лёд '+Math.ceil(f.ice));if(f.wind)say.push('Ветер');if(f.curse)say.push('Без поворота: '+f.curse);if(f.nomag)say.push('Без магнита '+Math.ceil(f.nomag));if(f.fast)say.push('Ускорение '+Math.ceil(f.fast));if(f.rain)say.push('Дождь '+Math.ceil(f.rain));
      say.forEach((s,j)=>text(s,cx+(i?-20:20),T.sky()+j*30,27));
    });
    for(const x of X)if(seen(x))SHOW[x.id]?.(g,x,k,GY);
    PAIR.forEach((b,i)=>{if(!b)return;if(!b.fx.rain)return;const x0=i?471:0;g.fillStyle='rgba(20,30,80,.28)';g.fillRect(x0,0,470,GY+20);g.strokeStyle='#9fd4ff';g.lineWidth=4;g.beginPath();
      for(let j=0;j<70;j++){const X=x0+(j*97%470),Y=((j*173%1000)/1000+clock*1.5)%1*(GY+40);g.moveTo(X,Y);g.lineTo(X-7,Y+34)}g.stroke()});
    if(PAIR.some(b=>b?.fx.wind)){g.strokeStyle='rgba(255,243,207,.7)';g.lineWidth=4;PAIR.forEach((b,i)=>{if(!b)return;if(!b.fx.wind)return;const cx=T.X(i),y=GY-b.hy*k;g.beginPath();for(let j=0;j<4;j++){const u=(clock*.7+j*.25)%1,X=cx-200+u*340,Y=y-70+j*38;g.moveTo(X,Y);g.lineTo(X+60,Y);g.arc(X+60,Y-9,9,pi/2,-pi,true)}g.stroke()})}
  }
  return{cast,take,step,draw,back,over,placed,tap,bot,enc,dec,fresh,busy:()=>X.some(x=>x.to===0),cursed:i=>!!coming(i,'curse'),reset(){X=[];clock=0;uid=0;sent={};wish=null;think=0},get X(){return X}};
};
