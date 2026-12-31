const {createCanvas,loadImage}=require('@napi-rs/canvas'),fs=require('fs');
const c=createCanvas(1104,672);let g=c.getContext('2d'),a={},cl=x=>Math.max(0,Math.min(1,x)),sm=x=>cl(x)**2*(3-2*cl(x)),pi=Math.PI,mix=(x,y,t)=>x+(y-x)*t;
const rect=(x,y,w,h,col)=>{g.fillStyle=col;g.fillRect(x,y,w,h)},Y=572,T=657;
function part(l,t,r,b,px,py,x,y,s,rot=0,sy=s){
g.save();g.translate(x,y);g.rotate(rot);g.scale(s,sy);g.drawImage(a.parts,l,t,r-l,b-t,l-px,t-py,r-l,b-t);g.restore()}
function seg(box,px,py,x,y,X,Z,len,w,off=0){
part(...box,px,py,x,y,w,Math.atan2(y-Z,x-X)+pi/2+off,Math.hypot(X-x,Z-y)/len)}
const layer=createCanvas(1104,672),bg=g;
function draw(time){
let t=time,d=t-4.95;
let back=t>=5.96,tm=back?t-5.96:t,n=Math.min(back?7:6,tm/.51),i=Math.floor(n),q=n-i,step=sm((q-.06)/.81),phase=cl((q-.06)/.81);
let x=back?378-80*(i+q):Math.min(378,-102+80*n),stomp=Math.max(0,1-Math.abs(q-.9)*8),go=sm((t-3.11)/.76),sw=sm((t-4.63)/.32),reset=sm((t-5.27)/.69),wind=go*(1-reset),low=sw*(1-reset);
g.save();g.imageSmoothingEnabled=false;

g.drawImage(a.far,0,1430,941,950,-10,-15,1124,640);g.drawImage(a.ground,0,0,941,174,-10,496,1124,208);g.drawImage(a.base,494,Y,550,36);
let drop=d<0?0:Math.min(80,880*d*d);if(d>.302)drop-=Math.max(0,6*Math.sin((d-.302)*24))*cl(1-(d-.302)*6);
for(let j=0;j<6;j++){
if(!j&&d>=0)continue;
let y=Math.round(Y-80*(j+1)+drop);
for(let k=0;k<3;k++)g.drawImage(a.rooms,72*[0,5,1,3,2,3,1,4,0,3,5,3,0,2,1,1,5,0][j*3+k],0,72,72,T+k*80,y,80,80)
}
g=layer.getContext('2d');g.clearRect(0,0,1104,672);g.imageSmoothingEnabled=false;
g.save();g.translate(x,Y);
let face=t>=3.23&&t<4.85,turn=sm((t-3.06)/.28)*(1-sm((t-4.68)/.26)),hold=sm((t-3.74)/.42),spin=sm((t-4.63)/.32);
g.scale(back?-1:1,1);
g.fillStyle='#180e35aa';g.beginPath();g.ellipse(0,0,110,9,0,0,7);g.fill();


let pace=Math.sin(Math.PI*n),load=turn*hold,drive=spin*(1-reset);
let hip=-153+stomp*4+load*3+drive*10,lean=(.065+.016*pace)*(1-turn)-.045*load+.18*drive,shift=-9*load+17*drive,
sh=shift+Math.sin(lean)*70,sy=hip-Math.cos(lean)*70;
let lift=sm((t-4.18)/.34)*(1-sm((t-4.67)/.21));let hx=-223+29*turn+454*sw+5*reset,hy=-41-75*turn*hold-48*lift;
let grip=hold*(1-sm((t-5.3)/.51));
let gx=-66+21*turn+117*drive,gy=hip+50-14*load-8*drive-26*lift;
if(back){hx=-223;gx=-66}

let vx=hx-gx,vy=hy-gy;

let cape=.18-.06*Math.sin(n*pi)-.41*low-.52*turn;
part(659,88,1256,560,1173,159,sh-45,sy-6,.46,cape);
function leg(id){
let moving=i%2===id,fx=moving?-40+160*step-80*q:40-80*q,fy=moving?-15*Math.sin(pi*phase):0;
let start=shift+(id?19:-19),ky=fy-77+low*4,kx=fx+8+low*8+(moving?15*Math.sin(pi*phase):0);
seg([66,580,250,835],159,640,start,hip+7,kx,ky,111,.55);
g.save();if(face&&!id){g.translate(fx*2,0);g.scale(-1,1)}part(399,581,633,836,488,824,fx,fy,.49,.004+(moving?.13*Math.sin(pi*phase):0));
g.restore();if(false){g.globalAlpha=.55*stomp;for(let j=0;j<11;j++)rect(fx-39+j*10,-4-j%4*3,8,5,'#dabb88');g.globalAlpha=1}
}
leg(1);leg(0);

function solve(far){
let ax=sh+(far?47+15*turn+12*drive:-51-11*turn)*Math.cos(lean), ay=sy+(far?54:-51)*Math.sin(lean);
let wx=far?mix(sh+77-pace*15,gx+Math.max(40+39*turn,vx*.32),grip):gx,wy=far?mix(sy+129+pace*4,gy+vy*(.32*sw-(.16+.36*turn)*(1-sw)),grip):gy;
let dx=wx-ax,dy=wy-ay,r=Math.hypot(dx,dy),L=68,F=74;
if(r>141){dx*=141/r;dy*=141/r;r=141;wx=ax+dx;wy=ay+dy}
let a=(L*L-F*F+r*r)/(2*r),h=Math.sqrt(Math.max(0,L*L-a*a))*(far?-.42-.58*grip:1);
let ex=ax+(dx*a-dy*h)/r,ey=ay+(dy*a+dx*h)/r;
return {ax,ay,ex,ey,wx,wy}
}
let A=solve(false),B=solve(true);
function upper({ax,ay,ex,ey}){
seg([727,569,974,842],850,690,ax,ay,ex,ey,122,.42)
}
function fore({ex,ey,wx,wy}){
let ang=Math.atan2(ey-wy,ex-wx)+pi/2+Math.atan2(26,133);
part(1075,587,1256,834,1155,650,ex,ey,.478,ang,.548)
}
upper(B);
if(grip<.1)fore(B);
upper(A);
if(face){g.save();g.translate(shift,hip);g.rotate(lean);g.drawImage(a.front,-121,-177,242,296);g.restore()}else part(109,2,551,566,345,366,shift,hip,.495,lean);


let theta=Math.atan2(-vy,-vx),len=Math.hypot(vx,vy);
part(310,973,1270,1090,310,1034,hx-vx*.115,hy-vy*.115,(len*.885+29+(30*turn+52*grip)*(1-sw))/940,theta,.315);
part(34,846,310,1195,194,1024,hx,hy,.353+.043*Math.sin(sw*pi),0,.25);
if(grip>=.1)fore(B);fore(A);

g.restore();g=bg;
let blur=sm((t-4.59)/.10)*(1-sm((t-4.89)/.06));
if(blur>0){
let im=layer.getContext('2d').getImageData(0,0,1104,672),p=im.data;
for(let y=210;y<578;y++){
 let rad=Math.max(1,Math.round(blur*(42+82*Math.sin(Math.PI*(y-210)/370)))),sums=[0,0,0,0],row=new Uint8ClampedArray(4416),off=y*4416;
 for(let j=-rad;j<930;j++){
 for(let [k,w] of [[j+rad,1],[j-rad-1,-1]])if(k>=0){let b=off+4*k,A=p[b+3]*w;sums[3]+=A;for(let h=0;h<3;h++)sums[h]+=p[b+h]*A}
 if(j>=0&&sums[3]>0){for(let h=0;h<3;h++)row[j*4+h]=sums[h]/sums[3];row[j*4+3]=sums[3]/(2*rad+1)}
 }p.set(row,off)
}layer.getContext('2d').putImageData(im,0,0)
}
g.drawImage(layer,Math.round(24*blur*Math.sin(2*pi*spin)),0);
if(d>=0&&d<1.5){
let colors=['#785148','#977163','#bc9070','#dfb98b','#f2d0a0'];
for(let i=0;i<48;i++){
let z=d-(i%6)*.041;if(z<0)continue;
let X=668+(i*83%235)+((i*37%300)-150)*sm(z/.8),H=560-(i*13%61)-z*(25+i*17%95),R=(20+i*7%29)*sm(z/.23)*(1+.36*z);
g.globalAlpha=.91*cl(1-(z-.28)/.85);
for(let k=0;k<3;k++){
g.fillStyle=colors[(i%3)+k];
let r=R*(1-.16*k);
for(let j=-5;j<=5;j++){let w=Math.round(r*Math.sqrt(1-j*j/31)/4)*4;g.fillRect(Math.round((X-w)/4)*4,Math.round((H+j*r*.17-k*R*.22)/4)*4,w*2,Math.ceil(.19*r)+2)}
}
}g.globalAlpha=1
}
g.restore();
return c.toDataURL('image/jpeg',.95).split(',')[1]}

;(async()=>{
for(let n of ['parts','front','far','ground','rooms','base'])a[n]=await loadImage(require('path').join(__dirname, n=='parts'||n=='front'? n+'.png':'../../../art/'+n+'.webp'));
if(!process.argv[2])for(let i of [4.16,4.35,4.56])fs.writeFileSync('lift'+i+'.jpg',Buffer.from(draw(i),'base64'))
else for(let i=0;i<285;i++)if(!process.stdout.write(Buffer.from(draw(i/30),'base64')))await new Promise(r=>process.stdout.once('drain',r))
})();
