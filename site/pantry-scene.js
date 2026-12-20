// A low resolution stage. All coordinates are whole image pixels.
(function(root){
'use strict';
root.PantryScene=function(canvas){
  const ctx=canvas.getContext('2d',{alpha:false});
  const brown='#462332',white='#fff8da',sugar='#ffcb91',peach='#f68e69',red='#cf4150',plum='#79384a',blue='#62517c',mint='#68dad0';
  function p(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(x,y,w,h)}
  function oval(x,y,w,h,d,c){
    p(x+d,y,w-2*d,h,c);p(x,y+d,w,h-d*2,c);
    for(let i=1;i<d;i++)p(x+d-i,y+i,w-2*d+2*i,h-2*i,c);
  }
  function block(x,y,w,h,d,c,b=1){
    oval(x,y,w,h,d,brown);oval(x+b,y+b,w-b*2,h-b*2,Math.max(0,d-b),c);
  }
  function star(x,y,c){p(x-1,y,3,1,c);p(x,y-1,1,3,c)}
  function booth(i,t){
    p(-58,0,116,120,'#995050');
    for(let y=7;y<96;y+=9){
      p(-58,y,116,1,plum);
      for(let x=-58+(y%2)*9;x<58;x+=20)p(x,y,1,9,plum);
    }
    p(-44,20,88,61,brown);p(-42,22,84,58,blue);
    p(-41,30,82,18,'#a07098');p(-41,48,82,20,'#df8987');
    for(let j=0;j<5;j++)star(-36+j*16,27+(j*9+i*3)%17,j===t%5?white:sugar);
    for(let j=-41;j<=35;j+=8){
      let h=(j*19+2000+i*9)%19;
      p(j,45+h,7,24,blue);
      for(let k=0;k<3;k++)p(j+2,47+h+k*5,2,2,sugar)
    }
    for(const x of [-35,35]){p(x,18,2,58,plum);p(x-1,18,1,58,brown)}
    p(-42,49,84,3,brown);p(-42,50,84,1,plum);
    p(-47,72,94,6,brown);p(-46,73,92,2,peach);
    for(let x=-58;x<58;x+=108){p(x,24,8,66,brown);p(x+1,24,6,66,plum);p(x+1,26,1,60,'#bc6652')}
    for(const s of [-1,1]){
      const x=s*44;
      p(x-2,0,5,39,brown);p(x-5,27,11,30,brown);
      block(x-8,30,17,23,5,red);
      oval(x-6,31,13,21,4,'#ff813e');oval(x-4,31,9,21,3,'#ffd261');
      p(x-2,33,5,17,white);
      for(const y of [33,48])p(x-7,y,15,1,red);
      p(x,57,1,6,brown);p(x-1,60,3,5,'#ffbd53');
      p(x-2,65,5,7,red);p(x-1,66,2,5,peach);
      if(s<0){
        for(const j of [0,9,17]){
          const a=-51+j,b=77-j%3*3;
          p(a+2,b-4,4,4,brown);p(a+2,b-4,4,2,sugar);
          block(a,b,8,89-b,2,[mint,red,sugar][j%3]);p(a+2,b+2,3,2,white);
        }
      }else{
        for(let j=0;j<3;j++){
          block(30+j,82-j*5,20,7,3,white);p(32+j,84-j*5,16,2,j%2?mint:peach);
        }
      }
    }
    p(-58,0,116,20,brown);
    for(let j=-58;j<58;j+=14.5){
      const x=Math.round(j),stripe=(j+58)/14.5%2;
      oval(x,3,15,22,3,brown);oval(x+1,3,13,20,3,stripe?red:'#ffba72');
      oval(x+1,2,13,18,2,stripe?'#fb6555':white);p(x+2,4,2,12,stripe?'#ff9061':'#ffeba6');
    }
    p(-58,0,116,2,plum);
  }
  function chef(i,t,sad,active,joy){
    const [fur,low,spot,scarf]=[
      ['#ffae50','#d5683c','#cc5633',red],
      ['#61506a','#443757','#42374d',mint],
      ['#fff1cc','#e8b583','#b46d4b','#ea5482']][i];
    // Apron, ears, and round face
    block(-18,72,36,24,7,white,2);block(-14,73,28,20,4,scarf,2);
    p(-10,78,20,12,white);p(-3,81,6,4,scarf);
    const bounce=active?Math.abs((t%4)-2):0;
    ctx.save();ctx.translate(0,bounce);
    for(const x of [-24,8]){
      for(let j=0;j<14;j++){
        const side=x<0?x+Math.max(0,3-j):x+14-Math.min(13,j),w=Math.min(15,j+3);
        p(side,37+j,w,2,brown);
        if(j>1)p(side+2,37+j,w-4,2,fur);
        if(j>5)p(side+4,37+j,w-8,2,'#ff907c');
      }
    }
    block(-26,44,52,35,10,low,2);oval(-24,46,48,29,8,fur);
    for(const x of [-24,9])p(x,47,15,5,fur);
    if(i===0)for(const j of [-8,-2,4])p(j,46,4,7-Math.abs(j)/2,spot);
    if(i===2){oval(-21,46,14,14,4,'#f9ac55');oval(12,46,11,9,3,spot)}
    if(i===1)oval(-4,55,8,14,3,white);
    oval(-17,65,34,11,4,i===2?white:'#fff2d2');
    for(const s of [-1,1]){
      const x=12*s;
      if(sad||joy){p(x-4,60,9,2,brown);p(x-3,joy?58:62,6,2,brown)}
      else if((t+i*3)%27===0)p(x-4,60,8,2,brown);
      else {oval(x-4,55,8,10,2,brown);p(x-2,56,3,3,'#ffffff');p(x+1,61,2,2,'#ce7c62')}
      oval(s*18-4,65,8,3,1,'#ff9287');
      for(let y=0;y<2;y++)p(s*25-3,64+y*4,7,1,brown);
    }
    p(-2,64,4,2,brown);p(-1,66,2,3,brown);
    if(sad){p(-5,69,10,2,brown);p(-5,71,2,2,brown);p(3,71,2,2,brown)}
    else {p(-5,69,4,2,brown);p(1,69,4,2,brown);p(-6,67,2,2,brown);p(4,67,2,2,brown)}
    block(-12,31,24,17,3,white,2);block(-19,26,38,15,6,white,2);
    block(-10,22,20,14,6,white,2);p(-10,29,20,13,white);
    for(const x of [-11,-4,4,11])p(x,36,1,5,'#fbd79e');
    p(-10,42,20,3,scarf);
    ctx.restore();
    for(let s of [-1,1]){block(s*18-6,82-(active?2:0),13,9,4,fur,2)}
    if(active||joy){star(-32,45+t%4,white);star(28,32+t%4,sugar)}
    if(sad){oval(25,46+t%6,5,8,2,mint);p(27,45+t%6,1,5,white)}
  }
  function dish(i){
    oval(-23,104,46,6,3,'#ae5444');
    block(-22,99,44,8,4,white);p(-18,104,36,1,'#81bab6');
    if(!i){
      for(let j=0;j<19;j++){
        const w=5+2*Math.min(12,Math.floor(j*.83));
        p(-Math.floor(w/2),82+j,w,2,brown);
        if(j>=2)p(-Math.floor(w/2)+2,82+j,w-4,1,white);
      }
      p(-6,94,12,8,brown);p(-5,95,8,6,'#41494a');
      oval(-2,88,6,5,1,red);p(5,94,2,1,sugar);p(-8,92,2,1,sugar)
    }else if(i===1){
      block(-14,89,28,15,6,red);p(-12,97,24,2,white);
      block(-18,86,36,8,3,white);oval(-15,87,30,5,2,'#feb74c');
      for(let j=0;j<4;j++)p(-13+j*4,85+j%2,3,4,'#ffe682');
      block(2,80,11,10,4,white);oval(4,82,6,5,2,'#f88a32');
      for(let j=0;j<7;j++)p(-13+j*3,83+j%3,3,2,'#489863');
    }else{
      block(-15,89,30,13,4,'#ffd15a');block(-12,83,24,10,3,'#a34537');
      p(-10,87,20,10,'#ffcd56');p(-8,89,4,7,white);p(4,89,3,4,'#ffeb98');
      oval(-8,80,16,5,2,white);oval(-4,76,8,7,2,red);p(-2,77,2,2,white);p(1,74,6,2,'#409663')
    }
  }
  let frame=0,cur,mode,ts=0,delivery=null;
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  function paint(){
    const t=motion.matches?1:frame;
    for(let i=0;i<3;i++){
      const active=cur.pick===i;
      ctx.save();ctx.translate(58+116*i,0);booth(i,t);
      p(-58,88,116,31,brown);p(-58,90,116,21,'#e59156');p(-58,90,116,2,'#ffd596');
      p(-58,112,116,5,plum);p(-58,112,116,2,peach);
      for(let j=0;j<9;j++)p(-53+(j*37)%101,92+(j*7)%17,8,1,'#cd7549');
      if(active){p(-42,90,84,21,'#ffcf61');p(-39,91,78,18,'#f3a657')}
      chef(i,t,mode==='lost',active,mode==='won');dish(i);
      if(i!==2)for(let j=0;j<2;j++)for(let k=0;k<4;k++)p(7+j*5+(k+t)%3,82-k*2-(t+j)%4,2,2,'#fff9d996');
      if(active||mode==='won'){star(-29,100-t%8,white);star(29,95+t%7,white)}
      if(mode==='won'||mode==='lost'||(delivery&&frame-delivery.start<7&&delivery.orders[i])){
        // The chef sends up one little stamp per stall when a wave is served.
        const sad=mode==='lost',x=sad?-30:30,y=mode==='play'?65-(frame-delivery.start)*5:54;
        block(x-8,y-8,17,17,6,sad?red:'#33876b');
        if(sad){p(x-1,y-5,3,7,white);p(x-1,y+3,3,2,white)}
        else for(let j=0;j<9;j++)p(x-5+j,y+1+(j<3?j:6-j),2,2,white);
      }
      ctx.restore();
    }
  }
  function tick(now){
    if(now-ts>145){frame++;paint();ts=now}
    if(!motion.matches)requestAnimationFrame(tick);
  }
  motion.addEventListener('change',()=>{if(motion.matches){delivery=null;paint();}else requestAnimationFrame(tick)});
  if(!motion.matches)requestAnimationFrame(tick);
  const draw=(value,status)=>{cur=value;mode=status;delivery=null;paint()};
  draw.serve=r=>{if(!motion.matches)delivery={orders:r.orders,start:frame}};
  return draw;
};
})(globalThis);
