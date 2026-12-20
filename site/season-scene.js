(function(){
'use strict';
const sheet=new Image(),$=id=>document.getElementById(id),stage=$('stage'),g=stage.getContext('2d');
const base=document.createElement('canvas'),c=base.getContext('2d');
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
sheet.src='./pixels/season.png';
const ink='#2a1836',gold='#ffdd75';
let width,centre,pitch,small=false,rows,previous=[],phase,at=0,raf=0,last=0;
const height=142;
function sprite(ctx,who,joy,x,y,size){
  ctx.imageSmoothingEnabled=false;
  ctx.drawImage(sheet,who*56,joy?56:0,56,56,x,y,size,size);
}
function portrait(who,joy=false){
  const a=document.createElement('canvas');a.width=a.height=56;a.setAttribute('aria-hidden','true');
  sprite(a.getContext('2d'),who,joy,0,0,56);return a;
}
function scenery(){
  small=$('theatre').clientWidth<595;width=small?246:396;centre=width/2;pitch=small?77:99;
  stage.width=base.width=width;stage.height=base.height=height;
  $('theatre').style.setProperty('--step',(pitch/width*100)+'%');
  const r=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h)};
  const disc=(x,y,w,h,col)=>{
    for(let j=-h;j<=h;j++){
      const dx=Math.floor(w*Math.sqrt(1-(j/(h+.18))**2));
      r(x-dx,y+j,dx*2+1,1,col);
    }
  };
  let seed=5340;
  const random=n=>{seed=seed*16807%2147483647;return Math.floor(seed/2147483647*n)};
  for(const [i,color] of ['#291d4e','#342767','#48317a','#5e3988','#80438a','#b6507d','#ee776d','#ffaa74','#ffd489'].entries())r(0,i*11,width,12,color);
  for(let j=0;j<106;j++){
    const x=random(width),y=random(71);r(x,y,1,1,'#ffdb96');
    if(j%9===0){r(x-2,y,5,1,'#ffb97c');r(x,y-2,1,5,'#fff3b2')}
  }
  for(let j=0;j<135;j++){
    const a=random(width),b=43+random(47);
    r(a,b,random(16)+2,1,b<64?'#d06792':'#ffbf84');
  }
  // Bright windows and spires in the harbour, behind the grandstand.
  for(let x=-4;x<width;x+=7){
    const y=65+random(20);
    r(x,y,8,94-y,'#392653');
    for(let j=0;j<6;j++)r(x-1+j,y-j,11-2*j,1,'#472143');
    for(let j=1;j<12;j+=5)for(const dx of [1,5])r(x+dx,y+j,2,3,random(3)?'#ffb452':'#9b5067');
  }
  for(const side of [-1,1]){
    const x=centre+side*(small?95:141);
    r(x-13,47,27,43,ink);r(x-11,48,23,41,'#663159');
    for(let j=0;j<22;j++){
      const w=Math.floor(j*.76);r(x-w,28+j,1+2*w,1,'#2c2146');
      if(j>5)r(x-w+3,28+j,2*w-5,1,j%6?'#ac414b':'#ffa348');
    }
    r(x,19,2,14,ink);r(x,19,14*side,7,'#fac35a');r(x,21,12*side,3,'#dc5255');
    for(const dx of [-7,0,7]){
      r(x+dx-2,55,5,13,'#3c2149');r(x+dx-1,56,3,9,'#ffc254');
      r(x+dx,56,1,7,'#fff2a2');
    }
    for(let j=0;j<5;j++)r(x-17,68+j*5,35,2,'#9a4759');
  }
  r(0,87,width,56,'#371c3c');
  for(let y=87;y<=113;y+=8)for(let x=0;x<width;x+=7){
    const a=x+random(5),b=y+random(4);
    disc(a,b,4,4,'#231939');disc(a,b,3,2,['#813859','#503062','#ac5053'][random(3)]);
    r(a-2,b-1,1,1,'#ffb588');r(a+1,b-1,1,1,'#ffb588');
  }
  r(0,111,width,31,'#6f2b46');
  for(let j=0;j<5;j++)r(0,112+j*7,width,5,j%2?'#9f4351':'#84354c');
  for(const s of [-1,1]){
    // Velvet side drapes and lanterns. Keep the centre of the stage clear.
    for(let i=0;i<83;i++){
      const w=(small?5:14)+Math.floor(Math.max(0,45-i)*.78);
      r(s<0?0:width-w,i,w,1,ink);
      for(let x=0;x<w-2;x++)r(s<0?x:width-x-1,i,1,1,x>=w-4?'#ffb749':['#6b2046','#a02a44','#d84043','#8e2548'][Math.floor((x+i*.26*s)/4+19)%4]);
    }
    const x=s<0?12:width-13;
    r(x,13,1,25,'#ed8843');disc(x,44,10,14,'#ff7b3433');disc(x,44,7,10,ink);
    disc(x,44,6,9,'#ec4542');disc(x,44,4,8,'#ff953e');disc(x,44,2,7,'#ffe18c');
    r(x-4,34,9,2,gold);r(x-4,52,9,2,gold);r(x,55,1,7,'#ff8b42');
  }
  for(let x=0;x<width;x++){
    const y=Math.floor(3+16*Math.abs(Math.sin(Math.PI*x/centre)));
    r(x,y,1,2,'#602039');r(x,y,1,1,gold);
    if(x%10===1){disc(x,y+3,4,4,'#ffba4840');r(x-1,y+2,3,3,'#fff19e')}
  }
  for(let x=0;x<width;x+=4)r(x,0,4,3,(x/4)%2?'#cd433f':'#a22e4c');
  const numerals=[['010','110','010','010','111'],['111','001','111','100','111'],['111','001','111','001','111']];
  for(let i=0;i<3;i++){
    const x=centre+[0,-pitch,pitch][i],y=[80,94,101][i],half=small?35:46;
    const [edge,face,shade,top]=[['#fff397','#f8ae43','#b95c36','#ffda6e'],['#eef6ff','#a5bae2','#5466a1','#deebff'],['#ffce9a','#cf7652','#964346','#ffab6a']][i];
    r(x-half,y,2*half+1,142-y,ink);r(x-half+2,y+2,2*half-3,140-y,shade);
    r(x-half+4,y+3,2*half-7,136-y,face);
    for(let j=0;j<5;j++)r(x-half+5+j*3,y+5,1,134-y,'#fff3b133');
    r(x-half-1,y,2*half+3,7,ink);r(x-half+1,y+2,2*half-1,3,top);r(x-half+1,y+2,2*half-1,1,edge);
    const cy=y+Math.round((124-y)*.5)+2;
    disc(x,cy,10,10,shade);disc(x,cy,8,8,edge);
    numerals[i].forEach((row,v)=>[...row].forEach((bit,u)=>{if(bit==='1')r(x-3+u*2,cy-5+v*2,2,2,shade)}));
    for(const d of [-1,1]){r(x+14*d,cy,2,2,edge);r(x+18*d,cy-1,3,3,edge)}
  }
}
function draw(now){
  raf=0;if(!rows||document.hidden)return;
  const quiet=reduced.matches,t=quiet?0:now,age=quiet?1000:now-at;
  if(!quiet&&age>600&&now-last<(phase==='win'?48:124)){raf=requestAnimationFrame(draw);return}
  last=now;g.imageSmoothingEnabled=false;g.drawImage(base,0,0);
  const dot=(x,y,n,col)=>{g.fillStyle=col;g.fillRect(Math.round(x),Math.round(y),n,n)};
  if(!quiet)for(let j=0;j<40;j++)dot((j*47+Math.cos(t/630+j)*7)%width,(j*27+t/105)%113,1,j%2?'#fffcb0':'#ffcd7c');
  for(let i=0;i<3;i++){
    const x=centre+[0,-pitch,pitch][i],y=[80,94,101][i],a=rows[i];
    const rise=previous.length&&previous[i]?.who!==a.who;
    const pose=phase==='win'||(rise&&age<570);
    const hop=rise&&age<380?Math.round(7*Math.sin(age/380*Math.PI)):0;
    const n=i?48:56;
    sprite(g,a.who,pose,x-n/2,y-n+2-hop,n);
    if(rise&&age<550)for(const side of [-1,1])for(let j=0;j<5;j++)dot(x+side*(21+age/60+j%3),y-8-j*5-age/32,2,j%2?gold:'#fffdf8');
  }
  if(phase==='win'){
    for(let i=0;i<60;i++)dot((i*61+Math.sin(t/380+i)*12)%width,(i*21+t/40)%128,2,[gold,'#ff8fa1','#98feea','#fffcce'][i%4]);
  }
  if(!quiet)raf=requestAnimationFrame(draw);
}
function refresh(){cancelAnimationFrame(raf);last=-500;raf=requestAnimationFrame(draw)}
function render(list,status){
  previous=rows||[];rows=list;phase=status;at=performance.now();
  for(let i=0;i<3;i++){
    const a=list[i];$('podium'+i).textContent=window.Season.players[a.who].name+' '+a.score;
    $('podium'+i).setAttribute('aria-label','第 '+(i+1)+' 名 '+window.Season.players[a.who].name+' '+a.score+' 分');
  }
  refresh();
}
const ready=sheet.decode().then(()=>{
  scenery();
  new ResizeObserver(()=>{scenery();refresh()}).observe($('theatre'));
  document.addEventListener('visibilitychange',refresh);reduced.addEventListener('change',refresh);
});
window.SeasonScene={ready,render,portrait};
})();
