// The public room is a shared canvas. Only a newly seated guest moves.
(function(root){
'use strict';
const sheet=new Image();sheet.src='./pixels/tavern.png';
const back=document.createElement('canvas'),live=document.querySelector('#room');
const reduced=matchMedia('(prefers-reduced-motion:reduce)');
const H=138,edge='#331d31',dark='#502634',wood='#894236',board='#b9653e',shine='#f9af5d';
const teams=[['#8a2b42','#d44d4b','#ff9980'],['#14545d','#268683','#7be6c9']];
let g,W,mini,seed,model,raf,stamp=0,enter=[],loaded=false;
function rnd(n){seed=seed*16807%2147483647;return Math.floor(seed*n/2147483647)}
function r(x,y,w,h,c){g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))}
function oval(x,y,w,h,c){
  for(let j=-h;j<=h;j++){
    const span=Math.round(w*Math.sqrt(1-j*j/(h*h)));r(x-span,y+j,2*span+1,1,c);
  }
}
function line(x,y,X,Y,c,t=1){
  const s=Math.max(Math.abs(x-X),Math.abs(y-Y),1);
  for(let n=0;n<=s;n++)r(x+n*(X-x)/s,y+n*(Y-y)/s,t,t,c);
}
function art(ctx,i,x,y,n){
  ctx.imageSmoothingEnabled=false;
  ctx.drawImage(sheet,i%5*48,Math.floor(i/5)*48,48,48,Math.round(x),Math.round(y),n,n);
}
function windowAt(x,y){
  oval(x,y,24,24,edge);r(x-24,y,49,36,edge);
  oval(x,y,21,21,'#b36749');r(x-21,y,43,32,'#b36749');
  oval(x,y,18,18,'#353669');r(x-18,y,37,29,'#353669');
  for(let k=0;k<17;k++)r(x-13+rnd(26),y-10+rnd(21),1,1,'#ffd986');
  oval(x-6,y-4,5,5,'#fff2b4');oval(x-4,y-6,4,4,'#353669');
  for(let i=0;i<3;i++)r(x-18,y+6+i*6,37,6,['#6454a0','#9170aa','#cf7699'][i]);
  for(let i=-18;i<17;i+=5){
    const top=y+10+rnd(11);r(x+i,top,6,26-(top-y),'#422d58');r(x+i+1,top+2,1,2,'#ffba63');
  }
  r(x-18,y+26,37,4,'#302242');r(x-1,y-19,3,50,edge);r(x-19,y+3,39,3,edge);
  r(x-25,y+31,51,4,dark);r(x-25,y+31,51,1,shine);
}
function lantern(x,y){
  r(x,0,1,y,edge);r(x-4,y-3,9,3,edge);
  oval(x,y+5,13,12,'#ffc63e18');oval(x,y+5,10,10,'#ffac4122');
  r(x-6,y,13,12,edge);r(x-5,y+1,11,10,'#ff813c');r(x-3,y+1,7,9,'#ffba47');
  r(x-1,y+2,3,7,'#fff394');r(x-4,y+12,9,2,board);r(x-2,y+14,5,1,edge);
}
function shelf(a,b){
  for(const y of [31,48,65]){
    r(a,y-14,b-a,14,'#3d2030');
    for(let x=a+3;x<b-6;x+=7+rnd(4)){
      const h=4+rnd(5),color=['#41967a','#b0464a','#794a82','#ca7e46','#528591'][rnd(5)];
      r(x,y-h,5,h,color);r(x+1,y-h-4,3,4,color);r(x+1,y-h-4,3,1,'#ffd379');r(x+1,y-h+1,1,3,'#ffe0a9');
      if(rnd(2))r(x,y-4,5,2,'#f2b878');
    }
    r(a-1,y,b-a+2,4,edge);r(a-1,y,b-a+2,2,board);r(a-1,y,b-a+2,1,shine);
  }
}
function center(d){return Math.round(W*(d?.765:.235))}
function pitch(){return Math.floor(W*.134)}
function background(){
  seed=234;g=back.getContext('2d');const mid=W/2;
  r(0,0,W,H,dark);
  for(let y=0;y<78;y+=8)for(let x=-rnd(20);x<W;x+=21){
    const c=['#69313a','#77363a','#71343a','#814038'][rnd(4)];
    r(x,y,20,7,c);r(x+2,y,14,1,'#934638');
  }
  for(const x of [4,W-14,mid-35,mid+26]){
    r(x,0,11,86,edge);r(x+2,0,7,81,wood);r(x+3,0,1,77,board);
  }
  for(let d=0;d<2;d++){
    const x=center(d);
    windowAt(x,39);
    shelf(d?x+28:mid-24,d?W-16:mid+24);
    if(d===0)shelf(16,x-28);
    if(!mini)shelf(d?mid+38:x+29,d?x-28:mid-38);
    for(const side of [-1,1]){
      for(let j=0;j<16;j++)r(x+side*(25+j)-3,13+j*2,7,21-j,side>0?teams[d][0]:teams[d][1]);
      r(x+side*28-3,42,8,2,shine);
    }
  }
  r(0,0,W,12,edge);r(0,2,W,7,wood);r(0,3,W,1,board);
  for(let i=0;i<80;i++)r(rnd(W),4+rnd(5),1+rnd(8),1,'#652b33');
  for(const d of [0,1]){
    const x=center(d);
    for(const side of [-1,1])lantern(x+side*Math.floor(W*.171),20);
    for(let i=0;i<20;i++){
      const x0=x+(rnd(2)?1:-1)*(25+rnd(16));
      r(x0,8+rnd(15),4,4,'#394338');r(x0,8+rnd(12),3,3,'#6a853d');
    }
  }
  r(0,72,W,20,edge);r(0,74,W,14,wood);r(0,73,W,2,shine);
  for(let x=3;x<W;x+=14){r(x,77,11,9,dark);r(x+1,78,9,7,'#743438')}
  for(let y=89;y<H;y+=9){
    r(0,y,W,9,dark);
    for(let x=-rnd(55);x<W;x+=56){
      r(x,y,55,8,wood);r(x,y,55,1,board);
      for(let i=0;i<5;i++)r(x+2+rnd(36),y+2+rnd(6),3+rnd(13),1,'#743537');
    }
  }
  art(g,18,mid-18,43,36);r(mid-24,77,49,3,board);r(mid-24,77,49,1,'#ffdb87');
  for(const q of [-1,1]){r(mid+q*18,85,2,H-85,'#d18852');r(mid+q*15,85,1,H-85,'#d18852')}
  r(mid-14,86,29,H-86,'#8d3745');
  for(let k=0;k<4;k++)for(let i=-4;i<=4;i++)r(mid+i,94+k*12+Math.abs(i),1,1,'#cc7050');
  for(let d=0;d<2;d++){
    const x=center(d),p=pitch(),w=Math.round(p*1.48),[lo,hi,li]=teams[d];
    oval(x,117,w,11,'#401e30');
    for(const side of [-1,1]){
      r(x+side*(w-12)-4,102,9,20,edge);r(x+side*(w-12)-2,102,5,17,board);
    }
    for(let i=-1;i<=1;i++){
      const u=x+i*p,sw=Math.floor(p*.34);
      oval(u,80,sw,12,edge);r(u-sw,80,2*sw+1,19,edge);
      oval(u,80,sw-2,10,board);r(u-sw+2,80,2*sw-3,14,board);
      oval(u,80,sw-4,8,lo);r(u-sw+4,80,2*sw-7,15,lo);
      r(u-1,76,3,9,li);r(u-4,79,9,3,li);
    }
    r(x-w,96,w*2+1,19,edge);r(x-w+2,97,w*2-3,15,lo);
    r(x-w+3,100,w*2-5,3,hi);r(x-w+2,110,w*2-3,1,li);
    for(let j=0;j<9;j++){
      const wid=w-8+j;r(x-wid,89+j,wid*2+1,1,j===0?edge:j===1?shine:j===8?'#ffcd79':board);
    }
    for(let i=0;i<30;i++)r(x-w+9+rnd(w*2-26),91+rnd(5),4+rnd(5),1,'#d98947');
    for(let i=-1;i<=1;i++){const u=x+i*p;oval(u,95,9,2,'#602d32');oval(u,94,8,2,'#ffda8d')}
    for(let j=0;j<6;j++)r(x-w+6+j*(w-6)*2/5,105,2,2,'#ffcf77');
  }
}
function draw(now){
  if(!loaded||!model)return;
  g=live.getContext('2d');g.imageSmoothingEnabled=false;g.drawImage(back,0,0);
  const progress=reduced.matches?1:Math.min(1,Math.max(0,(now-stamp)/195));
  for(const [d,team] of model.teams.entries())for(const [j,id] of team.entries()){
    const size=Math.min(pitch()+1,49),x=center(d)+(j-1)*pitch();
    const t=enter.includes(id)?progress:1;
    g.globalAlpha=.3+.7*t;
    art(g,id,x-size/2,94-size+(1-t)**2*8,size);g.globalAlpha=1;
  }
  if(progress<1&&!document.hidden)raf=requestAnimationFrame(draw);
}
function resize(){
  if(!loaded)return;
  W=live.clientWidth<520?272:live.clientWidth<830?368:480;mini=W<365;
  back.width=live.width=W;back.height=live.height=H;
  background();cancelAnimationFrame(raf);draw(performance.now());
}
root.tavernScene={
  async init(){
    await sheet.decode();loaded=true;resize();
    new ResizeObserver(resize).observe(live);
    reduced.addEventListener('change',resize);
    document.addEventListener('visibilitychange',resize);
  },
  paint(s,ids=[]){
    model=s;enter=ids;stamp=ids.length?performance.now():0;
    cancelAnimationFrame(raf);draw(performance.now());
  },
  portrait(ctx,i){art(ctx,i,0,0,48)}
};
})(window);
