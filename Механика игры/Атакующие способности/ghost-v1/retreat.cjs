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

const keys=[
 [0,681,334,0,0,0,0],
 [.25,681,334,0,0,0,0],
 [.57,676,328,-45,-38,-.13,-.52],
 [1.1,586,305,-241,0,-.295,.245],
 [1.53,497,323,-137,57,.025,1.02],
 [1.89,473,335,0,0,.276,.33],
 [2.24,473,335,0,0,.344,0],
 [2.64,473,335,0,0,.344,0]
]
function key(t,col,vel){
 let n=0
 while(n<keys.length-2&&keys[n+1][0]<t)n++
 let a=keys[n],d=keys[n+1],dt=d[0]-a[0],u=cl((t-a[0])/dt)
 return lerp(a[col],d[col],sm(u))+dt*u*(1-u)*(a[vel]*(1-u)-d[vel]*u)
}

function pose(t){
 const q=t+431/60+167/30, fade=1-local(t,.28,1.78)
 const x=key(t,1,3)+1.7*fade*sin(2.7*q)
 const y=key(t,2,4)+2.2*fade*sin(3.77*(q-5.83))
 const r=key(t,5,6)
 const prep=local(t,1.43,2.22)
 const v=(key(t+.02,1,3)-key(t-.02,1,3))/.04
 const lag=(key(t-.14,1,3)-key(t,1,3))/34
 const tail=.065*sin(4*q)*(1-.75*prep)-.37*lag+.29*prep+.095*Math.sin(10*(t-1.65))*local(t,1.41,1.74)*(1-local(t,1.89,2.42))
 const look=-.043+.045*sin(3.6*q)*(1-prep)-.77*r-.046*prep
 return {x,y,r,tail,look,q,prep,v}
}
function render(t){
 const {x,y,r,tail,look,q,prep,v}=pose(t)
 b.setTransform(1,0,0,1,0,0);b.clearRect(0,0,ww*R,hh*R)
 b.setTransform(R,0,0,R,-ox*R,-oy*R);b.imageSmoothingEnabled=false
 b.save()
 b.translate(x,y);b.rotate(r-2*pi)
 const cuff=(front)=>{
  const reach=-v/240
  const theta=.17*sin(3.8*q+(front?0:1.5))*(1-prep)+.17*reach-(front?.58:.72)*prep
  layer(front?4:1,(front?-16.3:5.3)+2.65*reach+prep*(front?5:1.5),(front?9.6:5.1)+2.1*sin(4.5*q+(front?.2:2.2))*(1-prep)-prep*(front?1:2.75),theta)
 }
 layer(0,-9,19.7,tail);cuff(false)
 layer(2,1.4+.75*prep,-9+.45*prep,look)
 layer(3,0,0,.034*sin(4*q)*(1-prep))
 cuff(true)
 b.restore()
}
function compose(f,wide){
 const t=f/30;render(t)
 if(wide){
  g.imageSmoothingEnabled=true;g.imageSmoothingQuality="high";g.drawImage(scene,0,0);g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high'
  g.drawImage(puppet,ox,oy,ww,hh)
  return c.toBuffer('image/jpeg',96)
 }

 const pull=local(t,.29,1.84)
 const w=320+112*pull,h=.8*w
 const cx=662-60*pull,cy=335-9*sin(pi*pull)
 const l=cx-w/2,top=cy-h/2
 dc.imageSmoothingEnabled=true;dc.imageSmoothingQuality='high'
 dc.drawImage(scene,l,top,w,h,0,0,900,720)
 dc.drawImage(puppet,(l-ox)*R,(top-oy)*R,w*R,h*R,0,0,900,720)
 return detail.toBuffer('image/jpeg',97)
}
async function main(){
 for(let n of ['ground','base','far','rooms'])a[n]=await loadImage(require('path').join(__dirname,'../../../art',n+'.webp'))
 for(let p of parts)p.tex=await loadImage(require('path').join(__dirname,'puppet',p.file))
 background()

 if(!process.argv[2]){
  for(let f of [0,14,22,28,36,42,48,55,61,74])fs.writeFileSync('retreat-'+f+'.jpg',compose(f,false))
  for(let f of [0,34,74])fs.writeFileSync('rw-'+f+'.jpg',compose(f,true))
 }else for(let f=0;f<78;f++)if(!process.stdout.write(compose(f,process.argv[2]=='wide')))await new Promise(r=>process.stdout.once('drain',r))
}
main()
