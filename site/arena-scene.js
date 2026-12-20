// Painted at one pixel per unit. Both cameras share one immutable stage.
(function(){
'use strict';
const sheet=new Image();
sheet.src='./pixels/arena.png';
const W=240,H=138,step=44,center=i=>32+i*step;
const bg=document.createElement('canvas');
bg.width=W;bg.height=H;
let g=bg.getContext('2d');
function rect(x,y,w,h,c){
  g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),w,h);
}
function oval(x,y,w,h,c){
  for(let j=-h;j<=h;j++){
    const d=Math.round(w*Math.sqrt(1-(j*j)/(h*h)));
    rect(x-d,y+j,2*d+1,1,c);
  }
}
let seed=1317;
function rand(n){seed=seed*16807%2147483647;return Math.floor(n*seed/2147483647)}
const ink='#312043',wood='#77324c';
function landscape(){
  ['#975394','#bd6093','#e97896','#ff9291','#ffae90','#ffbf8b','#ffd78a','#ffe3a1'].forEach((c,i)=>rect(0,i*8,W,H,c));
  oval(120,45,24,24,'#ffcb75');oval(120,45,22,22,'#fff6b4');
  for(const [x,y] of [[13,33],[70,16],[148,30],[173,48],[67,41],[109,53],[232,26]]){
    for(let i=0;i<9;i++)rect(x+rand(33)-22,y-rand(4),7+rand(20),2+rand(3),y<26?'#fa9b98':'#ffd18f');
    rect(x-23,y+2,46,1,'#fff0af');rect(x+8,y+5,12,1,'#ffdc97');
  }
  for(let k=0;k<3;k++){
    let rough=0;
    for(let x=0;x<W;x+=2){
      rough=Math.max(-4,Math.min(4,rough+rand(3)-1));
      const y=58+11*k+9*Math.cos((x-120)/13+k)+5*Math.sin(x/9-k)+rough;
      rect(x,y,2,42,['#e58184','#b56080','#804377'][k]);
    }
  }
  function pagoda(x,y){
    rect(x,y-8,1,40,'#643461');rect(x-1,y-4,3,2,'#643461');
    for(let i=0;i<3;i++){
      const w=i*2+7,top=y+i*7;
      rect(x-w+3,top+3,w*2-5,9,'#703762');
      for(let j=0;j<w;j+=3)rect(x-j,top+j/3,2*j+1,3,'#53315b');
      rect(x-w,top+2+i,w*2+1,2,'#53315b');
      rect(x-w-1,top+1+i,2,2,'#53315b');rect(x+w,top+1+i,2,2,'#53315b');
      for(let j=-3;j<=3;j+=3)rect(x+j,top+5+i,1,2,'#ffaf71');
    }
  }
  pagoda(59,50);pagoda(187,46);
  for(let i=0;i<88;i++){
    const x=rand(W),y=79+rand(5)-Math.floor(Math.abs(120-x)/10);
    oval(x,y,rand(7)+4,rand(5)+4,'#603462');
  }
  rect(0,81,W,22,'#a35481');
  for(let i=0;i<160;i++){
    const x=rand(W);rect(x,81+rand(21),rand(9)+2,1,Math.abs(x-120)<32?'#ffb180':'#cf6a88');
  }
  // Shrine gate and braided bell rope on the far bank.
  for(const x of [81,151]){
    rect(x,34,9,54,ink);rect(x+1,34,6,51,'#a33c48');rect(x+2,34,2,50,'#ec5e48');
    rect(x-2,78,13,9,ink);rect(x-1,78,11,2,'#cb665b');
  }
  rect(73,45,95,5,wood);rect(73,45,95,2,'#ed5c46');
  rect(73,32,95,7,wood);rect(73,33,95,3,'#ff7949');
  rect(72,29,97,5,ink);rect(73,29,95,1,'#ffae61');
  for(let i=0;i<3;i++)for(const x of [69-i*3,168+i*3]){
    rect(x,28-i,4,5,ink);rect(x,27-i,4,1,'#ffbb68');
  }
  rect(114,35,13,14,ink);rect(115,36,11,12,'#ffc152');rect(116,37,9,10,wood);
  rect(119,41,3,4,'#ffdc7f');rect(117,42,7,2,'#ffdc7f');
  for(let j=0;j<62;j++){
    const y=49+Math.sin(j*Math.PI/62)*7;
    rect(89+j,y,1,1,'#7c4050');
    if(j%13===5){rect(89+j,y,2,5,'#fff2c2');rect(90+j,y+4,2,3,'#fff2c2')}
  }
  for(const side of [0,1]){
    g.save();if(side){g.translate(W,0);g.scale(-1,1)}
    for(let i=0;i<47;i++){
      rect(i,45-i*.55,5,Math.floor(11-i*.19),ink);
      if(i<20)rect(7+i,41-i,4,7,ink);
    }
    for(let i=0;i<80;i++){
      const x=rand(64),y=rand(14)+10+Math.sin(x*.14)*4-x*.13;
      const r=rand(7)+2;
      oval(x,y,r+1,r,'#802e61');oval(x,y-2,r,r-1,'#c63b6a');
      rect(x-r+1,y-r,r,2,'#fb6682');rect(x,y-r-1,2,1,'#ffbe95');
    }
    for(const [x,y] of [[15,54],[40,38]]){
      rect(x,20,1,y-20,ink);rect(x-4,y-1,9,17,ink);rect(x-6,y+1,13,13,ink);
      rect(x-5,y+2,11,11,'#ee4146');rect(x-3,y+2,7,10,'#ff8e41');rect(x-1,y+2,3,10,'#ffe485');
      rect(x,y+16,1,5,'#ffc051');rect(x-1,y+19,3,4,'#fa514b');
    }
    g.restore();
  }
  rect(0,93,W,3,ink);rect(0,86,W,4,ink);rect(0,86,W,1,'#ff9368');
  for(let x=0;x<W;x+=24){
    rect(x-2,84,5,22,ink);rect(x-1,82,3,3,'#ffba61');rect(x-1,90,1,12,wood);
  }
  rect(0,103,W,35,ink);
  for(let i=0;i<5;i++){
    const x=center(i)-21;
    rect(x,104,42,24,'#513754');rect(x,105,42,12,'#775272');rect(x,104,42,2,'#d68e8b');
    rect(x,116,42,3,'#b47b86');rect(x,120,42,2,'#80546c');
    for(let j=0;j<8;j++)rect(x+rand(35),107+rand(8),rand(5)+1,1,'#916481');
    rect(x+2,124,38,1,'#352645');rect(x+7,125,2,3,ink);rect(x+35,122,2,3,ink);
  }
  for(let j=0;j<47;j++)rect(rand(W),130+rand(7),rand(8)+1,1,'#533451');
}
landscape();
function sprite(n,x,y,size,flip=false){
  if(!sheet.naturalWidth)return;
  g.save();g.translate(Math.round(x),Math.round(y));if(flip)g.scale(-1,1);
  g.drawImage(sheet,n%4*48,Math.floor(n/4)*48,48,48,-size/2,-size,size,size);
  g.restore();
}
function draw(ctx,state,client,reduce){
  g=ctx;g.imageSmoothingEnabled=false;g.drawImage(bg,0,0);
  const {clock,hot,shot}=state;
  const dt=clock-Arena.impact;
  const pose=client?state.local:state.authority,hit=client?shot.seen:shot.hit;
  const x=center(pose.x);
  if(!reduce)for(let i=0;i<10;i++){
    const y=(i*53+state.time/46)%112;
    rect((i*71+Math.sin(y/13)*6+8)%W,y,2,1,'#ffcbcd');
  }
  for(const lane of hot){
    const left=center(lane)-21;
    if(dt<360){
      rect(left,104,42,16,'#d12d46');rect(left,105,42,2,'#ffae5b');
      for(let n=0;n<6;n++)for(let j=0;j<6;j++)rect(left+1+6*n+j,113-j,3,1,'#ff6252');
      rect(left,115,42,4,'#ff5238');rect(left,116,42,1,'#ffcc69');
      for(const b of [left,left+41])rect(b,46,1,70,'#ffdb8880');
      rect(left+1,47,40,57,'#ff282839');
      if(dt>=0&&dt<240){
        sprite(6,center(lane),107,48);
        rect(left,107,42,7,'#ffe48b');
      }else if(dt<0){
        const y=57+48*Math.pow(clock/Arena.impact,5);
        sprite(reduce?4:4+(Math.floor(clock/110)%2),center(lane),y,34);
      }
    }
  }
  if(client&&state.origin!=null&&Math.abs(state.origin-pose.x)>.42){
    // A still afterimage marks where the rejected prediction left the cat.
    const old=center(state.origin),dir=Math.sign(x-old);
    g.save();g.globalAlpha=.38;
    sprite(0,old,112,36,dir<0);
    g.restore();
    for(let d=0;d<Math.abs(x-old)-5;d+=6)rect(old+d*dir,115,3,2,'#7df7d8');
    for(let i=0;i<3;i++)rect(x-(5+i)*dir,116-i,2,2*i+1,'#c3fff5');
  }
  oval(x,111,17,3,'#291b43aa');
  const hurt=hit&&dt>=0&&dt<520;
  sprite(hurt?2:pose.phase<1?1:dt>=0&&!hit?3:0,x,112,40,pose.facing<0);
  if(hurt){
    for(let i=0;i<4;i++){
      const dx=(i%2?1:-1)*(16+i);
      rect(x+dx,77+Math.floor(i/2)*9,3,3,'#fff38f');
    }
  }
  // The two markers stay on the same five-cell ruler.
  const tint=client?'#65ffdf':'#ffe18a';
  for(let j=0;j<5;j++)rect(center(j)-3,131,6,2,'#966985');
  for(let row=0;row<4;row++)rect(x-row*2,126+row*2,1+row*4,2,tint);
}
window.arenaScene={draw,ready:()=>sheet.decode()};
})();
