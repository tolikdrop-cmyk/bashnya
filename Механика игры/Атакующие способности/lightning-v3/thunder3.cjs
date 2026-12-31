const {createCanvas,loadImage}=require('@napi-rs/canvas'),fs=require('fs')
const c=createCanvas(1280,768),g=c.getContext('2d'),a={},cl=x=>Math.max(0,Math.min(1,x)),sm=x=>cl(x)**2*(3-2*cl(x)),pi=Math.PI,{sin,cos}=Math,Y=656,B=72
const rect=(x,y,w,h,col)=>{g.fillStyle=col;g.fillRect(x,y,w,h)}
function tower(x,n,t){
g.drawImage(a.base,x-216,Y,432,28)
let d=t-3,fall=d<0?0:Math.min(B,1040*d*d)-Math.max(0,6*sin((d-.264)*26))*cl(1-(d-.264)*6)*(d>.264)
for(let i=0;i<n;i++){
if(i==2&&d>=0)continue
let y=Y-(i+1)*B+(i>2?Math.round(fall):0)
for(let k=0;k<3;k++)g.drawImage(a.rooms,72*[0,5,1,3,2,3,1,4,0,3,5,3,0,2,1,1,5,0][i*3+k],0,72,72,x-108+k*B,y,B,B)
if(t>=2&&d<0&&i==2){
g.save();let p=sm((t-2)*6),l=8+16*(1-p);g.globalAlpha=p
rect(x-108,y,216,72,'rgba(255,178,11,'+(.19+.11*sin(10*t))+')')
for(let sign of [-1,1])for(let v of [-1,1]){
let X=x+sign*(108+l),H=y+36+v*(36+l)
for(let [sz,col] of [[11,'#55215c'],[6,'#ffde4b']]){
rect(X-sz/2,H-sz/2,sz,-23*v,col);rect(X-sz/2,H-sz/2,-30*sign,sz,col)
}}
g.restore()
}
}}
function stroke(points,w,col){
g.strokeStyle=col;g.lineWidth=w;g.lineJoin='bevel';g.beginPath()
for(let [x,y] of points)g.lineTo(Math.round(x/3)*3,Math.round(y/3)*3);g.stroke()}
function zap(t,x,y){
let d=t-3,p=sm((d+.09)/.09)
if(d<-.09||d>.34)return
let h=cl(1-(d-.03)/.31)
g.save();g.globalAlpha=h
let pts=[[x,y],[x+20,y+26],[x-20,295],[x+78,282],[x+28,366],[804,347],[775,398],[925,476]]
let frame=Math.floor(22*t)
for(let i=1;i<7;i++)pts[i][0]+=12*sin(frame*173+i*179)
let visible=pts.slice(0,1+Math.floor(p*7))
for(let [w,col] of [[49,'#ff990048'],[29,'#ee641a'],[21,'#ffd62e'],[10,'#ffffdb']])stroke(visible,w*h,col)
for(let i=1;i<visible.length-1;i++){
let [xx,yy]=pts[i],sign=i%2?1:-1
let br=[[xx,yy],[xx+34*sign,yy+29],[xx+59*sign,yy+25],[xx+(67+26*sin(frame+i))*sign,yy+64]]
stroke(br,7*h,'#ffb21b');stroke(br,3*h,'#fffad2')}
g.restore()}
const vapor=createCanvas(164,82),v=vapor.getContext('2d')
const face=createCanvas(1024,496),fc=face.getContext('2d')
let raw,base,parts=[]
function initCloud(){
 fc.drawImage(a.clouds,0,501,1024,496,0,0,1024,496)
 raw=fc.getImageData(0,0,1024,496);base=fc.getImageData(0,0,1024,496)
 const b=base.data
 for(let y=0;y<496;y++)for(let x=0;x<1024;x++){
   let i=(y*1024+x)*4,u=Math.abs(x-510),ey=215-.34*(u-75),my=310-.003*u*u
   let m=sm((181-u)/31)*sm((59-Math.abs(y-my))/29)*sm((y-207)/25)
   let e=sm((73-Math.abs(u-82))/33)*sm((53-Math.abs(y-ey))/21)
   let v=sm((b[i+1]-.5*b[i+2]-7)/22)
   let z=sm((y-332)/22)*sm((83-u)/19)
   let k=Math.max(m,e,v,z)
   if(k<.001)continue
   let lum=5*sin(x*.031+y*.018)+6*cos(y*.078-x*.013)+12*sm((y-215)/95)
   let floor=e>.2||m>.1||z>.1?0:Math.min(40,b[i+2]*.2)
   let rgb=[54+lum+floor,19+lum*.5+floor*.4,84+lum+floor*1.8]
   for(let j=0;j<3;j++)b[i+j]+=k*(rgb[j]-b[i+j])
   if(z>0){let edge=395-.0024*u*u-y;b[i+3]*=1-z*cl(1-edge);if(edge>0&&edge<12){b[i]=38;b[i+1]=6;b[i+2]=62}}
   let kind=u<151&&y<Math.min(241,272-.31*u)&&y>130?0:u<182&&y<342&&y>179?1:y>338&&u<86?2:3
   let delay=kind===0?cl((y-ey+19)/40)*.56:kind===1?cl(u/153)*.91:kind===2?cl((y-335)/135)*.32:(1-cl(u/450))*.44
   parts.push([i,kind,delay])
 }
}
function illuminate(t){
 const frame=fc.createImageData(1024,496),out=frame.data
 out.set(base.data)
 for(let [i,k,lag] of parts){
 let q=k===0?sm((t-2.5-lag)/1.94):k===1?sm((t-5-lag)/.59):k===2?sm((t-7.79-lag)/.28):sm((t-6.5-lag)/.62)
 for(let j=0;j<4;j++)out[i+j]+=q*(raw.data[i+j]-out[i+j])
 }
 fc.putImageData(frame,0,0)
}
function corona(t,x,y){
 let p=sm((t-6.5)/1.84),gain=sm((t-6.5)/.31)*(1-sm((t-8.45)/.24))
 if(!gain)return
 g.save();g.translate(x,y-6)
 for(let j=0;j<16;j++){
 let w=t-6.5-(j%6)*.193-.05*(j%3);if(w<0)continue
 let age=(w/.54)%1,seed=j*132.1+Math.floor(w/.54)*21
 let angle=j*2.399+.37*sin(seed),a0=angle+.45*(age-.5)
 let startX=199*cos(a0),startY=68*sin(a0)+22*Math.abs(cos(a0))
 let seq=[[startX,startY]]
 for(let m=1;m<=8;m++){
 let theta=a0+(j%2?1:-1)*m*.049,r=sin(pi*m/8)*(30+50*p)+sin(m*84+seed+Math.floor(t*13))*13
 seq.push([(205+r)*cos(theta),(71+r*.49)*sin(theta)+20*Math.abs(cos(theta))])
 }
 let arr=seq.slice(Math.floor(6*sm((age-.52)/.48)),Math.ceil(8*sm(age/.45))+1)
 if(arr.length<2)continue
 g.globalAlpha=gain*(.45+.55*p)*sin(pi*age)
 for(let [width,color] of [[13,'#ffad242b'],[6,'#ff9b22'],[2.8,'#fffdb2']])stroke(arr,width,color)
 let end=arr[Math.floor(arr.length/2)]
 if(p>.3)stroke([end,[end[0]+13*cos(a0+.72),end[1]+14*sin(a0+.72)],[end[0]+29*cos(a0),end[1]+18*sin(a0)]],2.2,'#ffe680')
 }
 g.restore()
}

