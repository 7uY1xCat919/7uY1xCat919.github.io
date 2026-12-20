(function(){
'use strict';
const E=window.CrowdEngine,ink='#231934',cream='#fff5cf',gold='#ffca57',red='#e4454c',tones=['#64f5ec','#ffdc69','#ff98b5'];
function paper(w,h){
 const c=document.createElement('canvas');c.width=w;c.height=h;return c;
}
function pen(g){return (x,y,w,h,color)=>{g.fillStyle=color;g.fillRect(Math.round(x),Math.round(y),w,h)}}
function backdrop(level){
 const c=paper(E.width,E.height),g=c.getContext('2d'),box=pen(g);
 let seed=3283;
 function dice(n){seed=(seed*1664525+1013904223)>>>0;return Math.floor(seed/4294967296*n)}
 function disk(x,y,r,col){
  for(let i=-r;i<=r;i++){const w=Math.floor(Math.sqrt(r*r-i*i));box(x-w,y+i,2*w+1,1,col)}
 }
 const sky=[
  ['#634286','#82509a','#a36299','#bf6899','#e07c8d','#ff9177','#ffb778','#ffcd7f','#ffe39c','#ffc487'],
  ['#20254c','#3c336d','#514184','#7055a1','#8b69ad','#b274b2','#d485a3','#fa8c9a','#ffac8c','#ffa881'],
  ['#131833','#1f2144','#2e3161','#354379','#435090','#5062a1','#666da2','#887aae','#b990b2','#db97b4']
 ][level];
 sky.forEach((color,i)=>box(0,i*5,408,5,color));
 const top=33-level*7;
 if(level)for(let i=0;i<55;i++)box((i*91)%408,(i*i*7)%33,1,1,cream);
 disk(233,top,27,level?'#9482bc':'#ffbc7e');disk(233,top,24,level?'#ccabdb':'#ffe494');disk(233,top,22,level?'#ffeddd':'#fff1b3');
 if(level===2)disk(224,12,20,'#314176');
 for(const [x,y] of [[115,8],[181,18],[251,13],[376,7],[301,30],[72,21],[222,31]]){
  box(x-21,y+1,48,2,'#ffc699');box(x-14,y,31,2,'#ffdda5');box(x-9,y-2,12,3,'#ffe9bd');box(x+25,y+4,9,1,'#ffe6ac');
 }
 for(const [cx,cy] of [[156,9],[166,6],[170,13],[280,8],[286,11]]){
  box(cx,cy,5,1,'#4c305a');box(cx+2,cy+1,1,1,'#4c305a');box(cx-1,cy-1,1,1,'#4c305a');box(cx+5,cy-1,1,1,'#4c305a');
 }
 for(let k=0;k<3;k++)for(let x=0;x<408;x+=3){
  const y=Math.round(21+k*8+Math.sin(x*.056+k)*4+Math.sin(x*.15)*2+dice(4)+(Math.abs(x-233)<48?11:0));
  box(x,y,3,56-y,['#b66083','#764575','#473662'][k]);
 }
 for(let x=2;x<408;x+=8+dice(6)){
  const h=4+dice(9);box(x,49-h,12,h,'#3d3055');
  box(x-1,49-h,14,2,'#30284f');box(x+3,47-h,6,2,'#30284f');
  for(let j=0;j<3;j++)if(dice(3))box(x+2+j*3,52-h,1,2,gold);
 }
 for(const [x,top,n] of [[119,15,3],[342,5,5],[366,19,3],[144,26,2],[315,23,2]]){
  box(x-1,top-4,2,49-top,'#382952');
  for(let i=0;i<n;i++){
   const y=top+i*8,k=5+i*2;
   box(x-k+2,y+1,k*2-4,8,'#513154');box(x-k+3,y+5,2,3,'#ff9974');box(x+k-5,y+5,1,3,gold);
   box(x-k-3,y+1,2*k+6,2,ink);box(x-k,y,2*k,3,'#262142');box(x-k+3,y-2,2*k-6,3,'#262142');
   box(x-k-3,y,2,2,ink);box(x+k+1,y,2,2,ink);
   box(x-k+2,y+3,2*k-4,1,'#dd6970');
  }
 }
 // Reflections, floating lanterns and the parapet.
 box(0,48,408,144,'#332956');
 for(let i=0;i<280;i++){
  const x=dice(408),y=48+dice(144);
  box(x,y,2+dice(10),1,['#594582','#704679','#934b7a'][i%3]);
 }
 box(70,47,338,2,'#f08a63');box(70,49,338,2,'#662b45');
 box(70,52,338,1,'#9f4653');
 for(let x=73;x<410;x+=24){
  box(x,43,4,12,ink);box(x,44,2,9,red);box(x-1,43,6,2,'#ffb24c');
  if(x%48===1){box(x-2,37,8,6,'#b63e4d');box(x-1,37,6,5,'#ff984e');box(x,38,4,4,'#ffe67f');box(x-2,36,8,1,ink)}
 }
 for(const [r,y] of E.rows.entries()){
  box(84,y-17,324,37,ink);box(84,y-16,324,33,'#63537b');
  for(let j=0;j<4;j++)for(let x=80+(j%2)*11;x<410;x+=22){
   const t=y-16+j*8;
   box(x,t,21,7,['#76688c','#776e95','#827097','#877799'][dice(4)]);
   box(x+1,t,19,1,'#9687a8');
   box(x+2+dice(9),t+2+dice(3),4,1,'#6b5b83');
  }
  box(84,y+16,324,4,ink);box(84,y+16,324,1,'#baa2a6');
  for(let x=98;x<408;x+=34)box(x,y+17,17,1,'#6b5877');
  box(E.gate-2,y-16,5,32,'#6b3c64');box(E.gate,y-16,2,32,gold);
  box(E.gate-6,y-17,13,3,gold);box(E.gate-6,y+15,13,2,gold);
  for(let i=-4;i<=4;i++)box(120-Math.abs(i),y+i,2,1,'#ffdaa6');
  box(85,y-17,17,34,'#423759');box(86,y-13,15,26,'#241b40');
  for(let j=0;j<=r;j++)box(89,y+4*j-r*2,9,2,tones[r]);
 }
 box(69,172,340,4,'#231934');box(69,172,340,1,'#ffb064');
 for(let x=100;x<412;x+=32){
  box(x,171,8,15,ink);box(x,172,6,10,'#7a4861');
  box(x-2,170,12,4,ink);box(x-1,170,10,2,'#ed986d');box(x+2,172,3,6,'#b76b72');
  box(x-1,188,10,1,'#c66772');box(x-3,191,8,1,'#ed8e77');
 }
 // Gate of the shrine and its cherry trees.
 for(let i=0;i<115;i++){
  const x=dice(88),y=35+dice(108);
  disk(x,y,4+dice(8),['#38254f','#4d3057','#632451','#923659'][dice(4)]);
 }
 for(const x of [5,69]){
  box(x,22,12,130,ink);box(x+2,23,8,127,'#973042');box(x+3,23,4,105,red);box(x+3,23,2,105,'#ff8452');
  for(const y of [48,58,120]){box(x-1,y,14,5,'#302039');box(x,y+1,12,1,gold)}
 }
 box(0,39,86,7,ink);box(0,40,86,4,red);box(0,40,86,1,'#ff934e');
 box(0,26,89,9,ink);box(0,27,89,5,'#bf3945');box(0,27,89,2,'#ff8759');
 box(0,21,92,6,ink);box(0,19,92,3,'#523856');box(0,19,92,1,'#ac5b60');
 for(let i=0;i<5;i++){box(82+i*2,19-i,12-i*2,5,ink);box(82+i*2,19-i,11-i*2,1,'#a75b60')}
 box(36,28,14,20,ink);box(37,29,12,18,gold);box(38,30,10,16,'#782f47');
 for(let i=0;i<5;i++)box(42-Math.min(i,4-i),34+i*2,2+2*Math.min(i,4-i),2,gold);
 for(const x of [22,58]){
  box(x,46,1,23,ink);box(x-6,51,13,15,'#932e4c');box(x-5,50,11,17,red);
  box(x-4,52,9,13,'#ff964b');box(x-3,54,7,9,'#ffe889');
  box(x-4,49,9,2,ink);box(x-4,65,9,2,ink);box(x,67,1,5,gold);
 }
 box(0,140,86,52,ink);
 for(let j=0;j<4;j++){
  box(0,143+j*10,80,8,'#69375d');box(0,143+j*10,80,2,'#b65d65');
  for(let x=0;x<81;x+=15)box(x,144+j*10,2,6,'#4a2c55');
 }
 box(0,137,84,5,ink);box(0,138,84,2,'#ffc36d');
 for(let i=0;i<75;i++){
  const x=i<38?dice(36):86+dice(14),y=i<38?dice(19):34+dice(46);
  disk(x,y,2+dice(6),['#ec5879','#a73c66','#ff9d96','#e55b75'][dice(4)]);
  box(x,y,2,2,'#ffd2b9');
 }
 for(let i=0;i<40;i++)box(dice(103),169+dice(22),4,3,dice(2)?'#d54969':'#ff9885');
 return c;
}
const sprites=[
 ['.....11.......','...112211.....','...1233211....','..125333321...','.12553333321..','.123333333321.','1231133113321.','1231133113321.','1233333333321.','1222444433221.','.12222222221..','..111111111...'],
 ['.11........11.','.151..111.151.','.152112321251.','.123333333321.','..1333333331..','.123533353321.','.123113113321.','.123113113321.','.123333333321.','..1225552221..','.123222222321.','..1111111111..'],
 ['....11..11....','...12311231...','..1233333321..','11123333332111','13212333331231','13211133111231','.131513315131.','..1311331131..','..1233333321..','...12255221...','..1222222221..','...11111111...']
];
function foe(type,helmet){
 const c=paper(16,17),g=c.getContext('2d'),b=pen(g);
 const colors=[null,'#241c37',...[['#17848b','#65fce4','#51cece','#d0fffb'],['#bd4058','#ff9461','#d85552','#ffeb9e'],['#7850ba','#c299ff','#aa5adb','#fff2fe']][type]];
 b(2,14,12,2,'#4c3962');
 sprites[type].forEach((row,y)=>[...row].forEach((v,x)=>{if(v!=='.')b(1+x,y+2,1,1,colors[Number(v)])}));
 if(helmet){b(2,2,12,5,ink);b(4,0,8,3,ink);b(4,1,7,4,'#b9cff0');b(5,1,2,3,cream);b(2,5,11,1,'#ffea91')}
 return c;
}
function mage(g,cast,bob){
 const b=pen(g);
 g.save();g.translate(16,80+bob);
 // Tail, boots, coat and scarf.
 b(-7,32,13,11,ink);b(-10,27,9,11,ink);b(-8,29,5,7,'#ffa249');b(-5,34,10,6,'#eda249');
 b(-8,28,5,4,cream);b(2,24,32,21,ink);b(0,38,37,9,ink);b(0,45,13,8,ink);b(23,45,13,8,ink);
 b(2,46,9,5,cream);b(25,46,9,5,cream);b(4,29,28,12,'#644ba4');b(2,41,33,4,'#3d337d');
 b(3,42,30,2,gold);b(15,28,8,16,'#b4414c');b(16,30,3,12,red);
 b(6,33,6,3,cream);b(8,31,2,7,cream);b(33,28,7,9,ink);b(33,30,6,5,cream);
 b(-9,23,20,7,ink);b(-6,25,18,3,red);b(2,25,32,7,ink);b(3,26,30,4,red);b(4,26,25,1,'#ff8964');
 b(15,29,8,6,gold);b(17,31,4,2,'#a96741');
 // Bright orange cat with a white muzzle.
 b(0,1,37,24,ink);b(3,-2,31,30,ink);b(-2,6,42,14,ink);
 b(1,-10,7,14,ink);b(5,-7,7,12,ink);b(27,-7,7,12,ink);b(32,-10,6,17,ink);
 b(3,-7,4,13,'#ffad4f');b(5,-4,5,11,'#eb6957');b(33,-7,3,13,'#ffad4f');b(30,-4,4,11,'#eb6957');
 b(5,0,28,25,'#ff9b3b');b(2,3,33,20,'#ffac47');b(0,8,38,11,'#ffad4d');
 b(11,0,3,6,'#d36132');b(18,0,3,8,'#d36132');b(25,0,3,6,'#d36132');
 b(2,15,34,7,cream);b(5,18,28,8,cream);b(16,10,9,11,cream);
 for(const x of [9,27]){
  b(x,10,5,7,ink);b(x,10,2,2,cream);b(x-1,18,5,2,'#ff9080');
 }
 b(19,16,4,2,'#9a4d41');b(20,18,2,2,ink);b(17,20,3,1,ink);b(22,20,3,1,ink);
 b(-5,13,7,2,ink);b(-4,18,7,2,ink);b(36,13,7,2,ink);b(36,18,7,2,ink);
 const x=cast?49:45;
 b(x-2,12,5,39,ink);b(x,12,2,37,gold);b(x-6,5,13,14,ink);b(x-4,7,9,10,'#ffaf40');
 b(x-2,3,5,15,gold);b(x-3,8,7,7,'#52daca');b(x-1,9,3,5,'#e5fffd');b(37,30,x-35,5,cream);
 if(cast){b(x-8,11,17,2,cream);b(x,-1,2,23,cream)}
 g.restore();
}
const masks=Array.from({length:6},(_,i)=>foe(i%3,i>=3));
function prepare(canvas){
 const g=canvas.getContext('2d'),box=pen(g),backgrounds=[];
 g.imageSmoothingEnabled=false;
 function draw(s,fx,opts,reduced=false){
  let submitted=0,culled=0,particles=0;
  g.drawImage(backgrounds[s.level]??=backdrop(s.level),0,0);
  const age=s.last?s.tick-s.last.at:100;
  const hot=E.fast(s);
  for(let r=0;r<3;r++){
   const y=E.rows[r];
   if(hot===r){box(110,y-17,298,2,'#ff4967');box(110,y+15,298,2,'#ff4967');box(85,y-13,17,26,'#d12748')}
   if(E.front(s,r)<127){box(102,y-16,5,32,'#ff5644');box(103,y-8,2,11,cream);box(103,y+5,2,2,cream)}
   for(const m of s.lanes[r]){
    const x=Math.round(m.x)-8;
    // Each sprite has one transparent pixel of left padding.
    if(opts.cull&&x+1>=E.width){culled+=2;continue}
    for(let j=0;j<2;j++){
     const bob=reduced?0:((s.tick+3*m.i+j*3)%12<6?0:1);
     g.drawImage(masks[r+(m.hp>1?3:0)],x,y+(j?0:-16)-bob);submitted++;
    }
   }
   if(s.queued===r){box(87,y-16,14,2,cream);box(87,y+14,14,2,cream)}
  }
  if(!s.result&&age<(reduced?4:8)){
   const {r,hits}=s.last,y=E.rows[r],end=hits.at(-1).x+7;
   const size=(reduced?1:Math.max(1,5-age));
   for(let i=0;i<40;i++){
    const x=64+i,t=91+(y-91)*i/40;
    box(x,t-2,2,5,tones[r]);box(x,t,2,2,cream);
   }
   box(103,y-size,end-103,size*2+1,tones[r]);box(103,y-1,end-103,2,cream);
   for(const h of hits){
    box(h.x-1,y-13,3,27,tones[r]);box(h.x-3,y-7,7,3,cream);box(h.x-3,y+7,7,3,cream);
    if(h.armor){box(h.x-3,y-15,7,3,gold)}
   }
  }
  for(const p of fx.live){
   if(opts.cull&&p.x>=E.width)continue;
   const k=p.color===3?1:p.life>5?3:2;
   box(p.x,p.y,k,k,[cream,gold,'#f87b75','#c0a3b0'][p.color]);particles++;
  }
  mage(g,age<8,reduced||s.result?0:Math.floor(s.tick/16)%2);
  if(s.result){
   const won=s.result==='won',color=won?gold:'#ff9699';
   box(152,85,186,52,ink);box(155,88,180,46,color);box(157,90,176,42,'#392749');
   for(let i=0;i<3;i++){
    const x=223+i*22,t=i<s.life?gold:'#776583';
    box(x-4,93,9,4,t);box(x-2,91,5,9,t);box(x-1,93,2,2,cream);
   }
   g.fillStyle=cream;g.textAlign='center';g.font='bold 17px "Microsoft YaHei", sans-serif';
   g.fillText(won?'霞光桥守住了！':'城门失守',245,123);
   if(won)for(let i=0;i<44;i++){
    const x=105+(i*71)%292,y=12+(i*197)%152;
    if(x<143||x>350||y<82||y>142){box(x,y-2,1,5,gold);box(x-2,y,5,1,cream)}
   }
  }
  return {submitted,culled,particles};
 }
 return draw;
}
window.CrowdScene={prepare};
})();
