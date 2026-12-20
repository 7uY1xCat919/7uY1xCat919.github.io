// A hand-painted 392 x 214 pixel snowfield. Terrain is cached for each route.
(function(){
'use strict';
const canvas=document.getElementById('snow'),ctx=canvas.getContext('2d');
const bg=document.createElement('canvas');bg.width=392;bg.height=214;
const low=matchMedia('(prefers-reduced-motion: reduce)');
const ink='#1d233e',cream='#fffae2',white='#fcffff';
let seed,c,state,view,frame,painted=-1,last=0,start=0,source=null;
const rng=n=>(seed=seed*16807%2147483647)%n;
function rect(x,y,w,h,col){c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),w,h)}
function disc(x,y,r,col){
 for(let n=-r;n<=r;n++){const a=Math.round(Math.sqrt(r*r-n*n));rect(x-a,y+n,2*a+1,1,col)}
}
function fir(x,y,h){
 rect(x-1,y-h,3,h,'#334060');
 for(let row=0;row<3;row++){
  const ty=y-h+row*Math.floor(h*.22);
  for(let m=0;m<h*.45;m++){
   const d=(m*.6+row)|0;
   rect(x-d,ty+m,d*2+1,1,'#293759');
   if(m<h*.39)rect(x-d,ty+m,1+d*2,1,'#366786');
   if(m<h*.31)rect(x-d-1,ty+m,3+d*2,1,'#94c6f2');
   if(m<h*.24)rect(x-d-1,ty+m,2+d,1,white);
  }
 }
}
function cabin(x,y){
 c.save();c.translate(x,y);
 rect(-18,-14,37,14,ink);rect(-17,-13,35,11,'#b0614c');
 for(let i=-12;i<0;i+=3)rect(-17,i,34,1,'#6d3e4a');
 rect(-11,-25,5,10,ink);rect(-10,-24,2,9,'#a2625d');rect(-12,-26,7,2,white);
 for(let i=0;i<12;i++){
  const d=i+10;rect(-d,-25+i,d*2+1,2,ink);rect(-d+1,-26+i,d*2-1,1,i%3?'#455380':'#596f90');
  rect(-d-1,-26+i,d-8,1,white);
 }
 rect(-10,-26,21,3,white);rect(-21,-17,43,2,'#aad3ec');rect(-20,-17,38,1,white);
 rect(-4,-12,9,12,ink);rect(-3,-11,7,11,'#8e554d');rect(1,-5,1,1,cream);
 for(const a of [-14,8]){
  rect(a,-11,7,7,ink);rect(a+1,-10,5,5,'#ffbd55');rect(a+1,-10,5,2,cream);rect(a+3,-10,1,5,'#9e5a45');
  c.globalAlpha=.12;disc(a+3,-8,6,'#ffcc75');c.globalAlpha=1;
 }
 rect(-19,-1,39,2,white);c.restore();
}
function terrain(level){
 c=bg.getContext('2d');seed=51+level;
 const sky=[['#426db0','#5a90cb','#81bfdb','#ffe2a5'],['#513a7c','#885995','#db8493','#ffc781'],['#201d53','#2b2e6a','#395484','#4985a1']][level];
 for(let i=0;i<4;i++)rect(0,i*8,392,23,sky[i]);
 if(level===2){
  for(let i=0;i<392;i++){
   const y=10+Math.sin(i/36)*5+Math.cos(i/14)*2;
   c.globalAlpha=.2;rect(i,y-7,1,12+rng(8),'#61ffd2');c.globalAlpha=.45;rect(i,y+3,1,7,'#62e5db');rect(i,y+8,1,3,'#99ffbc');
  }
  c.globalAlpha=1;
 }
 for(let i=0;i<62;i++)rect(rng(392),rng(22),1,1,white);
 disc(291,16,10,cream);if(level===2)disc(296,13,9,sky[1]);
 for(const [a,b] of [[29,8],[80,13],[121,3],[172,11],[217,7],[257,16],[331,9],[379,15]]){
  for(let i=0;i<42;i++){
   const d=Math.round(i*1.32);rect(a-d,b+i,2*d,1,'#708bc5');rect(a-d,b+i,d,1,'#bad5f4');
   if(i<11){rect(a-d,b+i,d+1,1,white);rect(a,b+i,d,1,'#cdeaff')}
   if(i<18)rect(a-d,b+i,Math.max(1,d-i),1,white);
  }
 }
 rect(0,34,392,180,'#bbd6f6');
 for(let i=0;i<60;i++)fir(rng(392),37+rng(8),7+rng(10));
 for(const x of [8,25,35,86,103,128,214,225,252,316,373,388])fir(x,45,18+rng(16));
 cabin(61,43);cabin(347,44);
 rect(0,45,392,2,white);
 // Ice floes, wind lines and drifts.
 for(let j=0;j<167;j++)rect(0,47+j,392,1,j%28<4?'#e1f4ff':'#d3ebff');
 for(let j=0;j<168;j++){
  const x=153+Math.round(21*Math.sin(j/31))+level*13,r=18+Math.round(Math.sin(j/11)*5);
  rect(x-r-3,46+j,2*r+6,1,white);rect(x-r,46+j,2*r,1,'#9acfe6');rect(x-r+2,46+j,2*r-3,1,'#ace4f1');
  if(j%4===0)rect(x-r+rng(20),46+j,3+rng(10),1,'#dffaff');
 }
 for(let i=0;i<330;i++){
   const x=rng(392),y=47+rng(166);
   rect(x,y,2+rng(8),1,i%2?'#c0dbee':white);
   if(i%10===0)rect(x+3,y-1,4,1,white);
 }
 for(const [x,y] of [[4,75],[9,150],[19,195],[385,76],[383,187],[111,209],[279,213],[217,211]])fir(x,y,13+rng(14));
 painted=level;
}
// Sprites have a shared outline, with distinct silhouettes at phone scale.
const fox=[
 '..##........##..','..#o#......#o#..','..#pp######pp#..','.##poooooooop##.',
 '.#oooiooooiooo#.','#ooowwoooowwooo#','#oow##wwww##woo#','#oow##wwww##woo#',
 '#wppwwwrrwwwppw#','.wwwwww##wwwwww.','..##wwwwwwww##..','..#cccccccccc#..',
 '..#wwoowwooww#..','..###wwwwww###..','....########....'];
