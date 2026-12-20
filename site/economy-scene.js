(function(){
'use strict';
const canvas=document.getElementById('stage'),c=canvas.getContext('2d'),E=window.Economy;
const dark='#20223a',wood='#854146',gold='#ffb953',white='#fff6d4',sea='#2daeb8',red='#db4950';
const R=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h)};
function box(x,y,w,h,color,fill){
 R(x,y,w,h,dark);R(x+1,y+1,w-2,h-2,color);R(x+2,y+2,w-4,h-4,fill);
}
function sprite(x,y,rows,p,z=1){
 rows.forEach((row,j)=>{for(let i=0;i<row.length;i++){
  const v=p[row[i]];if(v)R(x+i*z,y+j*z,z,z,v);
 }});
}
function star(x,y,k=white){
 R(x-2,y,5,1,k);R(x,y-2,1,5,k);
}
function coin(x,y){
 sprite(x,y,['..###..','.yggy#.','#ywwgg#','#ygogg#','#ygogg#','.yggg#.','..###..'],{'#':wood,g:gold,y:'#fff38f',o:'#be6c38',w:white});
}
function fish(x,y,z=1){
 sprite(x,y,['...####...##.','.##wwbb##.b#.','#awbbbbwbb##.','#w#waawwbb#.','.##wwww##.b#.','...####...##.'],{'#':dark,b:'#4ca7d0',a:'#5dd4d0',w:white},z);
}
const face=[
 '..##...........##..',
 '.#oo#.........#oo#.',
 '.#opo#########opo#.',
 '.#opooooaoaoooopo#.',
 '.#ooooooaoaoooooo#.',
 '#oooooowwwwwoooooo#',
 '#ooowwwwwwwwwwwooo#',
 '#oo##wwwwwwwww##oo#',
 '#ow#swwwwwwwwws#wo#',
 '#ww##wwwwnwwww##ww#',
 '#wpppwwwnnnwwwpppw#',
 '.#wwww#ww#ww#wwww#.',
 '..#wwww##w##wwww#..',
 '...##wwwwwwwww##...',
 '.....#########.....'
];
function cat(x,y,i,z,happy){
 const coat=['#ffae57','#71a7c7','#ed8a6a','#ebc493'][i];
 const p={'#':dark,o:coat,a:['#c45139','#416097','#b7494e','#ba7648'][i],p:'#ff9b94',s:'#fff',n:'#a14851',w:'#fff2db'};
 const a=face.slice();
 if(happy){a[7]='#oowwwwwwwwwwwwwoo#';a[8]='#ow##wwwwwwwww##wo#';a[9]='#w#ww#wwwnwww#ww#w#'}
 const x0=x-z*9;
 R(x-7*z,y+22*z,z*16,z,'#864648');
 // Curled tail behind the jacket.
 if(i){
  R(x+6*z,y+17*z,6*z,4*z,dark);R(x+9*z,y+14*z,4*z,5*z,dark);
  R(x+7*z,y+18*z,4*z,2*z,coat);R(x+10*z,y+15*z,2*z,4*z,coat);
  R(x+10*z,y+16*z,z*2,z,p.a);
 }
 R(x0+2*z,y+13*z,z*15,z*9,dark);
 R(x0+3*z,y+13*z,z*13,z*8,['#176d77','#dd5854','#486597','#9c5e84'][i]);
 R(x-3*z,y+15*z,z*7,z*5,white);
 R(x-5*z,y+14*z,z*11,z,'#963a3d');R(x-z,y+15*z,z*3,z*2,gold);
 for(const side of [-1,1]){
  R(x+side*z*5-z,y+16*z,z*3,3*z,dark);R(x+side*z*5-z,y+16*z,z*3,2*z,coat);
 }
 for(const k of [-1,1])box(x+k*z*5-2*z,y+19*z,z*5,z*4,coat,white);
 sprite(x0,y,a,p,z);
 if(!i){
  R(x-19,y+4,41,5,dark);R(x-17,y+5,37,3,'#cf303f');R(x-14,y+5,24,1,'#ff955d');
  R(x+14,y+1,7,6,dark);R(x+16,y+2,4,4,red);
 }
}
function cloud(x,y,w){
 for(const [dx,dy,a,b] of [[0,0,w,3],[5,-3,w-9,4],[9,-5,16,5],[13,-8,9,6],[28,-5,6,4]])R(x+dx,y+dy,a,b,'#fff3cf');
 R(x+5,y+3,w-7,2,'#ffd9b3');
}
function background(level){
 const skies=[
  ['#5caccc','#72c6d9','#85d5dc','#a8dedc','#f9ddb0','#ffc68c'],
  ['#4c468e','#7360aa','#b3679d','#ee838a','#ffa17f','#ffc18c'],
  ['#3c5483','#4c75a4','#6996ad','#83b4bd','#abcace','#cee0d8']
 ];
 skies[level].forEach((color,i)=>R(0,i*11,360,11,color));
 for(let y=-13;y<=13;y++){const dx=Math.round(Math.sqrt(170-y*y));R(66-dx,24+y,dx*2,1,'#fff0a5')}
 for(const pt of [[-6,27,52],[33,30,39],[89,19,51],[188,29,49],[256,19,44],[319,27,53]])cloud(...pt);
 for(let j=0;j<2;j++)for(let x=0;x<360;x+=3){
  const y=Math.round(47+7*j+7*Math.sin(.067*x+2*j)+2*Math.sin(x*.14+j)+Math.sin(x*.62));
  R(x,y,3,65-y,j?'#4f93a8':'#88b6b5');
 }
 R(0,60,360,40,sea);R(0,60,360,3,'#9ae8d7');
 for(let j=0;j<80;j++)R((19*j)%360,64+(j*31)%23,2+j%8,1,j%3?'#64d3c8':'#23899f');
 if(level)R(0,0,360,88,level===1?'#661c592b':'#06316a52');
 for(let i=0;i<5;i++){
  R(15-i,24+i*7,10+i*2,7,i%2?red:white);
  R(21+i,24+i*7,4,7,i%2?'#a4454a':'#ddab85');
  R(19,26+i*7,2,3,dark);
 }
 box(13,16,14,9,red,white);R(12,23,16,2,dark);R(18,17,4,6,gold);
 for(let i=0;i<6;i++)R(13+i,15-i,14-2*i,1,red);
 R(20,6,1,6,dark);R(21,6,6,3,red);
 for(let i=0;i<14;i++)R(i*3,53+i%5,4,9,'#326778');
 for(let j=0;j<3;j++)for(let i=0;i<13;i++){
  const x=i*30-20*(j%2),y=88+j*11;
  R(x,y,30,11,wood);R(x+1,y,29,10,['#b7684f','#d88056','#bc6950'][(i+j)%3]);
  R(x+1,y,29,2,'#f7b86f');R(x+3,y+4,2,2,wood);R(x+14,y+5,9,1,'#a65745');
 }
 for(const x of [4,53,229,339])box(x,77,12,18,'#efad64','#a05943');
 for(let j=0;j<360;j+=2){
  const y=Math.round(11*Math.abs(Math.sin(j*.018)));
  R(j,y,2,1,wood);
  if(j%16===0)for(let k=0;k<5;k++)R(j+k,y+1+k*2,10-k*2,2,[red,white,'#1c8e94',gold][j/16%4]);
 }
 // Coral awning and hanging lamps.
 for(const x of [82,194]){
  box(x,14,9,89,'#cd7954',wood);R(x+2,17,2,70,'#ed985f');
  R(x+4,6,2,13,dark);R(x+4,6,12,6,'#ea5250');
 }
 box(77,17,131,14,'#fda95b','#b85542');
 for(let i=0;i<12;i++){
  const x=70+i*12;
  R(x,20,12,14,i%2?white:'#f26254');
  R(x,31,12,5,i%2?'#ffdab2':'#ce4948');R(x+2,36,8,3,dark);
  R(x+1,35,10,2,i%2?'#faaa78':'#ab3648');
  R(x,19,12,1,dark);
 }
 for(const x of [77,207]){
  R(x,37,1,8,dark);box(x-5,44,11,14,red,gold);
  R(x-2,45,4,11,white);R(x,57,1,7,red);R(x-2,62,5,2,red);
 }
}
const bases=E.weeks.map((_,level)=>{
 const base=document.createElement('canvas');
 base.width=360;base.height=120;background(level);base.getContext('2d').drawImage(canvas,0,0);
 return base;
});
function crate(x,y,w,h){
 box(x,y,w,h,'#efa75d','#a75649');
 for(let j=0;j<h-5;j+=6){
  R(x+3,y+3+j,w-6,5,'#d77a4b');R(x+3,y+3+j,w-6,1,'#fca95d');
  for(const d of [4,w-6])R(x+d,y+4+j,2,2,wood);
 }
}
function boat(x,y,full){
 R(x,y-26,2,29,dark);
 for(let i=0;i<10;i++){
  R(x-i-2,y-23+i*2,i+2,2,white);R(x+3,y-22+i*2,1+i,2,full?red:'#f6ae52');
 }
 for(let i=0;i<5;i++)R(x-17+i,y-2+i,34-i*2,2,i===0?white:'#834044');
 R(x-18,y+4,39,1,white);
 if(full)fish(x-6,y-5);
}
function fireworks(x,y,u,k){
 const d=3+14*u;
 for(let i=0;i<12;i++){
  const angle=i*Math.PI/6;
  const px=x+Math.cos(angle)*d,py=y+Math.sin(angle)*d+u*u*7;
  R(px,py,2,2,i%2?white:k);
  if(u<.7)R(px-Math.cos(angle)*3,py-Math.sin(angle)*3,1,1,k);
 }
}
function celebration(t){
 fireworks(256,23,t,'#ff666c');
 fireworks(325,29,(t+.45)%1,gold);
 fireworks(48,41,(t+.2)%1,'#95fbe3');
}
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let state,row,prior,when=0,frame,last=-100;
function paint(t){
 if(!state)return;
 const s=state,r=row,won=E.win(s);
 const tick=reduced.matches?0:t,sw=Math.round(Math.sin(tick/420)*2);
 const time=reduced.matches?1:Math.min(1,(t-when)/850);
 const storm=s.level===2&&[2,3].includes(r.day);
 c.drawImage(bases[storm?2:s.level===1?1:0],0,0);
 if(storm){
  for(let j=0;j<90;j++){
   const x=(j*53+360-(tick/48)%360)%360,y=(j*31+tick/17)%78;
   if(x<65||x>216){R(x,y,1,3,'#adcfdf');R(x-1,y+3,1,2,'#86b8d3')}
  }
 }
 for(let i=0;i<30;i++)R((i*39+tick*.012)%360,65+(i*11)%22,i%4+2,1,'#c4f7df');
 const ship=r.order===3;
 boat(ship?282:306+sw,ship?66+sw:73+sw,ship);
 for(const [x,y] of [[284,38],[263,30],[322,24]]){
  R(x,y,3,1,dark);R(x+3,y+1,2,1,dark);R(x+5,y,3,1,dark);
 }
 if(won||r.order===2)celebration(reduced.matches?0.5:(tick%1600)/1600);
 else if(prior?.order===2&&time<1)celebration(time);
 if(s.level===1&&!won){
  for(const x of [46,221,343]){
   R(x,5,1,16,dark);box(x-4,17+sw,10,12,red,'#f17141');
   R(x-1,19+sw,4,8,'#ffda69');R(x,29+sw,1,6,red);
  }
 }
 for(let i=0;i<4;i++)R(111+i*18,101,14,2,wood);
 cat(142,43+sw,0,2,won||time<1);
 crate(70,81,144,24);
 box(66,73,152,11,'#f8b576','#bf6049');
 const stock=s.book.length===7?r.supply-r.sold:r.supply;
 for(let i=0;i<stock;i++)fish(72+i*11,69+(i%2)*3);
 for(const x of [122,155])box(x,68+sw,11,8,'#ffc467',white);
 box(115,85,55,20,'#ffce70','#224453');fish(130,89,2);
 const digit=['75557','26227','71747','71717','55711','74717','74757','71111','75757','75717'][s.price];
 box(91,41,27,25,'#e69355','#2d354c');coin(95,50);
 for(let j=0;j<5;j++)for(let i=0;i<3;i++)if(+digit[j]&(4>>i))R(105+3*i,46+3*j,3,3,white);
 crate(14,88,39,20);crate(27,71,34,17);
 for(let i=0;i<Math.min(12,Math.ceil(r.cash/24));i++)coin(30+(i%4)*7,66-Math.floor(i/4)*5);
 if(r.order===0&&s.book.length<7){
  coin(35,48+sw);coin(48,43-sw);star(46,52);star(32,42);
 }
 cat(244+sw,55-sw,1,2,won||r.demand>0&&r.demand<=r.supply);
 if(r.demand>=2)cat(293,81+sw,2,1,won||r.demand<=r.supply);
 if(r.demand>=3)cat(323,77-sw,3,1,won||r.demand<=r.supply);
 if(r.demand>=4)cat(279,88-sw,3,1,won);
 if(r.demand>=5)cat(308,89+sw,1,1,won);
 for(let i=0;i<Math.min(3,r.demand);i++)coin(215+i*7,78);
 if(time<1&&prior?.sold){
  const arc=Math.sin(time*Math.PI);
  fish(174+62*time,65-28*arc,2);coin(230-62*time,72-13*arc);
  for(let i=0;i<5;i++)star(217+i*6,57-22*arc+i%2*5);
 }
 if(time<1&&prior?.order===0){
  for(let i=0;i<3;i++)coin(40+190*time,53+i*5-41*Math.sin(time*Math.PI));
 }
 if(won){
  sprite(230,34+sw,['o.....o.....o','go...ogo...og','ggo.ogwgo.ogg','yggoggyggoggy','ygwgggwgggwgy','.yyyyyyyyyyy.','.ooooooooooo.'],
   {o:wood,y:'#ffec8b',g:gold,w:white},2);
  star(222,45+sw);star(264,45-sw);
 }
 if(won||prior?.order===2&&time<1){
  for(let j=0;j<(won?48:20);j++){
   const x=(j*53)%360,y=(j*23+tick/27)%105;
   R(x,y,2,3,[gold,'#70ffe4','#ff7c7b',white][j%4]);
  }
 }
}
function loop(t){
 if(t-last>64){last=t;paint(t)}
 if(!document.hidden&&!reduced.matches)frame=requestAnimationFrame(loop);
}
function refresh(){
 cancelAnimationFrame(frame);paint(performance.now());
 if(!document.hidden&&!reduced.matches)frame=requestAnimationFrame(loop);
}
document.addEventListener('visibilitychange',refresh);reduced.addEventListener('change',refresh);
window.showEconomy=(s,r,prev)=>{state=s;row=r;prior=prev;when=prev?performance.now():-1000;refresh()};
})();
