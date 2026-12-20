(function(){
'use strict';
const atlas=new Image(),walker=new Image();
atlas.src='./pixels/town.png';walker.src='./pixels/walker.png';
const floor=document.createElement('canvas'),water=document.createElement('canvas');
const live=document.getElementById('scene'),ocean=document.getElementById('ocean');
let map,g,night,seed,padX,padY;
const rand=n=>{seed=seed*16807%2147483647;return Math.floor(seed*n/2147483647)};
function r(x,y,w,h,c){g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),w,h)}
function oval(x,y,w,h,c){
  for(let j=-h;j<=h;j++){
    const a=Math.round(w*Math.sqrt(1-j*j/(h*h)));
    r(x-a,y+j,a*2+1,1,c);
  }
}
function art(i,x,y,n){
  g.drawImage(atlas,(i%4)*96,Math.floor(i/4)*96,96,96,Math.round(x-n/2),Math.round(y-n),n,n);
}
function halo(x,y,rad){
  const h=g.createRadialGradient(x,y,1,x,y,rad);
  h.addColorStop(0,'#fff79da8');h.addColorStop(.4,'#ffac4852');h.addColorStop(1,'#ff9a3700');
  g.fillStyle=h;g.fillRect(x-rad,y-rad,rad*2,rad*2);
}
function sea(ship){
  const {W,H,coast}=map;
  seed=721;
  g=water.getContext('2d');g.imageSmoothingEnabled=false;
  r(0,0,water.width,water.height,night?'#164573':'#36afcf');
  g.save();g.translate(padX,padY);
  for(let i=0;i<water.width*water.height/145;i++){
    const x=rand(water.width)-padX,y=rand(water.height)-padY;
    r(x,y,rand(11)+3,rand(2)+1,i%3?'#145d9428':night?'#72cef834':'#b1ffff5c');
    if(i%5===0)r(x+4,y+2,rand(7)+2,1,'#b8fff388');
  }
  // Eroded grass shelf, sandstone and a narrow foamy tide line.
  for(let y=-10;y<H+24;y+=2)for(let x=-18;x<W+18;x+=2){
    const a=coast(x,y),b=coast(x,y-8);
    const edge=Math.min(a,b);
    if(edge>1.52)continue;
    const c=a<=.98?null:a<=1.03?'#7aaf4e':a<=1.12?'#dca361':b<=1.06?'#a36049':
      edge<1.15?'#ffe597':edge<1.21?'#fffdd9':edge<1.31?'#88eed7':edge<1.43?'#50d6d0':'#4ac5d3';
    if(c)r(x,y,2,2,c);
    if(c&&edge<1.17&&rand(13)===1)r(x,y,2,2,'#bd714e');
    if(edge>=1.33&&rand(11)===0)r(x,y,3,1,'#b6f7ea');
    if(night)r(x,y,2,2,'#14196179');
  }
  // Two small craft remain in the outer water, even on a wide display.
  function boat(x,y,side){
    g.save();g.translate(x,y);g.scale(side,1);
    if(ship&&side===1){
      g.drawImage(ship,-19,-33,38,38);
      if(night)halo(4,-14,9);
      g.restore();return;
    }
    oval(0,1,17,4,night?'#152b58':'#1285ae');
    for(let j=0;j<6;j++)r(-14+j,j-5,29-2*j,1,['#502936','#ffc472','#a65c43','#944031','#55293a','#502936'][j]);
    r(-3,-30,2,25,'#643145');r(-7,-7,16,2,'#85393b');
    for(let j=0;j<20;j++){
      const w=Math.floor(j*.67);
      r(0,-27+j,w+1,1,night?'#84cbd3':'#fffddd');
      if(w>1)r(w,-27+j,1,1,night?'#458496':'#e1c7a0');
      if(j>5)r(-5-Math.floor(j*.35),-27+j,Math.floor(j*.35),1,j>12&&j<16?'#ffe57d':'#fe7753');
    }
    r(-3,-30,9,3,'#f25b43');r(-3,-30,2,2,'#ffc858');
    r(-18,1,9,1,'#cbfff5');r(-20,3,6,1,'#cbfff5');
    if(night)halo(-5,-7,10);
    g.restore();
  }
  if(padX>24){boat(-padX*.48,H*.37,1);boat(W+padX*.5,H*.81,-1)}
  else if(padY>32){boat(W*.19,3-padY*.22,1);boat(W*.79,H+padY*.76,-1)}
  else if(!map.tall){boat(27,44,1);boat(W-24,H-15,-1)}
  else if(ship)boat(21,35,1);
  g.restore();ocean.getContext('2d').drawImage(water,0,0);
}
function turf(){
  const {W,H,coast}=map;
  for(let y=0;y<H;y+=2)for(let x=0;x<W;x+=2){
    const d=coast(x,y);
    if(d>.983)continue;
    const n=Math.sin(y*.11)+Math.cos(x*.1-y*.15)*.65+Math.cos(x*.05+y*.22)+rand(10)/10;
    r(x,y,2,2,d>.93?'#94c654':n<-.6?'#a8d65b':n<1.1?'#b2dd63':'#bde369');
  }
  for(let i=0;i<W*H/72;i++){
    const x=rand(W),y=rand(H);
    if(coast(x,y)>.91)continue;
    const col=['#8dc953','#98cf54','#d4eb79','#ecf695'][rand(4)];
    r(x,y,2+rand(3),1,col);
    if(i%4===0){r(x-1,y-2,1,2,col);r(x+2,y-3,1,3,col)}
    if(i%17===0){
      const c=['#ff924a','#fffddd','#ff7f93'][rand(3)];
      r(x,y+1,1,3,'#579a54');r(x-2,y,5,1,c);r(x-1,y-1,3,3,c);r(x,y,1,1,'#facc42');
    }
  }
}
function trail(points,width,color){
  for(let j=1;j<points.length;j++){
    const [x,y]=points[j-1],[u,v]=points[j],n=Math.max(Math.abs(u-x),Math.abs(v-y));
    for(let i=0;i<=n;i+=2)oval(x+(u-x)*i/n,y+(v-y)*i/n,width,width-2,color);
  }
}
function roads(){
  const {home:[x,y],roads,sites}=map;
  for(const [w,c] of [[13,'#98be58'],[12,'#e4ad60'],[11,'#ffdd86'],[9,'#ffe398']]){
    for(const path of roads)trail(path,w,c);
    for(const s of sites)oval(s.x,s.y+11,w+11,w,c);
  }
  for(const path of roads)for(let k=1;k<path.length;k++){
    const [a,b]=path[k-1],[u,v]=path[k],n=Math.max(Math.abs(a-u),Math.abs(b-v));
    for(let i=0;i<n;i++){
      const px=a+(u-a)*i/n+rand(19)-9,py=b+(v-b)*i/n+rand(14)-7;
      r(px,py,rand(4)+1,1,rand(2)?'#f4c97c':'#ffefaf');
      if(i%11===0){r(px,py+2,5,1,'#e5af68');r(px,py,5,2,'#fff1be')}
    }
  }
  for(const [w,h,c] of [[36,23,'#ba824f'],[35,21,'#fff0b0'],[31,18,'#db9b5d'],[29,16,'#ffe797']])oval(x,y,w,h,c);
  for(let i=0;i<30;i++){
    const a=i*Math.PI/15;
    r(x+33*Math.cos(a),y+20*Math.sin(a),1,2,'#daa572');
  }
  oval(x,y+2,9,6,'#f6bd68');
  for(const [a,b] of [[-10,-3],[-4,-7],[4,-7],[10,-3]])oval(x+a,y+b,2,3,'#f6bd68');
}
function fence(x,y,n){
  for(const a of [y-7,y-3]){r(x,a,n*9,3,'#955342');r(x,a,n*9,1,'#ffdb83')}
  for(let i=0;i<=n;i++){
    const t=x+9*i;r(t-2,y-10,5,12,'#8e5643');r(t-1,y-10,3,10,'#e8a461');r(t-1,y-11,3,3,'#fff0a5');
    r(t,y-6,1,1,'#7d423d');
  }
}
function shrub(x,y){
  oval(x,y,12,3,'#628b485e');
  for(const [u,v,w] of [[-5,-5,6],[4,-6,7],[0,-9,5]]){
    oval(x+u,y+v,w,w-1,'#347a57');oval(x+u,y+v-2,w-1,w-2,'#69b74f');r(x+u-3,y+v-6,5,2,'#b2e459');
    if(rand(2)){r(x+u-1,y+v-2,3,3,rand(2)?'#ff8095':'#fff8bd');r(x+u,y+v-1,1,1,'#ffb042')}
  }
}
function village(){
  const {tall,sites,trees,lights,W,H}=map;
  seed=4743;
  g=floor.getContext('2d');g.imageSmoothingEnabled=false;
  turf();roads();
  for(const [x,y,n] of map.fences)fence(x,y,n);
  for(const [x,y] of map.shrubs)shrub(x,y);
  for(const [i,[x,y]] of trees.entries()){
    oval(x,y-2,20,6,'#427a4c69');art(i%4===1||i===3?6:5,x,y+2,38+rand(13));
  }
  for(const s of sites){
    const n=tall?85:96;
    oval(s.x,s.y-2,n/2|0,9,'#44764a66');
    art(s.i,s.x,s.y+2,n);
  }
  for(const [x,y] of lights){
    oval(x,y,6,2,'#7357354d');art(7,x,y+1,27);
  }
  if(night){
    g.globalCompositeOperation='source-atop';r(0,0,W,H,'#2023698d');g.globalCompositeOperation='source-over';
    for(const s of sites){
      const x=s.x,y=s.y;
      halo(x,y-7,27);
      for(const p of [-4,-2,1,3])r(x+p,y-13,1,10,'#ffcd69');
      r(x-6,y-13,13,1,'#fff1a2');
      if(s.i===0||s.i===3)for(const d of [-1,1]){
        const a=x+d*(tall?24:27),b=y-(tall?21:24);halo(a,b,19);
        for(const u of [-3,1])for(const t of [-3,1])r(a+u,b+t,3,3,'#fff79f');
      }
    }
    for(const [x,y] of lights){halo(x,y-16,24);r(x-2,y-18,5,5,'#fff6a0')}
    for(const [a,b] of trees)for(let j=0;j<3;j++){
      const x=a+rand(27)-13,y=b-rand(16)-11;
      halo(x,y,8);r(x-1,y,3,3,j===0?'#ff9466':'#ffeb78');
    }
  }
}
function setup(m,dark,px,py,ship){
  map=m;night=dark;padX=px;padY=py;
  live.width=floor.width=m.W;live.height=floor.height=m.H;
  water.width=ocean.width=m.W+2*px;water.height=ocean.height=m.H+2*py;
  sea(ship);village();
}
let tide=0;
function draw(pos,facing,frame,path,now,blink,fairStep){
  if(!now||now-tide>125){
    tide=now;
    const ctx=ocean.getContext('2d');ctx.drawImage(water,0,0);
    g=ctx;
    for(let i=0;i<water.width*water.height/940;i++){
      const a=(i*137+Math.floor(now/460+i*.3))%water.width,b=(i*209)%water.height;
      if(Math.sin(i+now/530)<.23||map.coast(a-padX,b-padY)<1.43)continue;
      const c=night?'#a6e5ff9c':'#e0fffacc';
      r(a-2,b,5,1,c);if(i%5===1)r(a,b-2,1,5,c);
    }
  }
  const [x,y]=pos;
  g=live.getContext('2d');g.imageSmoothingEnabled=false;
  g.clearRect(0,0,map.W,map.H);g.drawImage(floor,0,0);
  if(night)for(let i=0;i<44;i++){
    const px=(i*73)%map.W+4*Math.sin(i+now/1500),py=(i*57)%map.H+3*Math.cos(now/950+i);
    if(map.coast(px,py)>.85||Math.sin(now/640+i)<.22)continue;
    r(px,py,2,2,'#ffffac');r(px-1,py-1,4,4,'#ffdf604f');
  }
  if(fairStep!=null){
    g.save();window.FairArt.draw(g,map,pos,now,fairStep);g.restore();
  }
  if(path.length){
    for(let i=path.length-1;i>=0;i-=5){
      const [a,b]=path[i];oval(a,b,2,2,'#b25d36');r(a-1,b-1,3,2,'#fffce0');
    }
    const [a,b]=path.at(-1);oval(a,b,6,4,'#c36a3d');oval(a,b,4,2,'#fff9c9');
  }
  oval(x,y,13,4,'#553b4066');
  const face=facing==='n'?2:facing==='s'?0:1;
  g.save();g.translate(Math.round(x),Math.round(y));if(facing==='w')g.scale(-1,1);
  g.drawImage(walker,frame*32,face*32,32,32,-17,-32,34,34);g.restore();
  if(blink){
    const off=Math.round(Math.sin(now/250)*2);
    for(let i=0;i<5;i++)r(x-4+i,y-42+off+i,9-i*2,2,'#673144');
    for(let i=0;i<3;i++)r(x-2+i,y-41+off+i,5-i*2,1,'#ffe173');
  }
}
window.TownScene={ready:()=>Promise.all([atlas.decode(),walker.decode()]),setup,draw,
  thumb:(c,i)=>{g=c.getContext('2d');g.imageSmoothingEnabled=false;art(i,48,96,96)}};
})();
