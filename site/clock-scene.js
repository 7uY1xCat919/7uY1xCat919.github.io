// All village art is drawn on the native pixel grid. No fonts in the scene.
(function(root){
'use strict';
function build(canvas){
  const ctx=canvas.getContext('2d');
  if(!ctx)return ()=>{};
  const background=document.createElement('canvas');
  background.width=canvas.width;background.height=canvas.height;
  let c,seed,key;
  const ink='#302038',clay='#a85646',stone='#ffc781',sun='#ffdc73',white='#fff5cd';
  const rand=n=>Math.floor(((seed=(1664525*seed+1013904223)>>>0)/4294967296)*n);
  function box(x,y,w,h,color){c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h)}
  function line(x,y,X,Y,w,color){
    const n=Math.max(Math.abs(X-x),Math.abs(Y-y),1);
    for(let i=0;i<=n;i++)box(x+i*(X-x)/n,y+i*(Y-y)/n,w,w,color);
  }
  function disk(x,y,r,color){
    for(let j=-r;j<=r;j++){
      const a=Math.round(Math.sqrt(r*r-j*j));box(x-a,y+j,2*a+1,1,color);
    }
  }
  function star(x,y,color){
    box(x-1,y,3,1,color);box(x,y-2,1,5,color);
  }
  function windowPane(x,y,night){
    box(x-5,y,11,16,ink);box(x-4,y-2,9,2,ink);box(x-2,y-3,5,1,ink);
    box(x-3,y,7,13,night?'#ffaa57':'#2d6073');box(x-2,y-1,5,1,night?sun:'#58bed4');
    box(x-3,y+1,7,4,night?white:'#65bcc5');
    box(x-4,y+7,9,1,ink);box(x,y,1,14,ink);
    box(x-6,y+15,13,2,clay);
  }
  function roof(x,y,r,h,color,highlight){
    for(let j=0;j<h;j++){
      const w=Math.round(j*r/h);
      box(x-w-2,y+j,w*2+5,1,ink);
      if(j>1)box(x-w+1,y+j,w*2-1,1,j%5===0?clay:color);
      if(j%5===2)for(let k=x-w+3;k<x+w;k+=6)box(k,y+j,2,1,highlight);
    }
    box(x-r-2,y+h,2*r+5,3,ink);box(x-r+2,y+h+1,2*r-3,1,highlight);
  }
  function house(x,y,night,green){
    box(x-17,y,35,40,ink);box(x-15,y,31,40,green?'#d4ae7a':'#ffce89');
    for(let j=-1;j<=1;j++)box(x+j*12-1,y,3,38,'#945447');
    box(x+9,y-17,6,13,ink);box(x+8,y-18,8,3,clay);
    roof(x,y-19,20,19,green?'#32878a':'#d85c4a',green?'#91ded0':'#ffae64');
    for(const a of [-6,6])windowPane(x+a,y+8,night);
  }
  function paint(level){
    c=background.getContext('2d');seed=604;key=level;
    const night=level%2;
    const sky=[
      ['#4aabe0','#61c4ed','#86dcf0','#afe5ed','#f2efd1'],
      ['#26245d','#383470','#504d94','#6374bc','#afa1d4'],
      ['#54abd6','#8acada','#ffc998','#ffb088','#ef8b73'],
      ['#302452','#513462','#794a87','#b66891','#df8578']
    ][level];
    sky.forEach((color,i)=>box(0,i*16,384,50,color));
    const celestial=level<2?75:300;
    if(night){
      for(let i=0;i<110;i++)box(rand(384),rand(60),1,1,white);
      for(let i=0;i<12;i++)star(rand(384),rand(41),white);
      disk(celestial,20,14,white);disk(celestial+6,16,13,sky[1]);
    }else{
      disk(celestial,21,18,'#ffe69a');disk(celestial,21,15,'#fff8da');
    }
    for(let k=0;k<9;k++){
      const x=rand(410)-18,y=24+rand(27),col=night?'#756696':'#fdf9e2';
      box(x-15,y-2,50,4,col);box(x+4,y+5,42,1,col);
      for(let j=0;j<4;j++)disk(x+j*8,y-3-rand(5),4+rand(6),col);
      box(x-21,y+3,57,2,night?'#5d547f':'#b1e4e4');
    }
    for(let i=0;i<384;i++){
      const h=Math.round(51+13*Math.sin(i/38)+5*Math.sin(i/10));
      box(i,h,1,70,night?'#383968':'#589db4');
      box(i,h,1,3,night?'#56578f':'#80cbcc');
      box(i,61+8*Math.cos(i/30),1,58,night?'#222e49':'#347d74');
    }
    for(let x=-5;x<380;x+=9){
      const h=56+rand(18);
      for(let j=0;j<11;j++)box(x-j,h+j*2,1+2*j,3,night?'#20334e':'#2b685b');
    }
    for(const [x,y] of [[20,76],[55,86],[89,71],[130,82],[255,80],[296,73],[333,86],[364,68]])house(x,y,night,x%2);
    // Clock case. Each run rotates the hands independently of the stonework.
    box(151,15,83,92,ink);box(154,15,77,92,stone);box(157,15,71,92,clay);
    for(let y=19;y<105;y+=6){
      const dx=y%4?1:0;
      for(let x=159+dx*4;x<225;x+=12)box(x,y,10,5,rand(3)?'#d57a51':'#e9945c');
    }
    roof(192,-20,48,35,'#286d70','#84d2a9');
    for(const d of [-1,1]){
      const x=192+39*d;
      box(x-6,23,13,83,ink);box(x-4,24,9,80,'#ae6449');box(x-3,24,5,80,stone);
      for(let j=26;j<99;j+=11){box(x-4,j,9,1,clay);box(x-4,j+1,9,1,white)}
      roof(x,5,10,16,'#2b6f73','#7ec398');
      box(x,1,1,8,ink);box(x+1,2,9,5,'#b53b44');box(x+2,2,8,2,'#ff7861');
      windowPane(x,36,night);
      box(x-5,62,11,25,ink);box(x-4,62,9,23,'#b23c4d');
      box(x-4,62,9,3,sun);box(x-2,71,5,5,sun);box(x,69,1,9,sun);
      box(x-1,72,3,3,white);
      const u=192+66*d;
      box(u-3,40,7,55,ink);box(u-1,40,3,56,'#a46146');
      box(Math.min(u,x),40,28,4,ink);box(Math.min(u,x),41,28,1,stone);
      roof(u,30,7,9,'#277472','#7dd0b2');
    }
    box(146,80,93,7,ink);box(148,81,89,3,'#edac68');box(150,82,85,1,white);
    for(let x=154;x<230;x+=7)box(x,85,4,3,ink);
    for(const [r,color] of [[33,ink],[31,clay],[29,'#ffb744'],[28,'#ffef90'],[26,ink],[24,'#ffd990'],[23,white]])disk(192,43,r,color);
    for(let i=0;i<60;i++){
      const a=i*Math.PI/30,x=Math.sin(a),y=-Math.cos(a);
      if(i%5)box(192+x*22,43+y*22,1,1,'#d29150');
      else line(191+x*21,42+y*21,191+x*(i%15?19:17),42+y*(i%15?19:17),2,ink);
    }
    for(const x of [0,45,67,313,343,371]){
      const y=98-rand(10);
      disk(x,y,15,ink);disk(x,y,13,'#216354');disk(x+4,y-7,9,night?'#367463':'#63b35e');
      for(let q=0;q<9;q++)box(x+rand(18)-9,y-rand(12),2,2,q%2?sun:'#f68866');
    }
    box(0,100,384,8,ink);box(0,101,384,4,'#a85240');
    for(let i=0;i<384;i+=14){box(i,101,13,2,stone);box(i+3,104,4,1,clay)}
  }
  function bell(x,y,angle){
    const dx=Math.sin(angle)*5;
    line(x,y,x+dx,y+10,2,ink);
    x+=dx;y+=8;
    box(x-2,y,6,4,ink);box(x-6,y+2,14,9,ink);box(x-8,y+6,18,8,ink);
    box(x-10,y+12,22,5,ink);box(x-2,y+16,6,3,ink);
    box(x-4,y+4,10,8,sun);box(x-6,y+8,14,5,'#ec953f');
    box(x-8,y+13,18,2,sun);box(x-3,y+5,3,6,white);box(x-2,y+17,4,1,sun);
    if(angle){star(x-14,y+3,white);star(x+14,y+11,sun)}
  }
  function kitten(x,y,fur,scarf,blink){
    for(let k=0;k<2;k++){
      const a=k?0:2,col=k?fur:ink;
      for(let j=0;j<6;j++){
        box(x-9-a,y-9+j-a,2+j+2*a,1+a,col);
        box(x+8-j-a,y-9+j-a,2+j+2*a,1+a,col);
      }
      box(x-9-a,y-4-a,19+2*a,12+2*a,col);
      box(x-10-a,y-1-a,21+2*a,7+2*a,col);
    }
    box(x-7,y+3,15,5,white);box(x-3,y+1,7,5,white);
    for(const d of [-1,1]){
      box(x+d*5-1,y,3,blink?1:4,ink);box(x+d*7-1,y+4,3,1,'#ff8378');
      if(!blink)box(x+d*5,y,1,1,white);
    }
    box(x-1,y+3,3,1,ink);box(x,y+4,1,1,ink);
    for(const d of [-1,1]){
      box(x+(d===1?7:-8),y-7,2,3,'#fa8680');
      box(x+(d===1?0:-2),y+5,3,1,ink);box(x+d*3,y+4,1,1,ink);
      box(x+d*11-2,y+2,5,1,ink);box(x+d*11-2,y+4,5,1,ink);
    }
    box(x-7,y+8,15,3,scarf);box(x-2,y+8,5,3,sun);
  }
  return ({level,minute,at,playing,pulse,reduce,done})=>{
    if(key!==level)paint(level);
    c=ctx;c.drawImage(background,0,0);
    for(const [len,hour] of [[12,true],[17,false]]){
      const a=minute*Math.PI/(hour?360:30);
      line(191,42,191+Math.sin(a)*len,42-Math.cos(a)*len,hour?3:2,hour?ink:'#ba4744');
    }
    disk(192,43,3,ink);disk(192,43,1,sun);
    const t=reduce?420:at,swing=playing&&!reduce?Math.sin(t/83):0;
    bell(139,43,swing);bell(245,43,-swing);
    for(const d of [-1,1]){
      const dx=192+d*65;
      line(dx,63,dx,98,1,ink);
      for(let x=dx-15;x<=dx+15;x+=5)box(x,97,3,3,sun);
    }
    const pos=192+Math.round(Math.sin(t/430)*8);
    line(192,83,pos,98,2,ink);disk(pos,96,4,ink);disk(pos,96,3,sun);box(pos-1,94,2,1,white);
    kitten(128,90-(!reduce&&playing?Math.round(2*Math.cos(t/100)):0),'#ff994b','#43ac92',t%3520<120);
    kitten(255,90,'#eee7cd','#be5552',t%4110<110);
    if(pulse){
      for(let i=0;i<9;i++)star(151+i*10,12+Math.round(Math.cos(t/100+i)*3),sun);
    }
    if(done&&!reduce)for(let i=0;i<35;i++)box((i*37)%384,(i*71+t/23)%107,2,3,i%2?sun:white);
  };
}
root.ClockScene={build};
})(globalThis);