const bunny=[
 '...##....##...','..#ww#..#ww#..','..#pp#..#pp#..','..#pp#..#pp#..',
 '..#ww####ww#..','.##wwwwwwww##.','.#wwwwwwwwww#.','#www#wwww#www#',
 '#www#wwww#www#','#wppwwrrwwppw#','.##wwwwwwww##.','..#cccccccc#..',
 '..#wwcwwwww#..','..#wwwwwwww#..','..##########..'];
const bird=[
 '.....####.....','...##bbbb##...','..#bbbbbbbb#..','..#bwwbbwwb#..',
 '.#bwwwwwwwwb#.','.#bw#wwww#wb#.','.#bwwwyywwwb#.','.#bbwwwwwwbb#.',
 '#bbccccccccbb#','#bbwwwwwwwwbb#','###wwwwwwww###','..#wwwwwwww#..',
 '...########...','...#yy##yy#...','...####.###...'];
const ghost=[
 '....#####....','..##vvvvv##..','.#vvvvvvvvv#.','#vvwwvvvwwvv#',
 '#vvwwvvvwwvv#','#vvvvvvvvvvv#','#vvvvwwwvvvv#','#vvvvvvvvvvv#',
 '#vvv#vvv#vvv#','#vv###v###vv#','.##...#...##.'];
const kitty=[
 '.....##....##.....','....#oo#..#oo#....','....#pp####pp#....',
 '...#yyyyyyyyyy#...','..#yyoyyyyyyoyy#..','..#yyyyyyyyyyyy#..',
 '.#wwwwwwwwwwwwww#.','.################.','.##oooooooooooo#..',
 '.#ooowwoooowwooo#.','#ooow##wwww##wooo#','#ooow##wwww##wooo#',
 '#wwppwwwrrwwwppww#','.##wwwww##wwwww##.','..##wwwwwwwwww##..',
 '..#rrrrrrrrrrrr#..','..##yyrryyrryy##..','..#oowwwwwwrroo#..',
 '...##wwwwwwrr##...','...###########....'];
