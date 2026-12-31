const {createCanvas,loadImage,ImageData}=require('@napi-rs/canvas'),fs=require('fs')
const c=createCanvas(1280,768),g=c.getContext('2d'),a={},cl=x=>Math.max(0,Math.min(1,x)),sm=x=>cl(x)**2*(3-2*cl(x)),pi=Math.PI,{sin,cos}=Math,Y=656
const T=904,types=[0,5,1,3,2,3,1,4,0,3,5,3,0,2,1,1,5,0,3,2,3]
const scene=createCanvas(1280,768)
function block(x,y,i,p,t){
 g.save();g.translate(Math.round(x-108),Math.round(y));g.globalAlpha=1-.78*p
 for(let k=0;k<3;k++)g.drawImage(a.rooms,72*types[3*i+k],0,72,72,72*k,0,72,72)
 if(p>0){
  g.globalAlpha=p;g.fillStyle='#6ce5ff12';g.fillRect(0,0,216,72)
  g.strokeStyle='#adfbffbb';g.lineWidth=2;g.strokeRect(1,1,214,70)
  g.strokeStyle='#d3ffff77';g.setLineDash([6,6]);g.lineDashOffset=-t*16;g.strokeRect(4,4,208,64)
 }
 g.restore()
}
function background(){
 g.imageSmoothingEnabled=false
 g.drawImage(a.far,0,1210,941,1180,0,0,1280,715);g.drawImage(a.ground,0,0,941,174,0,576,1280,236)
 for(let x of [238,T])g.drawImage(a.base,x-216,Y,432,28)
 for(let i=0;i<5;i++)block(238,Y-72*(i+1),i,0,0)
 for(let i=0;i<6;i++)block(T,Y-72*(i+1),i,0,0)
 scene.getContext('2d').drawImage(c,0,0)
}
const parts=require('./puppet/rig.json').layers
const S=100/(1078-110)
const R=4, ww=320,hh=256, X=560,ox=X-ww/2,oy=436
const puppet=createCanvas(R*ww,R*hh),b=puppet.getContext('2d')
const detail=createCanvas(R*ww,R*hh),dc=detail.getContext('2d')
const lerp=(a,b,k)=>a+(b-a)*k
const local=(t,a,z)=>sm((t-a)/(z-a))
const step=(t,k)=>{let i=1;while(i<k.length-1&&t>k[i][0])++i;return lerp(k[i-1][1],k[i][1],local(t,k[i-1][0],k[i][0]))}
function layer(i,x,y,theta=0,m=1){
 let p=parts[i]
 b.save();b.translate(x,y);b.rotate(theta);b.scale(S*m,S*m)
 b.drawImage(p.tex,-p.pivot[0],-p.pivot[1]);b.restore()
}
// Hand-keyed 2D breakdown drawings between front and profile.
const cel=createCanvas(150,104),p=cel.getContext('2d')
function glance(face,blink){
 let q=Math.abs(face),sign=face<0?-1:1
 p.setTransform(1,0,0,1,0,0);p.clearRect(0,0,150,104)
 p.setTransform(2,0,0,2,83,84)
 p.lineJoin='round';p.lineCap='round'
 const ink='#170928', mix=(a,d)=>lerp(a,d,q)
 function path(color,stroke,width,...segs){
  p.beginPath()
  segs.forEach((s,i)=>{
   let m=s.map(c=>Array.isArray(c)?mix(...c):c)
   if(!i)p.moveTo(...m)
   else if(s.length==2)p.lineTo(...m)
   else if(s.length==4)p.quadraticCurveTo(...m)
   else p.bezierCurveTo(...m)
  })
  p.closePath();if(stroke){p.strokeStyle=stroke;p.lineWidth=width;p.stroke()}
  p.fillStyle=color;p.fill()
 }
 const A=(...segs)=>path('#3739c8',ink,2,...segs)
 // Drooping cap. Tip stays tucked behind the face in the front view.
 path('#3435bb',ink,1.8,
   [[-17,-28],-9],
   [[-18,-23],-13,[-16,-17],-16,[-15,-21],-22],
   [[-14,-27],-29,[-14,-34],-15,[-13,-38],[-19,-26]],
   [[-10,-33],[-27,-18],[-12,-32],-37,[0,-16],-36],
   [[8,-5],-36,[14,0],-27,[16,10],-26],
   [17,-13],[14,-4],[0,2],[[-10,-18],0],[[-16,-28],-9])
 path('#222576',null,0, [[-12,-38],-26],[[-10,-33],-18,[-15,-29],-29,[-7,-23],-31],
 [[-10,-24],-26],[[-12,-22],-22],[[-14,-26],-27,[-12,-35],-14,[-12,-38],-26])
 path('#4249de',null,0,[[-16,-23],-24],[[-12,-18],-36,[6,-13],-40,[15,8],-26],[[-2,-10],-16])
 path('#2992ff',null,0,[[-5,-21],-35],[[2,-12],-37,[9,-5],-32,[14,7],-27],[[5,-2],-23],[[6,0],-26],[[2,-9],-30], [[4,-7],-31])
 path('#241e82',null,0,[[-14,-28],-8],[[-14,-13],-18,[-12,-23],-20,[-9,-17],-32],[[-10,-21],-18,[-5,-18],-21,[-4,-11],-24])
 path('#242169',null,0,[[-16,-27],-7],[[-10,-25],-10,[-6,-19],-6,[-4,-14],-6],[0,3],[[-12,-20],0])
 // Opening and piping
 path('#b038f5',ink,1.65,[[-17,-16],-8], [[-18,-16],-14,[-9,1],[-29,-24],[0,7],[-30,-26]],
 [[10,15],[-29,-26],[15,11],-19,[17,17],-8],[18,-2,6,-2,[0,2],4],
 [[-5,-2],-2,[-17,-15],-1,[-17,-16],-8])
 path('#eb8aff',null,0,[[-6,4],[-26,-24]],[[0,11],[-34,-31],13,-21,14,-16],[[1,9],[-28,-24]])
 path('#17051f',null,0,[[-13,-12],-8],[[-13,-12],-13,[-7,6],[-26,-21],[0,9],[-26,-22]],
 [[7,13],[-26,-22],[13,10],-16,[14,15],-8],[14,-4,6,-3,[0,2],3], [[-5,-1],-3,[-13,-12],-3,[-13,-12],-8])
 for(let s of [-1,1]){
  p.save();p.translate(q*5.45+s*5.45,-10+.28*s*q);p.rotate(-s*.76)
  p.scale(1-.18*s*q,1-blink*.92-.13*q)
  p.shadowBlur=3;p.shadowColor='#00ffdc'
  path('#2ee6c7',null,0,[-3.65,0],[-1,-2.6,2,-2,3.55,0],[1.5,2.8,-2,2.1,-3.65,0])
  path('#eaffff',null,0,[-2.6,0],[0,-1.7,2,-1.4,2.7,0],[0,2,-1,1.4,-2.6,0]);p.restore()
 }
 b.save();b.scale(sign,1);b.drawImage(cel,-41.5,-42,75,52);b.restore()
}
function render(f){
 const t=f/60,u=(s,e)=>local(t,s,e),time=t-4.4
 const face=-u(1.16,1.58)+2*u(2.1,2.74)
 const idle=u(5.16,5.75),bob=2.2*sin(3.77*(t-5.83))*idle
 const air=cl((time-.21)/.63)
 const lift=time<0?0:time<.21?37*(time/.21)**2*(1.42-.42*time/.21):37+88*(2*air-air*air)-6*u(5.24,5.7)
 const y=step(t,[[0,714],[.26,706],[1,664],[1.22,665],[1.6,661],[2.04,662],[2.4,665],[2.75,661],[3.11,662],[3.97,640],[4.12,639],[4.4,647]])-lift+bob
 const x=X+6*face+3*u(4.42,5.3)+1.7*idle*sin(2.7*t)
 const dip=u(4.05,4.38)-u(4.38,4.68)
 const headY=y-9+2*dip-2*sin(pi*u(4.49,5.24))
 const headX=x+face*1.4
 const tilt=-face*.145+.12*dip-.07*sin(pi*u(4.4,4.9))+.102*u(4.7,5.42)+idle*.045*sin(3.6*t)
 b.setTransform(1,0,0,1,0,0);b.clearRect(0,0,ww*R,hh*R)
 b.setTransform(R,0,0,R,-ox*R,-oy*R);b.imageSmoothingEnabled=false
 const shadow=(x,y,rx,ry,a)=>{b.fillStyle='rgba(29,12,48,'+a+')';b.beginPath();b.ellipse(x,y,rx,ry,0,0,Math.PI*2);b.fill()}
 const depth=u(.32,.997)*(1-u(4.51,5.15))
 shadow(X,656,34*depth+13,2.8*depth+1.6,.53*depth+.16*u(4.5,5.12))
 const hand=(left)=>{
   const i=left?4:1,lag=left?0:.145,tt=t-lag
   const a=local(tt,3.035,3.48),d=local(tt,3.48,3.79)
   const pull=u(4.56,4.91), follow=u(4.56,4.77)
   const contact=left?X-30:X+27
   const high=left?634:633
   const angle=left?1.25:.78
   const hy=left?641.8:645.5
   const reach=lerp(676,high,a)+(hy-high)*d
   const px=lerp(contact+(left?10:-10)*(1-a),x+(left?-16.3:5.3),pull)
   const py=lerp(reach,y+(left?9.6:5.1)+2.1*sin(4.5*t+(left?.2:2.2)),follow)
   const theta=lerp(lerp(-.31,angle,d),.17*sin(3.8*t+(left?0:1.5)),pull)
   const shoulder=[x+(left?-17:2),y+3]
   const arm=local(tt,3.16,3.46)*(1-pull)
   if(tt<=3.035)return
   if(arm>0){
    b.save();b.globalAlpha=arm
    for(let [col,r] of [['#200f39',10],['#4b197f',7],['#8134be',3]]){
     b.beginPath();b.moveTo(...shoulder);b.quadraticCurveTo(lerp(shoulder[0],px,.72),lerp(Math.min(y,py)-2,(y+py)/2,u(4.4,4.58)),px,py);b.strokeStyle=col;b.lineWidth=r;b.lineCap='round';b.stroke()
    }
    b.restore()
   }
   layer(i,px,py,theta)
 }
 b.save();b.beginPath();b.rect(ox,oy,ww,Y+1-oy);b.clip()
 if(t>3){
   layer(0,x-9,y+19.7,.065*sin(4*t)-.25*sin(pi*u(4.3,5.7)))
   hand(false)
 }
 b.save();b.translate(headX,headY);b.rotate(tilt)
 const q=Math.abs(face)
 const cross=local(q,.76,.998)
 if(cross<1)glance(face,Math.exp(-(((t-2.414)/.044)**2)))
 if(cross>0){
    b.globalAlpha=cross
    b.scale(Math.sign(face),1);layer(2,0,0)
 }
 b.restore()
 if(t>3.05){
   b.save();b.globalAlpha=u(3.05,3.32)
   layer(3,x,y,.034*sin(4*t)*idle)
   b.restore()
   hand(true)
 }
 b.restore()
}
async function main(){
 for(let n of ['ground','base','far','rooms'])a[n]=await loadImage(require('path').join(__dirname,'../../../art',n+'.webp'))
 for(let p of parts)p.tex=await loadImage(require('path').join(__dirname,'puppet',p.file))
 background();dc.imageSmoothingEnabled=false
 dc.drawImage(scene,ox,oy,ww,hh,0,0,ww*R,hh*R)
 let blank=createCanvas(ww*R,hh*R);blank.getContext('2d').drawImage(detail,0,0)
 const paint=(f,wide)=>{
  render(f)
  if(wide){
   g.drawImage(scene,0,0);g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';g.drawImage(puppet,ox,oy,ww,hh)
   return c.toBuffer('image/jpeg',96)
  }
  dc.drawImage(blank,0,0);dc.drawImage(puppet,0,0);return detail.toBuffer('image/jpeg',96)
 }
 if(!process.argv[2]){
  for(let f of [40,65,82,90,94,95,102,139,145,153,177,195,210,225,240,264,270,274,278,282,298,315,365,412])
   fs.writeFileSync('ep'+f+'.jpg',paint(f,false))
  fs.writeFileSync('samplewide.jpg',paint(370,true))
 }else for(let f=0;f<432;f++)if(!process.stdout.write(paint(f,process.argv[2]=='wide')))await new Promise(r=>process.stdout.once('drain',r))
}
main()
