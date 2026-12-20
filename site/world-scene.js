(function(root){
'use strict';
const E=root.WorldEngine,walker=new Image();
walker.src='./pixels/walker.png';
const tones=[
 ['#9cd75d','#aedd63','#84ca55','#5eb25c','#e4f986','#348f5e','#275450','#34945d','#67bf50','#98e369','#d4ee77'],
 ['#f3ac53','#ffbd5f','#e89d49','#cf804b','#ffe68b','#925859','#673d46','#b23f40','#de6444','#fb8f41','#ffca54'],
 ['#d4f2fc','#e4faff','#c1e5fd','#a7d4ef','#f9ffff','#64adc7','#1d5267','#348493','#91cbe6','#d4effa','#ffffff']
];
const ink='#3b3147',wood='#865141',cream='#ffe4a0';
let g;
function box(x,y,w,h,c){g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),w,h)}
function oval(x,y,w,h,c){
 for(let i=-h;i<=h;i++){
  const s=Math.round(w*Math.sqrt(1-i*i/(h*h+1)));box(x-s,y+i,2*s+1,1,c);
 }
}
function star(x,y,c){
 box(x-1,y-3,3,7,ink);box(x-3,y-1,7,3,ink);
 box(x,y-2,1,5,c);box(x-2,y,5,1,c);box(x,y,1,1,'#fff');
}
function stone(x,y,p){
 oval(x,y,7,2,p[3]);oval(x,y-4,6,4,'#495069');box(x-5,y-5,10,4,'#7b8a9e');
 box(x-4,y-7,7,3,'#b8c1c6');box(x-2,y-7,4,1,'#e5f1d6');
 box(x-5,y-1,4,1,'#627484');
}
function tree(x,y,p,n){
 const snow=p===tones[2],h=20+n%8;
 oval(x,y,11,3,p[3]);box(x-3,y-12,7,12,ink);box(x-2,y-8,4,7,wood);box(x-1,y-5,1,4,'#cf8057');
 if(!snow&&n%3!==1){
  for(const [a,b,w,s] of [[0,4,13,9],[-7,0,8,7],[6,-2,7,6],[0,-6,9,7]]){
   oval(x+a,y-h+b,w,s,p[6]);oval(x+a,y-h+b-1,w-1,s-1,p[7]);
   oval(x+a-1,y-h+b-3,w-2,s-3,p[8]);oval(x+a-2,y-h+b-4,w-4,2,p[9]);
  }
  for(let i=0;i<13;i++){
   const k=E.rand(n,i),a=x-9+k%19,b=y-h-9+(k>>>8)%16;
   box(a,b,2,1,k%3?p[9]:p[10]);if(k%9===0){box(a,b,3,3,'#cc4558');box(a,b,2,2,'#ff9674')}
  }
 }else{
  for(let i=0;i<3;i++){
   const w=12-i*2,base=y-7-i*8;
   for(let j=0;j<w;j++){
    const r=w-j;box(x-r,base-j*2,r*2+1,2,p[6]);
    if(j)box(x-r+1,base-j*2,r*2-1,2,p[7]);
    if(j>=2)box(x-r+1,base-j*2,r*2-2,2,p[8]);
    if(j>=4)box(x-r+1,base-j*2,Math.min(r+2,r*2-1),2,p[9]);
    if(j>2&&j%3===0)box(x-r+2,base-j*2,Math.max(1,r-2),2,p[10]);
   }
   box(x-w+4,base-8,4,2,p[10]);box(x+3,base-9,3,3,p[9]);
   box(x-w+2,base-1,3,2,p[6]);box(x+w-5,base-1,3,2,p[6]);
  }
 }
}
function bloom(x,y,p,n){
 box(x,y-4,1,5,p[5]);box(x-2,y-2,2,1,p[5]);box(x+1,y-1,2,1,p[5]);
 box(x-1,y-5,3,3,n%3?'#fffbe2':'#f46b81');box(x,y-4,1,1,'#ffc34d');
}
function grass(x,y,p,n){
 box(x,y,16,16,p[n%5===1?1:0]);
 for(let i=0;i<7;i++){
  const k=(n>>>i*3),cx=x+k%13,cy=y+(k>>>5)%15;
  box(cx,cy,2+k%2,1,p[k%2?2:1]);
  if(k%5===1){box(cx,cy-2,1,2,p[2]);box(cx+2,cy-1,1,1,p[3]);box(cx,cy,2,1,p[4])}
 }
}
function water(x,y,t){
 box(x,y,16,16,'#319ac6');const n=t.seed;
 for(let i=0;i<7;i++){
  const m=n>>>i*3;
  box(x+m%11,y+(m>>>6)%16,2+m%4,1,m%2?'#2a86bc':'#63cddd');
 }
 for(const d of [-1,1]){
  if(!E.river(t.x,t.y+d)){
   const a=y+(d<0?0:13);box(x,a,16,3,'#a4f3eb');
   box(x,a+(d<0?0:1),16,2,'#6b7772');
  }
  if(E.river(t.x+d,t.y))continue;
  const a=x+(d<0?0:13);
  box(a,y,3,16,'#a4f3eb');box(a+(d<0?0:1),y,2,16,'#6b7772');
  box(a+(d<0?0:2),y,1,16,'#c4da77');
 }
}
function road(x,y,t,p){
 const bridge=t.kind==='bridge';
 if(bridge){
  box(x,y,16,16,'#51364a');
  for(let j=0;j<16;j+=4){
   box(x+j,y+1,3,14,'#c67848');box(x+j,y+2,2,10,'#f4ab5c');box(x+j,y+3,1,10,'#ffd580');
  }
  for(const off of [0,14]){
   box(x,y+off,16,2,ink);box(x,y+off,16,1,'#ae5c3d');
   box(x+5,y+off-4,5,6,ink);box(x+6,y+off-3,3,4,wood);box(x+6,y+off-3,3,2,cream);
  }
  return;
 }
  box(x,y,16,16,t.zone===2?'#aed7ec':'#efb772');
 for(const [a,b] of E.dirs){
  if(['road','bridge'].includes(E.kind(t.x+a,t.y+b)))continue;
  const u=x+(a>0?14:0),v=y+(b>0?14:0);
  box(u,v,a?2:16,b?2:16,t.zone===2?'#90bddc':'#cf9158');
  box(u,v,a?1:16,b?1:16,p[2]);
 }
 for(let i=0;i<7;i++){
  const k=t.seed>>>i*3;
  box(x+1+k%12,y+2+(k>>>5)%12,2+k%2,1,t.zone===2?'#e6f6ff':k%3?'#fcd594':'#d59863');
 }
}
function windowPane(x,y){
 box(x-1,y-1,9,11,ink);box(x,y,7,9,'#fb9752');box(x,y,7,6,'#fff497');box(x+3,y,1,9,wood);
 box(x,y+4,7,1,wood);box(x-2,y+9,11,2,wood);
}
function fence(x,y){
 for(const h of [4,9]){
  box(x,y-h,16,3,'#7c423d');box(x,y-h,16,2,'#f4b868');
 }
 box(x+5,y-12,5,14,ink);box(x+6,y-11,3,12,'#b27449');
 box(x+6,y-11,2,10,'#ffda8b');box(x+6,y-10,3,1,'#fff5ba');
}
function roof(x,y,w,shade){
 for(let j=0;j<12;j++){
  const r=w-2*j;box(x-r-1,y-2*j-2,r*2+3,4,ink);box(x-r,y-2*j-1,r*2+1,2,shade[j%3]);
  box(x-r+1,y-2*j-1,2,1,'#ffdeb1');
  if(j%2===0)for(let b=-r+5;b<r;b+=7)box(x+b,y-2*j,1,1,shade[2]);
 }
}
function house(x,y,i,time,on){
 const tower=i===3;
 oval(x,y-2,25,5,'#4d425344');
 const w=tower?12:21;
 box(x-w,y-29,2*w+1,30,ink);box(x-w+2,y-27,w*2-3,26,'#d28d58');
 box(x-w+2,y-24,w*2-4,19,tower?'#dfeafb':'#ffdb90');
 if(tower){
  box(x-9,y-52,19,28,ink);box(x-7,y-51,15,28,'#fff2df');
  box(x-7,y-34,15,6,'#e46559');
  box(x-13,y-51,27,4,ink);box(x-9,y-62,19,11,ink);
  box(x-7,y-61,15,9,on?'#fff78f':'#57c6e5');box(x-1,y-62,2,11,wood);
  for(let j=0;j<6;j++)box(x-12+j*2,y-63-2*j,25-j*4,2,j%2?'#e55758':'#ff9568');
  if(on){
   for(let k=0;k<19;k++)box(x+10+k*5,y-59-Math.floor(k*.65),5,7+Math.floor(k*1.3),'#ffdd5fa8');
   for(let k=0;k<4;k++)star(x+21+k*23,y-56+(k%2)*5,'#ffea8e');
  }
 }else{
  box(x+12,y-46,7,15,ink);box(x+13,y-45,5,14,wood);box(x+11,y-47,9,3,'#695679');
  roof(x,y-26,25,i===2?['#338478','#52b389','#26635f']:['#ed7855','#ff975d','#b6423b']);
  box(x-20,y-24,2,22,wood);box(x+18,y-24,2,22,wood);
  windowPane(x-16,y-17);windowPane(x+10,y-17);
 }
 box(x-6,y-18,13,18,ink);box(x-4,y-16,9,15,on?'#fff99b':wood);
 box(x-2,y-14,5,5,'#ffbe62');box(x+2,y-7,2,2,cream);box(x-7,y-1,15,2,'#713c34');
 if(i===1){
  for(let j=0;j<4;j++){
   const a=time*.00065+Math.PI*j/2;
   for(let d=0;d<=22;d++){
    const u=x+Math.round(Math.cos(a)*d),v=y-34+Math.round(Math.sin(a)*d);
    box(u-1,v-1,3,3,ink);
    if(d>5)for(let q=0;q<6;q++)box(u-Math.sin(a)*q,v+Math.cos(a)*q,2,2,q===5?wood:d%5===0?'#e2ad64':'#fff7df');
   }
  }
  oval(x,y-34,4,4,ink);oval(x,y-34,2,2,'#ffb153');
 }else if(!tower){
  box(x-2,y-64,2,17,ink);box(x,y-64,12,7,i===2?'#ff7462':'#fed647');box(x+1,y-63,7,1,'#fff5cf');
  if(i===0){box(x+21,y-10,2,10,wood);box(x+18,y-14,9,7,ink);box(x+19,y-13,7,5,'#ed6864');box(x+20,y-12,5,2,'#fff3ae')}
 }
}
function prepare(c){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=128;
 c.floor=canvas;g=canvas.getContext('2d');c.art=[];
 for(const t of c.cells){
  const x=(t.x-c.cx*8)*16,y=(t.y-c.cy*8)*16,p=tones[t.zone];
  if(t.kind==='water'||t.kind==='bridge')water(x,y,t);
  else if(t.kind==='edge')box(x,y,16,16,'#214a55');
  else grass(x,y,p,t.seed);
  if(t.kind==='road'||t.kind==='bridge')road(x,y,t,p);
  if(['tree','stone'].includes(t.kind))c.art.push({...t,x:t.x*16+8,y:t.y*16+12});
  if(t.kind==='fence')c.art.push({kind:'fence',x:t.x*16,y:t.y*16+14});
  if(t.kind==='grass'&&t.seed%4===1){
   bloom(x+5,y+6,p,t.seed);bloom(x+10,y+12,p,t.seed+5);
  }
  if(t.kind==='water'&&t.seed%3===1)c.art.push({...t,x:t.x*16+6,y:t.y*16+9});
 }
 E.buildings.forEach((p,i)=>{
  if(Math.floor(p.x/8)===c.cx&&Math.floor(p.y/8)===c.cy)c.art.push({kind:'building',x:p.x*16+8,y:p.y*16-2,i});
 });
}
function draw(canvas,state){
 const {x,y,facing,frame,time,stream,stage,trail,grid}=state;
 const left=Math.round(x*16+8-canvas.width/2),top=Math.round(y*16+1-canvas.height/2);
 g=canvas.getContext('2d');g.imageSmoothingEnabled=false;
 const right=left+canvas.width,bottom=top+canvas.height,art=[];
 g.save();g.translate(-left,-top);
 let visible=0,total=0;
 for(const c of stream.live.values()){
  total+=c.art.length;
  const bx=c.cx*128,by=c.cy*128;
  if(bx<right&&by<bottom&&bx+128>left&&by+128>top){
   g.drawImage(c.floor,bx,by);visible++;
   if(grid){
    box(bx,by,128,1,'#fff6bd');box(bx,by,1,128,'#fff6bd');
   }
  }
  for(const obj of c.art){
   const w=obj.kind==='building'?30:18,h=obj.kind==='building'?80:48;
   if(obj.x+w>=left&&obj.x-w<right&&obj.y+6>=top&&obj.y-h<bottom)art.push(obj);
  }
 }
 for(const p of trail){
  const x=p.x*16+8,y=p.y*16+9;
  box(x-2,y-2,5,5,'#724533');box(x-1,y-1,3,3,'#ffff8d');
 }
 const target=E.stops[stage];
 if(target){
  const tx=target.x*16+8,ty=target.y*16+6;
  if(tx>left+10&&tx<right-10&&ty>top+12&&ty<bottom-9){
   oval(tx,ty+3,7,3,'#e5993e');
   star(tx,ty+Math.round(Math.sin(time*.005)*2),'#ffea4d');
  }
 }
 const inView=art.length;
 art.push({kind:'hero',x:x*16+8,y:y*16+12});art.sort((a,b)=>a.y-b.y);
 for(const o of art){
  const xx=Math.round(o.x),yy=Math.round(o.y);
  if(o.kind==='tree'||o.kind==='building'){
   const cover=o.kind==='tree'?18:28;
   if(Math.abs(x*16+8-xx)<cover&&yy>y*16+12&&yy-y*16<(o.kind==='tree'?50:78))g.globalAlpha=.34;
  }
  if(o.kind==='tree')tree(xx,yy,tones[o.zone],o.seed);
  if(o.kind==='fence')fence(xx,yy);
  if(o.kind==='stone')stone(xx,yy,tones[o.zone]);
  if(o.kind==='water'){
   box(xx,yy+Math.round(Math.sin(time*.003+o.seed)*2),6,1,'#cffcff');box(xx+3,yy+3,3,1,'#8eeaf0');
  }
  if(o.kind==='building')house(xx,yy,o.i,time,o.i<=stage);
  g.globalAlpha=1;
  if(o.kind==='hero'){
   const face=facing==='n'?2:facing==='s'?0:1;
   oval(xx,yy,10,3,'#4c424d66');g.save();g.translate(xx,yy);
   if(facing==='w')g.scale(-1,1);
   g.drawImage(walker,frame*32,face*32,32,32,-15,-28,30,30);
   g.restore();
  }
 }
 if(target){
  const tx=target.x*16+8,ty=target.y*16+6;
  if(tx<=left+10||tx>=right-10||ty<=top+12||ty>=bottom-9){
   const dir=Math.atan2(ty-top-canvas.height/2,tx-left-canvas.width/2);
   const cx=canvas.width/2,cy=canvas.height/2;
   const len=Math.min((cx-14)/Math.abs(Math.cos(dir)),(cy-14)/Math.abs(Math.sin(dir)));
   const ax=Math.round(left+cx+len*Math.cos(dir)),ay=Math.round(top+cy+len*Math.sin(dir));
   oval(ax,ay,9,9,ink);oval(ax,ay,7,7,'#ffe381');
   for(let i=0;i<5;i++)for(let j=-i;j<=i;j++){
    const u=ax+(4-i)*Math.cos(dir)-j*Math.sin(dir),v=ay+(4-i)*Math.sin(dir)+j*Math.cos(dir);
    box(u-1,v-1,2,2,'#943d30');
   }
  }
 }
 g.restore();
 return {visible,inView,total,left,top};
}
root.WorldScene={ready:()=>walker.decode(),prepare,draw};
})(globalThis);
