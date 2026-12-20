(function(){
'use strict';
const canvas=document.getElementById('hall'),c=canvas.getContext('2d');
const A=window.Auction,w=canvas.width,h=canvas.height;
c.imageSmoothingEnabled=false;
const edge='#281627',brown='#67323c',gold='#eda64b',light='#ffdb77',cream='#fff4ce';
const R=(x,y,a,b,k)=>{c.fillStyle=k;c.fillRect(Math.round(x),Math.round(y),a,b)};
function frame(x,y,a,b,k,v,t){
 R(x,y,a,b,k);R(x+1,y+1,a-2,b-2,v);R(x+2,y+2,a-4,b-4,t);
}
function star(x,y,color,d=2){
 R(x-d,y,d*2+1,1,color);R(x,y-d,1,d*2+1,color);R(x,y,1,1,cream);
}
function image(rows,x,y,p,z=1){
 for(let j=0;j<rows.length;j++)for(let i=0;i<rows[j].length;i++){
  const t=p[rows[j][i]];if(t)R(x+i*z,y+j*z,z,z,t);
 }
}
function background(){
 R(0,0,w,h,'#592544');
 for(let i=0;i<28;i++){
  const x=i*13;
  R(x,0,4,84,'#742d4a');R(x+4,0,1,84,'#9d4256');
  for(let j=0;j<7;j++){
   R(x+6,4+j*11,3,1,'#8c3b4d');R(x+7,3+j*11,1,3,'#8c3b4d');
  }
 }
 for(let i=0;i<2;i++){
  c.save();
  if(i){c.translate(w,0);c.scale(-1,1)}
  // Rose windows, moonlit skyline, velvet curtains and carved brass rails.
  frame(8,25,100,65,brown,gold,'#231e3c');
  for(let y=0;y<9;y++)R(11,28+6*y,94,6,['#292458','#303068','#41418c','#59549a','#71629c','#925f94','#b36789','#dc878a','#f09e84'][y]);
  for(let k=0;k<35;k++)R(12+k*31%91,32+k*7%31,1,1,cream);
  for(let k=0;k<15;k++){
   const y=69-(k*29%13);
   R(9+7*k,y,8,24,'#302442');
   R(10+7*k,y+2,2,3,'#fac079');R(14+7*k,y+2,1,2,'#c17a57');
  }
  for(let k=0;k<3;k++){
   R(20+k*30,25,4,58,edge);R(21+k*30,27,1,55,'#b56352');
  }
  R(10,46,95,2,brown);
  for(let x=0;x<=165;x+=3){
   const top=10+Math.round(8*Math.sin(x*.065)+Math.max(0,25-x)*.8);
   R(x,0,3,top+4,'#501f38');R(x,0,3,top+2,gold);
   R(x,0,3,top,['#ad314f','#df465a','#b72f49','#88233f'][x/3%4]);
   if(x%12===0)R(x,top+2,1,4,light);
  }
  for(let j=0;j<16;j++){
   const a=22-Math.min(j,15-j)*2;
   R(0,j*5,a,5,edge);R(0,j*5,a-1,5,'#9b2142');R(a-5,j*5,3,5,'#e94059');
   R(2,j*5,3,5,'#c42a4f');
  }
  R(0,38,12,4,gold);R(0,39,12,1,light);
  for(const x of [98,132]){
   frame(x-5,16,11,73,edge,'#b56246','#713343');
   R(x-3,24,2,57,'#d38554');R(x,24,1,57,'#9c4645');
   for(const y of [16,21,75,81])frame(x-8,y,17,5,brown,gold,light);
  }
  // Floating lamps above the bidders.
  for(const [x,y] of [[42,24],[115,35]]){
   R(x,0,1,y,brown);
   R(x-1,y-4,3,5,light);R(x-5,y,11,10,brown);R(x-7,y+2,15,6,brown);
   R(x-4,y+1,9,8,'#ff903c');R(x-5,y+3,11,4,'#ffcd4e');
   R(x-2,y+1,5,8,cream);R(x-5,y+5,11,1,light);
   R(x-4,y+10,9,1,gold);R(x,y+11,1,5,gold);
   star(x,y+16,light,1);
  }
  c.restore();
 }
 for(let j=0;j<3;j++){
  R(143+j*5,14-j*4,74-j*10,62+j*4,[gold,brown,'#312345'][j]);
 }
 for(let i=0;i<9;i++){R(146+8*i,18,3,48,'#48244c')}
 // Radiant brass zodiac dial.
 for(let r=0;r<5;r++)for(let y=-22+r;y<=22-r;y++){
  const a=Math.round(Math.sqrt((22-r)**2-y*y));
  R(180-a,31+y,2*a+1,1,[edge,light,gold,brown,'#75384b'][r]);
 }
 for(let a=0;a<12;a++){
  const t=a*Math.PI/6;R(179+16*Math.sin(t),30+16*Math.cos(t),2,2,light);
 }
 R(0,82,w,42,'#632734');
 for(let k=0;k<26;k++)R(k*14,84,12,24,'#a34d42');
 R(0,95,w,26,'#422339');
 for(let j=0;j<12;j++)for(let i=0;i<4;i++){
  R(30*j-(i%2)*15,97+i*7,29,6,['#77313f','#8a3f43','#903f46'][ (i+j)%3 ]);
 }
}
const face=[
 '...##...........##...',
 '..#aa#.........#aa#..',
 '..#apa#########apa#..',
 '..#apaaaaaaabaaaap#..',
 '..#aabaabaabaabaab#..',
 '.#aaaaaafffffaaaaaa#.',
 '.#aaaaafffffffaaaaa#.',
 '#aaaaafffffffffaaaaa#',
 '#aaa###fffffff###aaa#',
 '#aaf#w#fffffff#w#faa#',
 '#aff###ffffnff###ffa#',
 '#ffppfffffnnnffffppf#',
 '.#ffffff#ff#ff#ffff#.',
 '..#ffffff##f##ffff#..',
 '...##fffffffffff##...',
 '.....###########.....'
];
// Keep each kitten readable at the native pixel size.
function cat(x,y,k,scale,happy=false){
 const coat=['#ed9341','#85aee2','#ffe6b2'][k],stripe=['#bc4f26','#495999','#d18f56'][k];
 const p={'#':edge,a:coat,b:stripe,p:'#ff9893',w:'#fff',n:'#9b4752',f:'#fff4db'};
 const a=face.slice();
 if(happy){
  a[8]='#aaaffffffffaffffffa#';a[9]='#aaaf##fffffff##faaa#';a[10]='#aff#ff#ffnnf#ff#ffa#';
 }
 const z=scale,xx=x-10*z;
 R(xx+z,y+14*z,19*z,10*z,edge);R(xx+2*z,y+15*z,17*z,8*z,['#b74341','#434783','#1d2135'][k]);
 R(x-3*z,y+15*z,7*z,5*z,'#fff1ca');R(x-z,y+16*z,3*z,5*z,edge);
 for(let d=0;d<2;d++){
  const u=x+(d===0?-4:1)*z;
  R(u,y+15*z,4*z,3*z,k===1?'#728adf':'#dc3e54');R(u+z,y+15*z,z,z,light);
 }
 image(a,xx,y,p,z);
 if(k===2){
  R(x-12,y-10,25,14,edge);R(x-10,y-9,21,10,'#353451');R(x-8,y-9,4,9,'#535174');
  R(x-11,y,23,4,'#cf384d');R(x-17,y+3,35,4,edge);R(x-16,y+4,33,1,gold);
  star(x+7,y,light,2);
 }else{
  const paw=x+(k?16:-16);
  frame(paw-5,y+33,12,9,edge,coat,cream);
 }
}
const digits=['75557','26227','71747','71717','55711','74717','74757','71111','75757','75717'];
function number(x,y,value,color){
 const s=String(value);let u=x-s.length*4;
 for(const digit of s){
  [...digits[digit]].forEach((n,j)=>{for(let i=0;i<3;i++)if(Number(n)&(4>>i))R(u+i*2,y+j*2,2,2,color)});
  u+=8;
 }
}
function sign(x,y,amount,k,on){
 R(x-2,y+22,5,36,edge);R(x-1,y+21,2,36,gold);
 const tone=k?'#96eaff':'#ffba67';
 frame(x-17,y,35,24,edge,tone,edge);frame(x-14,y+3,29,18,edge,'#84415b',on?light:'#fff1c8');
 number(x+1,y+7,amount,edge);
 if(on)for(let i=0;i<3;i++)star(x-10+i*10,y-4-2*(i%2),light,1);
}
const treasures=[
 ['.....ooo......','..oooaaaao..oo','.oabbbaa dooado','obwbwabbaaaddo','.oabbbaa dooado','..oooaaaao..oo','.....ooo......'],
 ['o.....o.....o','ao...oao...oa','ado.oad ao.oda','adboaawaobdda','abbddbbddbbba','oaaaadaaaadao','.ooooooooooo.'],
 ['..ooo...ooo..','.oaaaocoa aao.','oawaabbbba aao','oawaaaaaabbao','.oaabbbbbbao.','..oabbbdddo..','...oabbddo...','....oabdo....','.....obo.....','......o......'],
 ['..ooooooooo..','ooawaaaaabboo','oaawbbbbbbbao','ooadabd abadoo','..oabbbdddo..','...oabbddo...','....oabdo....','.....oao.....','.....oao.....','...oaaaaao...']
];
function jewel(k,dy){
 const lines=treasures[k].map(s=>s.replaceAll(' ',''));
 const [a,b,d]=[['#82ffea','#34cbc4','#1388ae'],['#ffdc69','#f9af41','#e83957'],['#ffafae','#ff586c','#b51b53'],['#fff69c','#ffcf51','#c6662e']][k];
 image(lines,180-lines[0].length,80-lines.length*2+dy,{a,b,d,o:edge,w:'#fff',c:edge},2);
}
const base=document.createElement('canvas');
base.width=w;base.height=h;
background();base.getContext('2d').drawImage(canvas,0,0);
let state=null,anim=0,previous=-60,when=0;
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
function paint(time){
 if(!state)return;
 const s=state,l=A.lots[s.level],won=s.winner>=0;
 const sin=reduced.matches?0:Math.sin(time/460);
 c.drawImage(base,0,0);
 cat(180,29,2,2,won);
 // Auction dais and gavel.
 for(let k=0;k<2;k++){
  const x=k?217:125;
  frame(x,69,18,21,brown,gold,'#9b4641');
 }
 frame(119,77,122,38,edge,'#b04b42','#713040');
 frame(116,75,128,7,edge,gold,light);
 for(let x=124;x<241;x+=9)R(x,83,2,30,'#a8454e');
 frame(151,81,58,41,edge,gold,'#562449');
 frame(155,84,50,34,brown,light,'#8b3054');
 star(180,101,light,6);star(166,101,gold,2);star(194,101,gold,2);
 const drop=won&&!reduced.matches?Math.max(0,1-(time-when)/180):0;
 const gavelY=won?64-Math.floor(20*drop):48+Math.round(sin*2);
 for(let i=0;i<23;i++){R(197+i,67+Math.round((gavelY+4-67)*i/22),3,4,edge);R(197+i,67+Math.round((gavelY+4-67)*i/22),3,2,gold)}
 frame(211,gavelY,17,10,edge,gold,'#b56237');R(214,gavelY+1,2,8,light);R(223,gavelY+1,2,8,light);
 frame(159,77,42,5,edge,'#4b95ba','#9bfef6');jewel(s.level,Math.round(sin*1.5)-2);
 for(const dx of [-18,18])star(180+dx,68+Math.round(sin*2),light,1);
 for(const k of [0,1]){
  const x=k?306:54;
  const bid=s.picked<0?null:l.bids[s.picked];
  const first=l.bids.find(v=>v.who===k);
  const active=won?s.winner===k:bid?bid.who===k:s.held[k]===A.price(s);
  const lift=active?5:0;
  cat(x,64-lift,k,2,s.winner===k);
  const a=bid?.who===k?bid.amount:s.winner===k?s.seller:s.held[k]||first.amount;
  sign(x+(k?-29:31),46-lift+Math.round(sin*(k?1:-1)),a,k,active);
  frame(x-45,103,91,21,edge,brown,'#5b2a39');
  frame(x-48,101,97,6,edge,gold,'#ffc663');
  frame(x-20,106,41,14,edge,gold,'#84354a');
  star(x,112,light,3);
  for(let j=0;j<2;j++)frame(x-18+29*j,96,10,8,edge,k?'#abc8f2':'#ffc47c',cream);
  if(active)for(const dx of [-24,25])star(x+dx,57+Number(dx>0)*16,cream,2);
 }
 if(won){
  for(let k=0;k<38;k++){
   const y=(k*47+(reduced.matches?0:Math.floor((time-when)/27)))%118,x=(s.winner?249:6)+(k*19%106);
   R(x,y,2,3,['#98ffe4',light,'#ff777d'][k%3]);
  }
 }
}
function loop(t){
 anim=0;if(t-previous>62){previous=t;paint(t)}
 if(!document.hidden&&!reduced.matches)anim=requestAnimationFrame(loop);
}
function start(){
 cancelAnimationFrame(anim);paint(performance.now());
 if(!document.hidden&&!reduced.matches)anim=requestAnimationFrame(loop);
}
document.addEventListener('visibilitychange',start);
reduced.addEventListener('change',start);
window.showAuction=s=>{if(state?.winner!==s.winner)when=performance.now();state=s;start()};
})();
