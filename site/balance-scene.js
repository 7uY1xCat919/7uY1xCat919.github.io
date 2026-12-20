(function(){
'use strict';
const canvas=document.getElementById('battle'),c=canvas.getContext('2d');
const w=canvas.width,h=canvas.height,night='#211830',gold='#ffc85d',peach='#fff4ca';
const colors=['#ff8251','#79e2ff','#dc9aff'];
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
c.imageSmoothingEnabled=false;
function rect(x,y,a,b,k){
 c.fillStyle=k;c.fillRect(Math.round(x),Math.round(y),Math.round(a),Math.round(b));
}
function star(x,y,d,k){
 rect(x-d,y,2*d+1,1,k);rect(x,y-d,1,2*d+1,k);rect(x,y,1,1,peach);
}
function circle(x,y,d,k){
 for(let i=-d;i<=d;i++){
  const a=Math.round(Math.sqrt(d*d-i*i));rect(x-a,y+i,2*a+1,1,k);
 }
}
function sprite(rows,p,x,y,z=1){
 rows.forEach((row,j)=>{
  for(let i=0;i<row.length;i++)if(p[row[i]])rect(x+i*z,y+j*z,z,z,p[row[i]]);
 });
}
function mirror(i){
 c.save();if(i){c.translate(w,0);c.scale(-1,1)}
}
function tower(x,y,z){
 rect(x,y-6,1,8,'#573351');
 for(let i=0;i<3;i++){
  const r=z+i*2;
  rect(x-r+3,y+1,2*r-5,6,'#713550');
  for(let j=3-r;j<=r-3;j+=3)rect(x+j,y+3,1,2,'#ffb071');
  for(let j=0;j<4;j++)rect(x-r+2*j,y+2-j,2*r+1-4*j,1,'#543050');
  rect(x-r,y+1,2,1,'#543050');rect(x+r-1,y+1,2,1,'#543050');
  y+=7;
 }
}
function backdrop(){
 const sky=['#532e64','#704077','#92517c','#ae5680','#c7607a','#dc6c76','#eb7872','#f78e75','#ffa56f','#ffc577','#ffd883','#ffe498'];
 sky.forEach((k,i)=>rect(0,10+6*i,w,6,k));
 circle(180,54,27,'#ffa978');circle(180,54,24,'#ffdc81');circle(180,54,22,'#fff3ad');
 for(let i=0;i<18;i++){
  const x=14+(i*89)%320,y=24+(i*23)%43;
  rect(x,y,16+i%4*5,1,'#ffc588');rect(x+6,y-2,13,2,'#ffad83');
 }
 for(let i=0;i<3;i++){
  for(let x=0;x<w;x+=2){
   const y=60+i*8-Math.round((Math.sin(x*.058+i)+Math.cos(x*.022+i*.7)*.75+Math.cos(x*.3)*.15)*8);
   rect(x,y,2,96-y,['#ce6374','#934969','#66385d'][i]);
  }
 }
 for(let i=0;i<2;i++){
  mirror(i);
  tower(45,42,8);tower(123,56,6);tower(17,47,7);
  for(let j=0;j<25;j++){
   const x=j*7,y=71-(3*j+i)%5;
   rect(x,y,7,13,'#4e3053');rect(x-1,y,9,2,'#352a50');
   rect(x+1,y+4,2,2,'#feaf70');rect(x+5,y+4,1,2,'#fa986b');
  }
  // Layered eaves, brass bells and lanterns.
  for(let j=0;j<6;j++){
   const end=86-j*10;
   rect(0,16+j*2,end,2,['#34203d','#622843','#ae404b','#fc9158','#653040','#321d36'][j]);
  }
  rect(7,27,10,57,night);rect(9,27,6,57,'#8e343f');rect(12,27,2,57,'#dd5650');
  rect(19,27,6,59,night);rect(20,27,3,59,'#b34847');
  for(const y of [28,33,68,81]){
   rect(4,y,24,5,night);rect(5,y+1,21,2,'#e57049');rect(6,y+1,19,1,gold);
  }
  for(let j=0;j<3;j++){
   const x=34+j*15,y=33-j*4;
   rect(x,19,1,y-18,night);rect(x-2,y-1,5,3,night);
   circle(x,y+6,6,night);circle(x,y+6,5,'#e84542');
   rect(x-3,y+2,7,9,'#ff913d');rect(x-1,y+2,3,9,'#ffe789');
   rect(x-4,y+3,9,1,gold);rect(x-4,y+9,9,1,gold);
   rect(x-2,y+12,5,2,night);rect(x,y+14,1,4,gold);
   star(x,y+18,1,peach);
  }
  // Wind-bent plum tree.
  for(let j=0;j<32;j++){
   const x=3*j,y=13+Math.round(j*.36+3*Math.sin(j*.4));
   rect(x,y,5,3,night);
   circle(x,y-1-(j*7%5),3+j%3,'#af3860');
   circle(x,y-2-(j*7%5),2+j%3,'#ed5174');
   rect(x-1,y-4-(j*7%5),3,2,'#ff9c98');
  }
  for(let j=0;j<16;j++){
   const x=26+j*9,y=17+Math.floor(7*Math.sin(j/16*Math.PI));
   rect(x,y,9,1,'#95384f');
   if(j%2===0)for(let a=0;a<6;a++)rect(x+a/2,y+1+a,6-a,1,j%4?'#f0a546':'#e64c53');
  }
  c.restore();
 }
 // Lacquered guard rail and a circular inlay on the roof tiles.
 rect(0,80,w,10,'#522140');
 for(let j=0;j<=18;j++){
  const x=j*20;
  rect(x-2,73,5,16,night);rect(x-1,73,3,13,'#ba4c49');rect(x-1,74,1,10,gold);
  rect(x-3,72,7,3,night);rect(x-2,72,5,2,'#ff9254');
 }
 for(const y of [76,84]){
  rect(0,y,w,5,night);rect(0,y+1,w,3,'#c34b45');rect(0,y+1,w,1,'#ffad63');
 }
 rect(0,89,w,31,'#35203f');
 for(let j=0;j<5;j++)for(let i=-1;i<13;i++){
  const x=i*32-(j%2)*16,y=90+j*6;
  rect(x,y,31,5,['#78425d','#86435b','#6b3857'][(i+j+3)%3]);
  rect(x,y,31,1,'#ab5c64');rect(x+4,y+2,5+i%3,1,'#925169');
 }
 for(const [a,b,k] of [[104,13,'#402443'],[101,12,'#f19859'],[93,11,'#763552'],[84,10,'#e18450'],[82,9,'#84354a']]){
  for(let y=-b;y<=b;y++){
   const dx=Math.round(a*Math.sqrt(1-(y/b)**2));rect(180-dx,102+y,dx*2+1,1,k);
  }
 }
 for(let y=-5;y<=5;y++){
  const a=6*(5-Math.abs(y));
  rect(180-a,102+y,2*a+1,1,'#f5a355');rect(180-a/2,102+y,a+1,1,'#a74048');
 }
 // The school crest.
 const mark='#924241';
 for(const i of [-1,1]){circle(180+9*i,52,3,mark);circle(180+4*i,46,3,mark)}
 circle(180,57,5,mark);circle(176,59,4,mark);circle(184,59,4,mark);
}
const fur=[
 '..##...........##..',
 '.#aa#.........#aa#.',
 '.#apa#########apa#.',
 '.#appaaabbabbaaap#.',
 '.#aaaaaaabbaaaaaa#.',
 '.#aabaaaaaafaaaaa#.',
 '#aaaaaaafffffffaaa#',
 '#abbaaffffffffffaa#',
 '#aaaaff##fffffff###',
 '#aaafff#wfffffff#w#',
 '#abafff##fffpfff###',
 '#aafppfffff#f#fppf#',
 '.#ffffff##f#f##ff#.',
 '..##ffffff###ff##..',
 '....###########....'
];
function fighter(x,y,i,side,action,won,lost,blink){
 c.save();c.translate(Math.round(x),Math.round(y));c.scale(side?-1:1,1);
 const a=['#ff9c4a','#92bfee','#ffdca4'][i],b=['#ce542d','#526aaf','#cf8846'][i];
 const cloth=['#e3403d','#4189cc','#a554d9'][i],shadow=['#93263d','#33468c','#4b307d'][i];
 const p={'#':night,a,b,w:'#fff',p:'#ff929b',f:'#fff3db'};
 // Tail, boots, embroidered split coat and sash.
 for(let q=0;q<13;q++){
  const xx=-10-q*1.5,yy=-9+Math.round(4*Math.sin(q*.37))-q;
  rect(xx-3,yy-3,8,8,night);
 }
 for(let q=0;q<13;q++){
  const xx=-10-q*1.5,yy=-9+Math.round(4*Math.sin(q*.37))-q;
  rect(xx-1,yy-1,5,4,q%5<3?a:b);
 }
 for(const dx of [-14,4]){
  rect(dx,-7,12,8,night);rect(dx+2,-5,8,4,p.f);rect(dx+6,-3,2,2,a);
 }
 rect(-15,-25,31,20,night);rect(-13,-24,27,17,shadow);
 rect(-10,-22,20,14,cloth);rect(-1,-18,5,10,shadow);
 rect(-13,-14,27,4,night);rect(1,-14,6,4,gold);
 rect(-4,-20,11,4,peach);rect(0,-18,4,4,gold);
 for(let j=0;j<8;j++){
  const yy=-21+Math.round(3*Math.sin(j*.72+action*2));
  rect(-13-j*3,yy,4,6,night);rect(-13-j*3,yy,4,3,cloth);
 }
 const face=fur.slice();
 if(lost||blink||won){
  face[8]='#aaaafffffffffffaa#';face[9]='#aaaff###ffffff####';
  face[10]=won?'#abaff#ff#ffpff#ff#':'#abaffffffffpfffff#';
 }
 sprite(face,p,-18,-48,2);
 // Distinct silhouettes: ribbon, crested helmet, pointed hat.
 if(i===0){
  rect(-17,-38,36,5,night);rect(-16,-37,34,3,cloth);rect(3,-38,6,5,gold);
  for(let q=0;q<6;q++){rect(-19-q*2,-41-q,5,4,cloth);rect(-19-q*2,-37+q,5,3,shadow)}
 }else if(i===1){
  rect(-12,-45,26,8,night);rect(-10,-44,22,6,shadow);
  rect(-16,-40,35,6,night);rect(-14,-38,31,2,colors[i]);
  for(let q=0;q<6;q++){rect(-3+q,-46+q,16-2*q,2,gold);rect(q,-46+q,10-2*q,2,cloth)}
  star(5,-44,4,peach);
 }else{
  for(let j=0;j<10;j++){
   rect(-14+j,-44-j*2,27-2*j,3,night);rect(-12+j,-44-j*2,23-2*j,2,shadow);
  }
  rect(-20,-45,43,6,night);rect(-18,-44,39,3,cloth);rect(-12,-48,25,3,gold);star(0,-56,3,gold);
 }
 rect(-14,-20,10,9,night);rect(-12,-18,6,5,p.f);
 c.translate(Math.round(6*action),0);
 if(i===0){
  for(let j=0;j<21;j++){
   const xx=18+j,yy=-16-j-((j*j)>>6)+Math.round(j*action);
   rect(xx-1,yy-1,6,8,night);
  }
  for(let j=0;j<21;j++){
   const xx=18+j,yy=-16-j-((j*j)>>6)+Math.round(j*action);
   rect(xx,yy,4,5,'#8fd5ed');rect(xx,yy,3,2,'#fff');
  }
  for(let j=0;j<9;j++)rect(15+j,-22+j,3,3,gold);
 }else if(i===1){
  for(let j=0;j<10;j++){
   const dx=Math.min(j,9-j,3);
   rect(15+Math.abs(j-3)*.35,-30+j*3,18-Math.abs(j-3),3,night);
   if(j>0&&j<9)rect(17+Math.abs(j-3)*.35,-30+j*3,14-Math.abs(j-3),3,gold);
   if(j>1&&j<8)rect(20,-30+j*3,dx*3,3,cloth);
  }
  star(24,-17,5,peach);
 }else{
  rect(20,-45,5,44,night);rect(21,-43,2,40,gold);
  circle(22,-46,9,night);circle(22,-46,7,gold);circle(22,-46,5,cloth);star(22,-46,3,peach);
 }
 rect(11,-17,9,9,night);rect(13,-15,5,5,p.f);
 if(won)for(let q=0;q<3;q++)star(-10+q*10,-59-(i===2?11:0)-(q%2)*3,3,gold);
 c.restore();
}

const base=document.createElement('canvas');
base.width=w;base.height=h;backdrop();base.getContext('2d').drawImage(canvas,0,0);
let tape,turn,strike,pass,start,request;
function paint(ms){
 const elapsed=ms-start,still=reduced.matches,row=tape.rounds[turn-1],end=turn===tape.rounds.length;
 const time=still?0:ms/540;
 c.drawImage(base,0,0);
 for(let i=0;i<17;i++){
  const x=(71*i+Math.cos(time+i)*5+20)%w,y=22+((29*i+time*8)%81);
  rect(x,y,3,1,'#ff85a4');rect(x+1,y+1,2,1,'#ffe8cb');
 }
 const pos=[92,268],acting=[0,0];
 function phase(i){
  return !strike||!row?.damage[i]?2:Math.max(0,(elapsed-(i===row.first?0:315))/420);
 }
 for(let i=0;i<2;i++){
  const t=phase(i),role=tape.fighters[i],p=phase(1-i);
  const push=t<1?Math.min(1,t/.32,(1-t)/.55):0;
  acting[i]=push;
  const recoil=p>.32&&p<.62?10*(.62-p)/.3:0;
  pos[i]+=(i?-1:1)*(push*(role===2?12:row?.skills[i]?138:126)-recoil);
 }
 for(let i=0;i<2;i++){
  const role=tape.fighters[i],won=end&&i===tape.winner,lost=end&&!won;
  const y=101-(still?0:Math.round(Math.sin(time*3+i)*(won?3:1)+acting[i]*6))+(lost?8:0);
  rect(pos[i]-25,100,51,3,'#51223f');rect(pos[i]-21,99,43,5,'#51223f');
  fighter(pos[i],y,role,i,acting[i],won,lost,!still&&Math.sin(time+i*2)>.99);
  mirror(i);
  const hp=row?.hp[i]??tape.max[i];
  rect(12,18,130,8,night);rect(14,20,126,4,'#713445');
  rect(14,20,126*hp/tape.max[i],4,colors[role]);
  for(let j=1;j<=9;j++)rect(14+j*12.6,20,1,4,night);
  c.restore();
 }
 if(row)for(let i=0;i<2;i++){
  const t=phase(i),role=tape.fighters[i],foe=pos[1-i],k=colors[role],d=i?-1:1;
  if(t>0&&t<.75){
   if(role===2)for(let j=0;j<5;j++){
    const f=Math.max(0,Math.min(1,t*2.9-j*.09));
    star(pos[i]+(foe-pos[i])*f,56+Math.sin(f*3.14)*-11,6-j,k);
   }
   if(t>.25){
    for(let j=0;j<(row.skills[i]?13:6);j++){
     const a=j*2.4,r=(t-.25)*68;star(foe+Math.cos(a)*r,69+Math.sin(a)*r,j%3?1:3,k);
    }
    if(role===0)for(let j=0;j<24;j++)rect(foe+(j-12)*d,87-j*2,3,4,peach);
    if(role===1)for(let j=0;j<25;j++)rect(pos[i]+d*(30+8*Math.sin(j*.13)),44+j*2,3,3,k);
   }
  }
  if(row.damage[i]){
   const y=41+(strike?Math.max(0,10-elapsed/35):0);
   c.font='bold 10px monospace';c.textAlign='center';
   rect(i?123:208,y-10,29,13,night);c.fillStyle=row.skills[i]?gold:peach;
   c.fillText('-'+row.damage[i],i?137:222,y);
  }
 }
 if(pass)for(let j=0;j<25;j++)rect((j*91)%w,27+((j*63+time*20)%90),2,3,[gold,'#ff798d','#77fdea'][j%3]);
}
let last=0;
function loop(t){
 request=0;
 if(t-last>36){paint(t);last=t}
 if(!document.hidden&&!reduced.matches)request=requestAnimationFrame(loop);
}
function redraw(){
 cancelAnimationFrame(request);paint(performance.now());
 if(!document.hidden&&!reduced.matches)request=requestAnimationFrame(loop);
}
window.drawBalance=(replay,n,hit,won)=>{
 tape=replay;turn=n;strike=hit;pass=won;start=performance.now();redraw();
};
document.addEventListener('visibilitychange',()=>{if(tape)redraw()});
})();
