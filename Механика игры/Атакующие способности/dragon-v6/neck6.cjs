const {createCanvas,loadImage}=require('@napi-rs/canvas'),fs=require('fs'),c=createCanvas(1280,768),g=c.getContext('2d'),a={},cl=x=>Math.max(0,Math.min(1,x)),sm=x=>cl(x)**2*(3-2*cl(x)),pi=Math.PI,{sin,cos}=Math,mix=(a,b,u)=>a+(b-a)*u
const X=800,Y=661,fireAt=10.33,end=8.4,rate=2*pi/5.4
function piece(l,t,r,b,px,py,x,y,s,rot,dir=1){
g.save();g.translate(x,y);g.rotate(rot);g.scale(s*dir,s);g.drawImage(a.dragon,l,t,r-l,b-t,l-px,t-py,r-l,b-t);g.restore()}
function tower(t){
g.drawImage(a.base,X-258,Y,516,34)
for(let j=0;j<5;j++)if(t<fireAt+5-j)for(let k=0;k<3;k++)g.drawImage(a.rooms,72*[0,5,1,3,2,3,1,4,0,3,5,3,0,2,1][j*3+k],0,72,72,X-120+k*80,Y-80*(j+1),80,80)
}
function plume(t,x,y,X,Y){
let dx=X-x,dy=Y-y,len=Math.hypot(dx,dy);
g.save();g.translate(x,y);g.rotate(Math.atan2(dy,dx));g.scale(len,1)
for(let j=0;j<4;j++){
g.fillStyle=['#a62916','#f84c0b','#ffae08','#fff3a1'][j];g.beginPath()
for(let sign of [-1,1])for(let k=0;k<=88;k++){
let p=sign<0?k/88:1-k/88,u=p*(1.05-j*.045),ph=18*u-19*t;
let h=(8+48*u)*[1.07,.97,.72,.39][j]*(.9+.14*sin(ph+sign*2)+.13*cos(2*ph+sign)+.09*sin(61*u-52*t))*(1-.85*sm((p-.88)/.12))
g.lineTo(u,sign*h+7*u*sin(12*u-t*13)+5*u*sin(20*u-16*t))
}g.fill()}
g.restore()
for(let k=0;k<27;k++){
let p=(t*2.35+k*.618)%1,x0=X+sin(41*k)*(20+80*p),y0=Y-92*p*p+14*cos(k*24),s=(1-p)*16;
g.fillStyle=['#ff6910','#ffb319','#fff380'][k%3];g.fillRect(x0,y0,s*.6,s)
}}
const poses=[],mixCanvas=createCanvas(440,380),mc=mixCanvas.getContext("2d")
function rig(){
for(let [id,l,t,r,b,x,y,s,eye,nose] of [
['turns',10,0,610,600,318,321,.344,0,32],
['turns',635,0,1250,600,935,328,.354,40,29],
['dragon',125,0,798,404,510,230,.391,69,20],
['turns',632,636,1250,1244,920,939,.338,38,17],
['turns',0,633,609,1250,320,935,.334,0,0],
['dragon',802,0,1470,414,1170,230,.391,69,20]]){
let pic=createCanvas(340,300),p=pic.getContext('2d');p.drawImage(a[id],l,t,r-l,b-t,170+(l-x)*s,150+(t-y)*s,(r-l)*s,(b-t)*s)
poses.push({pic,eye,nose})
}}
function head(P,theta,roll,jaw,g){
let dir=sin(theta)>=0?1:-1,u=Math.acos(cos(theta))*4/pi,i=Math.min(3,Math.floor(u)),v=u-i;
let A=poses[i],B=poses[i+1];if(jaw>0){A=poses[2];B=poses[5];v=jaw}
let w=sm((v-.13)/.74),dx=B.eye-A.eye,dy=B.nose-A.nose
g.save();g.translate(P.x,P.y);g.rotate(roll);g.scale(P.z*dir,P.z)
mc.clearRect(0,0,440,380);mc.globalCompositeOperation="lighter";for(let [a,k,m] of [[A,1-w,v],[B,w,v-1]]){
if(k===0)continue;
mc.globalAlpha=k;mc.save();if(dir<0&&(a===poses[0]||a===poses[4])){mc.translate(440,0);mc.scale(-1,1);m=-m}
for(let y=0;y<300;y+=3){let face=sm((y-85)/75);mc.drawImage(a.pic,0,y,340,3,50+dx*m*(.15+.85*face),40+y+dy*m*.7*face,340,3)}
mc.restore()}
g.drawImage(mixCanvas,-220,-190);g.restore()}
function track(t){
let theta=(t-3)*rate
if(t<3){let k=sm(t/3),bend=sm((t-1.7)/1.3);return {x:298+152*k+26*sin((t-3)*2.3)*(1-bend),y:281-78*sin(k*pi)-35*k+70*(t-3)*bend,z:.14+.77*k,depth:t-3}}
let z=sin(theta);return {x:X-350*cos(theta),y:246+105*z+206*z*z*(z<0?1:0)+15*sin(2*theta),z:.91+.315*z,depth:z}}
function aimAt(f){let y=301;for(let i=1;i<5;i++)y+=80*sm((f-i+.43)/.86);return y}
function spine(t){
let phase=t*3.18,inh=sm((t-9.14)/.78)-sm((t-9.93)/.44),f=t-fireAt,power=sm((t-9.92)/.41)-sm((f-5)/.65),ready=sm((t-end)/1.02);
let hx=450+86*ready-48*inh+21*power+7*sin(phase),hy=246-80*ready-39*inh+55*power+sm(f/5)*98+10*sin(phase),pts=[],sx=0,sy=0
for(let i=0;i<=510;i++){
let p=i/510,now=t-i/430,v=track(now),wave=sin(phase-10*p),hover=sm((now-end)/1.06),neck=1-sm((p-.03)/.2),
ang=(.57+.36*p)*sin(10.7*p-phase)*(1-neck)+neck*1.10+.1;
if(i){sx-=cos(ang);sy+=sin(ang)}
let k=sm((now-2.4)/1.1),curl=sm(p*3.7)
let x=v.x+(1-k)*v.z*(44*sin(phase*.74-5*p)*curl-199*p),y=v.y+v.z*(wave*(12+35*curl)+48*curl)
if(now>end){let w=cl((now-end)/1.06);x=450+90*w*w;y=246+90*sin(pi*w)+12*wave+40*curl}
pts.push({x:mix(x,hx+sx,hover),y:mix(y,hy+sy,hover),z:mix(v.z,1,hover),depth:mix(v.depth,1,hover),p})
}return pts}

