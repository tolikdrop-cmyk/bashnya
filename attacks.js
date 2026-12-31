/* Рисунок атак: катапульта, молния, призрак, проклятие. Перенесено из утверждённых анимаций в «Механика игры/Атакующие способности»
   (cart3.cjs, thunder3.cjs, ghost-v1, curse-v1). Внутри координаты роликов, время тоже; правила и попадания считает magic.js. */
window.Attacks=(IMG,dye)=>{
  const {sin,cos,PI:pi}=Math,cl=x=>Math.max(0,Math.min(1,x)),sm=x=>cl(x)**2*(3-2*cl(x)),mix=(a,b,u)=>a+(b-a)*u,ease=(t,a,z)=>sm((t-a)/(z-a)),tau=2*pi;
  const cv=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
  const line=(g,x,y,u,v,w,c)=>{g.strokeStyle=c;g.lineCap='round';g.lineWidth=w;g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.stroke()};

  /* Пыль на месте блока: середина в (0,0), ширина блока около 210 точек */
  const DUST=['#755248','#986958','#bd8c6b','#dab28a','#f3d4a7','#ffe7bc'];
  function dust(g,t){
    if(t<0||t>1.1)return;g.save();
    const puff=(x,y,r,c)=>{for(let h=0;h<3;h++){const R=r*(1-h*.18);g.fillStyle=DUST[c+h];for(let j=-Math.floor(R/6);j<=Math.floor(R/6);j++){const w=Math.round(Math.sqrt(Math.max(0,R*R-j*j*36))/6)*6;g.fillRect(Math.round((x-w-h*r*.065)/6)*6,Math.round((y-r*h*.18)/6)*6+6*j,2*w,6.6)}}};
    for(let i=0;i<34;i++){const u=(i*19%34)/33,d=t-.11*u-.05*(i%3)/2;if(d<=0)continue;const p=cl(d/(.69+.28*(i%7)/6)),v=1-(1-p)**3;g.globalAlpha=.92*(1-sm((p-.29)/.71));
      puff(-104+210*u+(u-.5)*168*v+13*sin(i*8)*v,19*sin(i*13)-p*(40+67*(i%5)/4)+12*cos(7*i)*v,(20+17*(i%6)/5)*sm((d+.026)/.115)*(1-.65*sm((p-.41)/.59)),i%3)}
    for(let i=0;i<24;i++){const p=cl(t/(.38+.32*(i%4)/3)),s=i%3*2+3;g.globalAlpha=1-sm((p-.48)/.52);g.fillStyle=DUST[i%5];g.fillRect((i%2?1:-1)*(86+(38+13*(i%8))*p),-6-(60+21*(i%6))*p+204*p*p,s,s)}
    g.restore();
  }

  /* ---------- Катапульта. Середина башни x=1041, земля y=640, этаж 74. t<0: доезжает от края экрана ---------- */
  const PARTS={frame:[175,8,942,422,526,65],wheel:[963,184,1215,426,1088,309],rock:[1230,177,1518,428,1373,305],beam:[50,442,1107,663,804,571],flag:[1160,425,1500,744,1212,720],big:[128,675,424,993,265,934],small:[500,690,770,984,614,940],hand:[850,803,1107,945,890,874],boot:[1190,790,1370,981,1254,960],pin:[485,30,564,99,525,65]};
  const SHOT=4.83,FLIGHT=1.29;
  function cart(g,t,o){ // o: c цвет, fall худой упал, aim точка удара, hit, miss (доля полёта, с которой сдувает ветер), block
    const Y=640,im=dye('cart',o.c),stumble=o.fall?1:0;
    const part=(k,x,y,s,a=0,sy=s)=>{const [l,t,r,b,px,py]=PARTS[k];g.save();g.translate(x,y);g.rotate(a);g.scale(s,sy);g.drawImage(im,l/2,t/2,(r-l)/2,(b-t)/2,l-px,t-py,r-l,b-t);g.restore()};
    const rope=(x,y,u,v,sag)=>{for(const [r,c,d] of[[9,'#331c23',0],[6,'#b76d38',0],[2,'#ffcf77',-2]]){g.beginPath();g.moveTo(x,y+d);g.quadraticCurveTo((x+u)/2,(y+v)/2+sag,u,v+d);g.strokeStyle=c;g.lineWidth=r;g.stroke()}};
    function goblin(big,x,foot,phase,amp,lean,dir,targets,jump,fall){
      const h=big?64:61,s=big?.455:.419,bob=amp*(big?3.2:4.5)*cos(phase*2),hip=foot-h-jump+bob+fall*19;
      g.fillStyle='rgba(31,14,45,'+(.36-jump*.002)+')';g.beginPath();g.ellipse(x,foot,big?64:49,7,0,0,tau);g.fill();
      g.save();g.translate(x,hip);g.scale(dir,1);
      const leg=k=>{const stride=big?60:dir<0?84:59,q=(phase/pi+(k===1?1:0)+100)%2,f=cl(q-1),swing=amp*sin(pi*f)**2,step=stride*(.5-q+2*sm(f));
        let dx=mix(k*(big?23:18),step,amp),dy=h-bob-swing*(big?18:dir<0?36:25)-jump*.13;dx=mix(dx,-43+12*k,fall);dy=mix(dy,39+5*k,fall);
        const ax=k*(big?11:6),a=.002+swing*(.95-1.38*f)-fall*.57,kx=dx+9*cos(a)+32*sin(a),ky=dy+9*sin(a)-32*cos(a);
        line(g,ax,3,kx,ky,big?30:21,'#260e19');line(g,ax,3,kx,ky,big?24:15,k>0?'#859917':'#afcf2e');part('boot',dx,dy,big?.28:.236,a)};
      leg(1);leg(-1);g.rotate(lean);
      const arm=k=>{const ax=k*(big?26:12),ay=big?-48:-32,[tx,ty]=targets[k>0?0:1],dx=(tx-x)*dir,dy=ty-hip,wx=dx*cos(lean)+dy*sin(lean),wy=dy*cos(lean)-dx*sin(lean),d=Math.hypot(wx-ax,wy-ay),l=big?40:33,r=Math.atan2(wy-ay,wx-ax),b=Math.acos(cl(d/(2*l)))*k,ex=(wx+ax)/2-sin(r)*sin(b)*l,ey=(wy+ay)/2+cos(r)*sin(b)*l;
        line(g,ax,ay,ex,ey,big?29:21,'#271420');line(g,ax,ay,ex,ey,big?23:16,k>0?'#81a416':'#adce22');part('hand',ex,ey,Math.hypot(wx-ex,wy-ey)/157,Math.atan2(wy-ey,wx-ex),big?.244:.195)};
      arm(1);part(big?'big':'small',0,0,s);arm(-1);g.restore();
    }
    const run2=Math.max(0,t-7.16),run1=Math.max(0,t-8.6),haul=sm((t-8.47)/.54),take=sm((t-8.03)/.42),ret=294*(run1<.52?run1**2/1.04:run1-.26),sprint=485*(run2<.31?run2**2/.62:run2-.155);
    const time=Math.min(1,t/3.28),distance=815*(time<0?1.35*time:1.35*time-.05*time*time-.3*time**3),travel=distance-435,dt=t-SHOT,post=dt-FLIGHT,roll=sm(dt/.22),bounce=dt>0?sin(dt*19)*Math.exp(-dt*6):0,C=travel-39*roll+8*bounce-ret;
    const fall=stumble*sm((t-2.86)/.39)*(1-sm((t-4.15)/.8)),running=1-sm((t-2.99)/.29),pull=sm((t-4.01)/.46),reach=sm((t-3.41)/.55),letgo=sm((t-4.47)/.4),py=Y-183+2*sin(distance/24)*running+11*bounce;
    const lever=-.23-1.06*pull,knob=[C-111+61*sin(lever),Y-80-61*cos(lever)],phase=distance/32,j=sm((t-2.86)/.28),trip=stumble*sin(pi*cl((t-2.83)/.37));
    const bx=travel-232-56*sm((t-4.47)/.38)+27*sm((t-5.1)/.48)-ret-67*haul,sx=travel+307+(stumble?42*j-15*sm((t-4.29)/.7):0)-sprint;
    const joy=o.block||o.miss?0:1,cheer=joy*sm((post-.12)/.3)*(1-sm((t-7.04)/.28)),jump=cheer*48*Math.abs(sin((post-.1)*pi/.47));
    const A=dt<0?.105-.10*sm((t-4.05)/.48)+.66*cl((dt+.37)/.37)**1.35:.665+.71*(1-(1-cl(dt/.45))**1.55)+.11*Math.exp(-Math.max(0,dt-.45)*7)*sin(Math.max(0,dt-.3)*30);
    g.fillStyle='rgba(31,14,45,.42)';g.beginPath();g.ellipse(C+8,Y,176,7,0,0,tau);g.fill();
    part('flag',C+130,Y-109,.48,.025*sin(6*t)+.075*bounce);part('frame',C,py,.403);for(const x of[-75,114])part('wheel',C+x,Y-49,.45,(C+435)/49);
    line(g,C-169,Y-95,C-94,Y-95,14,'#331726');line(g,C-169,Y-95,C-94,Y-95,8,'#95502e');
    const slack=sm((t-2.83)/.32),endx=mix(sx-38,C+285,slack),endy=mix(Y-65,Y-6,slack);rope(C+146,Y-51,endx,endy,5+slack*22);
    const gripX=mix(C-156,bx+48,take),gripY=mix(Y-93,Y-81,take)+haul*3*cos(tau*(ret+67*haul)/60);rope(C-108,Y-78,gripX,gripY,29*(1-haul)+4);
    line(g,C-111,Y-80,...knob,14,'#2a1520');line(g,C-111,Y-80,...knob,8,'#cc7b41');part('pin',...knob,.38);part('beam',C,py,.393,A);part('pin',C,py,.44);
    const at=(x,y,a)=>[x-234*cos(a)+68*sin(a),y-234*sin(a)-68*cos(a)];
    if(dt<0)part('rock',...at(C,py,A),.432,A);
    else if(o.aim&&(post<0||o.miss&&dt<FLIGHT*2||o.block&&post<.9)){
      const [x,y]=at(380,Y-183,.665),u=dt/FLIGHT;let rx=mix(x,o.aim[0],u),ry=mix(y,o.aim[1],u)-680*u*(1-u);
      if(o.miss)ry-=900*Math.max(0,u-o.miss)**2;else if(post>=0){rx=o.aim[0]-170*post;ry=o.aim[1]-150*post+900*post*post}
      part('rock',rx,ry,.432,.665+dt*4.5);
    }
    for(const big of[true,false]){
      const x=big?bx:sx,run=big?run1:run2,dir=(big?t>8.46:run>0)?-1:1,amp=big?running+sm((t-8.43)/.22):running*(stumble?1-j:1)+sm(run/.13),ph=pi*(dir===1?distance/(big?60:59):big?(ret+67*haul)/60:sprint/84),up=big?jump:jump*.81+trip*29;
      const targets=[1,-1].map(k=>{
        let wx=x+dir*(k*36+20),wy=Y-(big?62:55);
        if(big){wx=mix(C-158,x+45,reach);wy=mix(Y-95,Y-66,reach);wx=mix(wx,knob[0],reach*(1-letgo));wy=mix(wy,knob[1],reach*(1-letgo));wx=mix(wx,x+36*k,letgo);wy=mix(wy,Y-61,letgo)}
        else{wx=mix(endx+18+k*18,stumble?x+43+k*18:x+36*k,j);wy=mix(endy,stumble?Y-10:Y-62,j);const rise=sm((t-4.15)/.8);wx=mix(wx,x+36*k,rise);wy=mix(wy,Y-55,rise)}
        wx=mix(wx,x+k*(57+9*sin(t*13)),cheer);wy=mix(wy,Y-(big?164:143)-up,cheer);
        if(!big&&run){wx=x+dir*(12+k*51*cos(ph));wy=Y+65*sm(run/.45)-92+15*k*sin(ph)}
        if(big&&t>7.95){const h=sm((t-7.95)/.37);wx=mix(wx,gripX,h);wy=mix(wy,gripY,h);if(dir<0&&k===1){wx=x-52-22*cos(ph);wy=Y-96-15*sin(ph)}}
        return[wx,wy]});
      const a=big?.26*(1-reach)+.12*reach-.34*sm((t-4.48)/.28)*(1-sm((t-4.76)/.58))+.28*take*(1-haul):.22*(1-j)+1.37*fall;
      goblin(big,x,Y+(big?0:65*sm(run/.45)),ph,amp,dir<0?(big?.27:.28):a-.19*cheer,dir,targets,up,big?0:fall);
    }
  }

  /* ---------- Молния. Туча висит у башни с серединой x=934 и верхом y=224; удар в 8.5 с ---------- */
  const CW=384,CH=186,F=1024/CW,vapor=cv(164,82),vc=vapor.getContext('2d'),face=cv(CW,CH),fc=face.getContext('2d',{willReadFrequently:true});let cloud=null;
  function initCloud(){ // спокойная туча без лица и трещин; что и когда на ней загорается, помним по точкам
    fc.drawImage(IMG.cloud,0,0);const raw=fc.getImageData(0,0,CW,CH),base=fc.getImageData(0,0,CW,CH),b=base.data,parts=[];
    for(let Y=0;Y<CH;Y++)for(let X=0;X<CW;X++){
      const x=X*F,y=Y*F,i=(Y*CW+X)*4;if(!b[i+3])continue;
      const u=Math.abs(x-510),ey=215-.34*(u-75),my=310-.003*u*u,m=sm((181-u)/31)*sm((59-Math.abs(y-my))/29)*sm((y-207)/25),e=sm((73-Math.abs(u-82))/33)*sm((53-Math.abs(y-ey))/21),v=sm((b[i+1]-.5*b[i+2]-7)/22),z=sm((y-332)/22)*sm((83-u)/19),k=Math.max(m,e,v,z);if(k<.001)continue;
      const lum=5*sin(x*.031+y*.018)+6*cos(y*.078-x*.013)+12*sm((y-215)/95),fl=e>.2||m>.1||z>.1?0:Math.min(40,b[i+2]*.2),c=[54+lum+fl,19+lum*.5+fl*.4,84+lum+fl*1.8];
      for(let j=0;j<3;j++)b[i+j]+=k*(c[j]-b[i+j]);
      if(z>0){const g=395-.0024*u*u-y;b[i+3]*=1-z*cl(1-g);if(g>0&&g<12){b[i]=38;b[i+1]=6;b[i+2]=62}}
      const kind=u<151&&y<Math.min(241,272-.31*u)&&y>130?0:u<182&&y<342&&y>179?1:y>338&&u<86?2:3;
      parts.push([i,kind,kind===0?cl((y-ey+19)/40)*.56:kind===1?cl(u/153)*.91:kind===2?cl((y-335)/135)*.32:(1-cl(u/450))*.44]);
    }
    cloud={raw,base,parts,out:fc.createImageData(CW,CH),at:-1};
  }
  function light(t){
    const q=t<2.5?0:t>8.3?9:Math.round(t*30)/30;if(cloud.at===q)return;cloud.at=q;const o=cloud.out.data,r=cloud.raw.data;o.set(cloud.base.data);
    if(q)for(const [i,k,lag] of cloud.parts){const p=k===0?sm((q-2.5-lag)/1.94):k===1?sm((q-5-lag)/.59):k===2?sm((q-7.79-lag)/.28):sm((q-6.5-lag)/.62);if(p)for(let j=0;j<4;j++)o[i+j]+=p*(r[i+j]-o[i+j])}
    fc.putImageData(cloud.out,0,0);
  }
  const MIST=['#33164c','#471866','#57217c','#692d96','#8b44ba','#a65ed2','#c383f2'].map(c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)));let mist=null;
  function form(g,t){
    g.save();g.globalAlpha*=sm((t-1.3)/.9)*(1-sm((t-7.82)/.4));g.fillStyle='#25073e';g.beginPath();g.ellipse(0,51,54,27,0,0,tau);g.fill();g.fillStyle='#421962';g.beginPath();g.ellipse(0,49,52,24,0,0,tau);g.fill();g.restore();
    light(t);if(t>=2.5){g.drawImage(face,-220,-92,440,213);return}
    t*=1.72/2.5;const lock=sm((t-.65)/.87),fade=sm((t-1.07)/.65);
    if(fade<1){
      const D=new Float32Array(164*82),im=mist||=vc.createImageData(164,82);im.data.fill(0);
      for(let i=0;i<32;i++){const q=(i*13%32)/31,an=i*2.4,age=sm((t-.035-(i%8)*.056)/.91),w=1-lock,x=82+(q-.5)*84+(10+5*sin(an))*cos(an+1.9*t)*w,y=35+8*sin(an)-8*sin(pi*q)+w*(9*sin(an+t*2.3)+6*cos(an*3)),r=1.33*(8+7*(1-Math.abs(2*q-1)))*age*(1-.37*lock)+5;
        for(let Y=Math.max(0,Math.floor(y-r));Y<=Math.min(81,y+r);Y++)for(let X=Math.max(0,Math.floor(x-r));X<=Math.min(163,x+r);X++){const z=Math.max(0,1-((X-x)**2+(Y-y)**2)/(r*r));D[Y*164+X]+=z*z*age*.87}}
      for(let Y=1;Y<81;Y++)for(let X=1;X<163;X++){const n=Y*164+X,d=D[n];if(d<.02)continue;const gr=sin(.41*X+3*t)*cos(.54*Y+t)+.4*sin(X*2+Y),l=(D[n+164]-D[n-164]+.45*(D[n+1]-D[n-1]))*.52,c=MIST[Math.round(6*cl(.26+l+.1*gr))];im.data.set([...c,255*sm(d*1.18)],n*4)}
      vc.putImageData(im,0,0);g.save();g.globalAlpha*=1-fade;g.imageSmoothingEnabled=false;g.drawImage(vapor,-328,-132,656,328);g.restore();
    }
    g.save();g.globalAlpha*=sm((t-.65)/.82);const k=.86+.14*lock;g.scale(k,k);g.drawImage(face,-220,-92,440,213);g.restore();
  }
  const stroke=(g,P,w,c)=>{g.strokeStyle=c;g.lineWidth=w;g.lineJoin='bevel';g.lineCap='butt';g.beginPath();for(const [x,y] of P)g.lineTo(Math.round(x/3)*3,Math.round(y/3)*3);g.stroke()};
  function corona(g,t,x,y){
    const p=sm((t-6.5)/1.84),gain=sm((t-6.5)/.31)*(1-sm((t-8.45)/.24));if(!gain)return;g.save();g.translate(x,y-6);
    for(let j=0;j<16;j++){const w=t-6.5-(j%6)*.193-.05*(j%3);if(w<0)continue;const age=(w/.54)%1,seed=j*132.1+Math.floor(w/.54)*21,an=j*2.399+.37*sin(seed)+.45*(age-.5),q=[[199*cos(an),68*sin(an)+22*Math.abs(cos(an))]];
      for(let m=1;m<=8;m++){const th=an+(j%2?1:-1)*m*.049,r=sin(pi*m/8)*(30+50*p)+sin(m*84+seed+Math.floor(t*13))*13;q.push([(205+r)*cos(th),(71+r*.49)*sin(th)+20*Math.abs(cos(th))])}
      const A=q.slice(Math.floor(6*sm((age-.52)/.48)),Math.ceil(8*sm(age/.45))+1);if(A.length<2)continue;
      g.globalAlpha=gain*(.45+.55*p)*sin(pi*age);for(const [w,c] of[[13,'#ffad242b'],[6,'#ff9b22'],[2.8,'#fffdb2']])stroke(g,A,w,c);
      const e=A[Math.floor(A.length/2)];if(p>.3)stroke(g,[e,[e[0]+13*cos(an+.72),e[1]+14*sin(an+.72)],[e[0]+29*cos(an),e[1]+18*sin(an)]],2.2,'#ffe680')}
    g.restore();
  }
  function bolt(g,t,o){ // o.aim точка удара
    if(!cloud)initCloud();
    const d=t-8.5,exit=sm((t-9.1)/1.26),charge=sm((t-6.5)/1.9)*(1-sm(d/.19)),sy=1-.1*charge+(d>0?.09*sin(d*22)*Math.exp(-d*7):0),x=675+10*sin(t*1.9)-838*exit,y=157+8*sin(t*2.3)-13*charge-127*exit+22*sm(d/.09)*(1-sm((d-.09)/.35));
    g.save();g.globalAlpha=1-sm((exit-.6)/.4);g.translate(x,y);g.scale(1+.085*charge,sy);g.rotate(.035*sin(t*4.1));form(g,t);g.restore();corona(g,t,x,y);
    if(o.aim&&d>=-.09&&d<=.34){ // зигзаг ролика, растянутый от тучи до цели
      const p=sm((d+.09)/.09),h=cl(1-(d-.03)/.31),a=[x-9,y+101*sy],fr=Math.floor(22*t),dx=o.aim[0]-a[0],dy=o.aim[1]-a[1],L=259**2+218**2,re=(dx*259+dy*218)/L,ii=(dy*259-dx*218)/L;
      const P=[[0,0],[20,26],[-20,37],[78,24],[28,108],[138,89],[109,140],[259,218]].map(([u,v],i)=>{const w=i>0&&i<7?u+12*sin(fr*173+i*179):u;return[a[0]+w*re-v*ii,a[1]+w*ii+v*re]}),V=P.slice(0,1+Math.floor(p*7));
      g.save();g.globalAlpha=h;for(const [w,c] of[[49,'#ff990048'],[29,'#ee641a'],[21,'#ffd62e'],[10,'#ffffdb']])stroke(g,V,w*h,c);
      for(let i=1;i<V.length-1;i++){const [X,Y]=V[i],s=i%2?1:-1,q=[[X,Y],[X+34*s,Y+29],[X+59*s,Y+25],[X+(67+26*sin(fr+i))*s,Y+64]];stroke(g,q,7*h,'#ffb21b');stroke(g,q,3*h,'#fffad2')}g.restore();
    }
  }
  function mark(g,x0,y0,x1,y1,t,z){ // рамка цели за секунду до удара
    const p=sm(t*6),l=(8+16*(1-p))*z;g.save();g.globalAlpha=p;g.fillStyle='rgba(255,178,11,'+(.19+.11*sin(10*t))+')';g.fillRect(x0,y0,x1-x0,y1-y0);
    for(const [X,s] of[[x0-l,-1],[x1+l,1]])for(const [Y,v] of[[y0-l,-1],[y1+l,1]])for(const [w,c] of[[11*z,'#55215c'],[6*z,'#ffde4b']]){g.fillStyle=c;g.fillRect(X-w/2,Y-w/2+(v>0?w:0),w,-23*v*z);g.fillRect(X-w/2+(s<0?0:w),Y-w/2,-30*s*z,w)}
    g.restore();
  }

  /* ---------- Призрак. Середина башни x=904, земля y=656, верх башни y=224 (в игре другой: сдвиг lift) ---------- */
  const PIV=[[505,725],[645,584],[563,470],[594,534],[436,627]],GS=100/968,CONTACT=15.96,GONE=16.4;
  const step=(t,k)=>{let i=1;while(i<k.length-1&&t>k[i][0])++i;return mix(k[i-1][1],k[i][1],ease(t,k[i-1][0],k[i][0]))};
  const keyed=(K,t,c,v)=>{let n=0;while(n<K.length-2&&K[n+1][0]<t)n++;const a=K[n],d=K[n+1],dt=d[0]-a[0],u=cl((t-a[0])/dt);return mix(a[c],d[c],sm(u))+dt*u*(1-u)*(a[v]*(1-u)-d[v]*u)};
  const FLY=[[0,569,528,0,0,0,0],[.41,569,528,0,0,.02,0],[.83,602,526,172,-38,.43,.02],[1.44,686,414,0,-257,-.49,-2],[2.17,560,303,-250,0,-2.27,-2.32],[2.83,450,395,0,232,-3.93,-2.96],[3.34,547,477,294,0,-5.66,-2],[3.83,657,394,107,-242,-6.66,-.54],[4.36,680,321,6,0,-6.5,.85],[4.74,681,332,0,14,-6.22,-.02],[5.12,681,334,0,0,-tau,0],[6,681,334,0,0,-tau,0]];
  const BACK=[[0,681,334,0,0,0,0],[.25,681,334,0,0,0,0],[.57,676,328,-45,-38,-.13,-.52],[1.1,586,305,-241,0,-.295,.245],[1.53,497,323,-137,57,.025,1.02],[1.89,473,335,0,0,.276,.33],[2.24,473,335,0,0,.344,0],[2.64,473,335,0,0,.344,0]];
  const cel=cv(150,104),pc=cel.getContext('2d');
  function glance(g,face,blink){ // голова в три четверти: рисованные фазы между анфасом и профилем
    const q=Math.abs(face),p=pc,m2=(a,d)=>mix(a,d,q);p.setTransform(1,0,0,1,0,0);p.clearRect(0,0,150,104);p.setTransform(2,0,0,2,83,84);p.lineJoin='round';p.lineCap='round';
    const path=(c,s,w,...S)=>{p.beginPath();S.forEach((z,i)=>{const m=z.map(c=>Array.isArray(c)?m2(...c):c);if(!i)p.moveTo(...m);else if(z.length===2)p.lineTo(...m);else if(z.length===4)p.quadraticCurveTo(...m);else p.bezierCurveTo(...m)});p.closePath();if(s){p.strokeStyle=s;p.lineWidth=w;p.stroke()}p.fillStyle=c;p.fill()},ink='#170928';
    path('#3435bb',ink,1.8,[[-17,-28],-9],[[-18,-23],-13,[-16,-17],-16,[-15,-21],-22],[[-14,-27],-29,[-14,-34],-15,[-13,-38],[-19,-26]],[[-10,-33],[-27,-18],[-12,-32],-37,[0,-16],-36],[[8,-5],-36,[14,0],-27,[16,10],-26],[17,-13],[14,-4],[0,2],[[-10,-18],0],[[-16,-28],-9]);
    path('#222576',null,0,[[-12,-38],-26],[[-10,-33],-18,[-15,-29],-29,[-7,-23],-31],[[-10,-24],-26],[[-12,-22],-22],[[-14,-26],-27,[-12,-35],-14,[-12,-38],-26]);
    path('#4249de',null,0,[[-16,-23],-24],[[-12,-18],-36,[6,-13],-40,[15,8],-26],[[-2,-10],-16]);
    path('#2992ff',null,0,[[-5,-21],-35],[[2,-12],-37,[9,-5],-32,[14,7],-27],[[5,-2],-23],[[6,0],-26],[[2,-9],-30],[[4,-7],-31]);
    path('#241e82',null,0,[[-14,-28],-8],[[-14,-13],-18,[-12,-23],-20,[-9,-17],-32],[[-10,-21],-18,[-5,-18],-21,[-4,-11],-24]);
    path('#242169',null,0,[[-16,-27],-7],[[-10,-25],-10,[-6,-19],-6,[-4,-14],-6],[0,3],[[-12,-20],0]);
    path('#b038f5',ink,1.65,[[-17,-16],-8],[[-18,-16],-14,[-9,1],[-29,-24],[0,7],[-30,-26]],[[10,15],[-29,-26],[15,11],-19,[17,17],-8],[18,-2,6,-2,[0,2],4],[[-5,-2],-2,[-17,-15],-1,[-17,-16],-8]);
    path('#eb8aff',null,0,[[-6,4],[-26,-24]],[[0,11],[-34,-31],13,-21,14,-16],[[1,9],[-28,-24]]);
    path('#17051f',null,0,[[-13,-12],-8],[[-13,-12],-13,[-7,6],[-26,-21],[0,9],[-26,-22]],[[7,13],[-26,-22],[13,10],-16,[14,15],-8],[14,-4,6,-3,[0,2],3],[[-5,-1],-3,[-13,-12],-3,[-13,-12],-8]);
    for(const s of[-1,1]){p.save();p.translate(q*5.45+s*5.45,-10+.28*s*q);p.rotate(-s*.76);p.scale(1-.18*s*q,1-blink*.92-.13*q);path('#2ee6c7',null,0,[-3.65,0],[-1,-2.6,2,-2,3.55,0],[1.5,2.8,-2,2.1,-3.65,0]);path('#eaffff',null,0,[-2.6,0],[0,-1.7,2,-1.4,2.7,0],[0,2,-1,1.4,-2.6,0]);p.restore()}
    g.save();g.scale(face<0?-1:1,1);g.drawImage(cel,-41.5,-42,75,52);g.restore();
  }
  function ghost(g,T,o){ // o.wall ближняя стена башни, o.lift сдвиг по высоте к концу кружения
    if(T>=GONE)return;
    const layer=(i,x,y,a=0)=>{g.save();g.translate(x,y);g.rotate(a);g.scale(GS,GS);g.drawImage(IMG.ghost,150*i,0,150,192,-PIV[i][0],-PIV[i][1],896,1147);g.restore()};
    g.save();
    if(T<7.2){
      const t=T,u=(s,e)=>ease(t,s,e),time=t-4.4,face=-u(1.16,1.58)+2*u(2.1,2.74),idle=u(5.16,5.75),bob=2.2*sin(3.77*(t-5.83))*idle,air=cl((time-.21)/.63),lift=time<0?0:time<.21?37*(time/.21)**2*(1.42-.42*time/.21):37+88*(2*air-air*air)-6*u(5.24,5.7);
      const y=step(t,[[0,714],[.26,706],[1,664],[1.22,665],[1.6,661],[2.04,662],[2.4,665],[2.75,661],[3.11,662],[3.97,640],[4.12,639],[4.4,647]])-lift+bob,x=560+6*face+3*u(4.42,5.3)+1.7*idle*sin(2.7*t),dip=u(4.05,4.38)-u(4.38,4.68),headY=y-9+2*dip-2*sin(pi*u(4.49,5.24)),headX=x+face*1.4,tilt=-face*.145+.12*dip-.07*sin(pi*u(4.4,4.9))+.102*u(4.7,5.42)+idle*.045*sin(3.6*t);
      const deep=u(.32,.997)*(1-u(4.51,5.15));g.fillStyle='rgba(29,12,48,'+(.53*deep+.16*u(4.5,5.12))+')';g.beginPath();g.ellipse(560,656,34*deep+13,2.8*deep+1.6,0,0,tau);g.fill();
      g.beginPath();g.rect(400,300,320,357);g.clip();
      const hand=left=>{const tt=t-(left?0:.145);if(tt<=3.035)return;const a=ease(tt,3.035,3.48),d=ease(tt,3.48,3.79),pull=u(4.56,4.91),follow=u(4.56,4.77),high=left?634:633,hy=left?641.8:645.5,px=mix((left?530:587)+(left?10:-10)*(1-a),x+(left?-16.3:5.3),pull),py=mix(mix(676,high,a)+(hy-high)*d,y+(left?9.6:5.1)+2.1*sin(4.5*t+(left?.2:2.2)),follow),th=mix(mix(-.31,left?1.25:.78,d),.17*sin(3.8*t+(left?0:1.5)),pull),sh=[x+(left?-17:2),y+3],arm=ease(tt,3.16,3.46)*(1-pull);
        if(arm>0){g.save();g.globalAlpha=arm;for(const [c,r] of[['#200f39',10],['#4b197f',7],['#8134be',3]]){g.beginPath();g.moveTo(...sh);g.quadraticCurveTo(mix(sh[0],px,.72),mix(Math.min(y,py)-2,(y+py)/2,u(4.4,4.58)),px,py);g.strokeStyle=c;g.lineWidth=r;g.lineCap='round';g.stroke()}g.restore()}
        layer(left?4:1,px,py,th)};
      if(t>3){layer(0,x-9,y+19.7,.065*sin(4*t)-.25*sin(pi*u(4.3,5.7)));hand(false)}
      g.save();g.translate(headX,headY);g.rotate(tilt);const cross=ease(Math.abs(face),.76,.998);if(cross<1)glance(g,face,Math.exp(-(((t-2.414)/.044)**2)));if(cross>0){g.globalAlpha=cross;g.scale(Math.sign(face),1);layer(2,0,0)}g.restore();
      if(t>3.05){g.save();g.globalAlpha=u(3.05,3.32);layer(3,x,y,.034*sin(4*t)*idle);g.restore();hand(true)}
      g.restore();return;
    }
    let x,y,r,tail,look,cape=0,cuff;
    if(T<12.8){
      const t=T-7.2,q=t+431/60,act=ease(t,.32,1.09)*(1-ease(t,4.13,5.1)),dr=1-act,spin=(keyed(FLY,t+.028,5,6)-keyed(FLY,t-.028,5,6))/.056;
      x=keyed(FLY,t,1,3)+1.7*dr*sin(2.7*q);y=keyed(FLY,t,2,4)+2.2*dr*sin(3.77*(q-5.83))+o.lift*ease(t,.6,4.4);r=keyed(FLY,t,5,6);tail=(keyed(FLY,t-.122,5,6)-r)*.91+.065*sin(4*q)+act*.08*sin(6*q);look=[1.4,-9,-.043+.045*sin(3.6*q)+.036*spin-.09*act];cape=.034*sin(4*q);
      cuff=f=>layer(f?4:1,f?-16.3:5.3,(f?9.6:5.1)+2.1*sin(4.5*q+(f?.2:2.2))+act*(f?1.1:-.6),.17*sin(3.8*q+(f?0:1.5))-.19*act+.06*spin);
    }else if(T<15.4){
      const t=T-12.8,q=t+431/60+167/30,fd=1-ease(t,.28,1.78),pr=ease(t,1.43,2.22),v=(keyed(BACK,t+.02,1,3)-keyed(BACK,t-.02,1,3))/.04,rc=-v/240;
      x=keyed(BACK,t,1,3)+1.7*fd*sin(2.7*q);y=keyed(BACK,t,2,4)+2.2*fd*sin(3.77*(q-5.83))+o.lift;r=keyed(BACK,t,5,6);tail=.065*sin(4*q)*(1-.75*pr)-.37*(keyed(BACK,t-.14,1,3)-keyed(BACK,t,1,3))/34+.29*pr+.095*sin(10*(t-1.65))*ease(t,1.41,1.74)*(1-ease(t,1.89,2.42));look=[1.4+.75*pr,-9+.45*pr,-.043+.045*sin(3.6*q)*(1-pr)-.77*r-.046*pr];cape=.034*sin(4*q)*(1-pr);
      cuff=f=>layer(f?4:1,(f?-16.3:5.3)+2.65*rc+pr*(f?5:1.5),(f?9.6:5.1)+2.1*sin(4.5*q+(f?.2:2.2))*(1-pr)-pr*(f?1:2.75),.17*sin(3.8*q+(f?0:1.5))*(1-pr)+.17*rc-(f?.58:.72)*pr);
    }else{
      const t=T-15.4,q=77/30+t+431/60+167/30,ta=cl((t-.56)/.4),u=ta<.6?ta*ta/.84:(ta-.3)/.7,ln=ease(t,.515,.793);
      x=473+(o.wall+92-473)*u;y=335-3*u-10*sin(pi*u)+o.lift;r=.344+.236*ln+.115*sin(pi*u-pi*.5)*ln;tail=.065*sin(4*q)*.25+.29+.09*sin(pi*ta)+.038*sin(10*ta)*ln;look=[2.15,-8.55,-.089-.77*r+.035*sin(pi*u)];
      cuff=f=>layer(f?4:1,(f?-11.3:6.8)+ln*(f?3:1.65),(f?8.6:2.35)-ln*2.9,-(f?.58:.72)-ln*(f?.18:.095));
      g.beginPath();g.rect(-2000,-6000,2000+o.wall,12000);g.clip();
    }
    g.translate(x,y);g.rotate(r);layer(0,-9,19.7,tail);cuff(false);layer(2,...look);layer(3,0,0,cape);cuff(true);g.restore();
  }

  /* ---------- Проклятие. Кнопка поворота в (352,421), замок над ней; первые 4.36 с появление, дальше время a ---------- */
  const sleep=cv(340,362),sc=sleep.getContext('2d'),ARROW=new Path2D('M19 12a7 7 0 1 1-2.3-5.2M17.5 2.5v5h-5');let lids='';
  function eyes(o){ // o: насколько открыты глаза
    const key=o.map(v=>v.toFixed(2)).join();if(lids===key)return;lids=key;const h=sc;h.setTransform(1,0,0,1,0,0);h.clearRect(0,0,340,362);h.drawImage(IMG.lock,0,0);
    o.forEach((open,side)=>{if(open>.99)return;h.setTransform(side?-.5:.5,0,0,.5,side?340:0,0);h.save();h.beginPath();h.moveTo(146,444);h.quadraticCurveTo(149,405,179,395);h.bezierCurveTo(216,398,281,447,306,464);h.lineTo(329,466);h.quadraticCurveTo(293,514,226,508);h.bezierCurveTo(164,504,145,479,146,444);h.clip();
      if(open<=.01){h.fillStyle='#100621';h.fillRect(120,380,220,170)}
      for(const b of[false,true]){const pos=u=>455+(u-210)*.31+(b?1:-1)*(3+open*105);h.beginPath();h.moveTo(125,b?550:373);h.lineTo(125,pos(125));h.quadraticCurveTo(214,pos(214)+23,340,pos(340)-12);h.lineTo(340,b?550:373);h.closePath();h.fillStyle=b?'#230934':'#1a072c';h.fill();h.strokeStyle='#0c051e';h.lineWidth=9;h.stroke()}
      if(open<.22){h.globalAlpha=1-open/.22;h.strokeStyle='#551f68';h.lineWidth=6;h.beginPath();h.moveTo(168,431);h.quadraticCurveTo(215,477,303,480);h.stroke()}h.restore()});
  }
  function link(d,x,y,angle,thin,tip){
    d.save();d.translate(x,y);d.rotate(angle);const rw=thin?4.7:10,rh=tip?21:14.8;
    if(!thin){for(const [c,s,k] of[['#100c27',9,0],['#343456',5.8,0],['#8995b7',3,-.7]]){d.lineWidth=s;d.strokeStyle=c;d.beginPath();d.roundRect(-rw+k,-rh+k,2*rw,2*rh,9);d.stroke()}d.strokeStyle='#e4f6ff';d.lineWidth=2;d.beginPath();d.moveTo(-10,1);d.lineTo(-10,-6);d.lineTo(-7,-10);d.stroke()}
    else{const c=(x,y,w,h,f)=>{d.fillStyle=f;d.beginPath();d.roundRect(x,y,w,h,Math.min(5,w/2));d.fill()};c(-6,-rh,12,rh*2,'#140c28');c(-4,-rh+2,8,rh*2-4,'#485581');c(-3,-rh+3,4,rh*2-9,'#9bacd6');c(-3,-rh+4,2,8,'#f5fdff');if(tip)c(-3,rh-7,6,4,'#293761')}
    d.restore();
  }
  const pin=(d,x,y)=>{for(const [r,c] of[[7,'#230a23'],[5.5,'#a8510b'],[4,'#ffc538']]){d.fillStyle=c;d.beginPath();d.arc(x,y,r,0,tau);d.fill()}d.fillStyle='#fff9ae';d.fillRect(x-2.5,y-3,3.5,3.5)};
  const DIG=[['01110','11011','11011','11011','11011','11011','01110'],['00110','01110','00110','00110','00110','00110','01111'],['11111','00001','00001','11111','10000','10000','11111'],['11111','00001','00001','01111','00001','00001','11111']];
  function badge(d,x,y,n,z){
    if(z<=0)return;d.save();d.translate(x,y);d.scale(z,z);for(const [r,c] of[[26,'#1b092c'],[23,'#f4aa2f'],[20,n?'#6b188e':'#342540']]){d.beginPath();d.arc(0,0,r,0,tau);d.fillStyle=c;d.fill()}
    for(const o of[2,0]){d.fillStyle=o?'#641325':n?'#fff4b3':'#d9cbea';DIG[n].forEach((row,i)=>[...row].forEach((c,j)=>{if(c==='1')d.fillRect(j*4-10,4*i-14+o,4.15,4.1)}))}d.restore();
  }
  function button(d,x,y,locked,press,z){
    d.save();d.translate(x,y);d.scale(z*(1-.065*press),z*(1-.065*press));const r=(x,y,w,h,q,c)=>{d.beginPath();d.roundRect(x,y,w,h,q);d.fillStyle=c;d.fill()};
    r(-50,-47,100,101,16,'#1c0b30');r(-47,-43,94,94,14,'#943b0e');r(-47,-45,94,94,14,'#e8a33a');r(-45,-44,90,86,13,'#ffda72');r(-42,-40,84,84,10,press>.1?'#792fb6':'#3a1658');
    d.scale(2.55,2.55);d.translate(-12,-11.4);d.lineWidth=3;d.lineCap='square';d.lineJoin='miter';d.strokeStyle=locked?'#d2bddb':'#ffe9a8';d.stroke(ARROW);d.restore();
  }
  // звенья вдоль кривой pos(0..1), от начала до доли w
  function chain(d,pos,w,n,fit){
    const P=[pos(0)],L=[0];for(let i=1;i<=72;i++){const p=pos(i/72);P.push(p);L.push(L[i-1]+Math.hypot(p[0]-P[i-1][0],p[1]-P[i-1][1]))}
    const len=L[72],st=fit?len/n:11.82;let cap=null;
    for(let i=0;i<=n;i++){const at=len*w-st*i;if(at<0)break;let k=1;while(k<72&&L[k]<at)k++;const p=P[k-1],a=P[k],z=(at-L[k-1])/(L[k]-L[k-1]||1),x=mix(p[0],a[0],z),y=mix(p[1],a[1],z),s=fit?1:sm(at/10);if(!i)cap=[x,y];if(s<.02)continue;d.save();d.translate(x,y);d.scale(.54*s,(fit?st/20.8:.55)*s);link(d,0,0,-Math.atan2(a[0]-p[0],a[1]-p[1]),i%2===1);d.restore()}
    if(cap)pin(d,...cap);
  }
  // o: sky сколько точек от замка до верха экрана, off время освобождения (a), n счётчик, since когда он менялся, taps время нажатий, own своя кнопка
  function curse(d,t,o){
    const a=t-4.36,off=o.off,td=off?a-off:-1,v=Math.max(0,t-1.025),bump=(c,w)=>Math.exp(-(((a-c)/w)**2)),taps=o.taps||[];let x,y,an,roll,by=421,bx=352,press=0;
    if(a<0){const u=cl((t-.13)/.895);y=-169+341*u*u-o.sky*(1-u*u)+36*Math.exp(-5.7*v)*sin(19.7*v)-9*ease(t,2.67,2.98)+9*ease(t,2.98,3.27);an=.219*u*Math.exp(-1.22*v)*cos(5.44*v);roll=an+.11*u*Math.exp(-1.9*v)*sin(9*v)-.099*ease(t,2.14,2.55)+.219*ease(t,2.72,3.11)-.16*ease(t,3.11,3.39)+.04*ease(t,3.39,3.78)}
    else{
      const af=Math.max(0,a-1.52),punch=35*ease(a,.38,.93)-54*ease(a,.93,1.18)+19*ease(a,1.18,1.52);
      y=172-punch-14*ease(a,1.52,1.83)+6*Math.exp(-4*af)*sin(16*af);an=.219*Math.exp(-1.22*v)*cos(5.44*v)+.093*sin(a*4.77)*ease(a,0,.55)*(1-ease(a,.54,1.53))+.019*sin(af*4)*Math.exp(-af*.56);
      let up=0,rr=.11*Math.exp(-1.9*v)*sin(9*v)+.04*sin(5*af)*Math.exp(-af*1.4);const jerk=taps.reduce((s,c)=>s+bump(c,.088),0);bx+=jerk*7*sin(a*46);by+=8*jerk+7*Math.exp(-6*af)*sin(19*af)*(a>1.52?1:0);
      if(td>0){const p=cl((td-1.79)/.81);up=12*ease(td,.02,.34)-29*ease(td,.34,.88)+21*ease(td,.88,1.3)+12*ease(td,1.45,1.79)-(376+o.sky)*p*p;an+=.073*sin(td*7.95)*ease(td,0,.42)*Math.exp(-1.4*td)+.045*ease(td,1.47,1.98);rr+=.136*sin(10*td)*ease(td,.15,.54)*Math.exp(-1.8*Math.max(0,td-.75))-.082*ease(td,1.42,1.81)+.16*ease(td,1.81,2.4);by+=6*Math.exp(-6*Math.max(0,td-.54))*sin(19*Math.max(0,td-.54))}
      y+=up;roll=an+rr;
    }
    x=352-(Math.max(y,0)+72)*Math.tan(an);const ax=x+13*sin(roll),ay=y-13*cos(roll),z=o.own?1:ease(a,.18,.77)*(td>0?1-ease(td,1.9,2.4):1);
    if(z>.01)button(d,bx,by,a>=1.5&&(td<0||td<.56),press,z);
    for(let k=Math.ceil((ay+320+o.sky)/20.8);k>=1;k--){const l=20.8*k,h=ay-l*cos(an);link(d,h<-72?352:ax+l*sin(an),h,h<-72?0:an,k%2===0)}
    const blink=1-(ease(t,3.36,3.46)-ease(t,3.48,3.6)),nar=Math.max(.74*bump(.9,.165),...taps.map(c=>.91*bump(c+.12,.065)));
    eyes([0,1].map(i=>{let e=t<3.7?(.23*ease(t,i?2.39:1.96,(i?2.39:1.96)+.31)+.77*ease(t,2.7,2.99))*blink:1-nar;if(td>0)e*=1-ease(td,1.05+i*.06,1.54+i*.06);return e}));
    d.save();d.translate(x,y);d.rotate(roll);d.drawImage(sleep,-76.5,-15.3,153,162.9);d.restore();link(d,ax,ay,an,true,true);
    for(const s of[-1,1]){
      const px=x+s*42*cos(roll)-127*sin(roll),py=y+127*cos(roll)+s*42*sin(roll),qx=bx-s*40,qy=by+38,w=ease(a,1,1.53),u=td-(s===1?.165:.27);
      if(w<=0||o.block&&u>0&&u>.94)continue;
      if(u<=0)chain(d,p=>[mix(px,qx,p)+s*(59*sin(pi*p)*(1-ease(a,1.32,1.72))+6*sin(pi*p)),mix(py,qy,p)+9*sin(pi*p)*(1-w)],w,16,true);
      else if(u<.94){const un=ease(u,0,.42),re=ease(u,.29,.94),tx=mix(qx,px+s*52,un)+s*12*sin(pi*re),ty=qy-25*un+4.5*sin(un*pi),bow=6+sin(pi*un)*26+un*(13+18*sin(pi*re));chain(d,p=>[mix(px,tx,p)+s*bow*sin(pi*p),mix(py,ty,p)+18*un*sin(pi*p)],1-re,17,false)}
    }
    if(a>1.52&&!o.block){const u=a-o.since;badge(d,bx+49,by-41,Math.max(0,Math.min(3,o.n)),(1+.19*sin(cl(u/.3)*pi))*ease(a,1.52,1.71)*(td>0?1-ease(td,.27,.56):1))}
  }
  return{cart,bolt,ghost,curse,dust,mark,SHOT,FLIGHT,CONTACT,GONE};
};
