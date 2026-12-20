(function(){
'use strict';
const W=384,H=146;
const bg=document.createElement('canvas');bg.width=W;bg.height=H;
let c=bg.getContext('2d');
const ink='#2b1c2e',red='#d73947',gold='#ffbc5b',white='#fff2ca',tan='#e08641';
function r(x,y,w,h,k){c.fillStyle=k;c.fillRect(Math.round(x),Math.round(y),w,h)}
function frame(x,y,w,h,a,b,d){r(x,y,w,h,a);r(x+1,y+1,w-2,h-2,b);r(x+2,y+2,w-4,h-4,d)}
function disk(x,y,rx,ry,color){
 for(let i=-ry;i<=ry;i++){const j=Math.round(rx*Math.sqrt(1-i*i/(ry*ry)));r(x-j,y+i,j*2+1,1,color)}
}
function bar(ax,ay,bx,by,width,color){
 const n=Math.ceil(Math.max(Math.abs(bx-ax),Math.abs(by-ay)))||1;
 for(let j=0;j<=n;j++)r(ax+(bx-ax)*j/n-width/2,ay+(by-ay)*j/n-width/2,width,width,color);
}
function shine(x,y,col,w){r(x-w,y,w*2+1,1,col);r(x,y-w,1,2*w+1,col);r(x,y,1,1,white)}
function sprite(rows,x,y,p,z){
 rows.forEach((row,j)=>[...row].forEach((k,i)=>{if(p[k])r(x+i*z,y+j*z,z,z,p[k])}));
}
let seed=97;
function rand(n){seed=(seed*48271)%2147483647;return seed%n}
function roof(x,y,d,tone){
 r(x-d,y,2*d,3,tone);r(x-d-2,y-2,3,3,tone);r(x+d,y-2,3,3,tone);
 for(let i=0;i<d;i+=2)r(x-d+i,y-Math.floor(i*.4),2*(d-i),Math.floor(i*.4)+1,tone);
 r(x-d+4,y+2,2*d-8,1,'#dc7f66');
}
function temple(x,y){
 r(x-1,y-29,2,24,'#734367');
 for(let j=0;j<4;j++){
  const w=9+j*2;
  r(x-w+3,y+j*10,2*w-6,11,'#a75c6d');
  for(let i=5;i<w*2-4;i+=4)r(x-w+i,y+j*10+3,2,4,'#fcab77');
  roof(x,y+j*10,w,'#553d68');
 }
}
function landscape(){
 const tones=['#685d9a','#9168a0','#bb729d','#d97c91','#f38984','#ff9a79','#ffaf77','#ffc572','#ffda8b','#fddd9d'];
 tones.forEach((t,i)=>r(0,i*10,W,11,t));
 disk(203,39,26,26,'#ffbf6d');disk(203,39,23,23,'#ffe199');disk(203,39,20,20,'#fff1b0');
 for(let i=0;i<20;i++){
  const x=rand(330),y=17+rand(44);
  r(x,y,rand(44)+12,1,'#ffb088');r(x+6,y-2,rand(24)+10,2,'#ffa985');
  r(x+12,y-3,10,1,'#ffbc91');
 }
 for(const [index,col] of ['#c2788b','#965a7e','#624875'].entries()){
  for(let x=0;x<W;x+=2){
   const y=Math.floor(48+index*14+Math.sin(x*.053+index*3)*6+Math.sin(x*.09+index)*4+Math.sin(x*.023+3)*9+rand(2));
   r(x,y,2,110-y,col);
  }
 }
 temple(286,47);temple(80,54);
 for(let x=0;x<W;x+=4){
  const y=rand(11)+84;
  r(x,y,5,107-y,'#493758');r(x,y-4,3,6,'#493758');
  if(rand(3)===1)r(x+1,y+1,2,2,'#e69660');
 }
 // Veranda rail and sunset reflected in the floorboards.
 for(let x=0;x<W;x+=21){r(x,88,5,27,'#3c253a');r(x,89,1,25,'#b45151')}
 for(const y of [88,104]){r(0,y,W,5,ink);r(0,y,W,1,'#eb7959');r(0,y+1,W,2,'#9e4340')}
 r(0,112,W,34,'#723a42');
 for(const y of [112,116,122,130,141]){
  r(0,y,W,2,'#4a2a39');r(0,y+2,W,1,'#b8644b');
  for(let xx=rand(70);xx<W;xx+=76)r(xx,y,1,6,'#4a2a39');
 }
 for(let i=0;i<110;i++){const y=115+rand(31),x=rand(380);r(x,y,5+rand(16),1,x>117&&x<247?'#c97350':'#89404a')}
 for(const mirror of [false,true]){
  c.save();if(mirror){c.translate(384,0);c.scale(-1,1)}
  // Cherry branches with alternating shaded and sunlit clusters.
  bar(0,104,57,34,8,'#472a44');bar(42,60,86,16,5,'#472a44');
  bar(45,52,77,42,3,'#472a44');bar(15,78,65,71,4,'#472a44');
  for(let i=0;i<65;i++){
   const x=rand(108),y=rand(50)-1+Math.round((86-x)*.25);
   if(x>60&&y>28&&rand(2))continue;
   const d=4+rand(8);disk(x,y,d+3,d,'#892e55');disk(x,y-3,d+1,d-1,'#cc4161');
   disk(x+1,y-6,d-1,d-3,'#f26b79');r(x-1,y-8,2,2,'#ffad99');
  }
  for(const x of [12,48]){
   frame(x-4,0,14,121,ink,'#843839','#512335');r(x-2,0,3,119,'#b74b39');
   for(const y of [15,19,89,111])frame(x-6,y,18,5,ink,'#d9743b','#f8b458');
   frame(x-9,116,24,6,ink,'#755068','#55374c');
  }
  for(let i=0;i<2;i++){
   const x=i?91:31,y=i?26:44;
   r(x,0,2,y,'#51203c');frame(x-5,y-4,11,5,ink,'#d99b54','#994343');
   disk(x,y+8,9,11,ink);disk(x,y+8,8,10,'#bb2741');disk(x,y+8,6,10,'#ff4d3a');disk(x,y+8,3,10,'#ff8b44');
   for(let j=0;j<4;j++)r(x-7,y+1+5*j,15,1,'#d64b36');
   r(x-4,y+18,9,4,ink);r(x-1,y+22,3,7,gold);
   shine(x,y+7,'#ffe98d',3);
  }
  c.restore();
 }
 r(0,0,W,6,ink);r(0,5,W,2,'#b84f41');r(0,8,W,2,'#3f2436');
 for(let x=0;x<W;x+=14)frame(x,0,10,8,ink,'#723b43','#553044');
 for(let i=0;i<46;i++){const x=rand(382),y=117+rand(28);r(x,y,2,1,'#ff9b9b');r(x+1,y-1,2,1,'#f97077')}
}
landscape();
const face=[
 '...##............##..',
 '..#oo##........##oo#.',
 '..#opp##oooooo##ppo#.',
 '..#oppobboobboobppo#.',
 '..#oooobboobboooooo#.',
 '..#oooooofffffooaoo#.',
 '.#oooooffffffffffooo#',
 '.#oooffffffffffffffo#',
 '.#offffff##fffff##ff#',
 '#offffff##w#fff##w#f#',
 '#offffff####fff####f#',
 '#ffffffpfffffnffffff#',
 '.#ffffppffff#f#fffpp#',
 '..#fffffffffffffff##.',
 '....##ffffffffff##...',
 '......##########.....'
];
const fur={'#':ink,o:'#fb953d',a:'#f8a64e',b:'#be592f',p:'#ff9882',f:'#fff2cd',w:'#fff',n:'#9d3a46'};
function cat(x,bottom,t,move,reduced){
 // Feet stay planted while the hips turn. An impact pushes the front foot into a lunge.
 const m=move?window.Dojo.moves[move.key]:null,heavy=move?.key==='K';
 const age=move?t-move.start:9999,active=age>=0&&age<m?.ready;
 const wind=active?Math.min(1,age/(m.impact*.7)):0;
 const jab=active?Math.max(0,Math.min(1,(age-m.impact*.68)/(m.impact*.32),1-(age-m.impact-48)/(m.ready-m.impact-48))):0;
 const pre=wind*(1-jab)*Math.max(0,1-age/(m?.impact||1));
 const lean=Math.round(jab*(heavy?36:28)-pre*(heavy?19:8)),crouch=Math.round((heavy?14:8)*pre);
 const bop=(reduced||active)?0:Math.round(Math.sin(t/250));
 const hip=x+Math.round(lean*.6),shoulder=x+lean,y=bottom-51+crouch+bop;
 disk(x,bottom+1,39,4,'#422539');
 const lift=Math.round((reduced?0:Math.sin(t/220)*3)+jab*6);
 // Tail curves away from the target.
 for(const [d,col] of [[11,ink],[7,'#eb7934']]){
  bar(hip-11,bottom-12,x-32,bottom-10,d,col);bar(x-32,bottom-10,x-40,bottom-17,d,col);bar(x-40,bottom-17,x-40,bottom-28-lift,d,col);
 }
 r(x-44,bottom-24-lift,7,4,'#b54f32');r(x-44,bottom-31-lift,7,6,white);
 for(const leg of [-1,1]){
  const foot=x+leg*13+Math.round(jab*(leg<0?3:25));
  bar(hip+leg*6,bottom-16,foot,bottom-4,12,ink);
  bar(hip+leg*6,bottom-16,foot,bottom-4,8,'#455685');
  frame(foot-6,bottom-5,15,7,ink,'#d58755',white);
 }
 bar(hip,bottom-15,shoulder,y+29,26,ink);bar(hip,bottom-15,shoulder,y+29,22,'#fcecb2');
 bar(shoulder-8,y+29,hip+6,bottom-15,3,'#4c6393');
 r(hip-13,bottom-17,27,5,ink);r(hip+5,bottom-16,6,6,'#304370');
 // Red headband and two ribbon ends.
 const hx=shoulder-19,hy=y-6;
 for(let i=0;i<2;i++){
  const tip=hy+14+8*i+Math.round((reduced?0:Math.sin(t/130+i)*2)-jab*6);
  bar(hx+3,hy+12,hx-21-5*i,tip,6,ink);bar(hx+3,hy+12,hx-21-5*i,tip,4,red);
 }
 sprite(face,hx,hy,fur,2);
 r(hx+3,hy+10,38,6,ink);r(hx+4,hy+10,36,4,red);r(hx+4,hy+10,36,1,'#ff9a72');
 r(hx+29,hy+10,5,4,white);r(hx+30,hy+11,3,2,red);
 const ahead=heavy?29:31;
 const punch=(side,reach,dy)=>{
  const base=shoulder+side*8,px=shoulder+side*7+9+Math.round(reach*ahead),py=y+31+dy;
  bar(base,y+34,px,py,12,ink);bar(base,y+34,px,py,8,'#fff4d1');
  frame(px-7,py-7,15,14,ink,'#902b47',red);r(px-4,py-5,8,2,'#ff9770');r(px-3,py+3,7,2,'#aa2e46');
 };
 punch(1,!heavy?jab:0,Math.round(-6-jab*6));punch(-1,heavy?jab*1.45:0,Math.round(3-jab*10));
}
function dummy(dx,hit){
 disk(234,123,31,5,'#442135');
 frame(211,114,47,10,ink,'#ad4d32','#762c36');
 bar(234,115,234+dx,60,20,ink);bar(234,115,234+dx,60,16,'#cd723e');
 bar(231,113,231+dx,56,3,'#efad59');
 const x=234+dx;
 for(let j=0;j<2;j++){
  const y=79+j*17;
  frame(x-23,y,46,9,ink,'#914034','#d78445');r(x-20,y+2,39,2,'#f9b063');
 }
 frame(x-15,57,31,52,ink,'#ab5037','#de833e');
 r(x-11,60,5,45,'#efab4f');r(x+8,59,4,48,'#b05a37');
 for(const y of [58,99])for(let k=0;k<3;k++)frame(x-16,y+k*3,33,4,ink,'#ecbd74','#fddd9a');
 for(const [i,col] of [ink,red,white,red,white].entries()){
  const d=13-i*3;disk(x,82,d,d,hit&&i===3?'#fff688':col);
 }
}
const slash=new Image();
// Pixelbolt slash-hit preset. Native 80×64 frames in an eight-column atlas.
slash.src='data:image/png;base64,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';
function paint(canvas,round,time,clock,reduce){
 c=canvas.getContext('2d');c.imageSmoothingEnabled=false;c.drawImage(bg,0,0);
 if(!reduce)for(let j=0;j<17;j++){
  const drift=clock/47+j*39,x=(drift+13*Math.sin(j+clock/650))%W,y=15+(clock/66+j*13)%106;
  r(x,y,3,1,'#ffb7a5');r(x+1,y+1,2,1,'#fc7784');
 }
 const hit=round.seq[round.hits-1],dt=time-(hit?.hit??-9000);
 const push=dt<225?(hit?.key==='K'?13:7)*Math.sin(Math.PI*(dt+40)/270):0;
 dummy(reduce?0:Math.round(push),dt<170);
 cat(153,121,time,round.seq.findLast(v=>v.start<=time),reduce);
 if(dt<240&&!reduce&&slash.naturalWidth){
  const i=Math.min(7,Math.floor(dt/30)),heavy=hit.key==='K';
  const w=heavy?106:80,h=heavy?85:64;
  c.drawImage(slash,i*80,0,80,64,heavy?157:169,heavy?41:49,w,h);
 }else if(dt<200)shine(218,82,'#ffda6e',4);
}
window.ComboArt={paint};
})();