function form(t){
 g.save();g.globalAlpha=sm((t-1.3)/.9)*(1-sm((t-7.82)/.4));g.fillStyle="#25073e";g.beginPath();g.ellipse(0,51,54,27,0,0,Math.PI*2);g.fill();g.fillStyle="#421962";g.beginPath();g.ellipse(0,49,52,24,0,0,Math.PI*2);g.fill();g.restore()
 if(t>=2.5){illuminate(t);g.drawImage(face,-220,-92,440,213);return}
 t*=1.72/2.5
 fc.putImageData(base,0,0)
 const lock=sm((t-.65)/.87), fade=sm((t-1.07)/.65)
 v.clearRect(0,0,164,82)

 const density=new Float32Array(164*82)
 function puff(x,y,r,o){
  r=1.33*r+5
  for(let j=Math.max(0,Math.floor(y-r));j<=Math.min(81,y+r);j++)for(let i=Math.max(0,Math.floor(x-r));i<=Math.min(163,x+r);i++){
    let z=Math.max(0,1-((i-x)**2+(j-y)**2)/(r*r))
    density[j*164+i]+=z*z*o
  }
 }
 for(let i=0;i<32;i++){
  let q=(i*13%32)/31,ang=i*2.4,age=sm((t-.035-(i%8)*.056)/.91),w=1-lock
  let x=82+(q-.5)*84+(10+5*sin(ang))*cos(ang+1.9*t)*w
  let y=35+8*sin(ang)-8*sin(pi*q)+w*(9*sin(ang+t*2.3)+6*cos(ang*3))
  puff(x,y,(8+7*(1-Math.abs(2*q-1)))*age*(1-.37*lock),age*.87)
 }
 
 for(let j=1;j<81;j++)for(let i=1;i<163;i++){
 let n=j*164+i,d=density[n],grain=sin(.41*i+3*t)*cos(.54*j+t)+.4*sin(i*2+j)
 if(d<.02)continue
 let lit=(density[n+164]-density[n-164]+.45*(density[n+1]-density[n-1]))*.52
 v.fillStyle=['#33164c','#471866','#57217c','#692d96','#8b44ba','#a65ed2','#c383f2'][Math.round(6*cl(.26+lit+.1*grain))]
 v.globalAlpha=sm(d*1.18);v.fillRect(i,j,1,1)
 }
 v.globalAlpha=1
 g.save();g.globalAlpha=1-fade;g.imageSmoothingEnabled=false;g.drawImage(vapor,-328,-132,656,328);g.restore()
 g.save();g.globalAlpha=sm((t-.65)/.82);let k=.86+.14*lock;g.scale(k,k);g.drawImage(face,-220,-92,440,213);g.restore()
}
function draw(t){
let d=t-8.5,exit=sm((t-9.1)/1.26),charge=sm((t-6.5)/1.9)*(1-sm(d/.19)),sx=1+.085*charge,sy=1-.1*charge+.09*sin(d*22)*Math.exp(-Math.max(0,d)*7)*(d>0)
let x=675+10*sin(t*1.9)+838*exit,y=157+8*sin(t*2.3)-13*charge-127*exit+22*sm(d/.09)*(1-sm((d-.09)/.35))
g.drawImage(a.far,0,1210,941,1180,0,0,1280,715);g.drawImage(a.ground,0,0,941,174,0,576,1280,236)
g.save();g.globalAlpha=.32*sm(t/2.7)*(1-sm((t-8.73)/1.4));rect(0,0,1280,768,'#21113e');g.restore()
tower(264,5,-1);tower(934,6,t-5.5)
g.save();g.translate(x,y);g.scale(sx,sy);g.rotate(.035*sin(t*4.1))
form(t)
g.restore()
corona(t,x,y);zap(t-5.5,x-9,y+101*sy)
if(d>=0){g.save();g.translate(934,476);g.scale(.95,.95);g.translate(-1040,-313);dust(d);g.restore()}
return c.toBuffer('image/jpeg',96)}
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
;(async()=>{for(let n of ['clouds','ground','base','far','rooms'])a[n]=await loadImage(require('path').join(__dirname,n=='clouds'?'clouds.png':'../../../art/'+n+'.webp'))
initCloud();if(!process.argv[2])for(let t of [1.4,2.5,3.8,5,5.7,6.5,7.5,8.3,8.5])fs.writeFileSync('light'+t+'.jpg',draw(t))
else for(let i=+process.argv[2];i<+process.argv[3];i++)if(!process.stdout.write(draw(i/60)))await new Promise(r=>process.stdout.once('drain',r))})()
