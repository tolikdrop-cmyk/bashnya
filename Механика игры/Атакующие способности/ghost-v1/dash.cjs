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
 for(let i=0;i<3;i++)block(T,Y-72*(i+1),i,0,0)
 scene.getContext('2d').drawImage(c,0,0)
}
const parts=require('./puppet/rig.json').layers
const S=100/(1078-110)
const R=4, ww=528,hh=500, X=560,ox=304,oy=170
const puppet=createCanvas(R*ww,R*hh),b=puppet.getContext('2d')
const detail=createCanvas(900,720),dc=detail.getContext('2d')
const lerp=(a,b,k)=>a+(b-a)*k
const local=(t,a,z)=>sm((t-a)/(z-a))
const step=(t,k)=>{let i=1;while(i<k.length-1&&t>k[i][0])++i;return lerp(k[i-1][1],k[i][1],local(t,k[i-1][0],k[i][0]))}
function layer(i,x,y,theta=0,m=1){
 let p=parts[i]
 b.save();b.translate(x,y);b.rotate(theta);b.scale(S*m,S*m)
 b.drawImage(p.tex,-p.pivot[0],-p.pivot[1]);b.restore()
}


const contact=.56, ready=77/30
const path=(t)=>{
 const q=ready+t+431/60+167/30, tau=cl((t-contact)/.4)
 const u=tau<.6?tau*tau/1.2/.7:(tau-.3)/.7
 const lean=local(t,contact-.045,contact+.233)
 const x=473+415*u,y=335-3*u-10*sin(pi*u)
 const r=.344+.236*lean+.115*sin(pi*u-pi*.5)*lean
 const tail=.065*sin(4*q)*.25+.29+.09*sin(pi*tau)+.038*sin(10*tau)*lean
 const look=-.043-.046-.77*r+.035*sin(pi*u)
 return {x,y,r,tail,look,q,lean}
}
function render(t){
 const {x,y,r,tail,look,q,lean}=path(t)
 b.setTransform(1,0,0,1,0,0);b.clearRect(0,0,ww*R,hh*R)
 b.setTransform(R,0,0,R,-ox*R,-oy*R);b.imageSmoothingEnabled=false
 b.save()
 b.beginPath();b.rect(ox,oy,T-108-ox,hh);b.clip()
 b.translate(x,y);b.rotate(r-2*pi)
 const cuff=(front)=>{
  const theta=-(front?.58:.72)-lean*(front?.18:.095)
  layer(front?4:1,(front?-11.3:6.8)+lean*(front?3:1.65),(front?8.6:2.35)-lean*2.9,theta)
 }
 layer(0,-9,19.7,tail);cuff(false)
 layer(2,2.15,-8.55,look)
 layer(3,0,0,0)
 cuff(true)
 b.restore()
}
const walls=createCanvas(1280,768),wall=walls.getContext("2d")
function compose(t){
 g.imageSmoothingEnabled=false;g.drawImage(scene,0,0)
 g.imageSmoothingEnabled=false
 for(let i=3;i<6;i++){
  const dt=t-(contact+.33)-.045*Math.abs(i-4)
  const p=local(dt,0,.19)*(1-local(dt,5.19,5.52))
  block(T,Y-72*(i+1),i,p,t)
 }
 wall.drawImage(c,0,0)

 g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';g.drawImage(walls,0,0)
 if(t<=contact+.4){
  render(t)
  g.save();g.beginPath();g.rect(0,0,T-108,768);g.clip()
  g.drawImage(puppet,ox,oy,ww,hh);g.restore()
 }
 g.imageSmoothingEnabled=false; if(t>2.14){
  let tt=t-2.14,x=T-160+160*sm(tt/.93),y=-84+113*sm(tt/.45)+Math.min(123,543*Math.max(0,tt-.95)**2)
  if(tt>1.426)y-=Math.max(0,5*sin((tt-1.426)*20))*cl(1-(tt-1.426)*5)
  block(x,Math.round(y),6,0,t)
 }
}
async function main(){
 for(let n of ['ground','base','far','rooms'])a[n]=await loadImage(require('path').join(__dirname,'../../../art',n+'.webp'))
 for(let p of parts)p.tex=await loadImage(require('path').join(__dirname,'puppet',p.file))
 background()
 const crop=createCanvas(704,512),cc=crop.getContext('2d')
 const cut=()=>{cc.drawImage(c,-356,-52);return crop.toBuffer('image/png')}
 if(!process.argv[2]){
  for(let f of [0,36,40,42,43,44,45,46,47,48,60,150,205,310,337]){
   compose(f/50)
   fs.writeFileSync('da'+f+'.png',cut())
   if(!f)fs.writeFileSync('join4.jpg',c.toBuffer('image/jpeg',96))
  }
 }else{
  const full=process.argv[2]=='full',fps=full?30:50
  for(let f=0;f<fps*7;f++){
   compose(f/fps)
   const out=full?c.toBuffer('image/jpeg',96):cut()
   if(!process.stdout.write(out))await new Promise(r=>process.stdout.once('drain',r))
  }
 }
}
main()
