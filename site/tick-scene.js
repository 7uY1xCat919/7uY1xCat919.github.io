(function(){
'use strict';
const board=document.getElementById('battle'),ctx=board.getContext('2d');
const sky=document.createElement('canvas');sky.width=384;sky.height=126;
const low=matchMedia('(prefers-reduced-motion: reduce)');
const ink='#211a39',lit='#fff7ca',gold='#ffc258',red='#f46446';
let c=ctx,seed=12,s,load,last=-100,began=-900,raf;
const random=n=>(seed=seed*16807%2147483647)%n;
function rect(x,y,w,h,p){c.fillStyle=p;c.fillRect(Math.round(x),Math.round(y),w,h)}
function disc(x,y,r,p){
 for(let k=-r;k<=r;k++){const w=Math.round(Math.sqrt(r*r-k*k));rect(x-w,y+k,2*w+1,1,p)}
}
function spark(x,y,w,p){rect(x-w,y,2*w+1,1,p);rect(x,y-w,1,2*w+1,p);rect(x,y,1,1,lit)}
function poly(p,...points){
 let bottom=-1000,top=1000;
 for(let i=1;i<points.length;i+=2){top=Math.min(top,points[i]);bottom=Math.max(bottom,points[i])}
 for(let y=top;y<bottom;y++){
  const cross=[];
  for(let i=0;i<points.length;i+=2){
   const j=(i+2)%points.length,x1=points[i],y1=points[i+1],x2=points[j],y2=points[j+1];
   if((y>=y1)===(y>=y2))continue;
   cross.push(Math.round(x1+(x2-x1)*(y-y1)/(y2-y1)));
  }
  cross.sort((a,b)=>a-b);
  for(let i=0;i<cross.length;i+=2)rect(cross[i],y,cross[i+1]-cross[i],1,p);
 }
}
function mirror(x,y,dir,fn){
 c.save();c.translate(Math.round(x),Math.round(y));c.scale(dir,1);fn();c.restore();
}
function tower(x,y){
 const shadow='#232449',roof='#30335e',stone='#494975';
 rect(x-11,y,22,55,shadow);rect(x-8,y,11,55,stone);
 for(let a=-7;a<11;a+=6)rect(x+a,y+2,3,7,gold);
 for(let h=0;h<2;h++){
  rect(x-13,y+h*14-2,26,4,shadow);rect(x-12,y+h*14-2,21,1,'#8881a8');
 }
 poly(shadow,x-16,y-1,x-8,y-12,x,y-30,x+8,y-12,x+16,y-1);
 poly(roof,x-13,y-3,x-5,y-13,x,y-28,x+4,y-3);
 poly('#6780ab',x-13,y-3,x-5,y-13,x,y-28,x-2,y-12);
 rect(x,y-36,1,11,shadow);rect(x,y-36,9,5,'#ee5364');
 spark(x,y-37,1,lit);
}
function background(level){
 c=sky.getContext('2d');seed=70+level;
 const tint=[['#182459','#303d81','#575496','#bd678c','#f69372'],['#10284d','#1d4675','#417d98','#58acb5','#fabc80'],['#301d52','#5b3477','#9f4065','#cd5e62','#ffad72'],['#1d1c3c','#453268','#94425f','#f0664c','#ffd278']][level];
 tint.forEach((p,i)=>rect(0,i*14,384,14,p));
 for(let i=0;i<65;i++)rect(random(384),random(38),random(2)+1,1,'#ebdcef');
 for(let i=0;i<55;i++){
  const y=16+random(47);rect(random(384)-10,y,4+random(30),1+random(3),tint[Math.floor(y/14)-1]);
 }
 disc(80,22,15,'#b7c4ea');disc(80,21,14,'#ffecc0');
 disc(74,18,3,'#ffe4ac');disc(82,24,5,'#ffdf9b');rect(59,28,29,2,'#c491b6');
 for(let i=0;i<3;i++)for(let x=0;x<384;x++){
  const n=Math.round(Math.sin(x*.081+i)*8+Math.cos(x*.17)*3);
  const y=50+9*i+n+random(3);rect(x,y,1,50,['#82587e','#504974','#37335e'][i]);
 }
 for(let x=0;x<384;x+=15){
  const y=random(16)+53;rect(x,y,15,32,'#282847');poly('#272344',x-3,y,x+7,y-9,x+18,y);
  for(let k=0;k<3;k++)rect(x+k*4+2,y+2,2,3,random(2)?gold:red);
 }
 for(const x of [19,130,258,365])tower(x,x>20&&x<360?49:40);
 rect(0,72,384,16,'#252344');
 for(let x=0;x<384;x+=10)rect(x,68,6,7,'#292646');
 for(let x=0;x<384;x+=9)rect(x,72,8,3,'#4d4870');
 rect(0,82,384,44,'#3a3655');
 for(let i=0;i<9;i++)for(let x=(i%2?0:-24);x<384;x+=38){
  const y=82+i*6;rect(x,y,37,5,['#555276','#656286','#686285'][random(3)]);rect(x+1,y,32,1,'#807aa1');
  rect(x+random(26),y+3,7,1,'#454562');
 }
 for(const x of [6,114,270,378]){
  rect(x-3,62,6,19,ink);rect(x-5,61,10,4,'#733c55');
  poly(red,x-4,61,x-6,54,x-1,55,x+3,45,x+5,60);poly(gold,x-3,61,x,53,x+3,61);
 }
 c=ctx;
}
function monster(t){
 const breathe=Math.round(2*Math.sin(t*3)),blink=t%4>3.82;
 for(const dir of [-1,1])mirror(192,86,dir,()=>{
  // The folded wings frame the head, its copper horns and the molten eyes.
  poly(ink,0,-15,38,-50,91,-64,81,-43,90,-30,67,-29,76,-12,51,-19,39,-5,0,3);
  poly('#803454',18,-16,40,-47,86,-61,76,-42,85,-33,60,-32,69,-17,49,-23);
  poly('#c94a49',32,-32,49,-46,84,-58,66,-40,54,-39,62,-28,51,-31);
  poly('#f38a51',33,-38,47,-49,87,-62,67,-51);
  poly(ink,36,-28,62,-50,51,-35,64,-29);
  poly(ink,0,-32,38,-26,53,-5,46,14,0,16);
  poly('#723750',0,-24,39,-20,50,1,40,11,0,11);
  poly('#c65542',0,-11,19,-16,17,-4,8,2,0,3);
  poly(gold,0,-8,12,-12,8,-4,0,-1);
  mirror(0,breathe,1,()=>{
   poly(ink,0,-59,27,-60,50,-79,49,-56,36,-37,44,-24,30,-23,19,-10,0,-6);
   poly('#872c47',0,-56,29,-56,47,-74,46,-56,33,-38,39,-27,28,-26,18,-14,0,-9);
   poly('#cc453c',0,-55,30,-51,31,-39,37,-29,29,-31,24,-24,16,-18,0,-17);
   poly('#e98a3e',18,-51,35,-57,48,-76,44,-55,32,-44);
   poly('#ffda69',18,-51,36,-59,48,-76,39,-56,27,-47);
   poly(lit,34,-58,48,-76,43,-63);
   poly(ink,0,-66,10,-54,6,-43,0,-39);
   poly(red,0,-63,7,-54,0,-42);
   poly(lit,0,-60,4,-54,0,-49);
   poly('#802142',0,-41,9,-43,28,-48,23,-29,11,-24,0,-28);
   poly(ink,5,-36,29,-45,25,-31,16,-27,7,-30);
   if(!blink){
    poly(gold,7,-34,27,-42,24,-33,17,-30,10,-31);
    poly(lit,8,-34,21,-38,17,-32,11,-32);
   }
   poly('#ed6741',0,-33,7,-28,19,-25,21,-17,9,-12,0,-14);
   rect(4,-25,3,2,ink);
   poly(ink,0,-21,17,-22,13,-15,0,-16);
   poly(lit,11,-21,16,-21,13,-15);
  });
  // Fists anchor to the stone bridge.
  poly(ink,19,14,20,0,31,-13,48,-11,60,1,60,13);
  poly('#aa3b45',22,10,24,-1,33,-10,47,-9,56,2,56,10);
  poly(red,25,-2,34,-10,46,-9,52,-3,39,-6);
  for(let x=24;x<53;x+=11){
   poly(ink,x-1,14,x+2,1,x+9,-1,x+10,14);
   poly('#e89960',x+1,11,x+4,3,x+7,2,x+8,11);
   rect(x+4,4,2,4,lit);
  }
 });
}
function cat(x,y,wool,armor,dir,large,phase){
 mirror(x,y,dir,()=>{
  if(large)c.scale(2,2);
  const swing=phase<.8;
  // Flared ears, white muzzle, marching boots, cloak and a steel blade.
  rect(-7,-1,14,2,'#272540');rect(-4,-6,9,6,ink);rect(-3,-5,7,3,armor);
  rect(-6,-11,13,7,ink);rect(-5,-13,3,4,ink);rect(4,-13,2,4,ink);
  rect(-4,-12,1,3,wool);rect(4,-12,1,3,wool);
  rect(-5,-10,11,5,wool);rect(-2,-7,7,2,lit);
  rect(-1,-9,1,2,ink);rect(4,-9,1,2,ink);rect(2,-7,1,1,ink);
  rect(-5,-5,10,2,armor);rect(-7,-4,4,2,armor);rect(0,-4,2,1,gold);
  rect(-5,-7,2,1,'#ed977c');
  rect(5,-4,2,2,gold);rect(5,-6,4,1,'#ffb455');
  if(swing){
   rect(7,-8,2,3,'#75bae8');rect(7,-10,1,4,lit);rect(8,-11,1,3,lit);
  }else{
   rect(7,-6,6,2,'#bce4ff');rect(9,-7,3,1,lit);
  }
 });
}
function paint(now){
 const wave=s.t,win=s.result==='win',failed=s.result&&!win;
 const t=low.matches||failed?0:now/1000,phase=low.matches?1:Math.min(1,(now-began)/620);
 c.drawImage(sky,0,0);
 for(const dir of [-1,1]){
  mirror(192,0,dir,()=>{
   rect(142,33,2,52,ink);rect(143,34,1,51,gold);
   const shade=dir===1?'#8c4294':'#196c9d';
   for(let x=0;x<35;x++){
    const y=35+Math.round(Math.sin(x/7+t*3)*2);
    rect(144+x,y,1,18-Math.max(0,9-Math.abs(x-35)-2),shade);
    rect(144+x,y,1,1,gold);rect(144+x,y+15,1,1,gold);
   }
   spark(157,43,4,lit);spark(143,32,2,gold);
   for(let i=0;i<12;i++)cat(72+10*i,81+(i%3),i%2?'#c5dbef':'#ecad75','#67b7f9',-1,false,(t+i)%1);
  });
 }
 if(!win)monster(failed?0:t);
 else{
  for(const dir of [-1,1])mirror(192,74,dir,()=>{
   poly(ink,12,-21,42,-30,39,-16,30,-11,35,-11,28,0,10,6);
   poly(gold,12,-19,39,-27,36,-19,25,-10,31,-10,24,-2,10,3);
   poly(lit,15,-16,38,-26,32,-21,20,-12);
  });
  rect(171,94,42,5,ink);rect(174,93,36,3,'#ba5953');rect(181,89,22,4,gold);
  disc(192,68,23,ink);disc(192,68,21,'#bc564b');disc(192,66,19,gold);disc(192,66,15,'#dd7948');
  for(const x of [-10,-4,4,10])disc(192+x,Math.abs(x)>5?64:59,3,lit);
  disc(192,71,6,lit);disc(188,73,4,lit);disc(196,73,4,lit);
  spark(207,51,5,lit);spark(172,73,3,lit);
 }
 for(const dir of [-1,1]){
  for(let row=0;row<2;row++)for(let i=0;i<8;i++){
   const x=192+dir*(70+i*16+row*4);
   cat(x,95+row*12+(i%2)*2-Number(Math.sin(i*11+row+t*6)>.5),['#e69865','#fff3ce','#a0bbdd'][i%3],dir===1?'#bf78d6':'#59b3cd',-dir,false,(t+i/7)%1);
  }
  cat(192+dir*83,119,'#ffab5d',dir===1?'#af67d8':'#40bcea',-dir,true,t%1);
  for(let i=0;i<4;i++)cat(192+dir*(115+i*22),122,i%2?'#ffffd5':'#f3ac7e',dir===1?'#9a74d6':'#46afeb',-dir,false,(t+i/7)%1);
  if(!failed&&!win)for(let n=0;n<3;n++){
   const a=(t*.8+n/3)%1,x=192+dir*(133-a*100),y=91-25*a-11*Math.sin(a*3.14);
   rect(x,y,7,2,'#599ee7');spark(x,y,2,'#a3fcff');
  }
 }
 for(let i=0;i<(win?66:32);i++){
  const x=((i*177+7)%384)+3*Math.sin(i+2*t),y=110-(i*41+t*22)%111;
  if(i%6===0)spark(x,y,1,gold);else rect(x,y,1,2,win?['#4cfbe1',gold,'#f999bb'][i%3]:gold);
 }
 if(failed||load>10){
  c.globalAlpha=failed?.27:.11;rect(0,0,384,126,'#ff2929');c.globalAlpha=1;
  for(let j=0;j<4;j++)rect(0,j*35+10,384,1,'#ffa377');
  if(failed){
   rect(178,73,28,26,ink);rect(180,75,24,22,'#c33b47');
   rect(185,79,5,14,lit);rect(194,79,5,14,lit);
  }
 }
 if(phase<1&&!failed){
  for(let n=0;n<15;n++)spark(192+Math.sin(4*n)*(16+phase*64),66+Math.cos(4*n)*(11+phase*46),Math.ceil((1-phase)*3),lit);
 }
 for(let i=0;i<stageCount();i++){
  const x=192+10*(i-(stageCount()-1)/2);
  rect(x-5,112,10,8,ink);rect(x-4,113,8,6,i<wave-1||win?'#4a3d63':red);
 }
}
function stageCount(){return window.TickEngine.levels[s.level].waves.length}
function tick(now){
 raf=0;
 if(last<0||now-last>48){paint(now);last=now}
 if(!low.matches&&(!s.result||s.result==='win')&&!document.hidden&&!document.querySelector('dialog').open)raf=requestAnimationFrame(tick);
}
function refresh(){
 if(raf)cancelAnimationFrame(raf);
 last=-100;tick(performance.now());
}
window.TickScene={
 set(next,ms){if(s?.level!==next.level)background(next.level);if(s!==next)began=-900;s=next;load=ms;refresh()},
 fire(){began=performance.now();refresh()}
};
low.addEventListener('change',refresh);
document.addEventListener('visibilitychange',refresh);
document.querySelector('dialog').addEventListener('close',refresh);
})();
