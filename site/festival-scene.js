(function(){
'use strict';
const E=window.Festival,ink='#251632',cream='#fff3ce',gold='#ffd469',pink='#ff6385';
const fur=['#ffa043','#88bff5','#fff4da'],shade=['#d15b41','#6665ad','#e5a88f'];
const roofs=[['#22bdb7','#0a777f','#8ff1ce'],['#ee4d66','#a12b50','#ff967d'],['#ff912f','#cb452f','#ffe37e']];
function pen(canvas){
 const g=canvas.getContext('2d');g.imageSmoothingEnabled=false;
 const b=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),w,h)};
 function disk(x,y,r,c){
  for(let i=-r;i<=r;i++){
   const w=Math.floor(Math.sqrt(r*r-i*i));b(x-w,y+i,2*w+1,1,c);
  }
 }
 return {b,disk,g};
}
function lamp(b,x,y){
 b(x-4,y,9,10,ink);b(x-5,y+2,11,6,ink);b(x-3,y-2,7,14,ink);
 b(x-3,y+1,7,8,pink);b(x-4,y+2,9,6,'#ff6548');b(x-2,y+1,5,8,'#ffab43');
 b(x-1,y+2,3,5,'#fff89a');b(x,y+12,1,3,gold);b(x-2,y-1,5,1,gold);
}
function scenery(day,level){
 const c=document.createElement('canvas');c.width=384;c.height=144;
 const {b,disk}=pen(c);
 let seed=1209;
 const rnd=n=>{seed=(seed*16807)%2147483647;return Math.floor(n*seed/2147483647)};
 const sky=[
  ['#382864','#56347c','#74468c','#94508e','#c45d85','#ed7181','#ff9575','#ffc779'],
  ['#202150','#312e77','#394087','#484c93','#6353a5','#9463ab','#ee7b99','#ffa398'],
  ['#12183d','#1c2050','#282461','#343076','#523575','#723a89','#9f4c88','#dc6684']
 ][day];
 sky.forEach((color,i)=>b(0,i*9,384,9,color));
 for(let i=0;i<120;i++)b(rnd(384),rnd(53),1,1,i%2?cream:'#c69ae4');
 const moon=133+day*52;
 disk(moon,26,22,'#ffb084');disk(moon,26,20,'#ffdf90');disk(moon,26,18,cream);
 for(let i=0;i<20;i++){
  const x=rnd(384),y=16+rnd(33);
  b(x,y,10+rnd(19),1,'#ffd0ba');b(x-4,y+1,18+rnd(12),2,'#fe9c99');
 }
 for(let layer=0;layer<2;layer++){
  for(let x=-12;x<384;x+=10+rnd(13)){
   const y=32+rnd(28)+layer*7,w=12+rnd(10),color=layer?'#402957':'#6c4280';
   b(x,y,w,92-y,color);b(x-2,y,w+4,2,'#33214f');b(x+2,y-2,w-4,3,color);
   for(let j=0;j<3;j++)if(rnd(3))b(x+2+j*4,y+5,2,5,rnd(2)?gold:pink);
  }
 }
 // Fairground wheel and a double string of paper lights.
 const fx=[49,309,84][level];
 for(let i=0;i<160;i++){
  const a=i*Math.PI/80,x=Math.cos(a),y=Math.sin(a);
  for(const r of [23,27])b(fx+x*r,33+y*r,2,2,i%3?pink:cream);
  if(i%16===0){
   for(let k=1;k<27;k++)b(fx+k*x,33+k*y,1,1,'#ffb788');
   b(fx+x*27-3,33+y*27,7,6,ink);b(fx+x*27-2,33+y*27+1,5,4,gold);
  }
 }
 disk(fx,33,5,ink);disk(fx,33,3,cream);
 for(let x=0;x<384;x++){
  const y=Math.floor(14*Math.sin(x*Math.PI/128));
  b(x,1+Math.abs(y),1,2,ink);
  if(x%16===0)b(x,3+Math.abs(y),2,2,cream);
  if(x%32===16)lamp(b,x,5+Math.abs(y));
 }
 b(0,73,384,71,'#482752');
 for(let j=0;j<8;j++)for(let x=j%2?-10:0;x<384;x+=27){
  const y=73+j*9;
  b(x,y,26,8,['#784163','#623660','#904668','#784568'][rnd(4)]);
  b(x,y,25,1,'#ac6281');b(x+2+rnd(9),y+rnd(5)+2,5,1,'#4e2a5b');
 }
 for(let i=0;i<175;i++)b(rnd(384),78+rnd(66),2,1,[gold,pink,'#77efdf'][rnd(3)]);
 // Canal lights sit behind the cats resting on the quay.
 b(0,124,384,20,ink);b(0,125,384,2,'#de795e');b(0,127,384,17,'#322452');
 for(let i=0;i<165;i++)b(rnd(384),128+rnd(16),2+rnd(9),1,['#514075','#664c91','#995077'][i%3]);
 for(let x=13;x<384;x+=45){
  b(x,119,5,10,ink);b(x+1,120,3,7,'#a64b45');b(x-1,119,7,2,'#fda466');
  for(let i=0;i<5;i++)b(x+rnd(5)-3,130+i*3,3+rnd(5),1,['#ffd977','#ea755c','#b74b63'][i%3]);
 }
 for(let x=34;x<384;x+=94){
  const y=130+rnd(7);
  b(x-6,y,13,2,'#f58552');b(x-4,y+2,9,1,'#e04962');b(x-2,y-4,5,4,gold);b(x,y-6,1,5,cream);
 }
 for(let x=0;x<385;x+=128){
  b(x-3,42,6,56,ink);b(x-1,44,2,51,'#d37654');
  for(let i=0;i<3;i++)lamp(b,x,43+i*15);
 }
 return c;
}
function cat(p,x,y,type,step,cheer,scale=1){
 const {b,g}=p;
 g.save();g.translate(Math.round(x),Math.round(y));g.scale(scale,scale);
 b(-7,-1,15,2,'#48254c');
 const f=fur[type],s=shade[type];
 b(-5,-9,11,9,ink);b(-4,-7,9,5,s);
 b(-6,-2-step,5,3,ink);b(2,-2+step,5,3,ink);
 b(-5,-2-step,3,2,cream);b(3,-2+step,3,2,cream);
 b(-9,-6,5,3,ink);b(-10,-9,4,5,ink);b(-9,-8,2,4,f);
 b(-5,-8,11,3,'#ee3555');b(0,-6,2,2,gold);
 b(-7,-15,15,7,ink);b(-6,-18,3,11,ink);b(4,-18,3,11,ink);b(-5,-16,11,10,ink);
 b(-5,-17,1,4,f);b(5,-17,1,4,f);b(-6,-14,13,5,f);b(-4,-15,9,8,f);
 for(let i=-2;i<=2;i+=2)b(i,-15,1,i?2:3,s);
 b(-4,-9,9,2,cream);b(-1,-11,3,3,cream);b(0,-10,1,1,'#aa3c52');
 for(const dx of [-3,3]){
  b(dx,-12,cheer?1:2,cheer?1:2,ink);b(dx<0?-5:4,-10,2,1,'#fd7b77');
  if(cheer)b(dx-1,-11,3,1,ink);
  else b(dx,-12,1,1,cream);
 }
 if(cheer){b(6,-8,4,4,ink);b(7,-8,2,3,cream)}
 g.restore();
}
function crest(p,x,y,k){
 const {b,disk}=p;
 if(k===0){
  b(x-12,y-4,5,9,ink);b(x-11,y-3,3,7,'#ff893e');b(x-9,y-2,14,5,ink);
  disk(x+2,y,7,ink);disk(x+2,y,6,'#ff7746');b(x-6,y-2,8,6,'#ff9941');
  b(x-2,y+2,9,2,cream);b(x+4,y-3,2,3,ink);b(x-3,y-3,4,3,cream);
 }else if(k===1){
  disk(x,y,9,ink);disk(x,y,8,'#e33755');disk(x,y,6,cream);disk(x,y,4,'#ffbb69');
  for(let j=0;j<10;j++){b(x-10+j,y-6+j,2,2,ink);b(x+9-j,y-6+j,2,2,ink)}
 }else{
  b(x-10,y+2,21,3,ink);b(x-7,y+4,15,4,ink);b(x-7,y+3,15,2,gold);
  b(x-5,y-5,11,8,ink);b(x-4,y-4,9,6,'#ff5053');b(x-2,y-6,5,8,'#ffab42');b(x,y-8,2,9,cream);
 }
}
function booth(p,k,open){
 const {b,disk}=p,x=64+k*128,[base,shade,light]=roofs[k];
 b(x-46,95,92,6,'#442145');b(x-42,51,84,48,ink);b(x-40,55,80,42,shade);
 b(x-36,59,72,35,open?'#66324d':'#3d2954');
 for(const dx of [-36,34])b(x+dx,62,3,28,'#f49761');
 if(open){
  cat(p,x,97,k,0,false,2);
  for(const dx of [-27,27])lamp(b,x+dx,66);
 }else{
  for(let y=68;y<88;y+=5)b(x-32,y,65,4,'#59416c');
  b(x-11,71,23,11,ink);b(x-10,72,21,9,'#c18765');b(x-6,75,13,3,ink);
 }
 b(x-44,84,88,15,ink);b(x-42,87,84,10,shade);b(x-42,86,84,3,light);
 for(let j=-4;j<=4;j++)b(x+j*9,90,2,7,base);
 if(open)for(const dx of [-24,24])crest(p,x+dx,84,k);
 b(x-39,43,78,14,ink);
 for(let i=0;i<6;i++)b(x-39-i*2,46+i*2,78+i*4,4,ink);
 b(x-50,58,100,7,ink);
 for(let j=-5;j<=5;j++){
  const color=j%2?light:base;
  for(let i=0;i<7;i++){
   const w=6+i/2;
   b(x+Math.floor(w*(j-.5)),45+2*i,Math.ceil(w),2,color);
  }
  b(x+j*9-4,59,8,5,color);b(x+j*9-3,64,6,2,shade);
 }
 disk(x,45,14,ink);disk(x,45,12,light);disk(x,45,10,shade);crest(p,x,45,k);
}
function prepare(canvas){
 const p=pen(canvas),{b,g}=p,cache=[];
 let timer;
 return function show(level,day,night,running,won,reduced){
  clearTimeout(timer);
  const base=cache[level*3+day]??=scenery(day,level),start=performance.now();
  function frame(){
   const t=reduced?1200:performance.now()-start;
   g.drawImage(base,0,0);
   if(won||running){
    for(let i=0;i<5;i++){
     const q=reduced?.8:((t+200*i)%1100)/1100;
     for(let j=0;j<20;j++){
      const a=j*Math.PI/10,r=(i%2?17:27)*q;
      b(26+84*i+Math.cos(a)*r,17+Math.sin(a)*r+9*q*q,2,2,j%2?cream:[gold,pink,'#6dfde5'][i%3]);
     }
    }
   }
   for(let k=0;k<3;k++)booth(p,k,E.active(night.mask,k));
   const resting=night.teams.reduce((sum,t,i)=>sum+(t.pick<0&&t.reason!=='外出'?E.groups[i].size:0),0);
   if(resting){
    const x=192-resting*13-4,w=384-2*x;
    b(x-3,131,w+6,13,ink);
    for(let j=0;j<3;j++){
     b(x,132+4*j,w,3,'#a85950');b(x,132+4*j,w,1,'#ef986a');
    }
    for(const dx of [x-3,x+w-4])lamp(b,dx+3,126);
   }
   const seen=[0,0,0,0];
   night.teams.forEach((team,i)=>{
    if(team.reason==='外出')return;
    const k=team.pick;
    for(let n=0;n<E.groups[i].size;n++){
     const idx=seen[k+1]++,count=k<0?resting:night.visits[k];
     const progress=running?Math.min(1,Math.max(0,(t-38*n)/640)):1;
     const x=k<0?192+(idx-(count-1)/2)*26:64+128*k+(idx-(count-1)/2)*17;
     const y=(k<0?141:116+idx%2*3)+(1-progress)*48;
     const beat=reduced?0:Number(Math.floor(t/185+idx)%2);
     cat(p,x,y-beat*(won?4:1),i,progress<1?beat:0,won||running&&progress===1);
     if(k>=0&&progress===1&&running){
      const rise=reduced?3:Math.min(8,(t-640)/60);
      b(x-3,y-22-rise,3,3,pink);b(x+1,y-22-rise,3,3,pink);
      b(x-2,y-20-rise,5,2,pink);b(x-1,y-18-rise,3,1,pink);b(x,y-17-rise,1,1,pink);
     }
    }
   });
   if(won)for(let i=0;i<60;i++){
    const x=(59*i+Math.round(t/80))%384,y=(17*i+Math.round(t/(15+i%7)))%142;
    b(x,y,i%2?3:1,i%2?1:3,[gold,pink,'#80ffdf',cream][i%4]);
   }
   if(!reduced&&(running||won&&t<3600))timer=setTimeout(frame,65);
  }
  frame();
 };
}
window.FestivalScene={prepare};
})();
