/* Действия: рыцарь, дракон, дождь и заклинания. Правила: «Механика игры». Пока доступны только в режиме «Проверка».
   Башню и физику даёт tower.js через объект T, здесь только сами действия и их рисунок. */
window.ACTS=[
  {id:'knight',name:'Рыцарь',at:1},{id:'dragon',name:'Дракон',at:1},{id:'wind',name:'Ветер',at:1},{id:'nomag',name:'Анти\u00adмагнит',at:1},{id:'fast',name:'Уско\u00adрение',at:1},
  {id:'ice',name:'Замо\u00adрозка',at:1},{id:'shield',name:'Щит'},{id:'rain',name:'Дождь'},{id:'sure',name:'Точ\u00adность'}];
window.Magic=T=>{
  const {IMG,dye,pop,tone,text}=T,cl=x=>Math.max(0,Math.min(1,x)),sm=x=>cl(x)**2*(3-2*cl(x)),mix=(x,y,t)=>x+(y-x)*t,pi=Math.PI;
  const LONG={nomag:10,fast:10,ice:3,rain:4},HIT=4.95,GONE=9.5,FLY=3,BURN=5,AWAY=2.5;
  let X=[],clock=0;
  const fresh=()=>({wind:0,nomag:0,fast:0,ice:0,shield:0,sure:0,rain:0});
  const inTower=b=>T.alive(b).filter(q=>b.pend?.q!==q||b.pend.hit);
  // щит гасит одно вражеское действие, кроме дракона
  const guard=to=>{const f=T.B()[to].fx;if(!f.shield)return false;f.shield=0;pop('Щит помог!');tone(700,.25,'triangle',.14);return true};
  function cast(by,id){
    const B=T.B(),to=1-by,me=B[by].fx,it=B[to].fx,a=ACTS.find(z=>z.id===id);if(!a||!B[to])return;
    if((id==='knight'||id==='dragon')&&X.some(x=>x.id===id&&x.to===to))return pop('Уже в пути');
    pop((by?'Бот: ':'')+a.name.replace(/\u00ad/g,'')+'!');tone(by?300:480,.18,'triangle',.14);
    if(id==='knight')X.push({id,by,to,t:0,ice:0,edge:null});
    else if(id==='dragon')X.push({id,by,to,t:0,list:null});
    else if(id==='shield')me.shield=1;
    else if(id==='sure')me.sure=3;
    else if(id==='rain'){me.rain=LONG.rain;for(const x of X)if(x.id==='dragon'&&x.to===by&&x.t>=FLY&&x.t<FLY+BURN)quench(x)}
    else{
      if(id==='ice')for(const x of X)if(x.id==='knight'&&x.to===by&&x.t<HIT)x.ice=LONG.ice; // замораживает и идущего к вам рыцаря
      if(!guard(to))it[id]=LONG[id]||1;
    }
  }
  const quench=x=>{x.t=FLY+BURN;x.wet=1;pop('Огонь потушен!')};
  // сторона, с которой приходит рыцарь: к левой башне слева, к правой справа
  const side=to=>to?1:-1;
  function base(to){ // ближайший к рыцарю блок, который стоит на платформе
    const b=T.B()[to],d=side(to);let best=null;
    for(const q of inTower(b)){const P=T.shapeOf(q).flat();if(Math.min(...P.map(p=>p[1]))>12)continue;const e=Math.max(...P.map(p=>p[0]*d));if(!best||e>best.e)best={q,e}}
    return best;
  }
  function step(dt){
    clock+=dt;const B=T.B();
    for(const b of B)for(const k of['nomag','fast','ice','rain'])b.fx[k]=Math.max(0,b.fx[k]-dt);
    for(const x of X){
      const was=x.t,b=B[x.to];
      if(x.id==='knight'){
        if(x.ice>0){x.ice-=dt;continue}x.t+=dt;
        const g=base(x.to),e=g?g.e:68;if(x.edge===null)x.edge=e;if(x.t<4.6)x.edge+=(e-x.edge)*(1-Math.exp(-dt*4));
        for(let n=0;n<13;n++){const z=n<6?n*.51+.45:GONE-3.54+(n-6)*.51+.45;if(was<z&&x.t>=z)tone(58,.16,'square',.07)}
        if(was<HIT&&x.t>=HIT){tone(48,.5,'sawtooth',.16);if(g){if(guard(x.to))x.block=1;else{x.hit=1;T.crush(b,g.q)}}}
      }else{
        x.t+=dt;
        if(was<FLY&&x.t>=FLY){x.list=inTower(b).sort((a,c)=>c.y-a.y).slice(0,5);if(b.fx.rain>0)quench(x);else if(!x.list.length)x.t=FLY+BURN;else tone(90,.6,'sawtooth',.1)}
        if(!x.wet&&x.list)for(let i=0;i<x.list.length;i++){const z=FLY+i+1;if(was<z&&x.t>=z&&b.L.includes(x.list[i])&&!x.list[i].dead){T.crush(b,x.list[i]);tone(75,.35,'sawtooth',.13)}}
        if(!x.wet&&x.list&&x.t>FLY+x.list.length&&x.t<FLY+BURN)x.t=FLY+BURN;
      }
    }
    X=X.filter(x=>x.t<(x.id==='knight'?GONE:FLY+BURN+AWAY));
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

  /* ---------- Дракон ---------- */
  function dragon(g,x,top){ // длина у башни: восемь этажей; зависает между башнями, чтобы был виден целиком
    const d=side(x.to),cx=T.X(x.to),L=8*T.UNIT*T.K(),leave=Math.max(0,x.t-FLY-BURN)/AWAY,p=x.t<FLY?x.t/FLY:1-leave,e=p*p*(3-2*p),q=mix(.07,1,e),im=dye('dragon',x.by),H=L*220/560;
    // пасть рисунка находится в точке 0.9 длины и 0.58 высоты
    const mx=mix(470+d*30,cx-d*78*T.K(),e),my=mix(T.GY()*.5,top-14,e)+Math.sin(clock*2)*5*e,N=40;
    g.save();g.translate(mx,my);g.scale(d*q,q);if(x.t>=FLY+BURN&&leave>.12)g.scale(-1,1);g.globalAlpha=cl(p*6);g.imageSmoothingQuality='high';
    for(let i=0;i<N;i++){const u=i/N;g.drawImage(im,u*560,0,560/N+1,220,(u-.9)*L,-H*.58+Math.sin(u*7-clock*4)*11*(1-u)**.8,L/N+.8,H)}
    g.restore();
    if(x.t>=FLY&&x.t<FLY+BURN&&x.list){
      const i=Math.floor(x.t-FLY),t=x.list[i],b=T.B()[x.to];if(!t||!b.L.includes(t))return;
      const tx=cx+t.x*T.K(),ty=T.GY()-t.y*T.K();flame(g,mx+d*6,my+4,tx,ty,54);
      for(const P of T.shapeOf(t)){const a=cx+P[0][0]*T.K(),z=P.map(p=>cx+p[0]*T.K()),y=P.map(p=>T.GY()-p[1]*T.K()),x0=Math.min(...z),x1=Math.max(...z),y1=Math.max(...y),y0=Math.min(...y),k=x.t-FLY-i;
        g.fillStyle='rgba(40,10,10,'+k*.6+')';g.fillRect(x0,y0,x1-x0,y1-y0);
        burn(g,x0,x1,y0,y1)}
    }
  }
  const rnd=n=>{const v=Math.sin(n*127.1)*43758.5453;return v-Math.floor(v)};
  const COAT=[['#c8321a',1.25],['#ff7a1c',1],['#ffb02e',.72],['#fff0a8',.4]];
  function puff(g,x,y,w){w=Math.round(w/3)*3;if(w<3)return;x=Math.round(x/3)*3;y=Math.round(y/3)*3;g.fillRect(x-w/2,y-w/4,w,w/2);g.fillRect(x-w/4,y-w/2,w/2,w);g.fillRect(x-w*.38,y-w*.38,w*.76,w*.76)}
  function flame(g,x0,y0,x1,y1,n){ // струя: четыре слоя от красного к белому
    const L=Math.hypot(x1-x0,y1-y0)||1,a=(y1-y0)/L,b=(x1-x0)/L;
    for(const [c,k] of COAT){g.fillStyle=c;for(let j=0;j<n;j++){const v=j/n+clock*2.2,u=v%1,z=Math.floor(v)*n+j,o=(rnd(z)-.5)*(6+u*38)*k,w=(9+u*34)*k*(.7+.5*rnd(z+.5))*(u>.8?(1-u)*5:1);puff(g,mix(x0,x1,u)-a*o,mix(y0,y1,u)+b*o,w)}}
  }
  function burn(g,x0,x1,y0,y1){ // языки пламени на горящем блоке
    for(const [c,k] of COAT){g.fillStyle=c;for(let j=0;j<26;j++){const v=rnd(j)+clock*1.5,u=v%1,z=Math.floor(v)*31+j,low=y1-rnd(z+.3)*(y1-y0);puff(g,mix(x0,x1,rnd(z))+Math.sin(clock*8+j)*5*u,low-u*58,(1-u)*30*k)}}
  }

  function draw(g){
    const B=T.B(),k=T.K(),GY=T.GY();
    B.slice(0,2).forEach((b,i)=>{
      const cx=T.X(i),f=b.fx,ty=GY-b.S.h*k;
      if(f.shield){g.strokeStyle='#ffd76b';g.lineWidth=7;g.globalAlpha=.6+.25*Math.sin(clock*4);for(let j=0;j<13;j++){g.beginPath();g.ellipse(cx,GY+4,168*k,Math.max(150,b.S.h*k+66),0,pi*(1.02+j*.074),pi*(1.065+j*.074));g.stroke()}g.globalAlpha=1}
      const say=[];if(f.shield)say.push('Щит');if(f.sure)say.push('Точность: '+f.sure);if(f.ice)say.push('Лёд '+Math.ceil(f.ice));if(f.wind)say.push('Ветер');if(f.nomag)say.push('Без магнита '+Math.ceil(f.nomag));if(f.fast)say.push('Ускорение '+Math.ceil(f.fast));if(f.rain)say.push('Дождь '+Math.ceil(f.rain));
      say.forEach((s,j)=>text(s,cx+(i?-20:20),T.sky()+j*30,27));
    });
    for(const x of X){
      if(x.id==='dragon'){dragon(g,x,GY-(T.high(T.B()[x.to])||60)*k);continue}
      const d=side(x.to),z=4*T.UNIT/320*k; // рост четыре этажа
      g.save();g.translate(T.X(x.to)+d*x.edge*k+d*279*z,GY);g.scale(-d*z,z);const c=x.ice>0?'ice':x.by;
      if(x.t>4.6&&x.t<HIT)for(const [o,a] of[[.075,.18],[.05,.25],[.025,.35]]){g.globalAlpha=a;knight(g,x.t-o,c)}g.globalAlpha=1;
      knight(g,x.t,c);if(x.hit)dust(g,x.t-HIT);
      if(x.block&&x.t<HIT+.5){g.globalAlpha=1-(x.t-HIT)*2;g.strokeStyle='#ffd76b';g.lineWidth=16;g.beginPath();g.arc(300,-60,60+(x.t-HIT)*300,0,7);g.stroke();g.globalAlpha=1}
      g.restore();
    }
    B.slice(0,2).forEach((b,i)=>{if(!b.fx.rain)return;const x0=i?471:0;g.fillStyle='rgba(20,30,80,.28)';g.fillRect(x0,0,470,GY+20);g.strokeStyle='#9fd4ff';g.lineWidth=4;g.beginPath();
      for(let j=0;j<70;j++){const X=x0+(j*97%470),Y=((j*173%1000)/1000+clock*1.5)%1*(GY+40);g.moveTo(X,Y);g.lineTo(X-7,Y+34)}g.stroke()});
    if(B.some(b=>b.fx.wind)){g.strokeStyle='rgba(255,243,207,.7)';g.lineWidth=4;B.slice(0,2).forEach((b,i)=>{if(!b.fx.wind)return;const cx=T.X(i),y=GY-b.hy*k;g.beginPath();for(let j=0;j<4;j++){const u=(clock*.7+j*.25)%1,X=cx-200+u*340,Y=y-70+j*38;g.moveTo(X,Y);g.lineTo(X+60,Y);g.arc(X+60,Y-9,9,pi/2,-pi,true)}g.stroke()})}
  }
  return{cast,step,draw,fresh,reset(){X=[];clock=0},get X(){return X}};
};
