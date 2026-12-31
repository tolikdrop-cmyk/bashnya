/* Небесный дракон: утверждённая анимация v6 из «Механика игры/Атакующие способности/dragon-v6/neck6.cjs».
   Внутри координаты ролика: башня стоит на x=800, её верх на y=261, этаж 80 точек. Время до FIRE и после него как в ролике,
   добавлены выбор цели, раннее окончание огня (дождь, мало блоков) и отлёт. */
window.Dragon=dye=>{
  const {sin,cos,PI:pi}=Math,cl=x=>Math.max(0,Math.min(1,x)),sm=x=>cl(x)**2*(3-2*cl(x)),mix=(a,b,u)=>a+(b-a)*u;
  const X=800,FIRE=10.33,END=8.4,AWAY=2.6,RATE=2*pi/5.4,N=510,S=5,Q=.6; // S: шаг, с которым рисуем звенья тела; Q: чёткость вспомогательных холстов головы
  const cv=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
  const rigs={},mix1=cv(440*Q,380*Q),mc=mix1.getContext('2d'),film=cv(520*Q,460*Q),fg=film.getContext('2d');
  function rig(c){ // шесть поворотов головы и затемнённые дальние лапы; картинки уменьшены вдвое
    if(rigs[c])return rigs[c];
    const A={parts:dye('dragon-parts',c),turns:dye('dragon-turns',c)},poses=[];
    for(const [id,l,t,r,b,x,y,s,eye,nose] of[['turns',10,0,610,600,318,321,.344,0,32],['turns',635,0,1250,600,935,328,.354,40,29],['parts',125,0,798,404,510,230,.391,69,20],['turns',632,636,1250,1244,920,939,.338,38,17],['turns',0,633,609,1250,320,935,.334,0,0],['parts',802,0,1470,414,1170,230,.391,69,20]]){
      const pic=cv(340*Q,300*Q),p=pic.getContext('2d');p.scale(Q,Q);p.imageSmoothingQuality='high';p.drawImage(A[id],l/2,t/2,(r-l)/2,(b-t)/2,170+(l-x)*s,150+(t-y)*s,(r-l)*s,(b-t)*s);poses.push({pic,eye,nose})}
    const dark=cv(A.parts.width,A.parts.height),d=dark.getContext('2d');d.drawImage(A.parts,0,0);d.globalCompositeOperation='source-atop';d.fillStyle='rgba(0,0,0,.32)';d.fillRect(0,0,dark.width,dark.height);
    return rigs[c]={parts:A.parts,dark,poses};
  }
  const stop=x=>FIRE+x.burn;
  function track(t){
    const th=(t-3)*RATE;
    if(t<3){const k=sm(t/3),bend=sm((t-1.7)/1.3);return{x:298+152*k+26*sin((t-3)*2.3)*(1-bend),y:281-78*sin(k*pi)-35*k+70*(t-3)*bend,z:.14+.77*k,depth:t-3}}
    const z=sin(th);return{x:X-350*cos(th),y:246+105*z+206*z*z*(z<0?1:0)+15*sin(2*th),z:.91+.315*z,depth:z};
  }
  function spine(x,t,last=N,by=1){
    const phase=t*3.18,inh=sm((t-9.14)/.78)-sm((t-9.93)/.44),f=t-FIRE,power=sm((t-9.92)/.41)-sm((f-x.burn)/.65),ready=sm((t-END)/1.02),D=x.ay-301;
    // голова опускается вслед за горящими блоками, но держится не дальше длины струи
    const hx=450+86*ready-48*inh+21*power+7*sin(phase),hy=246-80*ready-39*inh+55*power+Math.max(D*.306,D-222)+10*sin(phase),pts=[];let sx=0,sy=0;
    for(let i=0;i<=last;i++){
      const p=i/N,neck=1-sm((p-.03)/.2),ang=(.57+.36*p)*sin(10.7*p-phase)*(1-neck)+neck*1.10+.1;
      if(i){sx-=cos(ang);sy+=sin(ang)}if(i%by)continue;
      const now=t-i/430,v=track(now),wave=sin(phase-10*p),hover=sm((now-END)/1.06),k=sm((now-2.4)/1.1),curl=sm(p*3.7);
      let px=v.x+(1-k)*v.z*(44*sin(phase*.74-5*p)*curl-199*p),py=v.y+v.z*(wave*(12+35*curl)+48*curl);
      if(now>END){const w=cl((now-END)/1.06);px=450+90*w*w;py=246+90*sin(pi*w)+12*wave+40*curl}
      pts.push({x:mix(px,hx+sx,hover),y:mix(py,hy+sy,hover),z:mix(v.z,1,hover),depth:mix(v.depth,1,hover)});
    }
    return pts;
  }
  function neck(x){ // шея ведёт голову: семь точек, запаздывание 0,05 с
    const J=x.J,t=J.n/60,P=spine(x,t,70,10),A=P[0],f=t-FIRE;let dx=0,dy=0,dz=0;
    for(let i=1;i<=7;i++){const n=P[i],w=(80-i*10)/280;dx+=(A.x-n.x)*w;dy+=(A.y-n.y)*w;dz+=(A.depth-n.depth)*350*w}
    const fly=sm((t-2.39)/.86),aim=sm((t-8.4)/1.02);let yaw=Math.atan2(dx,dz)*fly;
    while(yaw-J.y>pi)yaw-=2*pi;while(yaw-J.y<-pi)yaw+=2*pi;
    yaw=mix(yaw,2.5*pi,aim)+.45*pi*sm((t-stop(x)-.7)/.9); // улетая, отворачивается от зрителя
    const pitch=Math.atan2(dy,Math.hypot(dx,dz)),side=sin(yaw),inh=sm((t-9.14)/.78)-sm((t-9.93)/.48),power=sm((t-9.92)/.54)-sm((f-x.burn+.08)/.7);
    let tilt=.31*side*pitch-.135*cos(yaw)*fly-.08*side+.31*aim-.28*inh;tilt=mix(tilt,Math.atan2(x.ay-A.y,x.ax-A.x)-.36,power);
    if(!J.on){J.on=1;J.py=0;J.pr=0}
    const o=40,dt=1/240,q=Math.exp(-o*dt);J.oy=J.y;J.or=J.r;
    for(let j=0;j<4;j++){const ay=mix(J.py,yaw,(j+.5)/4),ar=mix(J.pr,tilt,(j+.5)/4),ey=J.y-ay,er=J.r-ar,cy=J.vy+o*ey,cr=J.vr+o*er;
      J.y=ay+(ey+dt*cy)*q;J.r=ar+(er+dt*cr)*q;J.vy=(J.vy-o*dt*cy)*q;J.vr=(J.vr-o*dt*cr)*q}
    J.py=yaw;J.pr=tilt;J.n++;
  }
  // aim: середина цели в координатах ролика
  function step(x,dt,aim){
    if(!x.J){x.J={n:-90,y:0,r:0,vy:0,vr:0,oy:0,or:0};x.ax=aim.x;x.ay=aim.y}
    const k=1-Math.exp(-dt*7);x.ax+=(aim.x-x.ax)*k;x.ay+=(Math.max(301,aim.y)-x.ay)*k;
    while(x.J.n<=x.t*60)neck(x);
  }
  function head(R,P,th,roll,jaw,g){
    const dir=sin(th)>=0?1:-1,u=Math.acos(cos(th))*4/pi,i=Math.min(3,Math.floor(u)),p=R.poses;let v=u-i,A=p[i],B=p[i+1];if(jaw>0){A=p[2];B=p[5];v=jaw}
    const w=sm((v-.13)/.74),dx=B.eye-A.eye,dy=B.nose-A.nose;
    g.save();g.translate(P.x,P.y);g.rotate(roll);g.scale(P.z*dir,P.z);mc.setTransform(Q,0,0,Q,0,0);mc.clearRect(0,0,440,380);mc.globalCompositeOperation='lighter';
    for(let [a,k,m] of[[A,1-w,v],[B,w,v-1]]){if(k<=0)continue;
      mc.globalAlpha=k;mc.save();if(dir<0&&(a===p[0]||a===p[4])){mc.translate(440,0);mc.scale(-1,1);m=-m}
      if(!m)mc.drawImage(a.pic,50,40,340,300);else for(let y=0;y<300;y+=5){const face=sm((y-85)/75);mc.drawImage(a.pic,0,y*Q,340*Q,5*Q,50+dx*m*(.15+.85*face),40+y+dy*m*.7*face,340,5)}
      mc.restore()}
    g.drawImage(mix1,-220,-190,440,380);g.restore();
  }
  function connected(R,P,x,jaw,g){
    const J=x.J,u=cl(x.t*60-J.n+2),y=mix(J.oy,J.y,u),r=mix(J.or,J.r,u),s=Math.min(1,Math.abs(J.vy)*.8);
    if(s<.04)return head(R,P,y,r,jaw,g);
    fg.setTransform(Q,0,0,Q,0,0);fg.clearRect(0,0,520,460);fg.globalCompositeOperation='lighter'; // лёгкий направленный смаз на поворотах
    for(let i=-2;i<=2;i++){const d=i*.015*s;fg.globalAlpha=(3-Math.abs(i))/9;head(R,{x:260,y:230,z:P.z},y+d*J.vy,r+d*J.vr,jaw,fg)}
    g.drawImage(film,P.x-260,P.y-230,520,460);
  }
  function plume(g,t,x,y,X,Y){
    const dx=X-x,dy=Y-y;g.save();g.translate(x,y);g.rotate(Math.atan2(dy,dx));g.scale(Math.hypot(dx,dy),1);
    for(let j=0;j<4;j++){g.fillStyle=['#a62916','#f84c0b','#ffae08','#fff3a1'][j];g.beginPath();
      for(const q of[-1,1])for(let k=0;k<=88;k++){const p=q<0?k/88:1-k/88,u=p*(1.05-j*.045),ph=18*u-19*t,h=(8+48*u)*[1.07,.97,.72,.39][j]*(.9+.14*sin(ph+q*2)+.13*cos(2*ph+q)+.09*sin(61*u-52*t))*(1-.85*sm((p-.88)/.12));g.lineTo(u,q*h+7*u*sin(12*u-t*13)+5*u*sin(20*u-16*t))}
      g.fill()}
    g.restore();
    for(let k=0;k<27;k++){const p=(t*2.35+k*.618)%1,s=(1-p)*16;g.fillStyle=['#ff6910','#ffb319','#fff380'][k%3];g.fillRect(X+sin(41*k)*(20+80*p),Y-92*p*p+14*cos(k*24),s*.6,s)}
  }
  // собирает кадр: части с глубиной меньше нуля рисуются за башней
  function frame(x){
    const t=x.t,R=rig(x.by),phase=t*3.18,inh=sm((t-9.14)/.78)-sm((t-9.93)/.48),f=t-FIRE,power=sm((t-9.92)/.54)-sm((f-x.burn+.08)/.7),jobs=[];
    const pts=spine(x,t,N,S),M=pts.length-1,at=i=>pts[Math.max(0,Math.min(M,Math.round(i/S)))];for(const p of pts){p.x*=.28;p.y*=.28;p.z*=.28}
    for(const q of[-1,1])for(const [dt,w] of[[.05,.22],[.1,.105],[.16,.035]])spine(x,t+q*dt,N,S).forEach((b,i)=>{const p=pts[i];p.x+=w*b.x;p.y+=w*b.y;p.z+=w*b.z});
    pts.forEach((p,i)=>{const u=pts[Math.max(i-1,0)],v=pts[Math.min(i+1,M)],dx=u.x-v.x,dy=u.y-v.y;p.dir=dx<0?-1:1;p.ang=Math.atan2(dy*p.dir,Math.abs(dx)+.15);p.ds=Math.hypot(dx,dy)/2});
    const add=(p,o,fn)=>jobs.push({d:p.depth+o,fn});
    const piece=(g,im,l,t,r,b,px,py,x,y,s,rot,dir)=>{g.save();g.translate(x,y);g.rotate(rot);g.scale(s*dir,s);g.drawImage(im,l/2,t/2,(r-l)/2,(b-t)/2,l-px,t-py,r-l,b-t);g.restore()};
    for(let j=M-1;j>=1;j--){const i=j*S,p=pts[j],s=.455*p.z*(1-.76*sm((i-255)/265))*(1+.13*inh*(1-i/N)),l=at(i-16),r=at(i+16),W=Math.max(3,Math.min(37,3+300*Math.abs(sin(l.ang-r.ang))/Math.max(6,Math.hypot(l.x-r.x,l.y-r.y))));
      add(p,-i*.00005,g=>{g.save();g.translate(p.x,p.y);g.rotate(p.ang);g.scale(p.dir,1);g.drawImage(R.parts,(1334-i*2.18-W)/2,380,W,127.5,-(W+p.ds)/2,-158*s,W+p.ds,255*s);g.restore()})}
    const T=pts[M];add(T,-.03,g=>piece(g,R.parts,50,420,535,722,501,647,T.x,T.y,.255*T.z,T.ang*.66+.22*sin(phase-11),T.dir));
    for(const near of[false,true])for(const front of[false,true]){const i=(front?107:350)+(near?17:-21),p=at(i),w=(near?.21:-.10)+sin(phase*.84-i*.018+(near?pi:0))*.22,im=near?R.parts:R.dark;
      add(p,near?.17:-.19,g=>front?piece(g,im,580,418,952,732,717,545,p.x,p.y+7*p.z,(near?.36:.30)*p.z,(w-.26*power)*p.dir,p.dir):piece(g,im,1040,414,1407,733,1193,516,p.x,p.y+4*p.z,(near?.31:.26)*p.z,(w+.3)*p.dir,p.dir))}
    const P=pts[0],jaw=sm((f+.38)/.41)*(1-sm((f-x.burn+.01)/.35));
    add(P,.22+.49*sm((t-4.35)/.66)*(1-sm((t-6.3)/.4)),g=>connected(R,P,x,jaw,g));
    if(f>=0&&f<x.burn)jobs.push({d:9,fn:g=>{const r=x.J.r,mx=P.x+79*cos(r)-26*sin(r),my=P.y+79*sin(r)+26*cos(r),k=.01+.99*sm(f/.13)*(1-sm((f-x.burn+.09)/.09));plume(g,t,mx,my,mix(mx,x.ax+3,k),mix(my,x.ay,k))}});
    return jobs.sort((a,b)=>a.d-b.d);
  }
  // front: 0 за башней, 1 перед ней. dir=-1 отражает для левой башни
  function draw(g,x,front,cx,top,k,dir){
    if(!x.J)return;const e=sm((x.t-stop(x)-.7)/(AWAY-.7)); // отлёт к горизонту
    if(!front||!x.jobs)x.jobs=frame(x);
    g.save();g.translate(cx,top);g.scale(k*dir,k);g.translate(-X,-261);g.imageSmoothingQuality='medium';
    if(e>0){g.translate(340*e,-150*e);g.scale(1-.9*e,1-.9*e);g.globalAlpha=cl((1-e)*7)}
    else g.globalAlpha=cl(x.t*4);
    for(const j of x.jobs)if((e<.25&&j.d>=0)===front)j.fn(g);
    g.restore();
  }
  return{FIRE,AWAY,stop,step,draw};
};
