(function(){
'use strict';
const art=new Image();art.src='./pixels/raid.png';
const cv=document.getElementById('peak'),g=cv.getContext('2d'),bg=document.createElement('canvas');
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let w,c,frame,start=-1,raf=0,dirty=true,loaded=false;
const h=166,colors=['#ff9d68','#6affa9','#73e3ff'];
function land(){
  const narrow=cv.clientWidth<600;
  w=narrow?262:404;c=w/2;cv.width=bg.width=w;cv.height=bg.height=h;
  const p=bg.getContext('2d');
  const r=(x,y,a,b,t)=>{p.fillStyle=t;p.fillRect(Math.floor(x),Math.floor(y),a,b)};
  let seed=143;
  const rng=n=>{seed=seed*16807%2147483647;return Math.floor(seed/2147483647*n)};
  const sky=['#161c4d','#1e2862','#263579','#32468f','#3953a2','#505db4','#736bc1','#a07ac1','#e392b3','#ffc59f'];
  sky.forEach((color,i)=>r(0,i*9,w,10,color));
  // Polar lights, wind-ridged silhouettes, a ring of pines and warm watchtowers.
  for(let x=0;x<w;x+=2){
    const y=29+Math.sin(x/36)*9+Math.cos(x/21)*4+rng(3);
    r(x,y-18-rng(13),2,30,'#22d9e41c');r(x,y-10,2,10,'#50fbdc23');r(x,y,2,3,'#60f7c964');
    r(x,y+3,2,6,'#3fcfcf39');
  }
  for(let i=0;i<w/3;i++){
    const x=rng(w),y=rng(60);r(x,y,1,1,'#f0e9ff');
    if(i%15===0){r(x-2,y,5,1,'#fff0b1');r(x,y-2,1,5,'#fff0b1')}
  }
  for(let j=0;j<3;j++){
    for(let x=-30;x<w+70;x+=rng(35)+28){
      const height=rng(20)+22,base=78+j*10;
      for(let y=0;y<height;y++){
        const col=['#6575bc','#4e5da6','#38457e'][j];
        r(x-y,base-height+y,y*2+1,1,col);
        r(x-y,base-height+y,y+1+rng(3),1,y<height*.28+rng(4)?'#d4ecff':['#89a9ed','#838be2','#5865a8'][j]);
        if(y<height/5)r(x+1,base-height+y,y,1,'#b1d6fa');
      }
    }
  }
  r(0,86,w,80,'#5671bc');
  function fir(x,y,n){
    r(x-1,y-9,3,10,'#251f43');
    for(let j=0;j<3;j++){
      for(let t=0;t<n;t++){
        const b=Math.floor(t*(.43+j*.1));
        r(x-b,y-n*2+j*n/2+t,2*b+1,2,'#292c62');
        if(t<n*.65)r(x-b,y-n*2+j*n/2+t,b*2+1,1,t<n*.35?'#ceefff':'#7bb8ea');
      }
    }
  }
  for(let x=-4;x<w;x+=4+rng(10))fir(x,89+rng(8),7+rng(8));
  for(let side of [-1,1]){
    const x=c+side*(c-38);
    r(x-10,64,21,34,'#242343');r(x-8,66,17,31,'#50477c');
    for(let j=0;j<4;j++)r(x-7,72+6*j,15,1,'#645d9d');
    for(let j=0;j<18;j++){
      const a=Math.floor(j*.72);r(x-a,49+j,2*a+1,1,'#242343');
      if(j>4)r(x-a+2,49+j,2*a-3,1,j%5?'#a84b69':'#713d69');
      r(x-a,49+j,3,1,'#cdeaff');
    }
    for(const u of [-5,3]){r(x+u-1,72,5,10,'#332242');r(x+u,73,3,7,'#ffad52');r(x+u,74,2,4,'#fff8bc')}
    r(x,40,1,11,'#302740');r(x,39,10,5,'#e14e62');r(x+1,39,2,5,'#ffbb71');
    fir(x+side*16,105,22);fir(x+side*28,108,31);fir(x-side*17,101,14);
  }
  for(let x=0;x<w;x++){
    const y=Math.round(94+4*Math.sin(x/27)+3*Math.cos(x/12));
    r(x,y,1,78,'#a6c9fb');r(x,y,1,5,'#e1faff');
    r(x,109+Math.sin(x/16)*2,1,74,'#78a5ec');
  }
  for(let j=0;j<65;j++)r(rng(w),102+rng(50),2+rng(15),1,'#c6ecff');
  for(let j=0;j<3;j++){
    const x=Math.round(w*(j*2+1)/6);
    for(let y=0;y<25;y++){
      const width=Math.floor((narrow?34:48)*Math.sqrt(1-((y-13)/14)**2));
      r(x-width,y+138,width*2,1,y<3?'#e8feff':y<14?'#b9e7ff':y<17?'#80b7eb':y<22?'#53599f':'#293065');
    }
  }
  for(let i=0;i<w;i+=3){
    const y=157+rng(6);r(i,y,4,14,'#24335f');r(i,y,4,2,'#647ac5');
  }
}
function paint(now){
  raf=0;if(!loaded||document.hidden)return;
  const t=reduced.matches?0:now;
  const a=start>=0&&!reduced.matches?(t-start)/660:2;
  const impact=a>.38&&a<.82&&frame&&!frame.skip;
  if(!dirty&&a>1&&t-paint.last<90){raf=requestAnimationFrame(paint);return}
  dirty=false;paint.last=t;g.imageSmoothingEnabled=false;g.drawImage(bg,0,0);
  const r=(x,y,m,n,col)=>{g.fillStyle=col;g.fillRect(Math.round(x),Math.round(y),m,n)};
  function shadow(x,y,n){
    r(x-n,y,n*2,4,'#48558e');r(x-n+4,y-2,n*2-8,8,'#627db7');
  }
  const at=i=>Math.round(w*(i*2+1)/6);
  const zone=frame?.p?.zone;
  const shake=impact?Math.round(3*Math.sin(a*50)):0;
  const dead=frame?.hp===0;
  shadow(c,104,44);
  const id=dead?2:impact?1:0;
  g.drawImage(art,id*80,0,80,80,c-40+shake,dead?34:29+Math.round(Math.sin(t/430)),80,80);
  if(dead){
    for(let i=0;i<3;i++){r(c-14+i*14,43-i%2*5,5,1,'#fff37b');r(c-12+i*14,41-i%2*5,1,5,'#fff37b')}
  }
  for(let i=0;i<3;i++){
    const x=at(i),acting=zone===i;
    shadow(x,148,16);
    const hop=acting&&a<.5?Math.round(6*Math.sin(a*6.28)):0;
    g.drawImage(art,80*i+20,100,40,40,x-20,111-hop,40,40);
    if(acting){r(x-4,103,9,2,'#282040');r(x-2,105,5,2,'#282040');r(x-1,107,3,2,'#282040');r(x-3,103,7,1,colors[i]);r(x-1,105,3,1,colors[i])}
  }
  if(a<.42&&zone!=null&&!frame.skip){
    for(let i=8;i>=0;i--){
      const k=Math.max(0,a/.42-i*.022),x=at(zone)+(c-at(zone))*k,y=127-58*k-22*Math.sin(k*Math.PI);
      r(x-2,y-2,5,5,colors[zone]);if(i===0)r(x-1,y-1,3,3,'#fffbd9');
    }
  }
  if(impact){
    for(let i=0;i<12;i++){
      const size=15+(a-.38)*96,x=c+size*Math.cos(i*.524),y=73+size*Math.sin(i*.524);
      r(x-2,y,5,1,'#fff49e');r(x,y-2,1,5,'#fff49e');
    }
  }
  for(let i=0;i<57;i++){
    const x=(i*75+Math.floor(t/190))%w,y=(i*13+Math.floor(t/(65+i)))%h;
    if(Math.abs(x-c)>45)r(x,y,1+i%2,1+i%2,'#f5ffffaf');
  }
  if(!reduced.matches)raf=requestAnimationFrame(paint);
}
function wake(){dirty=true;if(!raf)raf=requestAnimationFrame(paint)}
function show(f,animate=false){frame=f;start=animate?performance.now():-1;wake()}
const ready=art.decode().then(()=>{loaded=true;land();wake();new ResizeObserver(()=>{land();wake()}).observe(cv)});
reduced.addEventListener('change',wake);
document.addEventListener('visibilitychange',wake);
window.RaidScene={show,ready};
})();
