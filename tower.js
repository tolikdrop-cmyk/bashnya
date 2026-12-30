/* Мини-игра «Башня»: две башни рядом, кран, огонь, лёд и молния.
   Размеры сцены даны в точках рисунка шириной 941 (D-точки), башня считается в своих единицах: ширина этажа 420. */
{
const {$,plural,tone,face}=Core,cv=$('cv'),g=cv.getContext('2d');
const BW=420,FH=164,GOAL=30,PERF=22,EDGE=176,DRIFT=.12,AMP=270,K=330/420,PX=300,FX=735,ROPE=400,EMAX=9,FREEZE=3,calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const MAGIC=[
  {name:'Огонь',cost:5,txt:'сбивает у соперника верхний этаж'},
  {name:'Лёд',cost:4,txt:'замораживает кран соперника на 3 секунды'},
  {name:'Молния',cost:3,txt:'кран соперника качается почти вдвое быстрее, 3 этажа'}];
const HUE=[null,352,135,26,322,178,284,46];

/* ---------- Картинки ---------- */
const IMG={},NAMES='blocks crane hook clamp shield base ice bolt fire panel g1 g2 g3 far ground'.split(' ');let loading=null,loaded=0;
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

/* ---------- Правила. S: n бросков, f этажи [x,w], s серия, c энергия, fx эффекты, d последний бросок [x,w,итог], w время победы ---------- */
const fresh=()=>({n:0,f:[],s:0,c:0,fx:{ice:0,fast:0,shield:0},d:null,w:0});
const mk=()=>({S:fresh(),view:[],fall:null,next:null,bits:[],anim:[],inc:[],end:-1,swing:0,ph:0,shake:0,ice:0,sw:0,sv:0,hit:9,tilt:0,bot:{}});
let B=[mk(),mk()],mode=null,ctx=null,raf=0,foe=1,out=[],aid=0,cd=0,cdN=0,T=0,W=0,H=0,D=1,clock=0,last=0,paused=false,endShown=false,cam=0,zoom=1,GY=0,s=1,ox=0,DH=1672,top=0,low=0;
const top_=b=>b.S.f.length?b.S.f[b.S.f.length-1]:[500,BW];
const winner=()=>{let r=-1;B.forEach((b,i)=>{const w=b.S.w;if(w&&(r<0||w<B[r].S.w||w===B[r].S.w&&b.ord<B[r].ord))r=i});return r};
// магия летит в того из соперников, кто сейчас выше всех
const rival=(i=0)=>{let r=-1;B.forEach((b,j)=>{if(j!==i&&!(mode==='net'&&!ctx.present(b.id))&&(r<0||b.S.f.length>B[r].S.f.length))r=j});return r};
// Баланс: центр тяжести всего, что выше этажа j, должен лежать над этим этажом. Возвращает первый этаж, который не держит, и насколько всё близко к краю
function balance(f){
  let sum=0,m=0,bad=-1,risk=0,dir=0;
  for(let j=f.length-1;j>=0;j--){if(m){const d=sum/m-f[j][0],k=Math.abs(d)/EDGE;if(k>risk){risk=k;dir=Math.sign(d)}if(k>1)bad=j}sum+=f[j][0];m++}
  return{bad,risk,dir};
}
function play(S,x){
  const px=S.f.length?S.f[S.f.length-1][0]:500,dx=x-px,fx={...S.fx},r={...S,n:S.n+1,f:S.f.slice(),fx};let k;
  if(Math.abs(dx)<=PERF){k=2;r.f.push([px,BW])}else{k=1;r.f.push([Math.round(x),BW])}
  if(!S.f.length&&Math.abs(dx)>EDGE)r.f.pop(),k=0;
  else{const q=balance(r.f);if(q.bad>=0){k=0;r.f.length=Math.max(q.bad+1,r.f.length-3)}} // падает не больше трёх этажей
  if(k===2){r.s++;r.c+=2;if(r.s%3===0)fx.shield=1}else{r.s=0;r.c+=k}
  r.c=Math.min(EMAX,r.c);if(fx.fast)fx.fast--;r.d=[Math.round(x),BW,k];return r;
}
const speed=S=>(1.65+Math.min(S.f.length*.03,.9))*(S.fx.fast?1.85:1);
const phase=b=>b.ph+(b.S.n%2?Math.PI/2:-Math.PI/2);
const swingX=b=>500+AMP*Math.sin(phase(b));
// Раскачивание: башня как пружина, чем выше и кривее, тем сильнее и медленнее качается
function sway(b,q,dt,t){
  const f=b.view,n=f.length,h=Math.min(1,n/18);if(!n){q.sw=q.sv=0;return}
  let c=0;for(const a of f)c+=a[0]-f[0][0];c/=n;
  const w=3.4-1.4*h,goal=h*(c*.14+(12+Math.abs(c)*.14)*Math.sin(t*1.1));
  q.sv+=((goal-q.sw)*w*w-q.sv*(b.S.s>1?1.6:.6))*dt;q.sw=Math.max(-75,Math.min(75,q.sw+q.sv*dt));
}
const lean=(b,i)=>b.sw*Math.min(1,(i+1)/Math.max(1,b.view.length))**1.6;
const fallT=(b,x)=>{const y=b.view.length*FH,h=b===B[0]?hangH(x):y+620;return .2+Math.max(0,h-y)/2600};
function aim(b){ // куда ляжет груз, если отпустить сейчас: инерция плюс качание башни к моменту касания
  const x0=swingX(b),v=AMP*Math.cos(phase(b))*speed(b.S),T=fallT(b,x0),q={sw:b.sw,sv:b.sv};
  for(let t=0;t<T;t+=1/60)sway(b,q,1/60,clock+t);
  return{x0,x:x0+v*DRIFT-q.sw};
}
const canDrop=i=>{const b=B[i];return !!mode&&!paused&&!b.fall&&cd<=0&&b.swing>.2&&!b.S.fx.ice&&winner()<0&&(mode!=='net'||i===0)};
const send=()=>{if(mode==='net')ctx.send({b:enc(B[0].S),a:out})};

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
function hit(i,k,by){const b=B[i];if(b.S.w)return;b.anim.push({k,t:0});b.inc.push({k,by,t:k===0?.45:.2})} // удар приходит, когда долетит
function strike(i,k,by){
  const b=B[i],S=b.S,mine=i===0;if(S.w)return;const say=t=>{if(mine)pop(t+(by&&B.length>2?' от: '+by:''))};
  if(S.fx.shield){S.fx.shield=0;if(mine)pop('Щит спас!');tone(700,.2,'triangle',.14)}
  else if(k===0){if(S.f.length){S.f=S.f.slice();const f=S.f.pop();debris(b,S.f.length,f,1);if(!b.fall)b.view=S.f.slice()}burst(b);b.shake=.6;b.sv+=150*Math.min(1,b.view.length/18);say('Огонь!');tone(70,.5,'sawtooth',.16)}
  else if(k===1){S.fx.ice=1;b.ice=FREEZE;say('Лёд!');tone(1500,.3,'sine',.08)}
  else{S.fx.fast=3;b.shake=.3;b.sv-=120*Math.min(1,b.view.length/18);say('Молния!');tone(60,.5,'square',.12)}
  if(mine)send();ui();
}

/* ---------- Бросок этажа ---------- */
function debris(b,i,f,d){b.bits.push({x:f[0]+b.sw,y:i*FH,i,vx:d*170,vy:140,r:0,vr:d*1.5})}
function burst(b){if(calm)return;const [x]=top_(b),y=b.S.f.length*FH;for(let j=0;j<26;j++)b.bits.push({dot:1,x:x+(Math.random()-.5)*160,y,vx:(Math.random()-.5)*620,vy:200+Math.random()*420,c:['#ffd23c','#ff8a1c','#d9341c','#7a4a2a'][j%4],z:8+Math.random()*12})}
// этажи с номера i заваливаются через край опоры одним куском, потом летят по отдельности
function topple(b,list,i,px,d){
  for(const [j,f] of list.entries()){const x=f[0]+b.sw,y=(i+j)*FH;b.bits.push({x,y,i:i+j,r:0,vx:0,vy:0,vr:0,tip:{d,th:0,om:.7,px:px+b.sw,py:i*FH,ox:x-px-b.sw,oy:(j+.5)*FH}})}
}
function puff(b,x,y,n,c,w=BW){if(calm)return;for(let j=0;j<n;j++){const u=j/(n-1)-.5;b.bits.push({dot:1,x:x+u*w,y,vx:u*420,vy:90+Math.random()*170,c:c[j%c.length],z:7+Math.random()*6})}}
function commit(b,next,x0){
  const i=b.view.length,own=x0!==undefined,h=b===B[0]?hangH(x0??500):i*FH+620,q={sw:b.sw,sv:b.sv},T=fallT(b,x0??500);
  for(let t=0;t<T;t+=1/60)sway(b,q,1/60,clock+t);
  const x1=next.d[0]+q.sw;x0??=x1-40*(b.S.n%2?-1:1);
  b.fall={x:next.d[0],x0,x1,y0:Math.max(h,i*FH+60),y1:i*FH,t:0,T,k:next.d[2],i,r:-Math.asin(Math.max(-.9,Math.min(.9,(x0-500)*K/ROPE)))*.22};b.S=next;
}
function land(b,i){
  const q=b.fall,v=i===0?1:.2,F=b.view,top=F.length?F[F.length-1][0]:500,dx=q.x-top,d=Math.sign(dx)||1,all=[...F.map(f=>f.slice()),[q.x,BW]],h=Math.min(1,all.length/18);
  b.fall=null;b.swing=0;b.ph=0;b.sv+=dx*.5*h;
  if(q.k===0){
    const m=b.S.f.length,gone=all.slice(m),alone=gone.length<2;
    if(alone&&Math.abs(dx)>BW*.92)b.bits.push({x:q.x1,y:q.y1,i:q.i,vx:d*70,vy:-700,r:q.r,vr:d*.5});
    else{const base=m?all[m-1][0]:500,c=gone.reduce((a,f)=>a+f[0],0)/gone.length,e=Math.sign(c-base)||d;topple(b,gone,m,base+e*BW/2*(m?1:.9),e)}
    b.sv-=d*110*h;b.shake=alone?.2:.45;tone(150,.4,'sawtooth',.1*v);tone(95,.5,'sawtooth',.1*v,.12);if(!alone)tone(55,.7,'square',.1*v,.3);if(i===0)pop(alone?'Не удержался!':'Башня рухнула!');
  }else{
    b.hit=0;b.tilt=q.k===2?q.r*.5:d*Math.min(.075,Math.abs(dx)/2200)+q.r*.3;
    if(q.k===2){if(i===0)pop(b.S.s%3===0&&b.S.s?'Точно! Щит готов':b.S.s>1?'Точно! ×'+b.S.s:'Точно!');[0,4,7].forEach((n,j)=>tone(440*2**((n+Math.min(b.S.s,8))/12),.22,'triangle',.16*v,j*.06));puff(b,q.x1,q.y1,16,['#ffe9a8','#ffc72c','#fff'])}
    else{tone(190,.12,'square',.08*v);tone(110,.2,'triangle',.22*v,.02);puff(b,q.x1,q.y1,10,['#cbb7d6','#9c86b0','#e8dcee']);if(i===0&&balance(b.S.f).risk>.72){pop('Кренится!');tone(240,.5,'sawtooth',.04)}}
  }
  b.view=b.S.f.slice();if(b.S.w)b.end=0;if(b.next){const o=b.next;b.next=null;remote(i,o)}ui();
}
function drop(i,at){
  if(!canDrop(i))return;const b=B[i],a=aim(b),next=play(b.S,at??a.x);
  if(next.f.length>=GOAL)next.w=Math.max(1,Math.round(T*1000));
  if(i===0)tone(330,.08,'sine',.12);commit(b,next,a.x0);if(i===0)send();ui();
}
function remote(i,o){
  const b=B[i];if(b.fall){b.next=o;return}
  if(o.n===b.S.n+1&&o.d)commit(b,o);
  else{if(o.n===b.S.n&&o.f.length===b.S.f.length-1){debris(b,o.f.length,b.S.f[o.f.length],1);b.shake=.6;b.S=o;burst(b)}b.S=o;b.view=o.f.slice();if(o.w&&b.end<0)b.end=0}
  ui();
}
function bot(dt){
  const b=B[1],o=b.bot,x0=o.at??0,x1=o.at=aim(b).x;
  if(canDrop(1)){
    if(o.n!==b.S.n){o.n=b.S.n;o.wait=.5+Math.random()*1.3;const q=()=>Math.random()+Math.random()+Math.random()-1.5;const f=b.S.f,c=f.length?f.reduce((a,z)=>a+z[0],0)/f.length:500;o.x=Math.max(270,Math.min(730,top_(b)[0]+(c-top_(b)[0])*.35+q()*85*(b.S.fx.fast?1.8:1)))}
    if((o.wait-=dt)<0&&(x0-o.x)*(x1-o.x)<=0)drop(1,o.x);
  }
  if(cd<=0&&b.S.c>=(o.want??=3+Math.floor(Math.random()*3))){o.use=(o.use??1+Math.random()*3)-dt;if(o.use<0){const k=[0,1,2].filter(k=>MAGIC[k].cost<=b.S.c);cast(1,k[Math.floor(Math.random()*k.length)]);o.use=o.want=undefined}}
}

/* ---------- Сцена ---------- */
const probe=document.createElement('div');probe.style.cssText='position:fixed;visibility:hidden;padding:env(safe-area-inset-top,0px) 0 env(safe-area-inset-bottom,0px)';document.body.append(probe);
function size(){
  D=Math.min(devicePixelRatio||1,2.5);W=innerWidth;H=innerHeight;cv.width=Math.round(W*D);cv.height=Math.round(H*D);
  const v=Math.min(W,H*.64),c=getComputedStyle(probe);s=v/941;ox=(W-v)/2;DH=H/s;top=(parseFloat(c.paddingTop)||0)/s;low=(parseFloat(c.paddingBottom)||0)/s*.7;if(mode)ui();
}
const floorY=()=>DH-low-267-147; // земля, когда камера внизу
const pivotY=()=>top+238;
// высота груза над землёй в единицах башни
const hangH=x=>{const d=(x-500)*K;return(GY+cam-(pivotY()+Math.sqrt(Math.max(1,ROPE**2-Math.min(d*d,ROPE**2*.8)))+66))/K};
function block(i,c,z=1){
  const im=dye('blocks',c),t=(i*7+3*Math.floor(i/10))%10,q=BW*K/504*z;
  g.drawImage(im,(t%2)*508,Math.floor(t/2)*212+1,508,210,-254*q,-212*q,508*q,212*q);
}
const text=(t,x,y,z,a='center')=>{g.font='700 '+z+'px "Pixelify Sans",Rubik,sans-serif';g.textAlign=a;g.textBaseline='middle';g.lineJoin='round';g.lineWidth=z*.2;g.strokeStyle='#1c0b30';g.strokeText(t,x,y);g.fillStyle='#fff3cf';g.fillText(t,x,y)};
function rope(x0,y0,x1,y1,w=11){
  g.lineCap='round';g.strokeStyle='#2a1420';g.lineWidth=w+5;g.beginPath();g.moveTo(x0,y0);g.lineTo(x1,y1);g.stroke();
  g.strokeStyle='#d9a25a';g.lineWidth=w;g.stroke();g.lineCap='butt';g.setLineDash([4,7]);g.strokeStyle='#8f5a2c';g.stroke();g.setLineDash([]);
}
function tower(b,cx){
  const z=zoom,sh=b.shake>0&&!calm?Math.sin(clock*70)*12*b.shake*2:0,X=u=>cx+sh+(u-500)*K*z,Y=u=>GY+cam-u*K*z,F=b.view,c=b.col;
  g.drawImage(IMG.base,cx-177*z,GY+cam-5*z,354*z,48*z);
  const vis=y=>Y(y)>-160&&Y(y)<DH+200;
  for(let i=0;i<F.length;i++)if(vis(i*FH)){
    // наклон этажа от раскачивания; только что поставленный этаж ещё покачивается на ребре
    let a=(lean(b,i)-lean(b,i-1))/FH,up=0,px=0;
    if(i===F.length-1&&b.hit<.9){const w=b.tilt*Math.exp(-5*b.hit)*Math.cos(b.hit*17);a+=w;px=Math.sign(w)*BW*K*z/2;up=Math.abs(Math.sin(b.hit*9))*9*Math.exp(-7*b.hit)*z}
    g.save();g.translate(X(F[i][0]+lean(b,i))+px,Y(i*FH)-up);g.rotate(a);g.translate(-px,0);block(i,b.S.fx.ice&&i>=F.length-2?'ice':c,z);g.restore()}
  const tx=(F.length?F[F.length-1][0]:500)+(F.length?b.sw:0),ty=F.length*FH;
  if(b.S.fx.ice){const q=z;g.drawImage(IMG.ice,X(tx)-190*q,Y(ty)-300*q+(calm?0:Math.sin(clock*2)*3),384*q,480*q)}
  if(b.S.fx.shield){g.globalAlpha=.55+.25*Math.sin(clock*4);g.strokeStyle='#ffd76b';g.lineWidth=9*z;for(let j=0;j<11;j++){g.beginPath();g.arc(X(tx),Y(ty)+70*z,215*z,Math.PI*(1.06+j*.08),Math.PI*(1.11+j*.08));g.stroke()}g.globalAlpha=1}
  if(b.end>.2){const p=Math.min(1,(b.end-.2)/.3),y=Y(ty)+6*z,h=230*z*p;g.fillStyle='#2a1420';g.fillRect(X(tx)-7*z,y-h,14*z,h);g.fillStyle='#c98a3c';g.fillRect(X(tx)-3*z,y-h,6*z,h);
    const im=dye('crane',c),f=Math.sin(clock*4)*5*z;g.save();g.translate(X(tx)+6*z,y-h+8*z);g.transform(1,f/120/z,0,1,0,0);g.drawImage(im,14,338,58,128,0,0,75*z,165*z*p);g.restore()}
  for(const q of b.bits){g.save();g.translate(X(q.x),Y(q.y+(q.dot?0:FH/2)));if(q.dot){g.fillStyle=q.c;g.fillRect(-q.z/2,-q.z/2,q.z,q.z)}else{g.rotate(q.r);g.translate(0,FH/2*K*z);g.globalAlpha=q.rest>1.4?Math.max(0,1-(q.rest-1.4)/.6):1;block(q.i,c,z)}g.restore()}
  if(b.fall){const q=b.fall,t=Math.min(1,q.t/q.T),y=q.y0+(q.y1-q.y0)*t*t,x=q.x0+(q.x1-q.x0)*(1-(1-t)**1.6);
    if(!calm){g.strokeStyle='rgba(255,243,207,.55)';g.lineWidth=4;g.beginPath();for(let j=0;j<7;j++){const a=X(x)+(j-3)*BW*K/7,l=60+j*37%90;g.moveTo(a,Y(y)-150);g.lineTo(a,Y(y)-150-l*t*1.5)}g.stroke()}
    g.save();g.translate(X(x),Y(y));g.translate(0,-66*z);g.rotate(q.r*(1-t*.6));g.translate(0,66*z);block(q.i,c,z);g.restore()}
  const ay=Math.max(top+520,Math.min(DH-low-330,Y(ty)));
  for(const a of b.anim){
    if(a.k===1&&a.t<.9&&ay!==Y(ty)){g.globalAlpha=Math.min(1,(.9-a.t)*3);g.drawImage(IMG.ice,X(tx)-190,ay-300);g.globalAlpha=1}
    if(a.k===0&&a.t<.6){const p=Math.min(1,a.t/.45),d=(1-p)*620;g.globalAlpha=a.t>.45?1-(a.t-.45)/.15:1;g.drawImage(IMG.fire,X(tx)-305-d,ay-215-d*.62);g.globalAlpha=1}
    if(a.k===2&&a.t<.8){const p=a.t<.12?a.t/.12:1;g.globalAlpha=a.t>.6?(.8-a.t)/.2:p;const im=IMG.bolt;if(a.t<.12||Math.sin(a.t*60)<-.6)g.drawImage(im,0,0,364,156,X(tx)-178,ay-295,364,156);else g.drawImage(im,X(tx)-178,ay-295);g.globalAlpha=1}
  }
}
function crane(b){
  const im=dye('crane',b.col),sh=PX-358,y=top+64;
  if(DH-low-267>top+1300)for(let q=top+1230;q<DH-low-250;q+=480)g.drawImage(im,0,720,80,480,sh,q,80,480);
  g.drawImage(im,sh,y);
  if(winner()>=0&&!b.fall)return;
  const py=pivotY()+34;
  if(b.fall){const q=Math.min(1,b.fall.t/b.fall.T),a=Math.asin(Math.max(-.9,Math.min(.9,(b.fall.x0-500)*K/ROPE)))*Math.cos(q*4),l=205-110*q;
    rope(PX+Math.sin(a)*34,pivotY()+Math.cos(a)*34,PX+Math.sin(a)*(l-35),pivotY()+Math.cos(a)*(l-35));g.save();g.translate(PX+Math.sin(a)*l,pivotY()+Math.cos(a)*l);g.rotate(-a);g.drawImage(IMG.hook,-29,-38);g.restore();return}
  const x=swingX(b),d=(x-500)*K,a=Math.asin(Math.max(-.9,Math.min(.9,d/ROPE))),R=l=>[PX+Math.sin(a)*l,pivotY()+Math.cos(a)*l],[hx,hy]=R(205),[bx,by]=R(ROPE),w=BW,r=-a*.22,cs=Math.cos(r),sn=Math.sin(r),hw=w*K*.4;
  const P=u=>[bx+u*cs+58*sn,by+u*sn-58*cs];
  rope(PX+Math.sin(a)*34,pivotY()+Math.cos(a)*34,...R(170));
  for(const u of[-hw,hw])rope(hx,hy+30,...P(u),7);
  g.save();g.translate(hx,hy);g.rotate(-a);g.drawImage(IMG.hook,-29,-38);g.restore();
  g.save();g.translate(bx,by);g.rotate(r);g.translate(0,66);block(b.S.f.length,b.S.fx.ice?'ice':b.col);
  for(const u of[-1,1]){g.save();g.translate(u*hw,-134);g.scale(-u,1);g.drawImage(IMG.clamp,-20,-14,37*.9,60*.9);g.restore()}
  g.restore();
  if(b.S.fx.fast&&!calm){g.strokeStyle='#ffe066';g.lineWidth=5;for(let j=0;j<4;j++){let X=bx+(((clock*7|0)*37+j*91)%300-150)*w/BW,Y=by-80+(j*53)%130;g.beginPath();g.moveTo(X,Y);for(let n=0;n<3;n++){X+=(((clock*9|0)+n*7+j*3)%5-2)*10;Y+=14;g.lineTo(X,Y)}g.stroke()}}
}
function panel(b){
  const y=DH-low-267;g.fillStyle='#2b1140';g.fillRect(0,y+240,941,DH);g.drawImage(IMG.panel,0,y);
  MAGIC.forEach((m,k)=>{const x=[231,471,707][k],r=Math.min(1,b.S.c/m.cost),live=cd<=0&&winner()<0;
    if(r<1){g.fillStyle='rgba(24,8,44,.72)';const h=146*(1-r);g.fillRect(x-73,y+54,146,h);if(r>0){g.fillStyle='#ffe066';g.fillRect(x-73,y+54+h-3,146,5)}}
    else if(live){g.globalAlpha=calm?1:.75+.25*Math.sin(clock*5+k);const q=IMG['g'+(k+1)];g.drawImage(q,[112,350,588][k],y+25);g.globalAlpha=1}});
}
function draw(){
  g.setTransform(1,0,0,1,0,0);g.fillStyle='#1c0b30';g.fillRect(0,0,cv.width,cv.height);
  g.save();g.setTransform(s*D,0,0,s*D,ox*D,0);g.beginPath();g.rect(0,0,941,DH);g.clip();g.imageSmoothingQuality='high';
  if(loaded<NAMES.length){text('Загружаем: '+Math.round(loaded/NAMES.length*100)+'%',470,DH/2,54);g.restore();return}
  const b=B[0],r=B[foe];
  const fy=Math.min(0,GY-2358+Math.min(cam*.3,1100));g.drawImage(IMG.far,0,fy);
  if(fy+2492<DH){g.fillStyle='#26331c';g.fillRect(0,fy+2491,941,DH)}
  if(cam<DH){g.fillStyle='#2f4420';g.fillRect(0,GY+cam+140,941,DH);g.drawImage(IMG.ground,0,GY+cam-22)}
  if(r)tower(r,FX);
  if(!endShown)crane(b);tower(b,PX);
  // где верх башни соперника, если он за краем экрана
  if(r&&!endShown){const y=GY+cam-r.view.length*FH*K;if(y<top+330||y>DH-low-300){const up=y<top+330;text((up?'▲ ':'▼ ')+Math.abs(r.view.length-b.view.length),FX,up?top+(B.length>2?300:215):DH-low-310,44)}}
  if(!endShown){panel(b);
    [[b,225],[r,717]].forEach(([q,x])=>{if(!q)return;g.drawImage(dye('shield',q.col),x-95,top+4);text(q.view.length,x,top+72,70);text(q.name,x,top+158,30)})}
  g.restore();
}
function frame(now){
  if(!mode)return;const dt=Math.min(.05,(now-last)/1000||0);last=now;raf=requestAnimationFrame(frame);
  if(loaded<NAMES.length){draw();return}
  const run=!paused||mode==='net';if(run)step(dt);draw();
}
function step(dt){
  clock+=dt;
  if(cd>0){cd-=dt;const n=Math.ceil(cd-.2);if(n!==cdN&&cd>.2){cdN=n;pop(String(n));tone(440,.12)}if(cd<=0){cdN=0;pop('Строим!');tone(880,.25);ui()}}
  else if(winner()<0)T+=dt;
  B.forEach((b,i)=>{
    sway(b,b,dt,clock);b.hit+=dt;
    if(cd<=0&&!b.fall&&winner()<0&&!b.S.fx.ice){b.swing+=dt;b.ph+=dt*speed(b.S)}
    if(b.ice>0&&(b.ice-=dt)<=0){b.S.fx.ice=0;if(i===0)send();ui()}
    if(mode==='bot'&&i===1)bot(dt);
    if(b.fall&&(b.fall.t+=dt)>=b.fall.T)land(b,i);
    for(const a of b.anim)a.t+=dt;b.anim=b.anim.filter(a=>a.t<1);
    for(const q of b.inc.slice())if((q.t-=dt)<=0){b.inc.splice(b.inc.indexOf(q),1);strike(i,q.k,q.by)}
    b.shake=Math.max(0,b.shake-dt);
    if(b.end>=0){const t=b.end;b.end+=dt;if(t<1&&b.end>=1)finish()}
    for(const q of b.bits){
      if(q.tip){const p=q.tip;p.om+=(1+9*Math.sin(p.th+.12))*dt;p.th+=p.om*dt;
        const a=p.th*p.d,c=Math.cos(a),n=Math.sin(a),rx=p.ox*c+p.oy*n,ry=p.oy*c-p.ox*n;q.x=p.px+rx;q.y=p.py+ry-FH/2;q.r=a;
        if(p.th>.95){q.vr=p.om*p.d;q.vx=ry*q.vr+p.d*60;q.vy=-rx*q.vr;q.tip=null}
        continue}
      if(q.rest!==undefined)q.rest+=dt;
      if(!q.dot&&q.y<-20&&q.vy<0){q.y=-20;q.rest??=0;if(q.vy<-250)puff(b,q.x,0,8,['#6f8f3a','#4c6b2c','#8a6a4a'],300);q.vy=q.vy<-120?-q.vy*.3:0;q.vx*=.55;q.vr*=.45}
      q.vy-=1700*dt;q.x+=q.vx*dt;q.y+=q.vy*dt;if(q.vr)q.r+=q.vr*dt}
    b.bits=b.bits.filter(q=>q.dot?GY+cam-q.y*K<DH+100:!(q.rest>2)).slice(-160);
  });
  const n=B[0].view.length,e=1-Math.exp(-dt*5);let gy=floorY(),c=Math.max(0,n*FH*K-(gy-top-868)),z=1;
  if(endShown){const m=Math.max(...B.slice(0,2).map((_,i)=>(i?B[foe]:B[0])?.view.length||0));gy=DH-$('end').offsetHeight/s-46;c=0;z=Math.min(1,(gy-top-60)/(m*FH*K+300))}
  if(!GY){GY=gy;cam=c;zoom=z}GY+=(gy-GY)*e;cam+=(c-cam)*e;zoom+=(z-zoom)*e;
}

/* ---------- Обмен состоянием ---------- */
const enc=S=>({n:S.n,s:S.s,c:S.c,fx:S.fx,d:S.d,w:S.w,f:S.f.map(f=>f.join()).join(';')});
function dec(o){ // чужие данные: проверяем каждое число
  try{
    const N=(v,a,b)=>{v=Number(v);if(!Number.isFinite(v)||v<a||v>b)throw 0;return Math.round(v)};
    const f=o.f?String(o.f).split(';').slice(0,GOAL).map(q=>{const a=q.split(',');return[N(a[0],-3000,4000),BW]}):[],fx={};
    for(const k in fresh().fx)fx[k]=N(o.fx?.[k]||0,0,9);
    return{n:N(o.n,0,1e5),s:N(o.s,0,1e4),c:N(o.c||0,0,EMAX),fx,d:o.d?[N(o.d[0],-4000,5000),N(o.d[1],1,BW),N(o.d[2],0,2)]:null,w:N(o.w||0,0,1e8),f};
  }catch{return null}
}

/* ---------- Кнопки и подписи ---------- */
function pop(t){const e=$('tpop');e.textContent=t;e.classList.remove('go');void e.offsetWidth;e.classList.add('go')}
function finish(){
  if(endShown)return;endShown=true;pause(false);const w=winner();if(w!==0){tone(196,.5);if(w>0)foe=w}else Core.chord();
  const o=B.map((b,i)=>({b,n:i===w?1e3:b.S.f.length})).sort((a,c)=>c.n-a.n);
  ctx.end(o.map(q=>({id:q.b.id,rank:o.findIndex(z=>z.n===q.n),val:plural(q.b.S.f.length,'этаж','этажа','этажей')})));ui();
}
function pause(v){paused=v;$('tmenu').hidden=!v;$('tsnd').textContent=Core.mute?'Включить звук':'Выключить звук';$('tnote').textContent=mode==='net'?'Соперники продолжают строить, игра не остановится.':'Игра на паузе.'}
$('mg').innerHTML=MAGIC.map((m,k)=>'<button data-k="'+k+'" aria-label="'+m.name+': '+m.txt+'"></button>').join('');
$('mg').querySelectorAll('button').forEach(b=>b.addEventListener('pointerdown',e=>{e.preventDefault();cast(0,+b.dataset.k)}));
$('mg').addEventListener('click',e=>{if(e.detail===0&&e.target.dataset.k)cast(0,+e.target.dataset.k)});
$('tp').onclick=()=>pause(true);$('tgo').onclick=()=>pause(false);$('tsnd').onclick=()=>{$('snd').click();pause(true)};$('tout').onclick=()=>{pause(false);$('back').click()};
function ui(){
  if(!mode)return;
  if(B.length>2){const r=rival();if(r>0&&(!B[foe]||!ctx.present(B[foe].id)||B[r].S.f.length>B[foe].S.f.length+1))foe=r}
  const S=B[0].S,px=v=>v*s+'px';
  $('mg').hidden=$('tp').hidden=endShown;
  $('mg').querySelectorAll('button').forEach((b,k)=>{Object.assign(b.style,{left:ox+([231,471,707][k]-95)*s+'px',top:(DH-low-267+127-95)*s+'px',width:px(190),height:px(190)});b.disabled=S.c<MAGIC[k].cost});
  Object.assign($('tp').style,{left:ox+470*s-24+'px',top:(top+60)*s-24+'px'});
  $('tpop').style.top=(top+470)*s+'px';
  const v=$('riv');v.hidden=endShown||mode!=='net'||B.length<3;Object.assign(v.style,{left:'auto',right:ox+8+'px',top:(top+186)*s+'px',bottom:'auto'});
  if(!v.hidden)v.innerHTML=B.slice(1).sort((a,b)=>b.S.f.length-a.S.f.length).map(b=>'<span class="'+(ctx.present(b.id)?'':'off')+'">'+face(b.av)+b.view.length+'</span>').join('');
  const m=mode==='net'&&ctx.lost()?'Связь пропала, подключаемся снова':mode==='net'&&B.length>1&&rival()<0?'Соперники вышли':'';$('note').textContent=m;$('note').hidden=!m;$('note').style.top=(top+186)*s+'px';
}
cv.addEventListener('pointerdown',e=>{e.preventDefault();drop(0)});
addEventListener('keydown',e=>{if(!mode||e.repeat||e.target.closest?.('.sheet'))return;if(e.code==='Space'){e.preventDefault();drop(0)}else if(/^Digit[123]$/.test(e.code))cast(0,+e.code[5]-1)});
addEventListener('resize',size);
Games.tower={
  name:'Башня',min:1,text:'Кто первым построит 30 этажей. Огонь, лёд и молния мешают соперникам.',
  rules:'<p>Нажмите на экран, чтобы кран отпустил этаж. Кто первым построит 30 этажей, тот победил. Груз летит по инерции, а высокая башня качается.</p><p>Следите за балансом. Если верх слишком сильно свесился в одну сторону, он упадёт, до трёх этажей сразу. Следующий этаж можно поставить с другой стороны и выровнять башню.</p><p>Каждый этаж даёт энергию для магии, ровный этаж даёт вдвое больше. Магия летит в того, чья башня выше. Три ровных этажа подряд дают щит, он отразит один удар.</p>'+MAGIC.map((m,k)=>'<p class="mr"><img src="art/g'+(k+1)+'.webp" alt="" loading="lazy"><span><b>'+m.name+'</b> '+m.txt+'.</span></p>').join(''),
  preload:()=>load().catch(()=>{}),
  start(c){
    ctx=c;mode=c.mode;foe=1;paused=endShown=false;out=[];aid=0;T=0;cd=3.2;cdN=0;GY=0;
    const me=c.players.find(p=>p.id===c.me)||c.players[0];
    B=[me,...c.players.filter(p=>p!==me)].map(p=>Object.assign(mk(),{id:p.id,av:p.av,name:p===me?'Вы':p.name,ord:c.players.indexOf(p),col:c.players.indexOf(p)%HUE.length,seen:0,last:null}));
    $('tower').hidden=false;pause(false);size();
    const o=c.saved&&dec(c.saved.b||{});if(o&&!o.w&&o.n){o.fx.ice=0;B[0].S=o;B[0].view=o.f.slice();cd=.5;if(Array.isArray(c.saved.a)){out=c.saved.a;aid=Math.max(0,...out.map(a=>+a[0]||0))}}
    load().catch(()=>{$('note').textContent='Не загрузились картинки. Проверьте интернет и зайдите снова.';$('note').hidden=false});
    send();last=performance.now();cancelAnimationFrame(raf);raf=requestAnimationFrame(frame);
  },
  stop(){mode=null;paused=false;cancelAnimationFrame(raf);$('tower').hidden=true},
  on(pid,st){
    const i=B.findIndex(b=>b.id===pid),b=B[i];if(i<1||!st)return;
    const j=JSON.stringify(st.b);if(j!==b.last){b.last=j;const o=dec(st.b||{});if(o)remote(i,o)}
    if(Array.isArray(st.a))for(const a of st.a.slice(-6))if(Array.isArray(a)&&Number.isInteger(a[0])&&a[0]>b.seen&&a[0]<1e6){b.seen=a[0];if(!MAGIC[a[1]])continue;if(a[2]===ctx.me)hit(0,a[1],b.name);else B.find((q,n)=>n&&q.id===a[2])?.anim.push({k:a[1],t:0})}
  },
  refresh(){if(mode)ui()}
};
window.__test?.({get B(){return B},swingX,top_,aim,balance,canDrop,drop,cast,hit,winner,ui,get mode(){return mode}});
}