// Shared neck joint. The smoothed positions used for the body also drive the skull.
const joints=[]
function buildJoints(){
 let y=0,r=0,vy=0,vr=0,py=0,pr=0
 for(let frame=-90;frame<=965;frame++){
 let t=frame/60,pts=spine(t),P=pts[0],f=t-fireAt
 let dx=0,dy=0,dz=0
 for(let i=10;i<=70;i+=10){
 let N=pts[i],w=(80-i)/280
 dx+=(P.x-N.x)*w;dy+=(P.y-N.y)*w;dz+=(P.depth-N.depth)*350*w
 }
 let flying=sm((t-2.39)/.86),aiming=sm((t-8.4)/1.02)
 let yaw=Math.atan2(dx,dz)*flying
 while(yaw-y>pi)yaw-=2*pi
 while(yaw-y< -pi)yaw+=2*pi
 yaw=mix(yaw,2.5*pi,aiming)
 let pitch=Math.atan2(dy,Math.hypot(dx,dz)),side=sin(yaw)
 let inhale=sm((t-9.14)/.78)-sm((t-9.93)/.48),power=sm((t-9.92)/.54)-sm((f-4.92)/.7)
 let tilt=.31*side*pitch-.135*cos(yaw)*flying-.08*side+.31*aiming-.28*inhale
 tilt=mix(tilt,Math.atan2(aimAt(f+.10)-P.y,800-P.x)-.36,power)
 // Critically damped neck joint. Low-frequency delay = 2 / 40 s on both axes.
 const omega=40,dt=1/240,decay=Math.exp(-omega*dt)
 for(let j=0;j<4;j++){
  let ay=mix(py,yaw,(j+.5)/4),ar=mix(pr,tilt,(j+.5)/4)
  let dy=y-ay,dr=r-ar,cy=vy+omega*dy,cr=vr+omega*dr
  y=ay+(dy+dt*cy)*decay;r=ar+(dr+dt*cr)*decay
  vy=(vy-omega*dt*cy)*decay;vr=(vr-omega*dt*cr)*decay
 }
 py=yaw;pr=tilt
 if(frame>=0)joints.push({y,r,vy,vr})
 }
}
const film=createCanvas(520,460),fg=film.getContext('2d')
function connected(P,t,J,jaw){
 let s=Math.min(1,Math.abs(J.vy)*.8)
 if(s<.04)return head(P,J.y,J.r,jaw,g)
 fg.clearRect(0,0,520,460);fg.globalCompositeOperation='lighter'
 for(let i=-3;i<=3;i++){
 let dt=i*.010*s
 fg.globalAlpha=(4-Math.abs(i))/16
 head({x:260,y:230,z:P.z},J.y+dt*J.vy,J.r+dt*J.vr,jaw,fg)
 }
 g.drawImage(film,P.x-260,P.y-230)
}
function draw(t){
let phase=t*3.18,inh=sm((t-9.14)/.78)-sm((t-9.93)/.48),f=t-fireAt,power=sm((t-9.92)/.54)-sm((f-4.92)/.7),aim=aimAt(f)
g.imageSmoothingEnabled=true;g.drawImage(a.far,0,1260,941,1120,0,0,1280,715);g.drawImage(a.ground,0,0,941,174,0,575,1280,236)
let pts=spine(t),jobs=[],vel={x:0,y:0,z:0}
for(let i=0;i<=510;i++){pts[i].x*=.28;pts[i].y*=.28;pts[i].z*=.28}
for(let sign of [-1,1])for(let [dt,w] of [[.05,.22],[.1,.105],[.16,.035]]){
let b=spine(t+sign*dt);for(let key of Object.keys(vel))vel[key]+=b[0][key]*sign*w/(.72*dt)
for(let i=0;i<=510;i++){pts[i].x+=w*b[i].x;pts[i].y+=w*b[i].y;pts[i].z+=w*b[i].z}}
function add(i,offset,fn){let P=pts[i];jobs.push({d:P.depth+offset,fn})}
for(let i=0;i<=510;i++){
let p=pts[i],u=pts[Math.max(i-3,0)],v=pts[Math.min(i+3,510)],dx=u.x-v.x,dy=u.y-v.y;
p.dir=dx<0?-1:1;p.ang=Math.atan2(dy*p.dir,Math.abs(dx)+.15);p.ds=Math.hypot(dx,dy)/6}
for(let i=509;i>=1;i--){
let p=pts[i],s=.455*p.z*(1-.76*sm((i-255)/265))*(1+.13*inh*(1-i/510));
let l=pts[Math.max(0,i-16)],r=pts[Math.min(510,i+16)],width=Math.max(3,Math.min(37,3+100*Math.abs(Math.sin(l.ang-r.ang))/Math.max(6,Math.hypot(l.x-r.x,l.y-r.y))*3))
add(i,-i*.00005,()=>{g.save();g.translate(p.x,p.y);g.rotate(p.ang);g.scale(p.dir,1);g.drawImage(a.dragon,1334-i*2.18-width,760,2*width,255,-(width+p.ds)/2,-158*s,width+p.ds,255*s);g.restore()})}
let tail=pts[510];add(510,-.03,()=>piece(50,420,535,722,501,647,tail.x,tail.y,.255*tail.z,tail.ang*.66+.22*sin(phase-11),tail.dir))
for(let near of [false,true])for(let front of [false,true]){
let i=(front?107:350)+(near?17:-21),p=pts[i],w=(near?.21:-.10)+sin(phase*.84-i*.018+(near?pi:0))*.22;
add(i,near?.17:-.19,()=>{g.save();if(!near)g.filter='brightness(0.68)';
if(front)piece(580,418,952,732,717,545,p.x,p.y+7*p.z,(near?.36:.30)*p.z,(w-.26*power)*p.dir,p.dir)
else piece(1040,414,1407,733,1193,516,p.x,p.y+4*p.z,(near?.31:.26)*p.z,(w+.3)*p.dir,p.dir);g.restore()})}
let P=pts[0],J=joints[Math.round(t*60)],rot=J.r
let jaw=sm((f+.38)/.41)*(1-sm((f-4.99)/.35))
add(0,.22+.49*sm((t-4.35)/.66)*(1-sm((t-6.3)/.4)),()=>connected(P,t,J,jaw))
jobs.push({d:0,fn:()=>tower(t)})
jobs.sort((a,b)=>a.d-b.d).forEach(j=>j.fn())
let mx=P.x+79*cos(rot)-26*sin(rot),my=P.y+79*sin(rot)+26*cos(rot)
if(f>=0&&f<5){let k=.01+.99*sm(f/.13)*(1-sm((f-4.91)/.09));plume(t,mx,my,mix(mx,803,k),mix(my,aim,k))}
return c.toBuffer('image/jpeg',96)}
;(async()=>{
for(let n of ['dragon','turns','far','ground','rooms','base'])a[n]=await loadImage(require('path').join(__dirname, ['turns','dragon'].includes(n)?n+'.png':'../../../art/'+n+'.webp'));
rig();buildJoints();
if(!process.argv[2])for(let i of [2.5,3.4,3.8,4.4,5.3,5.9,6.45,7.6,8.4,8.85,9.1,9.5,9.9,10.35,12,14.7])fs.writeFileSync('jn'+i+'.jpg',draw(i))
else for(let i=+process.argv[2];i<+process.argv[3];i++)if(!process.stdout.write(draw(i/60)))await new Promise(r=>process.stdout.once('drain',r))
})();
