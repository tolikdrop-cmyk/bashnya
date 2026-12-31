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
 [0,569,528,0,0,0,0],
 [.41,569,528,0,0,.02,0],
 [.83,602,526,172,-38,.43,.02],
 [1.44,686,414,0,-257,-.49,-2],
 [2.17,560,303,-250,0,-2.27,-2.32],
 [2.83,450,395,0,232,-3.93,-2.96],
 [3.34,547,477,294,0,-5.66,-2],
 [3.83,657,394,107,-242,-6.66,-.54],
 [4.36,680,321,6,0,-6.50,.85],
 [4.74,681,332,0,14,-6.22,-.02],
 [5.12,681,334,0,0,-2*pi,0],
 [6,681,334,0,0,-2*pi,0]
]
function key(t,col,vel){
 let n=0
 while(n<keys.length-2&&keys[n+1][0]<t)n++
 let a=keys[n],d=keys[n+1],dt=d[0]-a[0],u=cl((t-a[0])/dt)
 return lerp(a[col],d[col],sm(u))+dt*u*(1-u)*(a[vel]*(1-u)-d[vel]*u)
}
function pose(t){
 const q=t+431/60, active=local(t,.32,1.09)*(1-local(t,4.13,5.1)), drift=1-active
 const x=key(t,1,3)+1.7*drift*sin(2.7*q)
 const y=key(t,2,4)+2.2*drift*sin(3.77*(q-5.83))
 const r=key(t,5,6)
 const spin=(key(t+.028,5,6)-key(t-.028,5,6))/.056
 const tail=(key(t-.122,5,6)-r)*.91+.065*sin(4*q)+active*.08*sin(6*q)
 const look=-.043+.045*sin(3.6*q)+.036*spin-.09*active
 return {x,y,r,tail,look,spin,active,q}
}
function render(t){
 const {x,y,r,tail,look,spin,active,q}=pose(t)
 b.setTransform(1,0,0,1,0,0);b.clearRect(0,0,ww*R,hh*R)
 b.setTransform(R,0,0,R,-ox*R,-oy*R);b.imageSmoothingEnabled=false
 b.fillStyle='rgba(29,12,48,'+(.16*(1-local(t,.55,1.5)))+')'
 b.beginPath();b.ellipse(560,656,13,1.6,0,0,2*pi);b.fill()
 b.save()
 b.translate(x,y);b.rotate(r)
 const cuff=(front)=>{
  const lift=active*(front?1.1:-.6)
  const theta=.17*sin(3.8*q+(front?0:1.5))-.19*active+.06*spin
  layer(front?4:1,front?-16.3:5.3,(front?9.6:5.1)+2.1*sin(4.5*q+(front?.2:2.2))+lift,theta)
 }
 layer(0,-9,19.7,tail);cuff(false)
 layer(2,1.4,-9,look)
 layer(3,0,0,.034*sin(4*q))
 cuff(true)
 b.restore()
}
// The tight view follows only the ascent and final settle, keeping the loop readable.
function compose(f,wide){
 const t=f/30;render(t)
 if(wide){
  g.drawImage(scene,0,0);g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high'
  g.drawImage(puppet,ox,oy,ww,hh)
  return c.toBuffer('image/jpeg',96)
 }
 const pull=local(t,.25,1.76),land=local(t,3.42,4.97)
 const w=320+130*pull-130*land,h=.8*w
 const cx=560+10*pull+92*land,cy=564-164*pull-65*land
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
  for(let f of [0,20,30,40,48,55,62,69,76,83,90,97,105,114,130,152])
    fs.writeFileSync('cr'+f+'.jpg',compose(f,false))
  for(let f of [0,42,65,85,101,152])fs.writeFileSync('cw'+f+'.jpg',compose(f,true))
 }else for(let f=0;f<168;f++)if(!process.stdout.write(compose(f,process.argv[2]=='wide')))await new Promise(r=>process.stdout.once('drain',r))
}
main()
