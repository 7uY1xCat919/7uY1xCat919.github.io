window.CampaignScene={
 build(canvas){
  const ctx=canvas.getContext('2d'),sky=document.createElement('canvas');
  sky.width=360;sky.height=112;
  let c=sky.getContext('2d');
  const ink='#241833',plum='#58365c',gold='#ffb63d',sun='#ffe37a',cream='#ffefbe',white='#fff9e0',
    orange='#fd8747',brick='#ba4751',red='#e64746',mint='#68edda',blue='#4985dd',dark='#39345c';
  function r(x,y,w,h,k){c.fillStyle=k;c.fillRect(Math.round(x),Math.round(y),w,h)}
  function box(x,y,w,h,k,d=1){r(x,y,w,h,ink);r(x+d,y+d,w-d*2,h-d*2,k)}
  function disk(x,y,radius,k){
    for(let j=-radius;j<=radius;j++){
      const n=Math.round(Math.sqrt(radius*radius-j*j));r(x-n,y+j,2*n+1,1,k);
    }
  }
  function line(x,y,a,b,d,k){
    const m=Math.max(1,Math.abs(a-x),Math.abs(b-y));
    for(let i=0;i<=m;i++)r(x+(a-x)*i/m,y+(b-y)*i/m,d,d,k);
  }
  function pair(x,y,paint){
    for(const dir of [1,-1]){c.save();c.translate(x,y);c.scale(dir,1);paint(dir);c.restore()}
  }
  const star=(x,y,w,k)=>{r(x-w,y,w*2+1,1,k);r(x,y-w,1,w*2+1,k);r(x,y,1,1,white)};
  let seed=917;
  function rnd(n){seed=seed*48271%2147483647;return seed%n}
  ['#523575','#76478c','#9a5599','#c26297','#ec7787','#fd9277','#ffab74','#ffcf83'].forEach((k,i)=>r(0,i*11,360,11,k));
  for(let i=0;i<70;i++)r(rnd(360),rnd(46),1,1,cream);
  disk(180,47,45,'#ffbe6a');disk(180,47,40,'#ffe397');disk(180,47,35,'#fff1b2');
  for(let i=0;i<41;i++){
    const x=rnd(360),y=20+rnd(54),w=10+rnd(25);
    r(x,y,w,3,'#ff9993');r(x-7,y+3,w+14,2,'#ffc2a2');
  }
  for(let i=0;i<50;i++){
    const x=i*8,h=23+rnd(20);
    r(x,87-h,9,h,'#93548b');r(x+2,83-h,4,5,'#93548b');
    for(let j=0;j<5;j++)r(x+1+rnd(6),89-h+rnd(h),2,2,sun);
  }
  pair(180,0,dir=>{
    const cap=dir===1?brick:blue;
    for(const [x,y,w] of [[60,53,17],[92,29,23],[147,23,28],[129,49,15],[166,42,23]]){
      box(x,y,w,89-y,dark,2);
      for(let j=y+4;j<84;j+=9){
        r(x+1,j,w-2,1,'#6f5477');
        for(let i=4;i<w-4;i+=7){r(x+i,j+2,3,5,ink);r(x+i+1,j+2,2,4,sun)}
      }
      box(x-3,y,w+6,5,plum);r(x-2,y+1,w+4,1,'#b27a87');
      const mid=x+Math.floor(w/2);
      for(let i=0;i<w/2+2;i++){
        r(mid-i,y-w/2-2+i,2*i+2,2,ink);
        r(mid-i+1,y-w/2-1+i,Math.max(0,2*i),1,i%3===0?plum:cap);
      }
      r(mid,y-w/2-9,1,9,ink);r(mid+1,y-w/2-9,9,4,dir===1?red:mint);
    }
    // Towers and gilded chains frame the floating dais.
    for(let i=0;i<56;i+=2){
      const y=43+Math.floor(Math.sin(Math.PI*i/54)*12-i*.18);
      r(103+i,y,2,2,ink);r(103+i,y,1,1,gold);
    }
  });
  r(0,84,360,28,ink);r(0,85,360,4,'#eb996c');r(0,86,360,1,cream);
  for(let i=0;i<3;i++)for(let j=-1;j<16;j++){
    const x=j*25+(i%2)*12,y=90+i*8;
    r(x,y,24,7,i?'#534061':'#865870');r(x,y,24,1,'#a47583');
    r(x+3,y+3,rnd(8),1,'#654669');
  }
  for(let i=0;i<7;i++){r(123+i*4,98-i*2,114-i*8,3,ink);r(125+i*4,98-i*2,110-i*8,1,i%2?gold:brick)}
  c=ctx;
  function cat(x,y,ribbon){
    c.save();c.translate(x,y);
    r(-17,0,35,3,ink);
    box(-11,-19,23,21,ribbon,2);
    pair(0,0,()=>{
      box(6,-6,8,7,cream);box(10,-16,6,8,gold);
    });
    r(-10,-11,21,3,gold);box(-3,-13,7,7,orange);r(-1,-12,3,4,sun);
    box(-17,-34,35,19,orange,2);box(-14,-38,29,24,orange,2);
    pair(0,0,()=>{
      for(let i=0;i<11;i++){
        r(12-i,-44+i,4+i,2,ink);
        if(i>1){r(13-i,-44+i,i+1,2,orange);if(i>4)r(14-i,-44+i,i-2,1,'#ffb28a')}
      }
    });
    r(-15,-31,31,13,orange);r(-12,-36,25,5,orange);r(-11,-24,23,8,cream);r(-5,-27,11,6,cream);
    pair(0,0,()=>{
      r(6,-29,5,7,ink);r(6,-28,2,2,white);r(11,-23,4,2,'#fb6861');
      r(1,-20,3,1,ink);r(14,-22,6,1,ink);r(17,-19,4,1,ink);
    });
    r(-1,-23,3,3,brick);r(-2,-35,5,3,brick);
    box(-17,-36,35,5,ribbon);box(-3,-38,7,9,gold);r(-1,-37,3,4,sun);
    c.restore();
  }
  function owl(t,active){
    const y=50+Math.round(Math.sin(t*2)*2);
    pair(180,y,dir=>{
      // Segmented wings and ear tufts.
      for(let i=0;i<4;i++){
        const x=57-i*5,h=-25+i*14+Math.round(Math.sin(t*3)*3);
        line(17,i*6-5,x,h,9,ink);line(19,i*6-5,x+1,h+1,6,i%2?'#c05353':orange);
        line(22,i*6-5,x+2,h+1,2,gold);
      }
      line(17,-11,31,-34,7,ink);line(18,-11,32,-33,4,orange);
    });
    disk(180,y+7,27,ink);disk(180,y+6,25,plum);
    for(let i=0;i<3;i++){r(169+i*2,y+17+i*4,23-i*4,3,brick);r(173+i*2,y+17+i*4,15-i*4,1,gold)}
    pair(180,y,()=>{
      disk(12,-2,17,ink);disk(12,-2,15,gold);disk(12,-2,12,'#b54a45');disk(12,-2,10,ink);
      disk(10,-1,6,active?mint:sun);disk(10,0,3,ink);r(7,-4,3,3,white);
      line(3,-10,29,-23,6,ink);line(3,-10,30,-22,3,gold);
      box(7,29,10,6,gold);
    });
    for(let i=0;i<7;i++)r(174+i,y+6+i,13-i*2,2,i<3?sun:gold);
    box(176,y-23,9,15,gold);r(178,y-21,5,7,mint);
  }
  function seal(x,y,broken){
    disk(x,y,26,ink);disk(x,y,24,gold);disk(x,y,21,brick);disk(x,y,18,plum);
    for(let i=-2;i<=2;i++)disk(x+7*i,y-8+Math.abs(i)*2,3,sun);
    disk(x,y+6,7,sun);disk(x-5,y+9,4,sun);disk(x+5,y+9,4,sun);
    if(broken){line(x-12,y-25,x+3,y-2,5,ink);line(x+3,y-2,x-4,y+2,5,ink);line(x-4,y+2,x+10,y+24,5,ink)}
  }
  function envelope(x,y){
    box(x-15,y-10,31,21,cream,2);
    pair(x,y,()=>line(0,1,12,-8,2,brick));
    disk(x,y+1,4,red);r(x-1,y,3,3,sun);
  }
  const nums=['75557','26227','71747','71717','55711','74717','74757','71111','75757','75717'];
  function plate(x,y,id,color){
    const glyph=String(id);
    box(x-13,y,27,16,ink);r(x-12,y+14,25,1,color);
    for(let i=0;i<glyph.length;i++)for(let j=0;j<5;j++)for(let k=0;k<3;k++){
      if(nums[glyph[i]][j]&(4>>k))r(x-(glyph.length===2?7:3)+8*i+k*2,y+2+j*2,2,2,white);
    }
  }
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let s,raf,last=-99,since=0,flash=-999;
  function paint(now){
    const t=reduced.matches?0:now/1000,p=reduced.matches?1:Math.min(1,(now-since)/560);
    c.drawImage(sky,0,0);
    for(let i=0;i<17;i++)star(11+(i*47)%333,4+(i*31)%40,(t+i)%3<1?2:1,i%2?white:gold);
    if(s.hp)owl(t,s.stage==='fight');else seal(180,47,s.stage==='reconnect');
    const east=s.registry.plan[1]===-1?7:41+s.registry.plan[1],west=east===7?7:83-east;
    for(const [x,num,ribbon] of [[61,east,blue],[299,west,red]]){
      const hop=s.stage==='fight'&&s.leader===num?Math.round(Math.sin(t*6)*1.4):0;
      cat(x,93+hop,ribbon);plate(x,27,num,ribbon);
      if(s.leader===num){
        r(x-1,14,2,13,ink);r(x,14,17,8,sun);r(x+7,16,3,4,brick);
      }
      if(s.stage==='fight'&&(s.mask&(num===s.leader?1:2))){
        const u=(t*1.5+.45)%1;
        star(x+(180-x)*u,65-u*15-11*Math.sin(u*Math.PI),5,ribbon===red?sun:mint);
      }
    }
    if(s.stage==='fight'){
      for(let j=0;j<12;j++){
        const x=138+j*7,lit=j*6<s.hp;
        box(x,91,8,6,lit?red:dark);
        if(lit)r(x+1,92,6,1,orange);
      }
    }
    if(s.stage==='reconnect'){
      for(let j=0;j<5;j++)r(152+j*12,83,9,4,j<2?brick:gold);
    }
    if(s.stage==='mail'||s.stage==='receipt'||s.stage==='done'){
      const dest=s.winner===east?97:263;
      envelope(Math.round(s.stage==='receipt'?180+(dest-180)*p:s.stage==='done'?dest:180),s.stage==='mail'?79:55-Math.round(Math.sin(p*Math.PI)*19));
    }
    if(s.stage==='done')for(let i=0;i<39;i++)r(10+i*79%342,(i*37+t*24)%106,2,4,[mint,sun,red][i%3]);
    if(!reduced.matches&&now-flash<420){
      const d=(now-flash)/420;
      for(let i=0;i<15;i++)star(180+Math.cos(i*5)*(13+45*d),53+Math.sin(i*5)*(13+33*d),Math.ceil(3*(1-d)),white);
    }
  }
  function frame(now){
    if(now-last>50){paint(now);last=now}
    if(!document.hidden&&!reduced.matches&&!document.querySelector('dialog').open)raf=requestAnimationFrame(frame);
  }
  function refresh(){
    cancelAnimationFrame(raf);last=-100;frame(performance.now());
  }
  document.addEventListener('visibilitychange',refresh);
  document.querySelector('dialog').addEventListener('close',refresh);
  reduced.addEventListener('change',refresh);
  return (next,hit)=>{if(next.stage!==s?.stage)since=performance.now();s=next;if(hit)flash=since=performance.now();refresh()};
 }
};
