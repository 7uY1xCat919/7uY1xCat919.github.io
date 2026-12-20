// All art lives on a 384 × 118 integer grid. A seeded skyline stays still.
(function(root){
'use strict';
const tones=['#ffd372','#64f5dc','#ff96b1'],ink='#251832',wine='#713047',cream='#fff7d7';
function build(canvas){
  const ctx=canvas.getContext('2d'),bg=document.createElement('canvas');
  if(!ctx)return ()=>{};
  bg.width=canvas.width;bg.height=canvas.height;
  let c=bg.getContext('2d'),seed=1234;
  const rand=n=>Math.floor(((seed=(1664525*seed+1013904223)>>>0)/4294967296)*n);
  const rect=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h)};
  function line(x,y,u,v,color,w=1){
    const length=Math.max(Math.abs(x-u),Math.abs(y-v),1);
    for(let j=0;j<=length;j++)rect(x+(u-x)*j/length,y+(v-y)*j/length,w,w,color);
  }
  function disk(x,y,r,col){
    for(let j=-r;j<=r;j++){const a=Math.round(Math.sqrt(r*r-j*j));rect(x-a,y+j,2*a+1,1,col)}
  }
  function star(x,y,col){
    rect(x-1,y,3,1,col);rect(x,y-2,1,5,col);
  }
  const sky=['#3c397b','#534487','#705298','#8d60a1','#b36b9b','#d47895','#eb888f','#fb9d89','#ffb67e','#ffcc84','#ffdf98'];
  sky.forEach((col,i)=>rect(0,i*9,384,28,col));
  for(let i=0;i<86;i++)rect(rand(384),rand(47),1,1,'#fbdab5');
  [[21,26],[68,8],[148,16],[239,10],[346,18],[31,8],[121,31]].forEach(([x,y])=>star(x,y,cream));
  disk(291,55,29,'#ffc385');disk(291,55,26,'#ffe699');disk(291,55,23,'#fff2bb');
  for(let j=0;j<5;j++)rect(265,54+j*6,53,j<2?1:2,sky[Math.floor((54+j*6)/9)]);
  for(let i=0;i<15;i++){
    const x=rand(410)-26,y=20+rand(50),w=20+rand(37);
    const col=y>38?'#ffc38e':'#b572a6';
    rect(x,y,w,2,col);rect(x+8,y-3,w-17,3,col);rect(x+12,y-5,Math.max(3,w-28),3,col);
    rect(x+4,y+2,w,1,y>38?'#ffe1a6':'#de8ca3');
  }
  for(let layer=0;layer<3;layer++){
    let x=-2;
    while(x<384){
      const w=8+rand(15),y=59+layer*14+rand(21)-Math.round(Math.abs(x-192)/12);
      const col=['#9e6086','#684975','#382f60'][layer];
      rect(x,y,w,118-y,col);rect(x+2,y-4,w-7,4,col);rect(x+w-2,y,2,118-y,['#b66c86','#805277','#56416c'][layer]);
      if(rand(3)===0){rect(x+4,y-12,1,12,col);rect(x+4,y-12,1,2,tones[0])}
      for(let a=x+2;a<x+w-3;a+=4)for(let b=y+3;b<116;b+=6){
        if(rand(4))rect(a,b,2,3,rand(3)?['#d9898f','#bd7087','#836398'][layer]:'#ffd181');
      }
      x+=w;
    }
  }
  for(const x of [12,368]){
    for(let y=28;y<112;y+=10){
      const d=Math.floor((y-26)/8);
      line(x-d,y,x+d+1,y+10,ink);line(x+d,y,x-d-1,y+10,ink);
      line(x-d,y,x-d-1,y+10,ink,2);line(x+d,y,x+d+1,y+10,ink,2);
      rect(x-d-2,y,2*d+6,1,ink);
    }
    rect(x,16,2,16,ink);rect(x-1,15,4,4,'#fc6f63');rect(x,15,2,2,cream);
    rect(x-4,24,11,2,ink);rect(x-3,26,9,1,'#de7d82');
  }
  // Broadcast mast and guy wires.
  for(const dx of [-1,1]){
    line(192,18,192+dx*39,115,ink,2);
    line(192+dx*8,53,192+dx*25,117,ink,5);
    line(192+dx*8,53,192+dx*25,117,'#e46751',3);
    for(let j=0;j<3;j++){
      const y=71+j*12;
      line(192+dx*(13+j*3),y,192-dx*(16+j*3),y+12,ink,4);
      line(193+dx*(13+j*3),y,193-dx*(16+j*3),y+12,'#f8b779',2);
    }
  }
  rect(190,8,5,24,ink);rect(192,8,1,23,cream);
  disk(192,9,5,ink);disk(192,9,3,'#ff655f');rect(191,7,2,2,cream);
  // The studio deck.
  rect(156,63,73,9,ink);rect(160,68,65,6,ink);rect(158,65,69,4,'#b9515a');
  rect(158,65,69,2,'#ffb872');rect(164,69,57,3,'#832e4a');
  for(let x=162;x<226;x+=9)rect(x,66,4,2,cream);
  for(let i=0;i<3;i++){
    const x=64+128*i;
    rect(x-30,93,61,25,ink);rect(x-33,87,67,9,ink);rect(x-29,89,59,4,tones[i]);
    rect(x-27,96,55,22,'#493653');rect(x-25,97,51,21,'#302540');
    for(let j=-2;j<=2;j++){
      rect(x+j*10-3,101,7,13,ink);rect(x+j*10-2,102,5,7,tones[i]);rect(x+j*10-2,102,5,2,cream);
    }
    for(const d of [-1,1]){
      rect(x+25*d-2,83,5,5,ink);
      rect(x+25*d,77,1,8,ink);
      rect(x+25*d-1,77,3,2,tones[i]);
    }
    for(let j=0;j<4;j++)rect(x-19,97+j*4,40,1,'#654262');
  }
  for(let x=0;x<384;x+=4){
    const y=108+rand(7);rect(x,y,5,118-y,ink);
  }
  c=ctx;
  function cat(blink,face){
    // Orange radio host with ear monitors and a boom microphone.
    for(let k=0;k<2;k++){
      const shade=k?'#ffad54':ink,a=k?0:2;
      for(let i=0;i<12;i++){
        const w=Math.floor(i*.83)+a;
        rect(174-a,20+i-a,4+w,1+a*2,shade);rect(207-w,20+i-a,4+w,1+a*2,shade);
      }
      rect(174-a,30-a,37+2*a,27+2*a,shade);rect(171-a,34-a,43+2*a,20+2*a,shade);
      rect(178-a,35-a,29+2*a,25+2*a,shade);
    }
    for(const d of [-1,1]){
      for(let i=0;i<7;i++)rect(d<0?176:208-i,24+i,i+1,1,'#f57a6b');
      rect(192+d*18-2,37,5,3,'#e4763c');
      rect(192+d*18-2,42,5,2,'#e4763c');
    }
    rect(174,47,37,8,cream);rect(178,53,29,5,cream);rect(184,44,17,7,cream);
    for(let j=0;j<4;j++)rect(188+j,40+j,9-j*2,3,cream);
    [186,192,198].forEach((x,j)=>rect(x-1,30,3,j===1?7:4,'#df6533'));
    for(const d of [-1,1]){
      const x=192+d*10;
      if(blink){rect(x-3,44,7,2,ink)}
      else{rect(x-2,40,5,8,ink);rect(x-3,42,7,5,ink);rect(x-1,41,2,2,cream)}
      rect(x-3,49,6,2,'#ff9180');
      const u=192+d*24;
      rect(u-4,36,9,17,ink);rect(u-2,34,5,21,ink);
      rect(u-2,37,6,15,'#4c3b72');rect(u-2,39,5,9,'#7763ae');
      rect(u-2,39,4,3,'#99e7ed');
      rect(192+d*10-2,59,5,2,ink);
      rect(192+d*10-5,60,11,6,ink);rect(192+d*10-4,60,9,4,cream);
    }
    rect(190,47,5,2,wine);rect(191,49,3,2,wine);
    if(face==='win'){rect(189,51,7,4,ink);rect(190,53,5,2,'#ff907d')}
    else{rect(188,51,4,1,wine);rect(193,51,4,1,wine);rect(187,50,1,1,wine);rect(197,50,1,1,wine)}
    line(168,52,174,58,ink,2);rect(174,58,10,2,ink);rect(179,55,7,5,ink);rect(180,56,4,2,'#899cc1');
  }
  function draw(state,now){
    const {focus,preview:p,result,motion,sent,phase}=state;
    c.drawImage(bg,0,0);
    const t=motion?now:450;
    for(const side of [-1,1]){
      for(let i=0;i<3;i++){
        const x=192+side*(33+i*8);
        const hue=(i===Math.floor(t/300)%3)?cream:'#ffbb95';
        line(x,27,x+side*5,33,hue,2);rect(x+side*5,33,2,14,hue);line(x+side*5,47,x,53,hue,2);
      }
    }
    for(const i of [0,1,2]){
      const x=64+i*128,active=focus===-1||focus===i;
      const blocked=i===2&&p.blocked&&!result;
      const tone=blocked?'#9090ac':tones[i];
      function wire(u){
        return [192+(x-192)*u,69+u*19+(i===1?0:8*Math.sin(Math.PI*u))];
      }
      if(i!==1)for(let j=0;j<128;j++){
        const [a,b]=wire((j+1)/128);
        rect(a,b-1,1,3,ink);rect(a,b,1,1,tone);
      }
      if(sent[i]&&phase<1&&motion){
        const [a,b]=wire(phase);rect(a-6,b-5,13,10,ink);rect(a-5,b-4,11,8,cream);
        line(a-5,b-4,a,b,tone);line(a+5,b-4,a,b,tone);
      }
      for(let j=0;j<7;j++){
        const h=blocked?1:active?3+Math.round((Math.sin(j*2.3+t/160)+1)*3):2;
        rect(x+j*5-16,107-h,3,h,tone);rect(x+j*5-16,107-h,3,1,cream);
      }
      for(let j=0;j<6;j++)rect(x-25+j*9,92,6,1,tone);
      if(blocked){line(x-4,97,x+4,105,'#ff786e',2);line(x+4,97,x-4,105,'#ff786e',2)}
      if(active&&!blocked){
        for(const d of [-1,1])star(x+38*d,84+Math.round(2*Math.cos(t/310)),cream);
      }
    }
    cat(t%3800<135,result);
    if(result==='win')for(let j=0;j<48;j++)rect((j*71)%384,(j*33+t/26)%117,2,3,tones[j%3]);
  }
  return draw;
}
root.RadioScene={build};
})(globalThis);
