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
const W=704,H=512, frame=createCanvas(W,H),d=frame.getContext('2d'),sleep=createCanvas(680,724),e=sleep.getContext('2d')
const ease=(t,x,y)=>sm((t-x)/(y-x))
const tau=2*pi
function lid(h,side,open){
 h.save()
 if(side){h.translate(680,0);h.scale(-1,1)}
 // Shaded lid retracts behind the brow.
 h.beginPath();h.moveTo(146,444);h.quadraticCurveTo(149,405,179,395)
 h.bezierCurveTo(216,398,281,447,306,464);h.lineTo(329,466)
 h.quadraticCurveTo(293,514,226,508);h.bezierCurveTo(164,504,145,479,146,444);h.clip()
 const edge=(x)=>455+(x-210)*.31
 function mask(bottom){
   h.beginPath()
   let pos=u=>edge(u)+(bottom?1:-1)*(3+open*105)
   h.moveTo(125,bottom?550:373);h.lineTo(125,pos(125));h.quadraticCurveTo(214,pos(214)+23,340,pos(340)-12);h.lineTo(340,bottom?550:373);h.closePath()
   h.fillStyle=bottom?'#230934':'#1a072c';h.fill()
   h.strokeStyle='#0c051e';h.lineWidth=9;h.stroke()
 }
 if(open<=.01){
  h.fillStyle='#100621';h.fillRect(120,380,220,170)
 }
 mask(false);mask(true)
 if(open<.22){
  h.globalAlpha=1-open/.22;h.strokeStyle='#551f68';h.lineWidth=6
  h.beginPath();h.moveTo(168,431);h.quadraticCurveTo(215,477,303,480);h.stroke()
 }
 h.restore()
}
function eyes(t){
 e.clearRect(0,0,680,724)
 e.drawImage(a.locks,746,0,680,724,0,0,680,724)
 const blink=1-(ease(t,3.36,3.46)-ease(t,3.48,3.6))
 for(let side=0;side<2;side++){
  let start=side?2.39:1.96
  let open=(.23*ease(t,start,start+.31)+.77*ease(t,2.70,2.99))*blink
  if(open<.99)lid(e,side,open)
 }
}
function link(x,y,angle,thin,tip=false){
 d.save();d.translate(x,y);d.rotate(angle)
 let rw=thin?4.7:10,rh=tip?21:14.8
 const border=(col,s,dx,dy)=>{
  d.lineWidth=s;d.strokeStyle=col
  d.beginPath();d.roundRect(-rw+dx,-rh+dy,2*rw,2*rh,thin?4.7:9);d.stroke()
 }
 if(!thin){
  border('#100c27',9,0,0);border('#343456',5.8,0,0)
  border('#8995b7',3,-.65,-.75)
  d.strokeStyle='#e4f6ff';d.lineWidth=2;d.beginPath();d.moveTo(-10,1);d.lineTo(-10,-6);d.lineTo(-7,-10);d.stroke()
 }else{
  const capsule=(x,y,w,h,col)=>{d.fillStyle=col;d.beginPath();d.roundRect(x,y,w,h,Math.min(5,w/2));d.fill()}
  capsule(-6,-rh,12,rh*2,'#140c28');capsule(-4,-rh+2,8,rh*2-4,'#485581')
  capsule(-3,-rh+3,4,rh*2-9,'#9bacd6');capsule(-3,-rh+4,2,8,'#f5fdff')
  if(tip) capsule(-3,rh-7,6,4,'#293761')
 }
 d.restore()
}
const {Path2D}=require('@napi-rs/canvas')
const arrow=new Path2D('M19 12a7 7 0 1 1-2.3-5.2M17.5 2.5v5h-5')
const events=[3.44,5.32,7.2]
const shapes=[ [[-1,0,1],[0,0,2],[1,0,3]], [[-1,0,0],[0,0,2],[1,0,3],[0,1,1]], [[-1,0,0],[1,0,2],[-1,1,0],[0,1,3],[1,1,1]] ]
const mix=(a,b,q)=>a+(b-a)*q
function segment(x,y,u,v,w,c){
 d.strokeStyle=c;d.lineWidth=w;d.beginPath();d.moveTo(x,y);d.lineTo(u,v);d.stroke()
}
function rope(x,y,u,v,w){
 segment(x,y,u,v,w+2,'#1a0929');segment(x,y,u,v,w,'#774934')
 segment(x-.6,y,u-.6,v,w*.38,'#ebc584')
}
function paintShape(i,X,bottom,k){
 let w=k*72
 for(let [j,h,r] of shapes[i])d.drawImage(a.rooms,74*r,0,72,72,Math.round(X+(j-.5)*w),Math.round(bottom-(h+1)*w),Math.ceil(w),Math.ceil(w))
 for(let [j,h,r] of shapes[i])if(!shapes[i].some(c=>c[0]==j&&c[1]>h))
    d.drawImage(a.rooms,7*74,0,72,15,Math.round(X+(j-.5)*w),Math.round(bottom-(h+1)*w),Math.ceil(w),Math.round(15*k))
}
function game(t){
 const zoom=ease(t,.13,1.32),k=mix(1,25/36,zoom)
 const centre=352+(904-566)*k
 const levels=[1,2,1]
 const rise=events.reduce((s,n,i)=>s+levels[i]*ease(t,n+.04,n+.51),0)
 const top=208+48*zoom+Math.round(rise*50)
 if(zoom===0)d.drawImage(scene,-214,-16)
 else {
  d.save();d.imageSmoothingEnabled=false
  d.drawImage(a.far,0,1210-Math.round(125*zoom),941,1180, -214, -16,1280,715)
  const ty=top+432*k
  for(let X of [352+(238-566)*k,centre]){
   for(let j=0;j<(X===centre?6:5);j++)
    for(let n=0;n<3;n++)d.drawImage(a.rooms,types[3*j+n]*72,0,72,72,Math.round(X+(n-1.5)*72*k),Math.round(ty-72*k*(j+1)),Math.ceil(k*72),Math.ceil(k*72))
  }
  d.restore()
 }
 if(t<1.76)return
 let deck=top
 for(let i=0;i<3;i++){
  const dt=t-events[i]
  if(dt<-1.68)break
  const hoist=ease(dt,-1.68,-1.25)
  const v=cl((dt+.415)/.415)
  const shift= (i===1?1:-1)*36*(1-ease(dt,-1.11,-.42))
  const x=centre+shift
  const start=i===0?121:i===1?159:151
  const dest=deck+(i===2?50:0)
  let bottom=dt>=0?dest:mix(-6,start,hoist)+v*v*(dest-start)
  const hookY=start-(i===0?50:100)-32-(1-hoist)*(start+6)-ease(dt,-.405,-.09)*96
  if(dt<-.07){
   rope(x,-4,x,hookY-9,4)
   if(dt<-.415){
    for(let s of [-1,1])rope(x,hookY+9,x+s*(i===1?18:51),bottom-(i===0?50:100)+2,2.8)
   }
   d.drawImage(a.hook,Math.round(x-11),Math.round(hookY-15),22,30)
  }
  paintShape(i,x,bottom,k)
  deck-=levels[i]*50
 }
}
function rect(x,y,w,h,r,col){
 d.beginPath();d.roundRect(x,y,w,h,r);d.fillStyle=col;d.fill()
}
function pin(x,y){
 d.save();d.translate(x,y)
 for(let [r,c] of [[7,'#230a23'],[5.5,'#a8510b'],[4,'#ffc538']]){
 d.fillStyle=c;d.beginPath();d.arc(0,0,r,0,tau);d.fill()
 }
 rect(-2.5,-3,3.5,3.5,1,'#fff9ae');d.restore()
}
function digit(n){
 const l=[['01110','11011','11011','11011','11011','11011','01110'],['00110','01110','00110','00110','00110','00110','01111'],['11111','00001','00001','11111','10000','10000','11111'],['11111','00001','00001','01111','00001','00001','11111']][n]
 for(let off of [2,0]){
  d.fillStyle=off?'#641325':n?'#fff4b3':'#d9cbea'
  l.forEach((row,i)=>[...row].forEach((c,j)=>{if(c=='1')d.fillRect(j*4-10,4*i-14+off,4.15,4.1)}))
 }
}
function badge(t,x,y){
 if(t<1.52)return
 let last=1.52,n=3
 for(let k of events)if(t>=k){last=k;n--}
 const u=t-last,sz=(1+.19*Math.sin(cl(u/.3)*pi))*ease(t,1.52,1.71)
 d.save();d.translate(x,y);d.scale(sz,sz)
 for(let [r,col] of [[26,'#1b092c'],[23,'#f4aa2f'],[20,n?'#6b188e':'#342540']]){
   d.beginPath();d.arc(0,0,r,0,tau);d.fillStyle=col;d.fill()
 }
 digit(n);d.restore()
}
function button(x,y,q,press=0){
 d.save();d.translate(x,y);d.scale(1-.065*press,1-.065*press)
 rect(-50,-47,100,101,16,'#1c0b30')
 rect(-47,-43,94,94,14,'#943b0e')
 rect(-47,-45,94,94,14,'#e8a33a')
 rect(-45,-44,90,86,13,'#ffda72')
 rect(-42,-40,84,84,10,press>.1?'#792fb6':'#3a1658')
 d.save();d.scale(2.55,2.55);d.translate(-12,-11.4)
 d.lineWidth=3;d.lineCap='square';d.strokeStyle=q?'#d2bddb':'#ffe9a8';d.stroke(arrow);d.restore()
 d.restore()
}
function lash(t,s,x,y,bx,by){
 const w=ease(t,1.0,1.53)
 if(w===0)return
 let l=190
 const pos=u=>[mix(x,bx,u)+s*(59*sin(pi*u)*(1-ease(t,1.32,1.72))+6*sin(pi*u)),mix(y,by,u)+9*sin(pi*u)*(1-w)]
 let samples=[pos(0)],dist=[0]
 for(let i=1;i<=72;i++){
   const p=pos(i/72),h=samples[i-1];samples.push(p);dist.push(dist[i-1]+Math.hypot(h[0]-p[0],h[1]-p[1]))
 }
 l=dist[72];let step=l/16
 for(let i=0;i<=16;i++){
  const at=l*w-step*i
  if(at<0)break
  let k=1;while(k<72&&dist[k]<at)k++
  let p=samples[k-1],a=samples[k],z=(at-dist[k-1])/(dist[k]-dist[k-1])
  d.save();d.translate(mix(p[0],a[0],z),mix(p[1],a[1],z))
  d.scale(.54,step/20.8)
  link(0,0,-Math.atan2(a[0]-p[0],a[1]-p[1]),i%2===1);d.restore()
 }
 let tip=pos(w);pin(tip[0],tip[1])
}
function action(t){
 game(t)
 const v=t+4.36-1.025,after=Math.max(0,t-1.52)
 const sq=(t,c,w)=>Math.exp(-(((t-c)/w)**2))
 const punch=35*ease(t,.38,.93)-54*ease(t,.93,1.18)+19*ease(t,1.18,1.52)
 const y=172-punch-14*ease(t,1.52,1.83)+6*Math.exp(-4*after)*sin(16*after)
 const angle=.219*Math.exp(-1.22*v)*cos(5.44*v)+.093*sin(t*4.77)*ease(t,0,.55)*(1-ease(t,.54,1.53))+.019*sin(after*4)*Math.exp(-after*.56)
 const x=352-(y+72)*Math.tan(angle)
 const roll=angle+.11*Math.exp(-1.9*v)*sin(9*v)+.04*sin(5*after)*Math.exp(-after*1.4)
 const ax=x+13*sin(roll),ay=y-13*cos(roll)
 const jerk=sq(t,2.56,.088)+sq(t,4.45,.088)+sq(t,6.32,.088)
 const bx=352+jerk*7*sin(t*46),by=591-170*ease(t,.18,.77)+8*jerk+7*Math.exp(-6*after)*sin(19*after)
 button(bx,by,t>=1.5)
 for(let k=18;k>=1;k--){
  const l=20.8*k
  link(ax+l*sin(angle),ay-l*cos(angle),angle,k%2===0)
 }
 eyes(t+4.36)
 const narrow=Math.max(.74*sq(t,.90,.165),.91*sq(t,3.76,.065),.92*sq(t,5.65,.065))
 if(narrow>.005)for(let i=0;i<2;i++)lid(e,i,1-narrow)
 d.save();d.translate(x,y);d.rotate(roll)
 d.imageSmoothingEnabled=true;d.imageSmoothingQuality='high'
 d.drawImage(sleep,-76.5,-15.3,153,162.9);d.restore()
 link(ax,ay,angle,true,true)
 for(let s of [-1,1]){
  let px=x+s*42*cos(roll)-127*sin(roll),py=y+127*cos(roll)+s*42*sin(roll)
  lash(t,s,px,py,bx-s*40,by+38)
 }
 badge(t,bx+49,by-41)
 return frame.toBuffer('image/png')
}
function entry(t){
 d.drawImage(scene,-214,-16)
 const hit=1.025, u=cl((t-.13)/(hit-.13)),v=Math.max(0,t-hit)
 const drop=-169+341*u*u
 const y=drop+36*Math.exp(-5.7*v)*sin(19.7*v)-9*ease(t,2.67,2.98)+9*ease(t,2.98,3.27)
 const angle=.219*u*Math.exp(-1.22*v)*cos(5.44*v)
 const x=352-(y+72)*Math.tan(angle)
 const swing=.11*u*Math.exp(-1.9*v)*sin(9*v)-.099*ease(t,2.14,2.55)+.219*ease(t,2.72,3.11)-.16*ease(t,3.11,3.39)+.04*ease(t,3.39,3.78)
 const roll=angle+swing
 let ax=x+13*sin(roll),ay=y-13*cos(roll)
 const spacing=20.8
 for(let k=18;k>=1;k--){
   let l=k*spacing
   link(ax+l*sin(angle),ay-l*cos(angle),angle,k%2===0)
 }
 eyes(t)
 d.save();d.translate(x,y);d.rotate(roll)
 d.imageSmoothingEnabled=true;d.imageSmoothingQuality='high'
 d.drawImage(sleep,-76.5,-15.3,153,162.9)
 d.restore()
 link(ax,ay,angle,true,true)
 return frame.toBuffer('image/png')
}
function uncoil(t,s,x,y,anchorX,anchorY) {
 const u=t-(s===1?.165:.27)
 if(u<=0){lash(8.2,s,x,y,anchorX,anchorY);return}
 if(u>.94)return
 // Release the tips, bow them outward, then take the links back into the pins.
 const uncross=ease(u,0,.42),reel=ease(u,.29,.94)
 const tipX=mix(anchorX,x+s*52,uncross)+s*12*sin(pi*reel)
 const tipY=anchorY-25*uncross+4.5*sin(uncross*pi)
 const bow=6+sin(pi*uncross)*26+uncross*(13+18*sin(pi*reel))
 const xy=z=>[mix(x,tipX,z)+s*bow*sin(pi*z),mix(y,tipY,z)+18*uncross*sin(pi*z)]
 let pts=[xy(0)],len=[0]
 for(let j=1;j<=80;j++){
  const [a,b]=xy(j/80),[c,h]=pts[j-1]
  pts.push([a,b]);len.push(len[j-1]+Math.hypot(a-c,b-h))
 }
 const l=len[80],lead=l*(1-reel),step=11.82
 let cap
 for(let j=0;j<17;j++){
  let at=lead-step*j
  if(at<0)break
  let i=1;while(i<80 && len[i]<at)i++
  const a=pts[i-1],b=pts[i],q=cl((at-len[i-1])/(len[i]-len[i-1]))
  const tx=mix(a[0],b[0],q),ty=mix(a[1],b[1],q)
  if(!j)cap=[tx,ty]
  d.save();d.translate(tx,ty);d.rotate(-Math.atan2(b[0]-a[0],b[1]-a[1]))
  let scale=.55*ease(at,0,10)
  if(scale>.001){d.scale(scale,scale);link(0,0,0,j%2===1)}
  d.restore()
 }
 if(cap)pin(...cap)
}
// A fourth load stays suspended as the restored button turns it one quarter turn.
function nextPiece(t){
 if(t<1.26)return
 const land=ease(t,1.26,2.12),turn=ease(t,2.41,2.83)
 const x=539+46*ease(t,1.59,2.38),y=-42+180*land
 const angle=turn*pi/2
 const reach=25*(sin(angle)+cos(angle))+50*sin(angle)
 const hookY=y-reach-29
 rope(x,-12,x,hookY-8,4)
 for(const side of [-1,1]){
  let ax=side*48*cos(angle)-side*17*sin(angle)
  let ay=side*48*sin(angle)-25*cos(angle)
  const blend=ease(turn,.18,.82)
  rope(x,hookY+8,x+mix(ax,side*17,blend),y+mix(ay,-74,blend),2.8)
 }
 d.drawImage(a.hook,Math.round(x-11),Math.round(hookY-15),22,30)
 d.save();d.translate(x,y);d.rotate(angle);d.imageSmoothingEnabled=false
 for(let i=0;i<3;i++){
  d.save();d.translate((i-1)*50,0);if(turn>=.5)d.rotate(-pi/2)
  d.drawImage(a.rooms,[1,2,3][i]*74,0,72,72,-25,-25,50,50)
  if(turn<.5||i===0)d.drawImage(a.rooms,518,0,72,15,-25,-25,50,10)
  d.restore()
 }
 d.restore()
}
function depart(t){
 if(!t)return action(8.2)
 const old=8.2+t
 game(old)
 nextPiece(t)
 const pull=cl((t-1.79)/.81)
 const y=158+12*ease(t,.02,.34)-29*ease(t,.34,.88)+21*ease(t,.88,1.3)+12*ease(t,1.45,1.79)-376*pull*pull
 const angle=.219*Math.exp(-1.22*(old+3.335))*cos(5.44*(old+3.335))+.019*sin((old-1.52)*4)*Math.exp(-(old-1.52)*.56)
        +.073*sin(t*7.95)*ease(t,0,.42)*Math.exp(-1.4*t)+.045*ease(t,1.47,1.98)
 const x=352-(Math.max(y,0)+72)*Math.tan(angle)
 const roll=angle+.136*sin(10*t)*ease(t,.15,.54)*Math.exp(-1.8*Math.max(0,t-.75))-.082*ease(t,1.42,1.81)+.16*ease(t,1.81,2.4)
 const ax=x+13*sin(roll),ay=y-13*cos(roll)
 const press=ease(t,2.29,2.41)-ease(t,2.41,2.56)
 const bounce=Math.max(0,t-.54)
 const by=421+6*Math.exp(-6*bounce)*sin(19*bounce)+press*4
 button(352,by,t<.56,press)
 if(t<.56){
  const scale=(1+.12*sin(pi*ease(t,.12,.35)))*(1-ease(t,.27,.56))
  d.save();d.translate(401,by-41);d.scale(scale,scale);badge(old,0,0);d.restore()
 }
 if(y>-150){
  for(let k=18;k>=1;k--){
   let l=20.8*k
   link(ax+l*sin(angle),ay-l*cos(angle),angle,k%2===0)
  }
  eyes(4.36+old)
  for(let i=0;i<2;i++){
   let a=1-ease(t,1.05+i*.06,1.54+i*.06)
   if(a<1)lid(e,i,a)
  }
  d.save();d.translate(x,y);d.rotate(roll);d.imageSmoothingEnabled=true;d.imageSmoothingQuality='high'
  d.drawImage(sleep,-76.5,-15.3,153,162.9);d.restore()
  link(ax,ay,angle,true,true)
  for(let s of [-1,1]){
    const px=x+s*42*cos(roll)-127*sin(roll),py=y+127*cos(roll)+s*42*sin(roll)
    uncoil(t,s,px,py,352-s*40,by+38)
  }
 }
 return frame.toBuffer('image/png')
}
;(async()=>{
 for(let n of ['ground','base','far','rooms','locks','hook'])a[n]=await loadImage(require('path').join(__dirname,n==='locks'?'locks.png':'../../../art/'+n+'.webp'))
 background()
 if(!process.argv[2]){
  for(let f of [0,6,9,12,16,19,22,26,30,38,47,54,60,65,70,84])
   fs.writeFileSync('exit'+f+'.png',depart(f/25))
  fs.writeFileSync('actionend.png',action(8.2))
 }else {
  const anim=({entry,action,depart})[process.argv[2]]
  const n=anim===entry?110:anim===action?206:88
  for(let i=0;i<n;i++)if(!process.stdout.write(anim(i/25)))await new Promise(done=>process.stdout.once('drain',done))
 }
})()
