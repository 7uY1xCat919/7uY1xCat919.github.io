// Paint directly on the native pixel grid. The sky and shore stay on a cached layer.
window.RescueScene={
  build(canvas,pick){
    const ctx=canvas.getContext('2d'),bg=document.createElement('canvas');
    bg.width=canvas.width;bg.height=canvas.height;
    let c=bg.getContext('2d');
    const ink='#242744',cream='#fff3cd',sun='#ffd578',gold='#ffa848',red='#e3523b',rust='#8b3840',navy='#364773',teal='#248392',white='#fffdec';
    function rect(x,y,w,h,color){c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h)}
    function block(x,y,w,h,fill,edge=ink,d=1){rect(x,y,w,h,edge);rect(x+d,y+d,w-d*2,h-d*2,fill)}
    function disk(x,y,r,fill){
      for(let dy=-r;dy<=r;dy++){
        const w=Math.round(Math.sqrt(r*r-dy*dy));rect(x-w,y+dy,w*2+1,1,fill);
      }
    }
    function bar(x1,y1,x2,y2,d,color){
      const steps=Math.max(Math.abs(x1-x2),Math.abs(y1-y2));
      for(let i=0;i<=steps;i++)rect(x1+(x2-x1)*i/steps,y1+(y2-y1)*i/steps,d,d,color);
    }
    let seed=65;
    const rnd=n=>{seed=(seed*48271)%2147483647;return seed%n};
    // Dawn over the headland.
    ['#757bc6','#9686c6','#ba92c1','#df9eb6','#f5afb0','#ffc899','#ffda9f'].forEach((color,i)=>rect(0,i*11,360,11,color));
    disk(211,49,26,'#ffbb8d');disk(211,49,22,'#ffd591');disk(211,49,18,'#fff9c9');
    for(let i=0;i<43;i++)rect(rnd(360),rnd(54),2+rnd(18),1,'#ffeec263');
    function cloud(x,y,k){
      for(let i=0;i<k;i++){
        const a=rnd(9)+3;
        rect(x+i*7,y-a,11,a,'#ffc6ac');rect(x+i*7,y-a-2,10,2,'#ffeaaa');
      }
      rect(x-9,y,11+7*k,2,'#ffd5aa');rect(x+6,y+6,k*7,1,'#ffdebe');
    }
    cloud(-8,29,10);cloud(105,18,7);cloud(175,57,6);cloud(251,34,6);cloud(338,18,5);
    for(let i=0;i<67;i++){
      const x=i*6,h=Math.round(7+4*Math.sin(i*.54)+6*Math.cos(i*.23))+rnd(5);
      rect(x,72-h,8,h+6,'#ae739d');
      if(i%3===0)rect(x+1,68-h,3,6,'#ae739d');
    }
    for(let x=0;x<360;x+=3){
      const h=Math.max(1,18-Math.min(x,360-x)/7+rnd(5));
      rect(x,75-h,3,Math.ceil(h),'#725e93');
    }
    ['#b490ac','#a478a8','#6d72a4','#506aa4','#385c93','#28538a'].forEach((col,i)=>rect(0,74+i*8,360,8,col));
    for(let i=0;i<240;i++){
      const x=rnd(360),y=74+rnd(48),glow=Math.abs(x-211)<12+(y-74)*.61;
      rect(x,y,2+rnd(14),1,glow?['#ffc59a','#ffe2a7','#f49693'][i%3]:['#7c9dcc','#9189ba','#5d78ae'][i%3]);
    }
    // Beacon and harbour cottages.
    for(let x=269;x<360;x+=4){
      const y=61+Math.max(0,Math.floor((306-x)*.45))+rnd(3);
      rect(x,y,5,82-y,['#393c68','#484870','#5c4979'][rnd(3)]);
      rect(x,y-3,5,4,'#246069');rect(x,y-4,5,2,'#77a378');
      rect(x,82+rnd(3),6,1,'#c4b5c1');
    }
    function tree(x,y,h){
      rect(x-1,y-7,3,8,ink);
      for(let i=0;i<h-4;i++){
        const w=Math.floor(i*.26)+1+(i%7<2?-1:0);
        rect(x-w,y-h+i,w*2+1,1,'#20415b');rect(x-w,y-h+i,w,1,'#347375');
      }
    }
    tree(291,65,20);tree(343,61,24);tree(356,63,34);tree(284,70,17);
    function hut(x,y){
      block(x,y,19,12,cream);rect(x+3,y+5,4,7,rust);block(x+11,y+4,5,5,sun);
      for(let i=0;i<8;i++){rect(x+5-i,y-8+i,9+2*i,2,ink);rect(x+6-i,y-8+i,7+2*i,1,i>4?rust:red)}
    }
    hut(326,49);hut(296,52);
    for(let i=0;i<32;i++){
      const w=6+Math.floor(i/9);
      rect(318-w,28+i,2*w,1,ink);
      rect(319-w,28+i,2*w-2,1,i%16<8?cream:red);
      rect(319,28+i,w-2,1,i%16<8?'#f1bf9d':rust);
    }
    block(308,26,20,4,navy);block(312,16,12,11,sun);rect(314,18,4,7,white);
    rect(317,6,2,7,ink);rect(319,6,7,4,red);
    for(let i=0;i<7;i++){rect(316-i,10+i,4+2*i,2,ink);rect(317-i,10+i,2+2*i,1,i>3?rust:red)}
    for(let i=0;i<3;i++)rect(316,33+i*9,3,4,ink);
    rect(309,60,18,2,ink);
    c=ctx;
    function kitty(x,y){
      c.save();c.translate(x,y);
      rect(-15,-3,30,14,ink);rect(-12,-10,24,24,ink);rect(-9,13,18,3,ink);
      for(let i=0;i<10;i++){
        rect(-14,-15+i,i+2,2,ink);rect(12-i,-15+i,i+2,2,ink);
        if(i>1){rect(-12,-14+i,i,2,gold);rect(12-i,-14+i,i,2,gold)}
      }
      rect(-11,-9,22,22,gold);rect(-13,-3,26,13,gold);rect(-10,5,20,8,cream);rect(-8,10,16,4,cream);
      rect(-6,3,12,6,cream);rect(-3,1,6,4,cream);
      for(const i of [-1,1]){
        rect(i*7-2,0,4,6,ink);rect(i*7-1,1,2,2,white);rect(i*10-2,6,4,2,'#f57556');
        rect(i*14-2,7,5,1,ink);rect(i*15-2,10,5,1,ink);
        rect(i*2-1,9,3,1,ink);
      }
      rect(-1,6,2,3,rust);
      block(-10,-14,21,8,white);block(-8,-16,17,6,white);rect(-9,-12,19,3,white);
      block(-12,-8,25,4,navy);block(-3,-13,7,7,gold);
      c.restore();
    }
    function boat(x,y){
      c.save();c.translate(x,y);
      // Rear mast, flag and exhaust.
      rect(17,-54,2,42,ink);rect(1,-53,16,8,red);rect(8,-51,3,4,cream);rect(6,-50,7,2,cream);
      block(13,-39,13,23,navy,ink,2);block(11,-40,17,6,red);
      rect(35,-31,44,21,ink);rect(37,-30,40,20,cream);
      kitty(57,-39);
      block(31,-28,54,6,red);rect(33,-27,48,1,'#ff9a5d');
      for(let i=0;i<3;i++){block(39+13*i,-21,11,10,teal);bar(39+13*i+1,-15,44+13*i,-20,2,'#aadace')}
      // Tapered hull.
      for(let j=0;j<17;j++){
        const a=Math.floor(j*.75),w=106-a*2;
        rect(a,-11+j,w,2,ink);
        if(j>0&&j<16)rect(a+1,-11+j,w-2,1,j<4?cream:j<12?red:rust);
      }
      for(const i of [18,31,75,88]){disk(i,-4,4,ink);disk(i,-4,2,'#78c5ce')}
      disk(53,-6,9,ink);disk(53,-6,8,white);
      rect(51,-14,5,17,red);rect(45,-8,17,5,red);disk(53,-6,4,ink);
      bar(84,-14,96,-39,3,ink);bar(96,-39,117,-21,3,ink);bar(86,-14,96,-37,1,gold);bar(96,-37,117,-20,1,gold);
      rect(118,-20,1,14,ink);rect(115,-8,4,2,ink);
      c.restore();
    }
    function crate(x,y,hot){
      block(x,y,17,14,hot?'#ff9464':'#e99b54',ink,2);
      rect(x+2,y+2,13,2,sun);rect(x+3,y+8,11,2,rust);
      for(const i of [3,12])rect(x+i,y+2,2,10,'#995448');
      block(x+6,y+5,5,5,cream);
      rect(x-3,y+14,21,1,white);
    }
    // A crate has a twin in the keyboard-accessible deck controls. Use the
    // same horizontal slot for taps, even while a wave moves the crate.
    const point=i=>[165+i*46,90+(i%2)*8];
    const digits=['75557','26227','71747','71717','55711','74717','74757','71111','75757','75717'];
    function marker(x,y,b,active){
      const color=active?white:b.life===1?'#ffad78':cream;
      block(x-2,y-17,21,14,color);
      if(active)block(x-4,y-19,25,18,color,ink,2);
      for(const [i,d] of [...String(b.id)].entries()){
        for(let j=0;j<5;j++)for(let k=0;k<3;k++){
          if(Number(digits[d][j])&(4>>k))rect(x+1+i*8+k*2,y-15+j*2,2,2,ink);
        }
      }
      rect(x+7,y-3,3,2,ink);
    }
    let s,raf,start=0,last=0,shot=null,hover=-1;
    const motion=matchMedia('(prefers-reduced-motion: reduce)');
    function draw(time){
      const t=motion.matches?0:time/1000;
      c.drawImage(bg,0,0);
      for(let i=0;i<3;i++){
        const x=135+i*13+Math.round(Math.sin(t*.5)*3),y=29-(i%2)*6;
        bar(x-4,y-1,x,y+1,1,ink);bar(x+4,y-1,x,y+1,1,ink);
      }
      const bob=Math.round(Math.sin(t*2)*1.5);
      const pos=21+(s.ack-RescueEngine.levels[s.level].base)*3;
      boat(pos,92+bob);
      for(let i=0;i<24;i++){
        const x=Math.floor((i*29+350-t*10%350)%350),y=97+i%4*7;
        rect(x,y,4+i%8,1,i%3===0?white:'#95c7da');
      }
      const boxes=s.done?[]:s.connected?s.boxes:[{},{},{}];
      boxes.forEach((b,i)=>{
        const [x,h]=point(i),y=h+Math.round(Math.sin(t*2+i)*2)-(hover===i?3:0);
        crate(x,y,b.life===1);
        if(b.id!==undefined)marker(x,y,b,hover===i);
      });
      if(shot&&!motion.matches&&time-start<380){
        const p=(time-start)/380,x=shot[0]*(1-p)+(pos+87)*p,y=shot[1]*(1-p)+65*p-Math.sin(Math.PI*p)*43;
        bar(pos+118,72+bob,x+8,y,1,ink);
        crate(x,y,false);
      }
      if(s.done)for(let i=0;i<15;i++){
        const x=i*21+13,y=6+Math.floor((t*19+i*25)%68);
        rect(x,y,3,3,i%2?gold:white);
      }
    }
    function frame(now){
      if(now-last>=45){draw(now);last=now}
      if(!document.hidden&&!motion.matches)raf=requestAnimationFrame(frame);
    }
    function refresh(){
      cancelAnimationFrame(raf);draw(performance.now());
      if(!document.hidden&&!motion.matches)raf=requestAnimationFrame(frame);
    }
    document.addEventListener('visibilitychange',refresh);motion.addEventListener('change',refresh);
    function hit(e){
      if(!s.connected||s.done||s.failed)return -1;
      const r=canvas.getBoundingClientRect(),x=(e.clientX-r.left)*360/r.width,y=(e.clientY-r.top)*122/r.height;
      return s.boxes.findIndex((_,i)=>{
        const [a,b]=point(i);return Math.abs(x-a-8)<=22&&Math.abs(y-b+2)<=23;
      });
    }
    function highlight(i){
      if(hover===i)return;
      hover=i;canvas.style.cursor=i<0?'':'pointer';draw(performance.now());
    }
    canvas.onpointermove=e=>highlight(hit(e));
    canvas.onpointerleave=()=>highlight(-1);
    canvas.onclick=e=>{const i=hit(e);if(i>=0)pick('pick'+i)};
    return (next,index)=>{
      s=next;hover=-1;canvas.style.cursor='';shot=index>=0?point(index):null;
      start=performance.now();refresh();
    };
  }
};
