// The castle uses a pixel grid. Scenery is cached separately from the moving crowd.
(()=>{
  const town=document.querySelector('#town'),live=document.querySelector('#crowd'),field=document.querySelector('#field');
  const sheet=new Image(),motion=matchMedia('(prefers-reduced-motion: reduce)');
  const ink='#171630',shadow='#2a2449',plum='#443563',slate='#54517c',mauve='#847399',
    stone='#847aa0',silver='#bcadbc',cream='#fff0b0',gold='#ffc149',amber='#ef7a32',red='#d73f55',
    teal='#66ead1',blue='#2e7696',pine='#1f3654',dark='#171d36';
  let W,H,X,Y,ctx,narrow,frame,mode,origin,speed,raf;
  const banks=document.createElement('canvas');
  const r=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h)};
  function oval(x,y,w,h,c){
    for(let j=-h;j<=h;j++){
      const dx=Math.round(w*Math.sqrt(1-(j/(h+.4))**2));
      r(x-dx,y+j,dx*2+1,1,c);
    }
  }
  function line(x,y,a,b,c,size=1){
    const d=Math.max(Math.abs(a-x),Math.abs(b-y),1);
    for(let i=0;i<=d;i++)r(Math.round(x+(a-x)*i/d),Math.round(y+(b-y)*i/d),size,size,c)
  }
  function arch(x,y,w,h,c){
    oval(x,y-h,w,w,c);r(x-w,y-h,2*w+1,h+1,c)
  }
  function blocks(x,y,w,h,color,light,low){
    r(x,y,w,h,low);
    for(let j=0;j<h;j+=6){
      for(let i=(j%12?-6:0);i<w;i+=13){
        const start=Math.max(0,i),len=Math.min(w,i+12)-start;
        r(x+start,y+j,len,Math.min(5,h-j),color);
        r(x+start,y+j,len,1,light)
      }
    }
  }
  function turret(x,y,flip){
    r(x-12,y-52,25,54,ink);
    blocks(x-10,y-52,21,52,slate,stone,shadow);
    r(x-10,y-50,5,50,'#30294caa');r(x+7,y-50,4,50,'#18173588');
    // Conical tiled roofs and illuminated arrow loops
    r(x-14,y-56,29,7,ink);r(x-12,y-54,25,3,stone);r(x-12,y-54,25,1,silver);
    for(let j=0;j<23;j++){
      const a=Math.floor(j*.56);
      r(x-a-2,y-78+j,2*a+5,1,ink);
      r(x-a,y-78+j,a+1,1,j%5===0?'#6591b6':'#3e669a');
      r(x+1,y-78+j,a,1,j%5===0?'#444f85':'#293969');
      r(x-a,y-78+j,1,1,'#87b3d2');
    }
    r(x-14,y-56,29,1,gold);
    r(x-1,y-89,2,13,ink);r(x,y-89,1,12,amber);r(x-1,y-91,3,3,gold);
    for(let j=0;j<14;j++){
      const offset=j<7?1:0;
      r(x+flip*(j+1),y-87+offset,1,7-Math.floor(j/4),red);
      r(x+flip*(j+1),y-86+offset,1,1,j<5?gold:'#ff8c74')
    }
    for(const py of [y-40,y-23]){
      arch(x,py,3,5,ink);arch(x,py-1,1,4,gold);r(x,py-5,1,4,cream);
      r(x-4,py+1,9,2,slate)
    }
    r(x-12,y-8,25,9,shadow);r(x-12,y-8,25,2,stone);r(x-10,y-5,21,4,plum)
  }
  function lantern(x,y){
    r(x-1,y-9,3,10,ink);r(x-3,y-13,7,7,ink);
    r(x-2,y-12,5,5,amber);r(x-1,y-12,3,4,cream);r(x-3,y-14,7,2,shadow);
    r(x-1,y-16,3,2,gold);r(x-3,y-1,7,2,ink)
  }
  const road=j=>Math.round((narrow?89:139)+j*(narrow ? .68 : 1.14));
  function scenery(){
    ctx=town.getContext('2d');
    let seed=27;
    const dice=n=>Math.floor((seed=seed*16807%2147483647)*n/2147483647);
    r(0,0,W,H,ink);
    for(const [y,c] of [[0,'#151c49'],[Y-98,'#202960'],[Y-84,'#303574'],[Y-72,'#47418b'],[Y-58,'#694d99'],[Y-48,'#a55fa1'],[Y-37,'#e57e9c']])r(0,y,W,Y-y,c);
    for(let j=0;j<W*.44;j++){
      const x=dice(W),y=dice(Y-24);
      r(x,y,1,1,j%3?silver:cream);
      if(j%14===0){r(x-1,y,3,1,cream);r(x,y-2,1,5,cream)}
    }
    const moon=X-(narrow?65:Math.min(112,Math.round(W*.21))),my=Y-(narrow?67:85);
    oval(moon,my,17,17,'#ffe7c01a');oval(moon,my,14,14,'#ffe29b29');
    oval(moon,my,11,11,cream);oval(moon+5,my-3,10,10,'#31316b');
    for(let j=0;j<16;j++){
      const x=dice(W),y=Y-32-dice(32);
      r(x-10,y,30,1,'#e996ae');r(x,y-2,26,2,'#bb7db4');r(x+7,y-4,14,2,'#bb7db4')
    }
    for(let x=0;x<W;x++){
      const h=Math.floor(36+Math.cos(x*.023)*10+Math.sin(x*.072)*8+Math.cos(x*.172)*2);
      r(x,Y-h,1,h,'#423873');r(x,Y-h,1,2,'#65508a')
    }
    for(let x=0;x<W;x+=9+dice(10)){
      const w=9+dice(10),h=17+dice(27),y=Y-h;
      r(x,y,w,h,shadow);
      for(let j=0;j<w;j++){
        const a=Math.floor(Math.min(j,w-j)*(j%4===1?1.55:1.45));
        r(x+j,y-a,1,a,shadow);r(x+j,y-a,1,1,mauve)
      }
      for(let i=0;i<w-4;i+=5)for(let k=y+2;k<Y-10;k+=6)if(dice(4))r(x+i+2,k,2,3,dice(3)?gold:amber);
    }
    // River, bridge and the stone road converging on the gate
    r(0,Y-5,W,H,'#203961');
    for(let j=0;j<W*1.2;j++)r(dice(W),Y-4+dice(H-Y),2+dice(12),1,[blue,'#325489','#394977','#4884a2'][dice(4)]);
    for(const sign of [-1,1]){
      for(let j=0;j<42;j++)r(X+sign*(58+dice(11)),Y+dice(39),1+dice(6),1,dice(2)?amber:gold);
    }
    for(let j=0;j<H-Y;j++){
      const w=road(j);
      r(X-w-5,Y+j,2*w+11,1,ink);
      r(X-w-3,Y+j,2*w+7,1,mauve);
      r(X-w,Y+j,2*w+1,1,j%7===0?'#453855':'#625378');
      const strip=Math.floor((17+j*.42));
      r(X-strip,Y+j,strip*2,1,'#8a5266');
      for(const side of [-1,1]){
        r(X+side*strip,Y+j,2,1,'#c68765');
        if(j%7===2)for(let p=31;p<w;p+=31)r(X+side*p,Y+j,1,5,'#453855');
      }
      for(let a=0;a<3;a++)r(X-w+dice(2*w),Y+j,dice(6)+1,1,'#a283964d')
    }
    // Battlements
    for(const sign of [-1,1]){
      const x=X+sign*57;
      r(x-16,Y-29,33,34,ink);
      blocks(x-15,Y-27,31,30,plum,slate,shadow);
      for(let i=0;i<3;i++){
        r(x-16+12*i,Y-34,9,8,ink);r(x-15+12*i,Y-33,7,7,slate);r(x-15+12*i,Y-33,7,2,silver)
      }
      r(x-15,Y-27,31,2,stone);
      const b=x+sign*3;
      r(b-5,Y-24,11,18,ink);r(b-4,Y-24,9,16,red);
      r(b-4,Y-24,9,2,gold);r(b-1,Y-19,3,7,cream);r(b-3,Y-17,7,2,cream)
    }
    const x=X,y=Y;
    r(x-33,y-49,67,52,ink);blocks(x-31,y-48,63,50,slate,mauve,shadow);
    for(let j=-3;j<=3;j++){
      const b=x+j*10;
      r(b-4,y-55,9,8,ink);r(b-3,y-54,7,7,stone);r(b-3,y-54,7,2,silver);
    }
    r(x-31,y-47,63,4,ink);r(x-31,y-46,63,1,silver);
    for(const sign of [-1,1])turret(x+sign*35,y+3,sign);
    arch(x,y,22,16,ink);arch(x,y,20,16,stone);arch(x,y,18,16,slate);
    for(let j=0;j<13;j++){
      const a=Math.PI*j/12;
      line(x+Math.round(17*Math.cos(a)),y-16-Math.round(17*Math.sin(a)),
        x+Math.round(21*Math.cos(a)),y-16-Math.round(21*Math.sin(a)),shadow);
    }
    arch(x,y,16,16,ink);arch(x,y,14,15,'#863f51');
    for(let j=-12;j<=12;j+=4)r(x+j,y-15-Math.floor(Math.sqrt(196-j*j)),3,15+Math.floor(Math.sqrt(196-j*j)),'#bf6643');
    r(x-13,y-15,27,2,ink);r(x-13,y-5,27,2,ink);r(x,y-28,1,28,ink);
    r(x-3,y-12,7,6,gold);r(x,y-10,1,3,ink);
    // A little cat crest in gold above the portcullis
    oval(x,y-45,10,9,ink);oval(x,y-45,8,7,red);oval(x,y-45,6,5,gold);
    for(const d of [-1,1]){r(x+d*4-1,y-52,3,5,gold);r(x+d*3,y-46,1,2,ink)}
    r(x-1,y-44,3,1,ink);
    for(const sign of [-1,1]){
      const b=x+sign*23;
      lantern(b,y-6);
      for(const j of [8,27,50,74]){
        const w=road(j);
        if(w<X-4)lantern(x+sign*w,y+j);
      }
      // Framing pines on the near bank
      if(X>207)for(let a=0;a<3;a++){
        const xx=(sign===1?W:0)-sign*a*13;
        const h=65+dice(40);
        for(let j=0;j<h;j++){
          const width=1+Math.floor(j*.145+(j%17)*.54);
          r(xx-width,H-h+j,2*width+1,1,dark);r(xx-width,H-h+j,width,1,pine);
          if(j%17===0)r(xx-width,H-h+j,width*2,1,'#325875')
        }
      }
    }
  }
  // Unnamed seats keep their look as the counts change. Never interpolate
  // player IDs across the road when a retry timer reorders the client list.
  function sprite(index,x,y,size,step=0){
    const n=index%8+8*step;
    const left=x-size/2;
    r(left+2,y-1,size-4,2,'#28183294');
    ctx.drawImage(sheet,n%4*16,Math.floor(n/4)*16,16,16,left,y-size,size,size);
  }
  function arrange(){
    if(!W||!frame)return;
    ctx=banks.getContext('2d');ctx.clearRect(0,0,W,H);ctx.imageSmoothingEnabled=false;
    const cols=narrow?8:10, pitch=narrow?10:12, size=narrow?10:12;
    const future=frame.people.filter(p=>!p.attempts&&p.due<=frame.t+1).length;
    const count=frame.line.length+future+frame.waiting.length;
    for(let i=0;i<count;i++){
      const slot=Math.floor(i/2),row=Math.floor(slot/cols),col=slot%cols;
      const side=i%2?-1:1;
      const x=X+side*((narrow?25:31)+col*pitch+row*2);
      const y=Y+(narrow?15:17)+row*(narrow?10:13);
      const tint=i<frame.line.length?teal:i<frame.line.length+future?null:'#ff997d';
      if(tint)r(x-size/2+1,y+1,size-2,1,tint);
      sprite((slot*5+row*2+(i%2)*3)%8,x,y,size);
    }
    // Three clear lanes lead into the arch. No bobbing for the two waiting banks.
    for(const side of [-1,1]){
      for(let j=6;j<H-Y;j+=7)r(X+side*(17+Math.floor(j*.075)),Y+j,1,4,'#ffce7777');
    }
    for(const j of [16,38,60]){
      line(X-3,Y+j+2,X,Y+j,'#efb775');line(X,Y+j,X+3,Y+j+2,'#efb775')
    }
  }
  function admit(t){
    if(t>=1||!frame.admitted.length)return;
    const rows=Math.ceil(frame.admitted.length/3);
    const lead=55-7*(rows-1),distance=lead+12*(rows-1)+9;
    // Shared displacement keeps the spacing constant until each row reaches
    // the door. A short corridor inside the arch masks the final few pixels.
    ctx.save();
    ctx.beginPath();ctx.rect(X-20,Y-16,40,H);ctx.clip();
    for(const [i,id] of frame.admitted.entries()){
      const row=Math.floor(i/3);
      const members=Math.min(3,frame.admitted.length-row*3);
      const lane=i%3-(members-1)/2;
      const depth=lead+row*12-distance*(.72*t+.28*t*t);
      if(depth<=-9)continue;
      const x=X+Math.round(lane*(10+Math.max(depth,0)*.045));
      ctx.globalAlpha=Math.min(1,t*12,(depth+9)/7);
      sprite(id*5,x,Y+Math.round(depth),10,Math.floor(t*8+row)%2);
    }
    ctx.restore();
  }
  function paint(now){
    if(!frame||!W)return;
    ctx=live.getContext('2d');ctx.imageSmoothingEnabled=false;ctx.clearRect(0,0,W,H);
    const t=motion.matches?1:Math.max(0,Math.min(1,(now-origin)/speed));
    const storm=frame.night===2&&frame.t>=5&&frame.t<=9;
    const open=frame.t>0;
    if(storm){
      r(0,0,W,H,'#16204766');
      for(let j=0;j<100;j++){
        const x=(j*107)%W,y=Math.floor((j*53+(motion.matches?0:now*.09))%H);
        line(x,y,x-2,y+4,'#bfd9ff8a')
      }
    }
    if(open){
      const hot=frame.over;
      arch(X,Y,14,15,hot?'#e64734':'#ffc357');
      arch(X,Y,12,14,hot?'#fe7745':'#fff4ab');
      for(let i=0;i<6;i++)r(X-14+5*i,Y-20,2,6,hot?'#782733':'#af552c');
      for(let i=0;i<14;i++){
        const width=15+i;
        r(X-width,Y+i,width*2,1,hot?'#fc371c6b':'#ffd44766')
      }
      if(hot)for(const side of [-1,1]){
        r(X+side*19-1,Y-18,3,7,cream);r(X+side*19-1,Y-9,3,3,cream)
      }
    }
    ctx.drawImage(banks,0,0);
    admit(t);
    const celebrate=mode==='won'&&now-origin<3800;
    if(celebrate){
      for(const sign of [-1,1])for(let i=0;i<21;i++){
        const phase=motion.matches ? .62 : (now/1350+sign*.24)%1;
        const rad=(i%2?21:14)*phase,angle=i*2.4;
        const x=X+sign*(narrow?80:93)+Math.round(Math.cos(angle)*rad);
        const y=Y-64+Math.round(Math.sin(angle)*rad+phase*phase*6);
        r(x,y,2,2,[gold,teal,cream,'#ff8989'][i%4])
      }
    }
    const animate=!motion.matches&&!document.hidden&&(t<1||celebrate||storm&&mode==='run');
    if(animate)raf=requestAnimationFrame(paint);
  }
  function resize(){
    if(!sheet.naturalWidth)return;
    const {clientWidth:w,clientHeight:h}=field;
    if(!w||!h)return;
    narrow=w<740;
    const unit=Math.min(w/(narrow?242:345),h/(narrow?210:195),4.8);
    W=Math.ceil(w/unit);H=Math.ceil(h/unit);
    X=Math.round(W/2);Y=H-(narrow?87:78);
    for(const canvas of [town,live,banks]){canvas.width=W;canvas.height=H}
    scenery();arrange();cancelAnimationFrame(raf);paint(performance.now());
  }
  window.renderGate=(s,phase,ms=0)=>{
    if(s!==frame||!ms){
      origin=performance.now()-(ms?0:1);
      speed=ms||1;
    }
    const changed=frame!==s;
    frame=s;mode=phase;if(changed)arrange();
    cancelAnimationFrame(raf);paint(performance.now());
  };
  new ResizeObserver(resize).observe(field);
  motion.addEventListener('change',resize);
  document.addEventListener('visibilitychange',()=>{cancelAnimationFrame(raf);paint(performance.now())});
  sheet.onload=resize;
  sheet.src='./pixels/gate.png';
})();
