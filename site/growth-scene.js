(function(){
'use strict';
const c=document.getElementById('trail'),g=c.getContext('2d');
const X=[50,127,206,283,360],Y=[105,85,108,83,69],ink='#201f38',white='#fff6da',gold='#ffd064';
const pen=ctx=>(x,y,w,h,col)=>{ctx.fillStyle=col;ctx.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))};
const dot=pen(g);
function path(x){
 let i=X.findIndex(n=>x<=n);
 if(i<=0)return i<0?Y[4]:Y[0];
 let t=(x-X[i-1])/(X[i]-X[i-1]);
 return Math.round(Y[i-1]+(Y[i]-Y[i-1])*(3*t*t-2*t*t*t));
}
function landscape(k){
 const bg=document.createElement('canvas');bg.width=400;bg.height=148;
 const p=pen(bg.getContext('2d'));
 let seed=33;
 const rnd=n=>{seed=(seed*16807)%2147483647;return Math.floor(n*seed/2147483647)};
 function oval(x,y,w,h,col){
  for(let i=-h;i<=h;i++){const r=Math.round(w*Math.sqrt(1-i*i/h/h));p(x-r,y+i,1+r*2,1,col)}
 }
 const sky=[
  ['#5587b8','#66a2cb','#7fbddd','#9cd7ea','#bde6eb','#deeee4','#fff3d4','#fff8db'],
  ['#724170','#a35274','#ce6671','#e8836c','#ff9b6d','#ffbe7c','#ffda91','#fff3ba'],
  ['#192849','#28376a','#414c8b','#535d9b','#756eae','#a788bc','#ba9ec4','#ffe6d6']
 ][k];
 sky.forEach((col,i)=>p(0,i*8,400,8,col));
 if(k===2)for(let i=0;i<85;i++)p(rnd(400),rnd(54),1,1,white);
 oval(225,26,21,21,sky[5]);oval(225,26,19,19,sky[6]);oval(225,26,17,17,sky[7]);
 if(k===2)oval(217,19,15,15,sky[2]);
 for(const [x,y] of [[30,13],[67,29],[140,17],[260,32],[302,9],[395,16]]){
  for(let j=0;j<8;j++)oval(x+rnd(42)-21,y-rnd(4),3+rnd(13),1+rnd(5),sky[k===2?3:7]);
  p(x-28,y,64,2,sky[k===2?2:6]);p(x+3,y+4,23,1,sky[5]);
 }
 for(const [x,y] of [[171,11],[180,15],[184,9],[71,17],[78,20]]){
  p(x,y,5,1,ink);p(x+2,y+1,1,1,ink);p(x-1,y-1,1,1,ink);p(x+5,y-1,1,1,ink);
 }
 const hills=[['#85b6c3','#6995a9','#427d8e'],['#cd7c78','#a15d6d','#744662'],['#695a97','#494178','#303662']][k];
 for(let j=0;j<3;j++)for(let x=0;x<400;x+=2){
  const y=35+j*11+Math.sin(.043*x+j*3)*9+Math.sin(.133*x+2*j)*3+rnd(4);
  p(x,y,2,90,hills[j]);
  if(!j&&y<33)p(x,y,2,34-y+rnd(4),sky[6]);
 }
 // A stone fort on the last ridge.
 for(const [x,y,w] of [[319,37,12],[341,24,16],[376,34,14],[393,23,13]]){
  p(x-w/2,y,w,52,hills[2]);p(x,y,w/2,52,'#384762');
  for(let i=0;i<=w;i++)p(x-Math.floor(i*.7),y-w+i,Math.floor(i*.7)*2+1,1,i===w?ink:'#813954');
  p(x,y-w-6,1,8,ink);p(x+1,y-w-5,9,3,'#ff7459');p(x+8,y-w-3,5,2,'#ffac68');
  for(let j=0;j<2;j++)p(x-4+j*6,y+4,2,4,gold);
 }
 // Water and mist in the valley.
 p(0,68,400,80,['#56b1bd','#b97377','#384d80'][k]);
 for(let i=0;i<550;i++)p(rnd(400),68+rnd(58),3+rnd(9),1,i%3?sky[3]:sky[6]);
 for(let i=0;i<65;i++)p(208+rnd(32),68+rnd(45),2+rnd(7),1,sky[7]);
 const grass=[['#23404b','#225653','#35795e','#63a258','#9ac659','#d9dc76'],['#322842','#53404a','#72444b','#ab5e47','#e1894c','#ffc574'],['#19233f','#213551','#314d66','#45828b','#55a7a3','#a1d5be']][k];
 function pine(x,y,h){
  p(x-1,y-h,3,h,'#37293a');
  for(let j=2;j>=0;j--){
   const m=h*(.36+.09*j);
   for(let a=0;a<m;a+=2){
    const w=Math.floor(a*.58)+rnd(2);
    p(x-w,y-h+j*h*.2+a,2*w+1,2,grass[1]);p(x-w,y-h+j*h*.2+a,w+1,2,grass[2]);
    if(a<m*.32)p(x,y-h+j*h*.2+a,w+1,2,grass[3]);
   }
  }
 }
 for(const x of [2,14,32,75,98,137,150,168,248,263,300,317,377,399])pine(x,path(x)-7,x<25||x>390?70:19+rnd(33));
 for(let i=0;i<80;i++){
  let x=rnd(400);oval(x,path(x)-9-rnd(7),6+rnd(12),4+rnd(4),grass[rnd(3)+1]);
 }
 for(let x=0;x<400;x++){
  const y=path(x);
  p(x,y-15-rnd(5),1,170,grass[3]);p(x,y-12-rnd(5),1,26+rnd(7),grass[4]);
  p(x,y-8-rnd(3),1,19+rnd(4),'#bd8050');
  p(x,y-7-rnd(3),1,17+rnd(2),'#e4ac64');
  p(x,y-5-rnd(3),1,12+rnd(3),'#ffcf7b');
 }
 for(let i=0;i<220;i++){
  const x=rnd(400),y=path(x)+rnd(16)-7;
  p(x,y,1+rnd(5),1,i%2?'#eda65d':'#ffe29a');
 }
 for(let x=25;x<400;x+=7){p(x,path(x),3,2,'#b47b51');p(x,path(x),3,1,white)}
 for(let i=0;i<800;i++){
  const x=rnd(400),y=path(x)+15+rnd(55);
  p(x,y,2+rnd(6),1+rnd(2),grass[2+rnd(4)]);
 }
 for(let i=0;i<200;i++){
  const x=rnd(400);
  oval(x,Math.round(141+Math.cos(x*.028)*6-rnd(16)),6+rnd(10),3+rnd(7),grass[rnd(3)]);
 }
 for(let i=0;i<100;i++){
  const x=rnd(400),y=path(x)+16+rnd(46);
  p(x,y,1,4,grass[2]);p(x-2,y+2,2,1,grass[4]);
  p(x-1,y,3,2,[white,'#ff9061',gold,'#ffa6a8'][i%4]);p(x,y-1,1,2,white);
 }
 return bg;
}
const maps=[];
const colors={x:ink,w:white,g:gold,o:'#ef924f',r:'#db4a48',s:'#ad513e',m:'#65e6bc',e:'#379577',b:'#53628c',d:'#363450',t:'#afd8ea',p:'#f5998c'};
const sprites=[
 ['...xxx..xxx...','..xmmexxmmx...','...xeememx....','....xxexx.....','...xxxxxxx....','..xwmmmmeex...','.xwmmmmmmeex..','.xmmxmmxmeex..','.xmmxmmxmeex..','.xmpmxxmpeex..','..xeeeeeeex...','...xxxxxxx....'],
 ['....xxxxx.....','..xxwgrrrxx...','.xwwwrrrrrrx..','.xwgrrrwwrrx..','xrrrwwrwwwrsx.','xrrwwwrrgrrsx.','xssrrrssssrsx.','.xxxxxxxxxxx..','..xwwwwwwx....','..xwxwwxwx....','..xwpwwpwx....','..xogggggx....','.xxxxxxwxxx...'],
 ['....xx....xx...','...xggx..xrox..','..xgorgxxrrorx.','..xroooorroorx.','..xgoooooooorx.','.xgxwoooororx..','xggxxwoooooorxx','.xxwwgggoroosrx','..xwwggoorrrssx','...xrgrrrssrxx.','....xxxxxxx....','....xox.xox....'],
 ['....xxxxxx......','...xwtttbbx.....','..xwtttbdbbx....','..xttbbbddbx....','.xbbbddddbbbx...','.xdrddrdddddx...','..xxxxxxxxxx....','.xtxbtgbbxttx...','xwxxtbgbbxttbx..','xtbxtbgbbxbdbx..','.xxxbbbbbxxxx...','..xttxxxttx.....','..xxxx.xxxx.....'],
 ['......x...x...x......','.....xgx.xgx.xgx.....','.....xgggggggggx.....','..xxxxgggrgggggxxxx..','.xggrxxxxxxxxxxxrgox.','.xgrxgoooooooooxrgox.','..xxgoooooooooooxxx..','.xrgoxxoooooooxxogrx.','xrrgoowxxoooxxwoogrrx','xrrgooxxoooooxxoogrrx','xrrgoowwwwxwwwwoogrrx','.xrgoowwxxxxxwwoogrx.','.xrrggoowwwwwooggrrx.','..xxrrgggggggggrrxx..','..xogxxrrrrrrrxxgox..','..xwwwxxxxxxxxxwwwx..','..xxxxx.......xxxxx..']
];
const cat=['..xx......xx...','..xox....xox...','..xwoxxxxowx...','..xwwwoowwwxx..','.xwwwwowwwwwx..','.xwwwxwwwwxwx..','.xwwwxwwwwxwx..','.xwwpwwxxwwpx..','..xwwwwwwwwx...','xx.xrrrrrrx....','xoxrrxbgbxwx...','xwwxoxbbbxwx...','.xxwxwxxxwx....','...xxx..xxx....'];
function sprite(rows,x,y){
 const l=Math.round(x-rows[0].length),t=Math.round(y-rows.length*2);
 rows.forEach((line,r)=>{for(let a=0;a<line.length;a++){const col=colors[line[a]];if(col)dot(l+2*a,t+2*r,2,2,col)}});
}
function sword(x,y,level,hit){
 dot(x+9,y-8,4,2,ink);
 const color=[null,'#bcd5e3',gold,'#6afae3'][level];
 if(hit){dot(x+11,y-10,18,5,ink);dot(x+12,y-9,16,3,color);dot(x+13,y-9,14,1,white)}
 else{
  for(let i=0;i<7;i++)dot(x+11+i,y-12-2*i,6,4,ink);
  for(let i=0;i<7;i++){dot(x+12+i,y-12-2*i,4,3,color);dot(x+12+i,y-12-2*i,1,2,white)}
 }
 dot(x+9,y-12,8,3,'#a7593c');dot(x+9,y-12,8,1,gold);
}
function sparkle(x,y,r,col){
 dot(x-r,y,r*2+1,1,col);dot(x,y-r,1,r*2+1,col);dot(x,y,1,1,white);
}
function tag(text,x,y,color){
 g.font='bold 10px monospace';g.textAlign='center';
 const width=Math.ceil(g.measureText(text).width/2)+3;
 dot(x-width,y-9,width*2,12,ink);
 g.fillStyle=color;g.fillText(text,Math.round(x),Math.round(y));
}
window.showGrowth=(stage,selected,r,f,reduced,t=1)=>{
 const E=window.GrowthEngine;
 g.drawImage(maps[stage]??=landscape(stage),0,0);
 const j=f?.j??0,row=r?.rows[j],mode=f?.type;
 const strike=mode==='strike',hurt=mode==='counter',finish=mode==='crown';
 const pulse=reduced?0:Math.sin(t*Math.PI);
 for(let i=0;i<5;i++){
  const x=X[i],y=Y[i];
  if(i<j||i===j&&(mode==='loot'||finish)){
   dot(x-2,y-23,3,23,ink);dot(x-1,y-22,1,22,white);dot(x+1,y-22,13,8,'#238073');dot(x+1,y-22,12,6,'#75efb5');
   dot(x+6,y-21,2,4,white);dot(x+5,y-20,4,2,white);continue;
  }
  const active=f&&i===j;
  const k=active?(strike?4:hurt?-5:0)*pulse:0;
  dot(x-14,y-1,28,4,'#ad734a');dot(x-10,y-2,20,4,'#926049');
  sprite(sprites[i],x+k,y-(active&&strike?3*pulse:0));
  const h=y-sprites[i].length*2;
  const bar=active?f.foe/row.life:1;
  dot(x-13,h-7,26,5,ink);dot(x-12,h-6,24*bar,3,'#ff755d');
  if(i===selected){
   for(let a=0;a<6;a++)dot(x-5+a,h-15+a,11-a*2,1,gold);
   dot(x-13,h-8,26,1,white);
  }
 }
 const at=i=>i<0?15:X[i]-(i===4?34:29);
 let x=at(j);
 if(mode==='walk')x=at(j-1)+(x-at(j-1))*(t*t*(3-2*t));
 else if(!f)x=15;
 if(strike)x+=8*pulse;if(hurt)x-=4*pulse;
 const y=path(Math.round(x)),hop=mode==='walk'?Math.abs(Math.sin(t*3*Math.PI))*4:strike?pulse*3:finish?pulse*8:0;
 dot(x-10,y,20,3,'#995338');
 if(mode==='fall'){
  g.save();g.translate(Math.round(x),y);g.rotate(-Math.PI/2);sprite(cat,12,0);g.restore();
  tag('KO',x,y-30,'#ff9986');
 }else{
  const level=E.level(f?.xp??0);
  sprite(cat,x,y-hop);sword(x,y-hop,level,strike);
  if(strike||hurt){
   const tx=strike?X[j]:x,color=strike?gold:'#ff9a90';
   sparkle(tx-6,y-15,Math.round(9*pulse),color);
   tag('-'+f.value,tx,y-46-t*5,color);
  }
  if(mode==='loot'||finish){
   const up=level>E.level(row.xp);
   const word=up?'Lv.'+level+' ↑':row.prize==='heal'?'+'+row.heal+' HP':row.prize==='rush'?'x2':'+'+row.prize+' XP';
   if(finish){
    sprite(['x..x..x','gxgxgxg','xgggggx','xggrggx','.xxxxx.'],x+1,y-hop-24);
   }else tag(word,Math.max(25,x),y-38,gold);
   for(let i=0;i<(finish?24:8);i++){
    const a=i*2.4,d=(17+13*t)*(1+.15*Math.sin(i));
    const dx=Math.cos(a)*d,dy=Math.sin(a)*d;
    if(Math.abs(dx)>16||dy>19)sparkle(x+dx,y-15+dy,1+i%3,i%2?gold:white);
   }
  }
 }
};
})();