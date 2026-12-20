// Hand-placed pixel scenery in a common world grid. Ground the actors to the stall
// at every aspect ratio. Only the moving layer redraws as the order advances.
(()=>{
  const stage=document.querySelector('#market');
  const back=document.querySelector('#town');
  const front=document.querySelector('#actors');
  const sheet=new Image();
  const ink='#362639', shade='#603345', brown='#934638', wood='#bf633d',
    sun='#f59a51', gold='#ffc865', light='#ffedac', cream='#fff8db',
    sea='#309eac', dark='#195572', jade='#197969', leaf='#50a457', lime='#a0d753';
  let ctx,W,H,mid,base,side,small,state;
  const bar=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h)};
  const disk=(x,y,w,h,c)=>{
    for(let j=-h;j<=h;j++){
      const dx=Math.round(w*Math.sqrt(1-(j/(h+.3))**2));
      bar(x-dx,y+j,dx*2+1,1,c);
    }
  };
  const line=(x,y,x2,y2,c,d=1)=>{
    const steps=Math.max(Math.abs(x2-x),Math.abs(y2-y),1);
    for(let i=0;i<=steps;i++)bar(Math.round(x+(x2-x)*i/steps),Math.round(y+(y2-y)*i/steps),d,d,c);
  };
  const icon=(id,x,y,w)=>ctx.drawImage(sheet,id%4*48,Math.floor(id/4)*48,48,48,x,y,w,w);
  const box=(x,y,w,h,c,border=ink)=>{
    bar(x+2,y,w-4,h,border);bar(x,y+2,w,h-4,border);bar(x+2,y+2,w-4,h-4,c);
  };
  function landscape(){
    let seed=2732;
    const dice=n=>Math.floor((seed=seed*16807%2147483647)*n/2147483647);
    const horizon=base-40;
    for(const [y,c] of [[0,'#6cc6f1'],[horizon-80,'#82d5fb'],[horizon-55,'#a2e3fb'],[horizon-35,'#c1efff'],[horizon-19,'#ffeeb9']])
      bar(0,Math.max(y,0),W,H,c);
    for(let x=-40;x<W;x+=48+dice(70)){
      const y=small?10+dice(Math.max(12,horizon-27)):horizon-32-dice(36);
      for(const [dx,dy,r] of [[0,1,11],[13,-3,16],[28,0,9],[39,2,7]]){
        disk(x+dx,y+dy,r,Math.ceil(r*.64),'#faffec');
      }
      bar(x-18,y+5,68,4,'#e3faff');bar(x+25,y+11,33,2,'#e3faff');bar(x+58,y-2,9,1,cream);
    }
    for(let l=0;l<2;l++)for(let x=0;x<W;x++){
      const height=Math.floor(10+7*Math.sin(x*.048+l*22)+4*Math.sin(x*.076)+1.3*Math.sin(x*.3));
      bar(x,horizon-height+l*4,1,height+8,l?'#70b6ba':'#96cbda');
    }
    bar(0,horizon,W,30,'#51c8d6');bar(0,horizon,W,2,'#94ebdd');
    for(let i=0;i<W*.5;i++)bar(dice(W),horizon+2+dice(23),2+dice(13),1,[sea,'#a1f3e0',cream][dice(3)]);
    // Harbour houses with terracotta tiles and little chimneys
    function house(x,w,h,blue){
      const y=horizon+3-h,c=blue?'#438aa4':'#d96948',shadow=blue?dark:'#9d4541';
      bar(x,y,w,h,'#ffe3a1');bar(x+w-6,y,6,h,'#e29964');bar(x-2,y+h,w+4,2,shadow);
      bar(x+4,y-15,4,11,shade);bar(x+5,y-14,2,9,sun);
      for(let j=0;j<11;j++){
        bar(x+7-j,y+j-10,w-14+2*j,1,j===10?shadow:j%3?c:blue?'#57abab':sun);
      }
      for(let j=0;j<2;j++){
        bar(x+4+j*9,y+5,5,6,shadow);bar(x+5+j*9,y+6,3,4,dark);bar(x+5+j*9,y+6,2,2,cream)
      }
      if(h>20){bar(x+8,y+h-8,7,8,shade);bar(x+9,y+h-7,5,7,brown)}
    }
    for(const sign of [-1,1]){
      const edge=sign>0?W:0;
      for(let i=0;i<4;i++)house(edge-sign*(10+i*25)-14,28,16+dice(23),i%3===0);
      const boat=mid+sign*Math.floor(side*.71);
      bar(boat,horizon-15,1,23,brown);
      for(let j=0;j<16;j++)bar(boat+2,horizon-12+j,1+Math.floor(j*.61),1,cream);
      bar(boat-7,horizon+6,21,2,wood);bar(boat-5,horizon+8,17,2,shade);
    }
    const path=base-17;
    bar(0,path,W,H-path,'#ffe091');
    for(let y=path+2;y<H;y+=7){
      for(let x=-dice(25);x<W;x+=15+dice(20)){
        const n=8+dice(11);
        bar(x,y,n,1,'#e9aa63');bar(x+2,y+1,n-4,1,light);bar(x-2,y+2,2,2,'#f1bc72');
      }
    }
    for(const sign of [-1,1]){
      const trunk=sign===1?W-16:8;
      for(let j=0;j<(small?1:2);j++){
        const xx=trunk+sign*(j*24-6);
        if(xx<-50||xx>W+50)break;
        bar(xx,base-75,15,57,brown);bar(xx+2,base-71,5,52,wood);
        line(xx+2,base-45,xx-sign*20,base-70,wood,4);
        for(let k=0;k<6;k++){
          const ax=xx+dice(29)-14,ay=base-70-dice(45);
          disk(ax,ay,22,20,jade);disk(ax,ay-4,21,19,leaf);
          disk(ax-4,ay-10,16,12,lime);if(k%2){disk(ax,ay-3,3,3,'#f16541');bar(ax-1,ay-5,2,2,light)}
          for(let n=0;n<10;n++)bar(ax+dice(26)-14,ay+dice(14)-17,4,2,'#d3e96b');
        }
      }
      const left=sign<0?0:mid+75;
      const fence=sign<0?mid-75:W;
      for(let j=left;j<fence;j+=12){
        disk(j,base-23,15,9,jade);disk(j,base-25,14,7,leaf);disk(j-3,base-28,9,5,lime);
      }
      for(let j=left;j<fence;j+=20){
        bar(j,base-29,5,16,shade);bar(j,base-29,4,15,sun);bar(j,base-30,4,2,gold);
      }
      bar(left,base-25,fence-left,5,brown);bar(left,base-25,fence-left,2,gold);
      const x=sign<0?0:W, length=mid-49;
      for(let i=0;i<length;i++){
        const t=i/length, y=Math.round((1-t)*3+t*(base-100)+8*Math.sin(t*Math.PI));
        bar(x-i*sign,y,1,1,shade);
        if(i%15===6){
          for(let d=0;d<=5;d++)bar(x-i*sign-5+d,y+d,11-d*2,2,['#e45547',gold,cream,sea][Math.floor(i/15)%4]);
        }
      }
    }
  }
  function stall(){
    ctx.save();ctx.translate(mid,base);
    // The back of the stand
    box(-46,-89,92,77,shade);
    for(let j=-41;j<42;j+=10){bar(j,-80,8,62,'#86413f');bar(j,-72,1,55,wood)}
    for(let j=-42;j<40;j+=21){bar(j,-64,14,1,brown);bar(j+7,-56,12,1,brown)}
    for(let x of [-51,43]){
      box(x,-91,9,92,wood);bar(x+2,-80,2,75,gold);bar(x+5,-80,2,75,brown);
      box(x-1,-14,11,15,brown);bar(x+1,-12,7,2,sun)
    }
    // Canopy with stitched scallops
    for(let j=0;j<25;j++){
      const span=47+Math.floor(j*.64);
      bar(-span-2,-101+j,span*2+4,1,ink);
      for(let i=0;i<9;i++){
        const x=Math.round(-span+i*span*2/9),end=Math.round(-span+(i+1)*span*2/9);
        bar(x,-101+j,end-x,1,i%2?j<4?cream:j<21?'#ffeab5':'#ffc46c':j<4?'#ff8858':j<21?'#ec493c':'#b63237');
      }
      if(j===5||j===18)bar(-span,-101+j,span*2,1,'#fff5ad77');
    }
    box(-48,-104,96,6,wood);bar(-45,-102,90,1,light);
    for(let i=0;i<9;i++){
      const x=-56+i*14;
      disk(x,-76,8,8,ink);disk(x,-77,6,7,i%2?'#e4a05f':'#aa303b');
      bar(x-6,-78,13,5,i%2?cream:'#f7593c');bar(x-4,-73,9,1,i%2?gold:'#d94239')
    }
    for(const x of [-56,56]){
      bar(x-1,-68,2,9,ink);box(x-5,-60,11,16,wood);bar(x-3,-57,7,9,gold);bar(x-2,-56,4,7,cream);
      bar(x-5,-47,11,2,ink);bar(x-1,-44,3,4,'#d54035');
    }
    // Counter, merchant and displayed blade
    disk(0,0,57,6,'#ce844e');
    box(-48,-26,96,27,wood);
    for(let x=-45;x<44;x+=10){bar(x,-23,2,22,brown);bar(x+2,-22,2,20,sun)}
    box(-53,-31,106,10,sun);bar(-51,-29,102,2,light);
    icon(0,-42,-66,40);
    box(4,-37,35,7,'#558c9d');bar(7,-35,29,1,cream);
    icon(5,-66,-24,29);icon(6,40,-23,28);
    if(!small&&mid-side>54){icon(6,-mid+2,-25,35);icon(5,mid-39,-21,36);icon(7,mid-54,-13,22)}
    ctx.restore();
  }
  function paint(){
    if(!state||!sheet.naturalWidth||!W)return;
    ctx=front.getContext('2d');ctx.clearRect(0,0,W,H);ctx.imageSmoothingEnabled=false;
    if(state.stock>0){
      icon(3,1+mid,base-70,38);
    }else{
      box(mid+9,base-56,26,17,'#c48651');
      line(mid+15,base-52,mid+28,base-45,ink,2);
      line(mid+28,base-52,mid+15,base-45,ink,2)
    }
    for(const [i,p] of state.people.entries()){
      const sign=i?1:-1,x=mid+sign*side,y=base+6;
      const size=small?46:54;
      disk(x,y-2,Math.floor(size*.42),4,'#ce884d');
      icon(1+i,x-size/2,y-size,size);
      if(p.items)icon(3,x+(i?-30:9),y-33,25);
      else if(p.allowed&&p.coins<100)icon(4,x+(i?-27:11),y-31,16);
    }
  }
  function resize(){
    if(!sheet.naturalWidth)return;
    const w=stage.clientWidth,h=stage.clientHeight;
    if(!w||!h)return;
    small=w<700;
    const unit=Math.min(w/(small?244:352),h/(small?160:140),4.5);
    W=Math.ceil(w/unit);H=Math.ceil(h/unit);
    mid=Math.round(W/2);base=H-(small?28:22);
    side=small?Math.min(125,Math.round(W*.36)):Math.min(177,Math.round(W*.289));
    stage.style.setProperty('--side',side/W*100+'%');
    stage.style.setProperty('--head',(base-(small?46:54))/H*100+'%');
    stage.style.setProperty('--board',(base-11)/H*100+'%');
    for(const layer of [back,front]){layer.width=W;layer.height=H}
    ctx=back.getContext('2d');ctx.imageSmoothingEnabled=false;
    landscape();stall();paint();
  }
  window.drawMarket=s=>{state=s;paint()};
  new ResizeObserver(resize).observe(stage);
  sheet.onload=resize;
  sheet.src='./pixels/market.png';
})();
