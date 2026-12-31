const {createCanvas,loadImage}=require('@napi-rs/canvas'),fs=require('fs')
const c=createCanvas(1280,768),g=c.getContext('2d'),a={},cl=x=>Math.max(0,Math.min(1,x)),sm=x=>cl(x)**2*(3-2*cl(x)),pi=Math.PI,{sin,cos}=Math,blend=(x,y,q)=>x+(y-x)*q,Y=640
const parts={
 frame:[175,8,942,422,526,65],wheel:[963,184,1215,426,1088,309],rock:[1230,177,1518,428,1373,305],beam:[50,442,1107,663,804,571],flag:[1160,425,1500,744,1212,720],
 big:[128,675,424,993,265,934],small:[500,690,770,984,614,940],hand:[850,803,1107,945,890,874],boot:[1190,790,1370,981,1254,960],pin:[485,30,564,99,525,65]}
function part(key,x,y,s,ang=0,sy=s){let [l,t,r,b,px,py]=parts[key];g.save();g.translate(x,y);g.rotate(ang);g.scale(s,sy);g.drawImage(a.cart,l,t,r-l,b-t,l-px,t-py,r-l,b-t);g.restore()}
function line(x,y,u,v,r,col){g.strokeStyle=col;g.lineCap='round';g.lineWidth=r;g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.stroke()}
function shadow(x,y,w,al=.42){g.fillStyle='rgba(31,14,45,'+al+')';g.beginPath();g.ellipse(x,y,w,7,0,0,pi*2);g.fill()}
function rope(x,y,u,v,sag){
for(let [r,color,dy] of [[9,'#331c23',0],[6,'#b76d38',0],[2,'#ffcf77',-2]]){
g.beginPath();g.moveTo(x,y+dy);g.quadraticCurveTo((x+u)/2,(y+v)/2+sag,u,v+dy);g.strokeStyle=color;g.lineWidth=r;g.stroke()}}
function goblin(big,x,foot,phase,amp,lean,dir,targets,jump,fall){
let h=big?64:61,s=big?.455:.419,bob=amp*(big?3.2:4.5)*cos(phase*2),hip=foot-h-jump+bob+fall*19
shadow(x,foot,big?64:49,.36-jump*.002)
g.save();g.translate(x,hip);g.scale(dir,1)
function leg(k){
let stride=big?60:(dir<0?84:59),q=(phase/pi+(k===1?1:0)+100)%2
let f=cl(q-1),lift=sin(pi*f)**2,step=stride*(.5-q+2*sm(f)),swing=amp*lift
let dx=blend(k*(big?23:18),step,amp),dy=h-bob-swing*(big?18:dir<0?36:25)-jump*.13
dx=blend(dx,-43+12*k,fall);dy=blend(dy,39+5*k,fall)
let ax=k*(big?11:6),ay=3,angle=.002+swing*(.95-1.38*f)-fall*.57
let kx=dx+9*cos(angle)+32*sin(angle),ky=dy+9*sin(angle)-32*cos(angle)
let color=k>0?'#859917':'#afcf2e'
line(ax,ay,kx,ky,big?30:21,'#260e19');line(ax,ay,kx,ky,big?24:15,color)
part('boot',dx,dy,big?.28:.236,angle)
}
leg(1);leg(-1)
g.rotate(lean)
function arm(k){
let ax=k*(big?26:12),ay=big?-48:-32,tx=targets[k>0?0:1][0],ty=targets[k>0?0:1][1]
let dx=(tx-x)*dir,dy=ty-hip,wx=dx*cos(lean)+dy*sin(lean),wy=dy*cos(lean)-dx*sin(lean)
let d=Math.hypot(wx-ax,wy-ay),l=big?40:33,dr=Math.atan2(wy-ay,wx-ax),bend=Math.acos(cl(d/(2*l)))*k
let ex=(wx+ax)/2-Math.sin(dr)*Math.sin(bend)*l,ey=(wy+ay)/2+Math.cos(dr)*Math.sin(bend)*l
line(ax,ay,ex,ey,big?29:21,'#271420');line(ax,ay,ex,ey,big?23:16,k>0?'#81a416':'#adce22')
part('hand',ex,ey,Math.hypot(wx-ex,wy-ey)/157,Math.atan2(wy-ey,wx-ex),big?.244:.195)
}
arm(1);part(big?'big':'small',0,0,s);arm(-1);g.restore()
}
const stumble=process.argv[4]==='fall'?true:process.argv[4]==='stand'?false:Math.random()<.1
function draw(t){
let run2=Math.max(0,t-7.16),run1=Math.max(0,t-8.6),haul=sm((t-8.47)/.54),take=sm((t-8.03)/.42),ret=294*(run1<.52?run1**2/1.04:run1-.26),sprint=485*(run2<.31?run2**2/.62:run2-.155)
g.imageSmoothingEnabled=true
let time=cl(t/3.28),distance=815*(1.35*time-.05*time*time-.30*time**3),travel=distance-435,
release=4.83,dt=t-release,impact=release+1.29,post=t-impact,roll=sm(dt/.22),bounce=dt>0?sin(dt*19)*Math.exp(-dt*6):0,cart=travel-39*roll+8*bounce-ret,
fall=+stumble*sm((t-2.86)/.39)*(1-sm((t-4.15)/.8)),running=1-sm((t-2.99)/.29),pull=sm((t-4.01)/.46),reach=sm((t-3.41)/.55),letgo=sm((t-4.47)/.4),
px=cart,py=Y-183+2*sin(distance/24)*running+11*bounce,
lever=-.23-1.06*pull,knob=[cart-111+61*sin(lever),Y-80-61*cos(lever)],
phase=distance/32,j=sm((t-2.86)/.28),trip=+stumble*sin(pi*cl((t-2.83)/.37)),
bx=travel-232-56*sm((t-4.47)/.38)+27*sm((t-5.1)/.48)-ret-67*haul,
sx=travel+307+(stumble?42*j-15*sm((t-4.29)/.7):0)-sprint,
cheer=sm((post-.12)/.3)*(1-sm((t-7.04)/.28)),jump=cheer*48*Math.abs(sin((post-.1)*pi/.47)),
A=dt<0?.105-.10*sm((t-4.05)/.48)+.66*cl((dt+.37)/.37)**1.35: .665+.71*(1-(1-cl(dt/.45))**1.55)+.11*Math.exp(-Math.max(0,dt-.45)*7)*sin(Math.max(0,dt-.3)*30)
let pan=sm((t-7.24)/2.17);g.save();g.drawImage(a.far,84*(1-pan),1260,857,1120,0,0,1280,715);g.drawImage(a.ground,194*(1-pan),0,747,174,0,562,1280,236);g.translate(330*pan,0);g.drawImage(a.base,805,Y,467,30)
let hit=post>=0,drop=hit?Math.min(74,900*post**2):0;if(post>.287)drop-=Math.max(0,sin((post-.287)*26))*cl(1-(post-.287)*6)*5
for(let i=0;i<6;i++){if(hit&&i==4)continue;for(let k=0;k<3;k++)g.drawImage(a.rooms,[0,5,1,3,2,3,1,4,0,3,5,3,0,2,1,1,5,0][i*3+k]*72,0,72,72,930+k*74,Y-(i+1)*74+(i>4?drop:0),74,74)}
dust(post)
shadow(cart+8,Y,176)
part('flag',cart+130,Y-109,.48,.025*sin(6*t)+.075*bounce)
part('frame',px,py,.403)
for(let x of [-75,114])part('wheel',cart+x,Y-49,.45,(cart+435)/49)
line(cart-169,Y-95,cart-94,Y-95,14,"#331726");line(cart-169,Y-95,cart-94,Y-95,8,"#95502e");let slack=sm((t-2.83)/.32)
let endx=blend(sx-38,cart+285,slack),endy=blend(Y-65,Y-6,slack)
rope(cart+146,Y-51,endx,endy,5+slack*22)
let gripX=blend(cart-156,bx+48,take),gripY=blend(Y-93,Y-81,take)+haul*3*cos(2*pi*(ret+67*haul)/60)
rope(cart-108,Y-78,gripX,gripY,29*(1-haul)+4)
line(cart-111,Y-80,...knob,14,'#2a1520');line(cart-111,Y-80,...knob,8,'#cc7b41')
part('pin',...knob,.38)
part('beam',px,py,.393,A);part('pin',px,py,.44)
const rockPos=(x,y,angle)=>[x-234*cos(angle)+68*sin(angle),y-234*sin(angle)-68*cos(angle)]
if(!hit){
let [rx,ry]=rockPos(px,py,A)
if(dt>=0){let [x,y]=rockPos(380,Y-183,.665),u=dt/1.29;rx=blend(x,880,u);ry=blend(y,Y-4.5*74,u)-4*170*u*(1-u)}
part('rock',rx,ry,.432,dt<0?A:.665+dt*4.5)
}
for(let big of [true,false]){
let x=big?bx:sx,run=big?run1:run2,dir=(big?t>8.46:run>0)?-1:1
let amp=big?running+sm((t-8.43)/.22):running*(stumble?1-j:1)+sm(run/.13)
let ph=pi*(dir===1?distance/(big?60:59):big?(ret+67*haul)/60:sprint/84)
let up=big?jump:jump*.81+trip*29
let targets=[1,-1].map(k=>{
let wx=x+dir*(k*36+20),wy=Y-(big?62:55)
if(big){wx=blend(cart-158,x+45,reach);wy=blend(Y-95,Y-66,reach)
wx=blend(wx,knob[0],reach*(1-letgo));wy=blend(wy,knob[1],reach*(1-letgo))
wx=blend(wx,x+36*k,letgo);wy=blend(wy,Y-61,letgo)}
else{wx=blend(endx+18+k*18,stumble?x+43+k*18:x+36*k,j);wy=blend(endy,stumble?Y-10:Y-62,j)
let rise=sm((t-4.15)/.8);wx=blend(wx,x+36*k,rise);wy=blend(wy,Y-55,rise)}
wx=blend(wx,x+k*(57+9*sin(t*13)),cheer);wy=blend(wy,Y-(big?164:143)-up,cheer)
if(!big&&run){wx=x+dir*(12+k*51*cos(ph));wy=Y+65*sm(run/.45)-92+15*k*sin(ph)}
if(big&&t>7.95){
let grab=sm((t-7.95)/.37)
wx=blend(wx,gripX,grab);wy=blend(wy,gripY,grab)
if(dir<0&&k===1){wx=x-52-22*cos(ph);wy=Y-96-15*sin(ph)}
}
return [wx,wy]})
let angle=big?.26*(1-reach)+.12*reach-.34*sm((t-4.48)/.28)*(1-sm((t-4.76)/.58))+.28*take*(1-haul):.22*(1-j)+1.37*fall
goblin(big,x,Y+(big?0:65*sm(run/.45)),ph,amp,dir<0?(big?.27:.28):angle-.19*cheer,dir,targets,up,big?0:fall)
}
g.restore();return c.toBuffer('image/jpeg',95)}
;(async()=>{for(let n of ['cart','ground','base','far','rooms'])a[n]=await loadImage(require('path').join(__dirname,n=='cart'?'cart.png':'../../../art/'+n+'.webp'))
if(process.argv[2]==="test")for(let t of [6.15,6.28,6.48,6.7,6.95,7.2])fs.writeFileSync('shot'+t+'.jpg',draw(t))
else for(let i=+process.argv[2];i<+process.argv[3];i++)if(!process.stdout.write(draw(i/60)))await new Promise(r=>process.stdout.once('drain',r))})()
function dust(t){
 if(t<0||t>1.1)return
 g.save()
 const palette=['#755248','#986958','#bd8c6b','#dab28a','#f3d4a7','#ffe7bc']
 function puff(x,y,r,shade){
 for(let h=0;h<3;h++){
 let R=r*(1-h*.18)
 g.fillStyle=palette[shade+h]
 for(let j=-Math.floor(R/4);j<=Math.floor(R/4);j++){
 let w=Math.round(Math.sqrt(Math.max(0,R*R-j*j*16))/4)*4
 g.fillRect(Math.round((x-w-h*r*.065)/4)*4,Math.round((y-r*h*.18)/4)*4+4*j,2*w,4)
 }
 }}
 for(let i=0;i<34;i++){
 let u=(i*19%34)/33,d=t-.11*u-.05*(i%3)/2
 if(d<=0)continue
 let p=cl(d/(.69+.28*(i%7)/6)),speed=1-(1-p)**3
 let x=936+210*u+(u-.5)*168*speed+13*sin(i*8)*speed
 let y=313+19*sin(i*13)-p*(40+67*(i%5)/4)+12*cos(7*i)*speed
 let radius=(20+17*(i%6)/5)*sm((d+.026)/.115)*(1-.65*sm((p-.41)/.59))
 g.globalAlpha=.92*(1-sm((p-.29)/.71))
 puff(x,y,radius,i%3)
 }
 for(let i=0;i<24;i++){
 let p=cl(t/(.38+.32*(i%4)/3))
 g.globalAlpha=1-sm((p-.48)/.52)
 g.fillStyle=palette[i%5]
 let side=i%2?1:-1,s=i%3*2+3
 g.fillRect(1040+side*(86+(38+13*(i%8))*p),307-(60+21*(i%6))*p+204*p*p,s,s)
 }
 g.restore()
}
