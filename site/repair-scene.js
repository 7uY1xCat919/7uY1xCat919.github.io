// Pixel workshop. The three glass cylinders display the sandbox inventory.
// Every sprite is drawn at the same resolution as the stage.
(function(root){
'use strict';
root.RepairScene=canvas=>{
  const g=canvas.getContext('2d',{alpha:false}),W=366,H=104;
  const ink='#271d3c',purple='#58416a',blue='#30516b',wood='#975044',gold='#ffbc56',cream='#fff4cd',
    brass='#cd7839',red='#c54458',mint='#72f1c7',pearl='#f4fffa',rose='#ff8978',shale='#1b334b';
  const p=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};
  function oval(x,y,w,h,d,c){
    p(x+d,y,w-2*d,h,c);p(x,y+d,w,h-2*d,c);
    for(let i=1;i<d;i++)p(x+d-i,y+i,w-2*d+2*i,h-2*i,c);
  }
  function block(x,y,w,h,d,c,b=1){
    oval(x,y,w,h,d,ink);oval(x+b,y+b,w-b*2,h-b*2,Math.max(0,d-b),c);
  }
  const star=(x,y,c,z=1)=>{p(x-z,y,1+z*2,1,c);p(x,y-z,1,1+z*2,c)};
  function gear(x,y,size){
    const d=size*2+1;
    p(x-3,y-size-2,7,d+4,brass);p(x-size-2,y-3,d+4,7,brass);
    for(const dx of [-1,1])for(const dy of [-1,1])p(x+dx*(size-2)-2,y+dy*(size-2)-2,5,5,brass);
    block(x-size,y-size,d,d,Math.floor(size*.64),gold);block(x-size+3,y-size+3,d-6,d-6,Math.floor(size*.5),wood);
    block(x-3,y-3,7,7,2,gold);p(x-1,y-2,2,2,cream);
  }
  function lamp(x,y,t){
    const glow=t%20<15?cream:'#ffe6ac';
    p(x-1,0,3,y,ink);p(x,0,1,y,brass);p(x-3,y-2,7,5,ink);
    block(x-8,y+1,17,14,5,brass);oval(x-6,y+3,13,11,4,gold);oval(x-4,y+4,9,8,3,glow);
    p(x-6,y+13,13,3,ink);p(x-4,y+13,9,2,gold);p(x-1,y+16,3,4,brass);
  }
  function shelves(){
    p(0,0,W,H,shale);
    for(let y=0;y<82;y+=10){
      p(0,y,W,1,blue);
      for(let x=y%20?12:0;x<W;x+=24)p(x,y,1,10,blue);
    }
    for(const x of [0,264]){
      block(x-7,-8,116,92,13,wood,2);
      block(x+1,-1,100,80,7,shale,2);
      for(let r=0;r<3;r++){
        const y=24+r*24;
        for(let j=0;j<13;j++){
          const h=9+((j*17+r*9+x)%11),lo=x+6+7*j,c=[purple,brass,'#4e8284',red,'#9285a7'][(j*13+r*17+x)%5];
          p(lo,y-h,6,h,c);p(lo+1,y-h,1,h,'#ffffff32');p(lo+1,y-h+2,4,1,gold);p(lo+1,y-3,4,1,gold);
        }
        p(x+2,y,98,5,ink);p(x+2,y,98,3,wood);p(x+2,y,98,1,brass);
      }
      for(const o of [3,95]){p(x+o,0,5,82,ink);p(x+o+1,0,3,82,wood);p(x+o+3,0,1,82,brass)}
    }
    p(0,0,W,3,ink);p(0,3,W,2,wood);p(0,5,W,1,brass);
    for(let j=0;j<6;j++)p(123+22*j,5,3,70,ink);
    for(let j=0;j<14;j++)star(114+10*j,10+(j*17)%53,blue);
    gear(121,32,11);gear(134,14,8);gear(245,32,11);gear(232,14,8);
    gear(160,22,8);gear(206,22,8);
    for(const x of [125,240]){
      p(x-3,32,7,49,ink);p(x-2,32,5,49,wood);p(x-1,32,2,49,gold)
    }
  }
  function clock(t){
    block(165,0,37,36,12,brass,2);block(168,3,31,30,10,cream,2);
    for(let j=0;j<12;j++){
      const a=j*Math.PI/6;p(183+Math.round(Math.sin(a)*11),17-Math.round(Math.cos(a)*11),1,2,wood)
    }
    for(let n=0;n<10;n++){
      const a=(t%60)*Math.PI/30;p(183+Math.round(Math.sin(a)*n),17-Math.round(Math.cos(a)*n),2,2,ink)
    }
    for(let n=0;n<7;n++)p(183-n,17-Math.round(n*.65),2,2,ink);
    oval(181,15,5,5,2,red);
  }
  function cat(x,tech,id,t,mood){
    const [fur,shade,patch,scarf]=[
      ['#fcaa55','#ce673d','#b24d39',red],
      ['#fffee8','#d5c4da','#9b7a90','#7678e0'],
      ['#82b4b8','#4f8090','#467481','#f49d45'],
      ['#746480','#534363','#3c345b','#db5769'],
      ['#fff0cd','#e3b58d','#995747','#36aca1']][tech?4:id];
    g.save();g.translate(x,0);
    block(-23,60,46,34,11,shade,2);
    block(-16,64,32,31,7,fur,2);
    block(-18,66,36,25,3,tech?'#437a82':scarf,2);
    if(tech){
      for(const a of [-15,11]){p(a,68,4,18,wood);p(a+1,71,2,2,gold)}
      block(-9,75,18,11,2,blue);p(-7,76,14,1,mint);
    }else{
      block(-19,70,38,8,3,cream,2);block(6,73,9,13,3,scarf);
      p(8,77,5,2,cream);p(8,81,5,2,cream);
    }
    for(const side of [-1,1]){
      const left=side===-1;
      for(let j=0;j<20;j++){
        const w=5+Math.min(15,j),x=left?-24+Math.max(0,3-j):24-w-Math.max(0,3-j);
        p(x,17+j,w,2,ink);if(j>1)p(x+2,17+j,w-4,2,fur);
        if(j>6)p(x+4,17+j,w-9,2,rose);
      }
    }
    block(-29,28,58,44,13,shade,2);oval(-27,30,54,38,11,fur);
    p(-22,30,44,7,fur);
    if(tech){
      oval(-23,31,17,15,5,'#ea8b49');oval(9,31,13,11,4,patch);
      // Brass goggles with cyan highlights.
      p(-24,29,48,5,ink);p(-23,30,46,3,wood);
      for(const xx of [-16,2]){
        block(xx,22,15,14,4,brass,2);block(xx+2,24,11,10,3,blue);
        p(xx+4,27,7,4,'#338ca7');p(xx+5,26,3,3,mint);p(xx+9,30,2,2,cream)
      }
    }else{
      for(const xx of [-8,-2,4])p(xx,30,4,6,patch);
      if(id===1)oval(-21,32,14,16,5,patch);
      if(id===3)oval(10,34,16,17,6,patch);
    }
    oval(-18,52,36,16,5,'#fff6da');
    for(const side of [-1,1]){
      const eye=side*13;
      if(mood==='win'){
        p(eye-5,46,10,2,ink);p(eye-3,44,6,2,ink);p(eye-6,48,2,2,ink);p(eye+4,48,2,2,ink)
      }else if((t+(tech?7:0))%33===0)p(eye-5,47,10,2,ink);
      else{
        oval(eye-5,41,10,12,3,ink);p(eye-3,43,4,4,pearl);p(eye+1,48,2,2,'#e8ae79');
        p(eye+1,51,1,1,cream)
      }
      oval(side*19-4,54,8,4,1,'#ff9582');
      for(let j=0;j<2;j++)p(side*27-4,52+4*j,8,1,ink);
      block(side*17-7,80-(tech&&mood==='work'&&side===1?t%3:0),14,10,4,fur,2);
    }
    p(-3,52,6,2,ink);p(-2,54,4,1,ink);p(-1,55,2,3,ink);
    if(mood==='fail'){p(-5,58,10,2,ink);p(-5,60,2,2,ink);p(3,60,2,2,ink);oval(21,40+t%3,5,8,2,mint)}
    else{p(-6,58,5,2,ink);p(1,58,5,2,ink);p(-7,56,2,2,ink);p(5,56,2,2,ink)}
    if(mood==='win'){p(-4,60,8,3,ink);p(-3,60,6,2,red);star(-33,38+t%3,gold,2);star(32,20+t%4,cream,2)}
    g.restore();
  }
  function gem(i,x,y){
    if(i===0){
      block(x-10,y-5,21,10,4,brass);oval(x-9,y-4,19,6,3,gold);p(x-6,y-3,11,2,cream);
      p(x-6,y+2,2,2,cream);p(x+4,y+2,1,2,wood)
    }else if(i===1){
      block(x-12,y-6,20,13,5,'#56c4d0');p(x-5,y-4,8,2,'#abfff0');
      p(x-7,y+3,11,2,cream);p(x-8,y-2,2,3,ink);
      for(let j=0;j<7;j++){p(x+6+j,y-j,1,2*j+1,ink);if(j>1&&j<6)p(x+6+j,y-j+2,1,2*j-3,mint)}
    }else{
      const art=['.....##.....','....#GG#....','....#GG#....','.###GWWG###.','#GGGWWGGGGG#','.#GGGWGGGO#.','..#GGGGGO#..','..#GGGGGO#..','.#GGOOOOGO#.','.#GO#..#GO#.','.###....###.'];
      for(let k=0;k<art.length;k++)for(let j=0;j<12;j++){
        const c={'#':ink,G:'#ffc34e',W:cream,O:'#e8713b'}[art[k][j]];if(c)p(x-12+j*2,y-11+k*2,2,2,c)
      }
    }
  }
  function chamber(i,t){
    const x=137+i*46,n=data.bag?.[i]??0,matched=data.bag&&n===data.goal[i];
    const accent=data.mood==='fail'||n<0?rose:matched?mint:gold;
    block(x-22,29,45,63,9,brass,2);block(x-20,31,41,58,8,blue,2);
    oval(x-17,34,35,51,6,shale);p(x-16,40,2,36,'#538a9a');p(x-13,38,1,12,'#6395a8');
    block(x-14,28,29,9,3,wood);p(x-12,29,25,1,gold);
    p(x-8,31,17,3,data.bag?accent:purple);
    const count=Math.max(0,n),unit=[8,13,20][i];
    const dy=Math.min(unit,Math.floor([31,30,21][i]/Math.max(1,count-1)));
    if(n<1){
      if(n<0){p(x-6,60,13,3,rose);p(x-4,64,9,1,rose)}
      else {p(x-4,63,9,1,blue);p(x,59,1,9,blue)}
    }
    for(let j=0;j<count;j++){
      const raised=data.changed===i&&frame-data.start<4&&!motion.matches;
      const bounce=raised&&j===count-1?Math.max(0,5-2*(frame-data.start)):0;
      const dx=dy<unit?(j%2?3:-3):0;
      gem(i,x+dx,76-(i===2?5:0)-j*dy-bounce)
    }
    if(matched||n>0)star(x+12,43+(t+i*3)%10,cream);
    block(x-22,83,45,11,3,wood,2);p(x-19,85,39,2,gold);
    for(let j=0;j<3;j++)p(x-9+j*7,89,5,2,data.bag?accent:purple);
  }
  function paint(){
    if(!data)return;
    const t=motion.matches?1:frame;
    shelves();clock(t);lamp(13,10,t);lamp(99,18,t);lamp(267,18,t);lamp(352,10,t);
    p(0,78,W,26,ink);p(0,80,W,19,wood);p(0,80,W,2,gold);p(0,83,W,15,'#cd8056');p(0,100,W,2,wood);
    for(let n=0;n<28;n++)p((n*47)%W,84+(n*17)%13,9,1,'#af6248');
    cat(55,true,data.id,t,data.mood);cat(310,false,data.id,t,data.mood);
    for(let i=0;i<3;i++)chamber(i,t);
    // A spool and a magnifying glass on the workbench.
    block(4,77,18,15,3,red);p(5,79,16,2,gold);p(5,89,16,2,gold);p(8,82,3,6,rose);
    block(82,86,18,11,4,brass);block(84,87,14,8,3,'#58bbb4');p(87,89,5,2,cream);p(98,91,11,4,ink);p(99,92,9,2,gold);
    block(331,82,27,14,2,cream);p(335,85,16,1,wood);p(335,88,13,1,wood);p(335,91,11,1,wood);
    oval(349,89,7,5,2,red);
    if(data.mood==='win')for(let k=0;k<14;k++)star(18+(29*k)%330,5+(k*17+t)%70,k%2?cream:mint,k%3?1:2);
  }
  let frame=0,last=0,id=0,data;
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  function tick(now){if(now-last>150){frame++;last=now;paint()}id=requestAnimationFrame(tick)}
  function schedule(){cancelAnimationFrame(id);paint();if(!motion.matches)id=requestAnimationFrame(tick)}
  motion.addEventListener('change',schedule);schedule();
  return value=>{
    const changed=value.bag?.findIndex((n,i)=>data?.bag?.[i]!==n)??-1;
    data={...value,start:frame,changed};paint()
  };
};
})(globalThis);