const palette={'#':ink,w:white,o:'#f99b51',i:'#b64944',r:'#e6464e',p:'#f88d90',b:'#37547f',y:'#ffc342',v:'#875aba'};
function sprite(rows,x,y,scarf){
 x=Math.round(x-rows[0].length/2);y=Math.round(y-rows.length/2);
 rows.forEach((row,j)=>[...row].forEach((ch,i)=>{
   if(ch!=='.')rect(x+i,y+j,1,1,ch==='c'?scarf:palette[ch]);
 }));
}
function mark(x,y,type){
 const color={ok:'#097058',miss:'#cf2446',extra:'#a9430b'}[type];
 disc(x,y,6+large,white);disc(x,y,5+large,color);
 if(type==='miss'){rect(x-1,y-4,2,5,white);rect(x-1,y+2,2,2,white)}
 if(type==='extra')for(let j=-2;j<=2;j++){rect(x+j,y+j,2,1,white);rect(x+j,y-j,2,1,white)}
 if(type==='ok'){rect(x-3,y,2,2,white);rect(x-2,y+1,2,2,white);for(let j=0;j<4;j++)rect(x-1+j,y+1-j,2,2,white)}
}
let large=0;
function draw(now){
 large=canvas.clientWidth<540?1:0;
 if(painted!==state.level)terrain(state.level);
 const t=low.matches?0:now;
 c=ctx;c.drawImage(bg,0,0);
 for(const x of [52,338])for(let i=0;i<3;i++){
  const u=(t/2400+i/3)%1;c.globalAlpha=.8-u*.75;disc(x+u*13,14-u*16,1+i,white);
 }
 c.globalAlpha=1;c.save();c.translate(0,46);
 c.beginPath();c.rect(0,0,392,168);c.clip();
 for(const tile of view.tiles){
  const x=tile.i%7*56,y=Math.floor(tile.i/7)*56;
  rect(x,y,56,1,'#9cbcd4');rect(x,y,1,56,'#9cbcd4');
  if(!tile.mode)continue;
  const shade=tile.mode===2?'#118572':'#13689e';
  rect(x,y,56,56,shade);rect(x+2,y+2,52,52,tile.mode===2?'#8ae6ce':'#85cef1');
  for(let n=0;n<5;n++)rect(x+6+n*10,y+3,6,1,white);
  if(tile.mode===2){rect(x+3,y+3,8,7,shade);rect(x+5,y+5,4,1,white);rect(x+6,y+6,2,2,white)}
 }
 const f=low.matches||!source?1:Math.min(1,(now-start)/400),ease=f*(2-f);
 function point(p,q){return source?{x:q.x+(p.x-q.x)*ease,y:q.y+(p.y-q.y)*ease}:p}
 const player=point(view.player,source?.player);
 const radius=Snow.routes[state.level].radius;
 c.beginPath();c.arc(player.x,player.y,radius,0,Math.PI*2);c.fillStyle='#fff49046';c.fill();
 for(let n=0;n<540;n++){
  const angle=n*Math.PI/270,x=player.x+Math.cos(angle)*radius,y=player.y+Math.sin(angle)*radius;
  rect(x-1,y-1,3,3,'#a8531c');
 }
 for(let n=0;n<540;n++){
  const angle=n*Math.PI/270;
  rect(player.x+Math.cos(angle)*radius,player.y+Math.sin(angle)*radius,1,1,n%25<13?'#ffffc4':'#ffbc22');
 }
 for(const a of view.animals){
   const {x,y}=point(a,source?.animals[a.id]);
   rect(x-7,y+6,14,2,'#6882a9');rect(x-4,y+8,8,1,'#94abca');
   sprite([bunny,bird,fox][a.id%3],x,y,['#c84f7a','#e79732','#26a47b'][a.id%3]);
   if(f===1&&(a.near||state.mask[a.tile]===1)){
     const bx=x%56>42?x-8:x+8,by=y%56<13?y+7:y-7;
     mark(bx,by,a.near?state.mask[a.tile]?'ok':'miss':'extra');
   }
 }
 if(f===1)for(const p of view.ghosts){
  disc(p.x,p.y,10,'#7246a3');disc(p.x,p.y,9,'#decaff');
  sprite(ghost,p.x,p.y+Math.sin(t/300),null);
 }
 rect(player.x-9,player.y+9,18,2,'#56789e');
 sprite(kitty,player.x,player.y-1,'');
 for(let a=0;a<4;a++)rect(player.x-a,player.y-15-a,1+2*a,1,'#c43645');
 c.restore();
 c.globalAlpha=.75;
 for(let i=0;i<50;i++)rect((i*101+Math.sin(i+t/1100)*5)%392,(i*83+t/(75+i))%214,1,1,white);
 c.globalAlpha=1;last=now;
 if(!low.matches&&!document.hidden)frame=requestAnimationFrame(tick);
}
function tick(t){if(t-last<55)frame=requestAnimationFrame(tick);else draw(t)}
function redraw(){cancelAnimationFrame(frame);draw(performance.now())}
window.snowScene=(g,v)=>{
 if(state&&g.level===state.level&&Math.abs(state.index-g.index)===1){source=view;start=performance.now()}
 else source=null;
 state=g;view=v;redraw();
};
low.addEventListener('change',()=>state&&redraw());
document.addEventListener('visibilitychange',()=>state&&redraw());
})();
