// Original pixel scene. Landscape and depots are cached per timetable.
(function(){
'use strict';
const W=432,H=142,mid=[72,216,360],ink='#312038',cream='#fff4c1';
const canvas=document.getElementById('valley'),ctx=canvas.getContext('2d');
const bg=document.createElement('canvas');bg.width=W;bg.height=H;
let c,seed,back=-1,state,chosen=0,clock=0,from=14,x=14,travel=0,frame=0;
const low=matchMedia('(prefers-reduced-motion: reduce)');
function rect(x,y,w,h,k){c.fillStyle=k;c.fillRect(x|0,y|0,w,h)}
function disc(x,y,r,k){
 for(let n=-r;n<=r;n++){
   const a=Math.round(Math.sqrt(r*r-n*n));rect(x-a,y+n,2*a+1,1,k);
 }
}
const rand=n=>(seed=seed*16807%2147483647)%n;
function cloud(x,y,w,col){
 rect(x,y,w,2,col);rect(x+4,y-3,w-11,3,col);rect(x+w*.28,y-5,w*.3|0,2,col);
 rect(x+w*.36,y-7,w*.15|0,2,col);rect(x-6,y+3,8,1,col);
}
function pine(x,y,h,a,b){
 rect(x-1,y-h,3,h,a);
 for(let n=0;n<4;n++){
  const t=y-h+n*Math.floor(h*.16);
  for(let k=0;k<h*.35;k++){
    const d=(k*.5+n)|0;rect(x-d,t+k,2*d+1,1,a);
    rect(x-d,t+k,Math.ceil(d*.7),1,b);
  }
 }
}
function cat(x,y,color,hat){
 const rows=[
 '  xx        xx  ','  xox      xox  ','  xppxxxxxxppx  ',' xxopoooooopoxx ',
 ' xoooiooiooooox ','xooowwoooowwooox','xoowxxwwwwxxwoox','xwowxxwwwwxxwowx',
 'xwppwwwrrwwwppwx',' xwwwwxxxxwwwwx ','  xxxwwwwwwxxx  ','  xccxxxxxxccx  ',
 '  xwwwccccwwwx  ','  xxxxxxxxxxxx  '];
 const palette={x:ink,o:color,p:'#f79386',w:cream,c:hat,r:'#c05a56',i:'#ce6943'};
 rows.forEach((row,i)=>[...row].forEach((p,j)=>{if(palette[p])rect(x+j,y+i,1,1,palette[p])}));
}
function depot(x,i){
 const [roof,shine,shade]=[['#db523e','#ff9755','#902945'],['#32867e','#71d8a4','#215263'],['#89519c','#cf8ab4','#513665']][i];
 c.save();c.translate(x,0);
 // Station platform, ivory plaster and timber beams.
 rect(-40,68,80,33,ink);rect(-38,70,76,29,'#bc6849');rect(-37,72,74,24,'#ffe4a2');
 for(let k=-37;k<36;k+=8)rect(k,75,1,19,'#ebac70');
 for(const j of [-37,-18,14,33]){rect(j,72,4,26,'#804449');rect(j,73,1,23,'#ffc27d')}
 for(const j of [-32,20]){
  rect(j,79,12,16,ink);rect(j+1,80,10,14,'#9b5260');rect(j+2,81,8,12,'#ffbe61');
  rect(j+2,81,8,5,cream);rect(j+5,80,2,14,'#85434a');rect(j,86,11,1,'#85434a');
  rect(j-1,94,14,2,ink);
 }
 rect(-14,76,28,21,ink);rect(-12,78,24,15,'#703e51');rect(-11,79,22,14,'#945158');
 cat(-8,80,['#fb9c48','#b9a4c5','#efa966'][i],roof);
 rect(-15,94,30,5,ink);rect(-14,95,28,2,'#da8651');
 rect(-33,50,9,14,ink);rect(-32,50,6,11,'#ae544a');rect(-34,48,12,5,ink);rect(-33,49,10,2,'#dc7b58');
 // Roof tiles and clock tower.
 for(let j=0;j<16;j++){
  const w=32+Math.floor(j*.8);
  rect(-w-2,54+j,2*w+4,1,ink);
  if(j>1)rect(-w,54+j,2*w,1,j%4===2?shine:j%4===1?shade:roof);
 }
 for(let j=-32;j<38;j+=5)rect(j,57,1,12,shade);
 rect(-46,70,92,5,ink);rect(-44,70,88,2,shine);rect(-42,72,84,1,shade);
 for(let j=0;j<18;j++){
   rect(-j-2,41+j,j*2+4,1,ink);
   if(j>=3)rect(-j+1,41+j,2*j-2,1,shine);
   if(j>=5)rect(-j+4,41+j,j*2-8,1,shade);
 }
 rect(-15,59,30,14,ink);rect(-13,58,26,13,roof);
 disc(0,63,10,ink);disc(0,63,8,'#e6a153');disc(0,63,7,cream);
 rect(-1,58,2,6,ink);rect(0,62,4,2,ink);
 for(const j of [-22,22]){rect(j-2,74,5,5,ink);rect(j-1,75,3,3,'#fff7ac')}
 for(const j of [-44,37]){rect(j,94,9,6,ink);rect(j+1,94,7,4,roof);disc(j+4,91,5,'#276054');disc(j+2,89,3,'#76ab56');rect(j+2,88,2,1,'#ffeb7b')}
 rect(-48,99,96,5,ink);rect(-46,100,92,2,'#d08a5f');
 c.restore();
}
function landscape(level){
 c=bg.getContext('2d');seed=503;
 const sky=[
 ['#7fcbd8','#9ededa','#cae7b8','#ffedac','#fff9d0','#94b990','#5a9180','#23605e','#437356'],
 ['#c56689','#ed8081','#ff996a','#ffcb7d','#ffe498','#d9806d','#ac586b','#573857','#965461'],
 ['#22264f','#38396f','#545190','#9673a7','#ac84ac','#625689','#443e73','#2c3157','#41446b']
 ][level];
 rect(0,0,W,H,sky[0]);
 for(let n=1;n<4;n++)rect(0,13*n+4,W,78,sky[n]);
 if(level===2)for(let a=0;a<68;a++)rect(rand(W),rand(50),1,1,cream);
 disc(286,29,18,sky[4]);disc(286,29,15,cream);
 if(level===2)disc(291,25,13,sky[1]);
 for(const [a,b,d] of [[-8,12,46],[82,24,66],[169,11,35],[238,36,49],[321,17,57],[382,32,55]])cloud(a,b,d,sky[4]);
 for(let z=0;z<2;z++){
  for(let a=0;a<W;a++){
    const y=49+17*z+(Math.sin(a*.032+z*3)*8+Math.sin(a*.12+z*2)*3+Math.cos(a*.06)*5)|0;
    rect(a,y,1,H-y,sky[5+z]);
    if(a%3===0)rect(a,y-3,1,4,sky[5+z]);
  }
 }
 for(let a=-8;a<W;a+=7)pine(a,94,22+rand(31),sky[7],sky[8]);
 rect(0,92,W,10,sky[8]);rect(0,102,W,4,ink);rect(0,102,W,2,'#cf8d65');
 for(let n=0;n<140;n++){
  const a=rand(W),b=94+rand(7);
  rect(a,b,2,1,['#94b755','#ffd15e','#ff8667'][n%3]);
 }
 mid.forEach(depot);
 if(level===2){
   for(const u of mid){
     for(const dx of [-27,25]){
       c.globalAlpha=.12;disc(u+dx,85,12,'#fff294');
       c.globalAlpha=.15;disc(u+dx,85,8,'#fff294');
     }
   }
   c.globalAlpha=1;
 }
 rect(0,106,W,36,'#82454b');
 for(let a=0;a<W;a+=12){rect(a,106,1,12,'#a65d4d');rect(a+1,106,1,12,'#583446')}
 rect(0,116,W,14,ink);rect(0,117,W,2,'#faaf68');rect(0,121,W,1,'#91646a');
 for(let a=-5;a<W;a+=10){rect(a,122,6,4,'#703f42');rect(a,122,5,1,'#be7256')}
 rect(0,130,W,12,sky[7]);
 for(let a=-5;a<W+6;a+=4){
  const y=132+rand(8);disc(a,y,5,sky[7]);disc(a-1,y,3,sky[8]);
  if(rand(4)===0)rect(a-2,y-2,2,2,'#ffc55c');
 }
 back=level;
}
function wheels(a,t){
 disc(a,111,6,ink);disc(a,111,4,'#ce5741');disc(a,111,2,'#fac663');rect(a+2*Math.cos(t),111+2*Math.sin(t),2,2,ink);
}
function train(cx,t,direction,moving){
 c.save();c.translate(cx|0,0);c.scale(direction,1);
 // Luggage wagon attached behind the locomotive.
 rect(-63,92,32,17,ink);rect(-61,94,28,13,'#3d8281');rect(-60,96,26,5,'#8e4f4c');
 for(let j=-59;j<-34;j+=9){rect(j,96,7,6,ink);rect(j+1,97,5,4,'#ffd579')}
 rect(-65,90,36,4,ink);rect(-63,89,32,3,'#7df0bf');rect(-60,104,26,1,'#b6ffc3');
 rect(-41,106,19,3,ink);
 const r=moving?t/38:0;
 wheels(-56,r);wheels(-39,r);
 // Engine, cab, copper fittings, driver and animated rods.
 rect(-26,83,25,24,ink);rect(-24,84,21,23,'#d9443d');rect(-23,86,19,15,ink);
 cat(-22,87,'#ea813d','#409491');
 rect(-28,80,29,5,ink);rect(-26,80,25,2,'#ffb34e');rect(-24,79,21,2,'#de5648');
 rect(-3,92,26,15,ink);rect(-1,94,21,11,'#32455b');rect(0,95,18,2,'#678793');
 rect(3,94,2,12,'#fbb653');rect(13,94,2,12,'#fbb653');
 rect(9,81,9,13,ink);rect(7,79,13,5,ink);rect(7,80,13,2,'#f5a144');rect(11,85,2,6,'#be5a40');
 rect(-27,104,53,5,ink);rect(-26,105,50,2,'#ee6d3c');rect(-25,101,22,2,'#ffba4d');
 disc(21,98,4,ink);disc(21,98,2,cream);wheels(-17,r);wheels(-4,r);wheels(9,r);
 rect(-18+2*Math.cos(r),110+2*Math.sin(r),28,2,'#ffd173');
 for(let k=0;k<4;k++)rect(21,109+k*2,6+k,2,k%2?'#a23b40':'#ff9f48');
 for(let n=0;n<3;n++){
  const f=(n/3+t/1850)%1;
  const u=Math.round(14-f*(moving?34:14)),v=74-Math.round(f*29);
  c.globalAlpha=1-f*.95;disc(u,v,2+n,'#fff3d8');disc(u-3,v-1,2,'#fff3d8');
 }
 c.restore();
}
function draw(now){
 frame=0;
 if(back!==state.run)landscape(state.run);
 c=ctx;c.drawImage(bg,0,0);
 const t=low.matches?0:now;
 if(state.run===2){
  for(let a=0;a<24;a++){
   const fx=a*131%W+Math.cos(a+t/1400)*6,fy=41+(a*31)%58+Math.sin(a+t/950)*5;
   c.globalAlpha=.5+.4*Math.cos(a+t/550);rect(fx,fy,1,1,'#fff997');
  }
  c.globalAlpha=1;
 }
 const target=mid[chosen]+9;
 const f=low.matches?1:Math.min(1,(now-travel)/530);
 x=from+(target-from)*f*(2-f);
 for(const [i,s] of state.stations.entries()){
   const u=mid[i]+52;
   rect(u-1,75,3,29,ink);rect(u-5,68,11,14,ink);
   disc(u,74,3,s.hold?'#ffa25d':Rail.alarm(s)?'#ff464c':s.rate?'#89ff91':'#867886');
   rect(u-1,72,2,1,cream);
   if(i===chosen){
     const y=18+Math.round(Math.sin(t/250)*2);
     for(let k=0;k<10;k++){
       rect(mid[i]-10+k,y+k,21-k*2,2,ink);
       if(k>1&&k<8)rect(mid[i]-7+k,y+k,15-k*2,1,'#ffce4a');
     }
   }
 }
 train(x,t,chosen===2||from<=target?1:-1,f<1);
 clock=now;
 if(!low.matches&&!document.hidden)frame=requestAnimationFrame(animate);
}
function animate(now){if(now-clock<45){frame=requestAnimationFrame(animate);return}draw(now)}
function start(){cancelAnimationFrame(frame);draw(performance.now())}
window.railScene=(g,i)=>{
 if(state&&i!==chosen){from=x;travel=performance.now()}
 else if(!state){from=mid[i]+9}
 chosen=i;state=g;start();
};
low.addEventListener('change',()=>state&&start());
document.addEventListener('visibilitychange',()=>state&&start());
})();
