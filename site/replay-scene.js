// Both views share one clock and one hand-drawn pixel theatre.
(function(){
'use strict';
const board=document.getElementById('duel'),ctx=board.getContext('2d');
const low=matchMedia('(prefers-reduced-motion: reduce)'),narrow=matchMedia('(max-width: 610px) and (min-height: 750px), (min-width: 610px) and (max-height: 480px)');
const W=230,H=134,ink='#201932',white='#fff4dd';
const cache=document.createElement('canvas');cache.width=W;cache.height=H;
let seed,c,state,painted=-1,start=0,frame,previous=0;
const R=window.BattleReplay,rng=n=>(seed=seed*16807%2147483647)%n;
function rect(x,y,w,h,k){c.fillStyle=k;c.fillRect(Math.round(x),Math.round(y),w,h)}
function dot(x,y,r,k){
 for(let a=-r;a<=r;a++){
  const d=Math.round(Math.sqrt(r*r-a*a));rect(x-d,y+a,2*d+1,1,k);
 }
}
function light(x,y,color){
 rect(x-2,y,5,1,color);rect(x,y-2,1,5,color);rect(x,y,1,1,white);
}
function tower(x,y,h){
 for(let i=0;i<h;i++){
  const d=11-i*2,t=y-9*i;
  rect(x-d+4,t-9,d*2-8,11,'#30274d');
  for(let k=-d+5;k<d-4;k+=3)rect(x+k,t-6,1,3,'#fca462');
  for(let k=-d;k<=d;k++)rect(x+k,t-8-Math.floor(k*k/50),1,3,'#312243');
  rect(x-d+4,t-9,d*2-8,1,'#76506c');
 }
 rect(x-1,y-h*9-6,2,8,'#382545');
}
function tree(x,flip,bloom,deep){
 c.save();c.translate(x,0);c.scale(flip,1);
 for(let y=24;y<99;y++){
  const a=16-Math.round(Math.sin(y*.09)*5);
  rect(a-6,y,14,1,'#28203b');rect(a+4,y,3,1,'#623248');
 }
 for(let n=0;n<54;n++)rect(15+n,60-Math.floor(n*.7),2,Math.max(2,8-Math.floor(n/7)),ink);
 for(let i=0;i<72;i++){
  const x=rng(75),y=8+rng(21)+Math.round((72-x)*.25);
  dot(x,y,3+rng(8),i%3===0?deep:bloom);
  if(i%2===0)rect(x,y-3,4,2,'#ffbea3');
 }
 // Hanging paper lanterns.
 for(const [u,v] of [[33,54],[58,46]]){
  rect(u,30,1,v-32,ink);rect(u-3,v-6,7,14,ink);
  rect(u-4,v-4,9,10,'#a73652');rect(u-3,v-4,7,9,'#f86a4d');
  rect(u-2,v-4,4,9,'#ffc064');rect(u,v+8,1,4,'#ff8d47');
  c.globalAlpha=.12;dot(u,v,9,'#ffbb64');c.globalAlpha=1;
 }
 c.restore();
}
function landscape(level){
 seed=891;c=cache.getContext('2d');
 const [top,a,b,d,petal,dark]=[
  ['#302259','#543c88','#915798','#fc8d83','#c95181','#882d64'],
  ['#572956','#9e4872','#da615a','#ffad60','#c74445','#812344'],
  ['#132351','#2d4072','#3e71a2','#7fc4c5','#6d64a9','#483378'],
  ['#211636','#46285c','#933269','#e56152','#b03966','#7b1e4c'],
  ['#102846','#186982','#5e9cac','#e6a77c','#367f85','#244c6b'],
  ['#381644','#6c3477','#c55472','#ed9b64','#d35077','#793464'],
  ['#241548','#40467e','#5a75a6','#c988be','#8766ac','#593874']
 ][level];
 rect(0,0,W,H,top);
 for(let y=16;y<80;y+=4){const k=y<36?a:y<60?b:d;rect(0,y,W,4,k)}
 for(let i=0;i<83;i++)rect(rng(W),rng(54),1,1,i%2?'#ffebcb':'#c9b3f7');
 dot(115,34,24,b);dot(115,34,22,'#ffca95');dot(115,34,20,level===3?'#fa7760':white);
 if(level===2)dot(122,30,18,a);
 for(const [x,y,w] of [[74,29,30],[125,40,38],[82,45,22],[130,17,24]]){
  rect(x,y,w,1,'#f6adac');rect(x+8,y-2,w/2,2,'#f6adac');
 }
 for(let x=0;x<W;x++){
  const y=Math.round(58+Math.sin(x/12)*7+Math.sin(x/6)*4);
  rect(x,y,1,90-y,a);rect(x,y+10,1,86-y,'#3a3055');
 }
 tower(84,83,3);tower(150,86,4);tower(127,86,2);tower(190,81,3);
 // Gate overlooking the distant lights.
 for(const x of [92,132]){rect(x,57,7,47,ink);rect(x+1,58,4,41,'#9b3650');rect(x+1,57,1,37,'#eb6a4b')}
 rect(83,63,65,4,ink);rect(83,63,65,2,'#cd4541');
 for(let x=-35;x<=35;x++){
   const y=53-Math.round(x*x/300);rect(115+x,y,1,7,ink);rect(115+x,y,1,1,'#eda055');
   if(Math.abs(x)<30)rect(115+x,y+5,1,3,'#ba3845');
 }
 rect(111,56,9,10,'#f7a34e');rect(112,57,7,8,'#4b2540');light(115,61,'#efad4d');
 for(let i=0;i<66;i++){
  const x=rng(W),y=74+rng(19);rect(x,y,1,2,'#ffa957');
 }
 tree(0,1,petal,dark);tree(W,-1,petal,dark);
 rect(0,94,W,10,ink);
 for(let x=0;x<W;x+=16){rect(x,88,4,13,ink);rect(x+1,88,1,9,'#924254');rect(x-1,87,6,2,ink)}
 rect(0,90,W,4,ink);rect(0,90,W,1,'#c15956');
 rect(0,100,W,34,'#594163');
 for(let y=100;y<134;y++){
  const w=Math.round((y-100)*.45);if([100,105,113,125].includes(y)){rect(0,y,W,1,ink);rect(0,y+1,W,1,'#836080')}
  for(let x=0;x<=W;x+=27)rect(x+w*(x-115)/80,y,1,1,'#392b49');
 }
 for(let i=0;i<80;i++)rect(rng(W),102+rng(31),2+rng(3),1,i%3?'#785871':petal);
 rect(0,130,W,4,ink);rect(0,130,W,1,'#8e6583');
 painted=level;
}
function head(style,blink){
 const fur=style?'#e7edf9':'#ffac5d',shade=style?'#9ea7c7':'#e56636',cloth=style?'#34c7ce':'#ee4149';
 // Ears, fur and cheeks.
 for(const x of [-14,6]){
  rect(x,-31,8,12,ink);rect(x+1,-33,5,13,ink);rect(x+2,-31,4,10,fur);rect(x+3,-29,2,7,'#f38c92');
 }
 rect(-10,-28,21,3,ink);rect(-14,-26,29,17,ink);rect(-16,-23,33,12,ink);
 rect(-12,-12,25,5,ink);rect(-13,-25,26,15,fur);rect(-14,-22,29,10,fur);rect(-9,-26,19,6,fur);
 for(const x of [-7,0,6])rect(x,-26,3,5,shade);
 rect(-10,-15,24,5,white);rect(-7,-14,17,5,white);rect(1,-20,7,8,white);
 for(const x of [-5,8]){
  if(blink)rect(x,-16,4,1,ink);
  else {rect(x,-19,4,6,ink);rect(x+1,-20,2,1,ink);rect(x+1,-18,1,2,white)}
 }
 rect(3,-15,3,2,'#853448');rect(4,-13,1,1,ink);rect(-10,-15,4,2,'#fa8584');rect(12,-15,3,2,'#fa8584');
 rect(-14,-25,28,4,ink);rect(-14,-24,28,2,cloth);rect(1,-26,6,5,ink);rect(2,-25,4,3,'#ffca57');rect(3,-24,2,1,white);
}
function fighter(x,side,t,active,guard,hit){
 const cloth=side?'#32bec9':'#ee3b4f',trim=side?'#a4feef':'#ff9650';
 c.save();c.translate(Math.round(x),102);c.scale(side?-1:1,1);
 rect(-17,5,34,3,'#2a1f40');rect(-11,8,23,1,'#39243b');
 const bounce=Math.round(Math.sin(t/345+side));
 for(let k=0;k<20;k++){
  const y=-10+Math.round(Math.sin(t/180+k/4)*2);
  rect(-11-k,y,1,5,ink);rect(-11-k,y+1,1,3,cloth);
 }
 rect(-10,-12,22,17,ink);rect(-8,-10,18,11,'#4b4876');rect(-7,-7,16,3,cloth);
 for(const x of [-11,4]){rect(x,0,9,6,ink);rect(x+1,2,7,2,white)}
 rect(-2,-6,6,5,ink);rect(-1,-5,4,3,'#ffcc4c');
 c.save();c.translate(0,bounce);
 head(side,hit||t%4200>4080);
 rect(-11,-10,24,5,ink);rect(-10,-9,22,3,cloth);rect(-8,-9,15,1,trim);
 c.restore();
 // Sword follows the raised hand, then arcs forward.
 const arm=active?1:0;
 rect(7,-6,10,7,ink);rect(9,-5,6,4,white);
 for(let k=0;k<22;k++){
  const u=15+Math.round(k*(arm ? .97 : .54)),v=-6-Math.round(k*(arm ? .18 : .86));
  rect(u-1,v-1,4,5,ink);
 }
 for(let k=0;k<21;k++){
  const u=15+Math.round(k*(arm ? .97 : .54)),v=-6-Math.round(k*(arm ? .18 : .86));
  rect(u,v,2,3,'#7ab6dd');rect(u,v,2,1,white);
 }
 rect(12,-8,6,5,ink);rect(13,-7,4,3,'#f4ad38');
 if(guard){
  c.globalAlpha=.25;dot(1,-12,26,'#60fffa');c.globalAlpha=1;
  for(let i=0;i<165;i++){
   const a=i*.038;rect(1+26*Math.cos(a),-12+26*Math.sin(a),2,2,i%5?'#65faff':white);
  }
  rect(17,-5,11,12,ink);rect(18,-4,9,10,'#1281ab');rect(20,-3,5,7,'#70f4ff');light(22,0,white);
 }
 c.restore();
}
function panel(v,x,y,t,f){
 c.save();c.translate(x,y);c.beginPath();c.rect(0,0,W,H);c.clip();c.drawImage(cache,0,0);
 for(let n=0;n<18;n++){
  const a=(n*53+t/67)%230,b=(n*31+t/52)%119;
  rect(a,b,2,1,'#ffe4b1');rect(a+1,b-1,2,1,'#e7839d');
 }
 const pose=v.pose;
 if(pose)f=Math.max(0,(pose.sample-12)/24);
 const attacks=v.events.filter(e=>e.kind==='H'||e.kind==='L');
 const swing=f<1?Math.sin(f*Math.PI):0;
 for(const i of [0,1]){
  const attack=attacks.find(e=>e.from===i),hurt=attacks.some(e=>e.to===i)&&(pose?pose.sample>=24&&!pose.guard:f>.32&&f<.85);
  const shift=(attack?31*swing:0)-(hurt?3:0);
  fighter(i?167-shift:63+shift,i,t,attack&&f>.18&&f<.86,v.shield[i],hurt);
 }
 if(pose&&pose.read){
  const ready=pose.guard,expired=pose.phase>=20;
  const col=ready?'#76fff6':expired?'#ef9181':'#ffdb7b';
  // Ice shards move out from the shield as it charges, then shatter away.
  for(let i=0;i<8;i++){
    const r=expired?31:ready?26:8+2*pose.phase;
    const a=i*Math.PI/4+pose.phase*.08,x=165+r*Math.cos(a),y=88+r*.84*Math.sin(a);
    if(expired){rect(x,y,2,2,'#a7d3da');continue}
    light(x,y,col);
  }
  rect(141,53,52,6,ink);
  rect(142,54,50,4,'#525278');
  rect(158,54,24,4,'#287970');
  rect(142+Math.min(47,2*pose.phase),53,3,6,col);
 }
 for(const e of attacks){
  if(f===1)continue;
  const dir=e.from?-1:1,tip=e.from?73:157;
  const col=pose?.guard?'#58efff':e.critical?'#ffbf31':e.from?'#58efff':'#ff8457';
  c.globalAlpha=Math.min(1,2*f,4*(1-f));
  for(let k=0;k<43;k++){
   const px=tip+dir*(k-39),py=65+Math.round(k*k/51);
   rect(px,py,3,7,col);rect(px,py+2,3,3,white);
  }
  for(let k=0;k<9;k++)light(tip+dir*Math.cos(k*3)*f*32,86+Math.sin(k*3)*f*30,col);
  c.globalAlpha=1;
 }
 for(let i=0;i<2;i++){
  const x=i?151:7;
  rect(x,6,72,7,ink);rect(x+1,7,70,5,'#63293f');
  const w=Math.ceil(70*v.hp[i]/R.cap);
  rect(x+1+(i?70-w:0),7,w,5,i?'#53e0ea':'#ff8956');rect(x+1+(i?70-w:0),7,w,1,white);
  if(v.shield[i])rect(x+1+(i?70-2*v.shield[i]:0),14,2*v.shield[i],3,'#7efff9');
 }
 c.restore();
}
function draw(now){
 if(painted!==state.level)landscape(state.level);
 c=ctx;
 const t=low.matches?0:now,f=low.matches?1:Math.min(1,(now-start)/560);
 rect(0,0,board.width,board.height,ink);
 panel(state.left,0,0,t,f);panel(state.right,narrow.matches?0:W+2,narrow.matches?H+2:0,t,f);
 previous=now;
 if(!document.hidden&&!low.matches)frame=requestAnimationFrame(tick);
}
function tick(now){if(now-previous<32)frame=requestAnimationFrame(tick);else draw(now)}
function paint(){
 if(!state)return;
 cancelAnimationFrame(frame);
 const width=narrow.matches?W:W*2+2,height=narrow.matches?H*2+2:H;
 if(board.width!==width||board.height!==height){board.width=width;board.height=height}
 draw(performance.now());
}
window.replayScene=(level,left,right)=>{
 if(!state||left!==state.left||state.right.line!==right.line)start=performance.now();
 state={level,left,right};paint();
};
narrow.addEventListener('change',paint);low.addEventListener('change',paint);
document.addEventListener('visibilitychange',paint);
})();
