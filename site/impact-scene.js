(function(){
'use strict';
const E=window.ImpactEngine,{clamp}=E,W=360,H=132,G=103;
const bg=document.createElement('canvas');bg.width=W;bg.height=H;
let c=bg.getContext('2d');
const ink='#39243e',cream='#fff3ce',orange='#fb9138',red='#dd4754';
function r(x,y,w,h,color){c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))}
function dot(x,y,size,color){r(x-size/2,y-size/2,size,size,color)}
function line(x,y,u,v,size,color){
 const count=Math.ceil(Math.max(Math.abs(x-u),Math.abs(y-v)));
 if(!count){dot(x,y,size,color);return}
 for(let i=0;i<=count;i++)dot(x+(u-x)*i/count,y+(v-y)*i/count,size,color);
}
function oval(x,y,w,h,color){
 for(let k=-Math.floor(h);k<=h;k++){
  const a=Math.round(w*Math.sqrt(1-k*k/h/h));r(x-a,y+k,2*a+1,1,color);
 }
}
function sparkle(x,y,d,color){r(x-d,y,2*d+1,1,color);r(x,y-d,1,2*d+1,color)}
let seed=1934;
function rand(n){seed=seed*16807%2147483647;return seed%n}
function lantern(x,y){
 r(x,0,1,y,ink);r(x-5,y,11,18,ink);r(x-7,y+3,15,12,ink);r(x-4,y+2,9,14,'#df4644');
 r(x-6,y+4,13,10,'#fc6641');r(x-4,y+4,9,10,'#ffb34e');r(x-2,y+4,5,10,'#ffe98c');
 for(const j of [5,9,13])r(x-6,y+j,13,1,'#dd613c');r(x-1,y+18,3,3,orange);r(x,y+21,1,4,red);r(x-1,y+24,3,4,red);
}
function bough(x,y,w){
 oval(x,y,w,w*.7,'#71365a');oval(x,y-3,w-1,w*.65,'#b34c69');oval(x-2,y-5,w-3,w*.53,'#ee677a');
 for(let i=0;i<w*2;i++){
  const a=x+rand(2*w)-w,b=y+rand(w)-Math.floor(w*.75);
  r(a,b,2+rand(4),1+rand(3),b<y-2?['#ff9291','#ffb497','#eb5f76'][rand(3)]:['#da5067','#aa4265','#753661'][rand(3)]);
 }
}
function landscape(){
 const bands=['#8463af','#b26cb1','#d67caa','#ec89a2','#f79a94','#ffac83','#ffbe84','#ffd98f'];
 bands.forEach((v,i)=>r(0,10*i,W,11,v));
 oval(223,46,24,24,'#ffd57b');oval(223,46,21,21,'#fff0ad');oval(223,46,18,18,'#fff9ce');
 for(let i=0;i<25;i++){
  const x=rand(370)-15,y=5+rand(53),w=7+rand(37);
  r(x,y,w,1,'#ffe7ae');r(x+4,y-1,w*.52,1,'#ffc09d');if(i%3===0)r(x+16,y+3,w*.6,1,'#ffe7ae');
 }
 for(const [x,y] of [[149,29],[160,33],[169,24],[254,28]]){
  r(x,y,2,1,ink);r(x+2,y+1,2,1,ink);r(x+4,y,2,1,ink);
 }
 for(let k=0;k<3;k++){
  const top=Array.from({length:27},(_,i)=>Math.round(66+k*7-rand(26-5*k)+((i>13&&i<17)?9:0)));
  for(let x=0;x<W;x+=2){
   const a=Math.floor(x/15),h=top[a]+(top[a+1]-top[a])*(x%15)/15+rand(3);
   r(x,h,2,90-h,['#d57893','#a86190','#6b507f'][k]);
   if(k!==2&&top[a]>top[a+1])r(x,h,2,1+rand(4),'#ffaf8c');
   if(k===2&&rand(3)===0){r(x,h-4,1,6,'#704879');r(x-1,h-2,3,4,'#704879')}
  }
 }
 r(0,77,W,27,'#916994');r(0,77,W,4,'#e68799');
 for(let i=0;i<130;i++){
  const y=77+rand(22),x=rand(W);
  r(x,y,rand(16)+1,1,Math.abs(x-222)<27?'#ffe49b':['#fcac90','#855789','#ba7095'][rand(3)]);
 }
 // Ridgelines, tiled roofs and a lighthouse beside the river.
 for(const [x,h,n] of [[280,70,2],[315,71,3],[79,73,2],[96,74,1]]){
  for(let j=0;j<n;j++){
   const y=h-j*11,w=14-j*3;
   r(x-w,y-10,w*2,14,'#593960');r(x-w+1,y-8,w*2-2,6,'#a34f66');
   for(let p=x-w+2;p<x+w-3;p+=5)r(p,y-8,3,4,'#ffc770');
   for(let t=0;t<6;t++)r(x-w-6+t*3,y-10-t,(w+6-t*3)*2,1,'#4b3359');
   for(const d of [-1,1]){line(x,y-17,x+d*(w+4),y-12,2,'#683f68');line(x+d*(w+4),y-12,x+d*(w+8),y-14,2,'#60385e')}
  }
  r(x-1,h-n*11-11,2,10,'#57325e');r(x+1,h-n*11-10,7,3,'#be4b67');
 }
 for(const d of [-1,1]){
  const x=d===1?0:359;
  for(let i=0;i<18;i++){
   const a=x+d*rand(102),y=84+rand(10);
   oval(a,y,12,6,'#4e355c');oval(a,y-4,11,5,'#713761');r(a-8,y-8,7,2,'#9e4164');
  }
  line(x,61,x+d*11,20,13,'#492741');line(x+d*11,20,x+d*46,7,8,ink);
  line(x+d*6,42,x+d*30,27,6,ink);line(x+d*30,27,x+d*46,25,3,ink);
  for(let j=0;j<13;j++)bough(x+d*rand(59),rand(14)-6,9+rand(8));
  bough(x+d*41,23,10);bough(x+d*23,24,9);bough(x+d*62,1,10);
  lantern(x+d*12,38);lantern(x+d*54,14);
 }
 // The foreground uses a strong dark horizon for readable landings.
 for(let i=0;i<10;i++){
  const x=i*41-6;
  r(x,82,6,18,'#462747');r(x+1,83,3,16,'#ae535a');r(x+1,82,4,3,'#fcb55d');
 }
 r(0,86,W,5,'#4d2a48');r(0,86,W,1,'#ff935f');r(0,87,W,2,'#b75157');
 r(0,98,W,34,'#482841');r(0,99,W,10,'#cf6e51');r(0,101,W,5,'#e78958');
 r(0,99,W,1,'#ffce7c');r(0,107,W,1,'#ffc268');r(0,110,W,2,'#893f49');
 for(let x=0;x<=W;x+=26){line(x,99,x-2,107,1,'#873f49');r(x,100,2,1,'#7c3741')}
 for(let i=0;i<100;i++)r(rand(W),100+rand(7),2+rand(5),1,['#ffb563','#cf6b4c'][rand(2)]);
 for(let x=0;x<=W;x+=39){
  r(x+1,113,37,18,'#83404b');r(x+3,113,33,15,'#683345');r(x+4,116,30,10,'#9c454a');
  r(x+4,116,30,2,'#bd534e');r(x+2,113,35,1,'#ef7753');r(x+6,120,2,2,ink);r(x+30,120,2,2,ink);
 }
 for(const x of [5,21,46,88,139,152,198,238,286,307,339]){r(x,102+rand(4),3,1,'#ffb4bd');r(x+2,101+rand(4),2,1,'#ffe1cf')}
}
landscape();
function cat(x,y,pose){
 const {load,swing,smash,lean,rest}=pose;
 const h=lean+rest,dx= -load*4+swing*5;
 // Sash, tail, boots, armor and paws.
 for(const [w,col] of [[8,ink],[5,orange]]){
  line(x-6,y-8,x-19,y-8,w,col);line(x-19,y-8,x-23,y-15,w,col);line(x-23,y-15,x-21,y-20+rest,w,col);
 }
 dot(x-21,y-19+rest,4,cream);r(x-22,y-12,5,2,'#bf5945');
 r(x-10,y-15,22,14,ink);r(x-12,y-6,11,6,ink);r(x+4,y-6,11,6,ink);
 r(x-10,y-4,7,2,cream);r(x+6,y-4,7,2,cream);
 r(x-8,y-15+h,18,7-h,'#4b638e');r(x-5,y-10,14,2,'#91bfd0');
 r(x-9,y-7,20,2,ink);r(x-1,y-8,4,4,'#efaa50');
 for(const [w,col] of [[7,ink],[4,red]]){
  line(x+dx-5,y-16+h,x-20-load*5,y-23+rest,w,col);
  line(x-20-load*5,y-23+rest,x-30-swing*6,y-21-rest,w,col);
 }
 r(x-10,y-18+h,23,6,ink);r(x-8,y-17+h,20,4,red);r(x-6,y-17+h,15,1,'#ff9672');
 const u=x+dx,v=y-27+h;
 // Each ear is stepped so the silhouette stays legible at one pixel per cell.
 for(const d of [-1,1]){
  for(let i=0;i<10;i++){
   const l=d<0?u-13:u+11-i;
   r(l,v-15+i,3+i,1,ink);
   if(i>=2)r(l+2,v-15+i,i-1,1,orange);
   if(i>=5)r(l+3,v-15+i,i-4,1,'#ff8279');
  }
 }
 r(u-13,v-8,27,17,ink);r(u-15,v-4,31,10,ink);r(u-10,v+6,22,5,ink);
 r(u-11,v-6,23,13,orange);r(u-13,v-3,27,8,orange);
 r(u-10,v+3,22,5,cream);r(u-7,v+8,16,1,cream);r(u-5,v+1,18,5,cream);
 r(u-5,v-6,3,4,'#cc5f36');r(u+1,v-6,3,3,'#cc5f36');
 r(u-10,v+2,4,2,'#ff8470');r(u+10,v+3,3,1,'#ff8470');
 for(const eye of [u-3,u+9]){
  if(smash){line(eye-1,v+1,eye+2,v-1,2,ink)}
  else{r(eye-1,v-2,4,5,ink);r(eye,v-2,2,2,'#fffced')}
 }
 r(u+3,v+2,2,1,'#ae5148');r(u+1,v+3,2,1,ink);r(u+5,v+3,2,1,ink);
}
function hammer(x,y,a){
 const cos=Math.cos(a),sin=Math.sin(a);
 const point=(i,j=0)=>[x+cos*i-sin*j,y+sin*i+cos*j];
 const beam=(i,m,j,w,color)=>line(...point(i,j),...point(m,j),w,color);
 beam(-6,32,0,6,ink);beam(-5,32,0,3,'#cf8551');
 for(let j=-7;j<=7;j++)beam(23,39,j,4,ink);
 for(let j=-6;j<=6;j++)beam(24,38,j,2,'#b75342');
 // Brass collars around the mallet.
 for(const k of [24,36])line(...point(k,-7),...point(k,7),3,'#ffb24a');
 for(const k of [23,35])line(...point(k,-5),...point(k,5),1,'#ffdf7d');
 dot(...point(30),10,ink);dot(...point(30),8,'#b94547');dot(...point(30),4,'#ffc65a');
 dot(x,y,9,ink);dot(x+1,y,6,cream);
}
function slime(x,y,dx,dy,heavy,hit){
 x=Math.round(x);y=Math.round(y);
 const w=15+dx,h=22+dy;
 const col=heavy?'#78abd8':'#42d5a2',shine=heavy?'#bfe8fc':'#aff582';
 for(let t=0;t<h;t++){
  const z=t/h,a=Math.round(w*Math.sqrt(1-Math.pow((z-.69)/.71,2)));
  r(x-a,y-h+t,2*a+1,1,ink);
  if(t>=2&&t<h-2)r(x-a+2,y-h+t,Math.max(0,2*a-3),1,z<.31?shine:z>.77?'#247c87':col);
 }
 r(x-w+4,y-2,2*w-7,2,ink);
 if(heavy){
  r(x-w+1,y-h+1,2*w-2,8,ink);r(x-w+3,y-h+2,2*w-6,5,'#718096');
  r(x-5,y-h,9,9,ink);r(x-3,y-h+2,5,6,'#f8b34c');r(x-2,y-h+2,3,2,cream);
 }else{
  line(x,y-h+2,x+4,y-h-5,3,ink);r(x-7,y-h-4,7,4,ink);r(x-5,y-h-3,4,2,'#c8f675');
  r(x+2,y-h-6,7,4,ink);r(x+3,y-h-5,5,2,'#92e05a');r(x-9,y-h+5,5,2,'#e1ffce');
 }
 const b=y-h*.45;
 for(const e of [x-7,x+3]){
  if(hit){line(e-1,b-2,e+2,b+1,2,ink);line(e-1,b+1,e+2,b-2,2,ink)}
  else{r(e,b-2,3,4,ink);r(e,b-2,1,1,'#fff')}
 }
 r(x-3,b+2,4,1,ink);r(x-10,b+2,3,1,'#ffa095');r(x+7,b+2,3,1,'#ffa095');
}
function draw(el,{clock=0,level=0,step=0,hit=null,time=0,charge=0,held=false,reduce=false}){
 c=el.getContext('2d');c.imageSmoothingEnabled=false;
 const t=reduce?0:clock,m=hit?E.sample(hit,time,reduce):null;
 c.save();r(0,0,W,H,ink);
 if(m)c.translate(m.dx,m.dy);
 c.drawImage(bg,0,0);
 const [a,b]=E.zone(level,step),p=E.origin+(a+b)/2,q=(b-a)/2;
 const win=hit&&hit.miss===0&&m.progress===1;
 const gold=win?'#97ffac':'#ffda58';
 r(p-q-2,G-5,2*q+4,13,ink);r(p-q,G-4,2*q,10,gold);r(p-q+2,G-2,2*q-4,6,'#dc5b3f');
 r(p-3,G-2,6,6,cream);
 for(const d of [-1,1]){
  const x=p+d*q;r(x-2,G-20,4,18,ink);r(x-1,G-19,2,15,gold);r(x-3,G-21,6,5,ink);r(x-2,G-20,4,3,gold);
  r(x-1,G-19,2,2,cream);
 }
 const high=G-48+2*Math.sin(t/300);
 oval(p,high-2,9,9,ink);oval(p,high-2,7,7,gold);oval(p,high-2,5,5,'#d05040');oval(p,high-2,3,3,cream);
 r(p-1,high-3,3,3,ink);
 for(let i=0;i<6;i++)r(p-6+i,high+8+i,13-2*i,1,ink);
 for(let i=0;i<4;i++)r(p-3+i,high+9+i,7-2*i,1,gold);
 if(!reduce){
  for(let i=0;i<14;i++){
   const xx=(41*i+t*.015)%380,yy=(17*i+t*.01)%100;
   r(xx,yy,3,1,'#ffc7b7');r(xx+2,yy-1,2,1,'#ff9a9d');
  }
 }
 const load=held?.18+.82*charge/100:hit&&m.real<0?clamp(hit.p/100+time/80):0;
 const swing=hit?m.real<0?clamp((time-78)/72)**2:(1-clamp(m.after/300))**2:0;
 const smash=!!hit&&m.real>=0&&m.after<92;
 const recoil=hit&&m.real>=0?Math.sin(Math.PI*clamp(m.after/290))*5:0;
 const lean=load*3+swing*3,rest=hit&&time<hit.end?0:Math.round(Math.sin(t/230));
 const x=57+swing*4-recoil,y=G;
 oval(57,G-1,19,3,'#923f44');oval(E.origin+(m?m.x:0),G,Math.round(15-(m?m.y:0)/6),2,'#843643');
 const squash=smash?4:hit&&m.real>0&&m.progress>=1?3*Math.sin(Math.PI*clamp((m.after-hit.flight)/150)):0;
 const dy=hit&&m.real>0?Math.round(-squash*1.5+Math.sin(Math.PI*m.progress)*4):rest;
 slime(E.origin+(m?m.x:0),G-(m?m.y:0),Math.round(squash),dy,level===2,smash);
 cat(x,y,{load,swing,smash,lean,rest});
 const angle=(-1.21-load*1.02)*(1-swing)-.07*swing;
 // Hammer arcs above the head instead of flickering through it.
 const handX=x+13-load*4+swing*4,handY=y-13-load*19-swing*2+rest;
 if(load>.23){
  line(x+10,y-15,handX,handY,7,ink);
  line(x+10,y-15,handX,handY,4,'#7697be');
 }
 hammer(handX,handY,angle);
 if(held&&charge>24&&!reduce){
  for(let j=0;j<4;j++)sparkle(22+j*17,79-((clock*.04+j*17)%31),j%2+1,'#ffe77e');
 }
 if(hit&&m.real>=0&&!reduce&&hit.cfg.fx&&m.after<310){
  const f=m.after/310;
  for(let i=0;i<hit.cfg.fx;i++){
   const a=i*2.4,l=(1-(1-f)**2)*(22+i%6*6)+8;
   const xx=107+Math.cos(a)*l,yy=83+Math.sin(a)*l*.7+12*f*f;
   if(yy>108)continue;
   const col=[cream,'#ffd54e','#ff7d46'][i%3];
   line(xx,yy,xx+Math.cos(a)*7*(1-f),yy+Math.sin(a)*6*(1-f),f<.6?2:1,col);
  }
  if(smash)sparkle(107,85,9*(1-f),cream);
 }
 if(win)for(const d of [-1,1])sparkle(p+20*d,77-4*d,3,gold);
 c.restore();
}
window.ImpactScene={draw};
})();
