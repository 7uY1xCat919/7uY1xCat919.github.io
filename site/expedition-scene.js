// The three clickable castle positions are also used for the DOM hit targets.
(function(){
'use strict';
const ports=[[91,93],[216,55],[341,93]],homes=[[30,38],[25,163],[407,163],[402,38]],relay=[216,154];
const terrain=[
 ['#d98a4d','#ffca70','#ffe895','#e98739','#b54339','#ffa344'],
 ['#378262','#81cc67','#c4eb79','#58b362','#147373','#49ceab'],
 ['#7599c4','#bbecf4','#f1ffff','#8db9df','#705897','#b18eef']
];
const coats=[['#ff9143','#c95b30'],['#e4b474','#975847'],['#fffaee','#9fcfeb'],['#7c779c','#4d476c']];
const ink='#30243d',white='#fff5d0',gold='#ffd357',sea='#268fac';
function create(canvas){
  const g=canvas.getContext('2d'),less=matchMedia('(prefers-reduced-motion: reduce)');
  let board,passed=false,start=null,last=-100,raf=0;
  function rect(x,y,w,h,c){g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))}
  function disk(x,y,r,c){
    for(let i=-r;i<=r;i++){const a=Math.floor(Math.sqrt(r*r-i*i));rect(x-a,y+i,2*a+1,1,c)}
  }
  function land(x,y,w,h,f,seed){
    const heights=[];
    for(let j=-w;j<=w;j+=3){
      const u=Math.sqrt(1-j*j/(w*w));
      const noise=(k)=>Math.round((Math.sin(k*.16+seed)*4+Math.cos(k*.52)*2)*u);
      heights.push([x+j,Math.round(y-h*u+noise(j)),Math.round(y+h*u+noise(j+80))]);
    }
    for(const [dy,extra,c] of [[7,10,'#4ac4c4'],[6,7,'#97e6d6'],[5,4,'#295577'],[3,2,f[0]],[0,1,f[2]],[0,-2,f[1]]]){
      for(const [u,a,b] of heights)if(b-a+extra*2>0)rect(u-Math.max(0,extra/2),a+dy-extra,3+Math.max(0,extra),b-a+extra*2,c);
    }
    for(let i=1;i<heights.length-1;i+=2){
      const [u,a,b]=heights[i];
      if(b-a<12)continue;
      rect(u,b+6,2,1,f[0]);rect(u,a+5+Math.abs(Math.sin(i*7))*(b-a-11),3,2,i%3?f[2]:f[3]);
    }
  }
  function pine(x,y,k,snow){
    rect(x-1,y-6,3,7,ink);
    for(let i=0;i<3;i++){
      const w=k-i,base=y-3-i*4;
      for(let j=0;j<w;j++){
        rect(x-w+j,base-j*2,2*(w-j)+1,2,'#22556a');
        rect(x-w+j+1,base-j*2,w-j,2,snow?'#a5dce7':'#208262');
        if(j>w-4)rect(x-w+j+1,base-j*2-1,2*(w-j)-1,2,snow?'#f7ffff':'#72c875');
      }
    }
  }
  function palm(x,y){
    rect(x-1,y-11,3,13,'#9b5541');
    for(let i=0;i<6;i++)rect(x-1,y-i*2,2,1,'#f49a50');
    for(let side of [-1,1])for(let j=0;j<8;j++){
      rect(x+side*j-1,y-13+Math.abs(j-4),3,3,'#27755c');
      rect(x+side*j-1,y-14+Math.abs(j-4),3,1,'#8abf54');
      rect(x+side*j*.5-1,y-11-j,2,2,'#398e5a');
    }
    rect(x-1,y-12,3,2,'#744134');
  }
  function peak(x,y,h,snow){
    const c=snow?['#557298','#87b6ce','#d2f7fa','#f9ffff']:['#b85a45','#d77245','#ffae5b','#ffdc84'];
    for(let i=0;i<h;i++){
      const d=Math.round((h-i)*.76);
      rect(x-d,y-i,2*d+1,1,c[0]);rect(x-d+2,y-i,d+Math.sin(i*.3)*2,1,c[1]);
      if(i>h*.54){rect(x-d+1,y-i,d,1,c[3]);rect(x,y-i,d,1,c[2])}
      if(i>h*.36&&i<h*.54)rect(x-d+2,y-i,2,1,c[2]);
    }
  }
  function fort(x,y,f,i,t){
    function roof(u,v,w){
      rect(u-w-1,v,w*2+3,2,ink);
      for(let j=0;j<w;j++){
        const d=i===0?Math.round(Math.sqrt(1-(j/w)**2)*w):w-j;
        rect(u-d,v-j-1,d*2+1,1,ink);
        rect(u-d+1,v-j-1,d*2-1,1,f[4]);rect(u-d+1,v-j-1,d,1,f[5]);
        if(j%4===0)rect(u-d+2,v-j-1,d*2-3,1,i===2?'#ebfcff':i===1?'#70e9be':'#ffce6e');
      }
      rect(u-1,v-w-3,3,4,gold);
    }
    function turret(u,v,w,h){
      rect(u-w,v-h,2*w+1,h,ink);rect(u-w+2,v-h+1,2*w-3,h-3,white);
      rect(u+1,v-h+1,w-2,h-3,'#d59263');rect(u-w+1,v-h+3,w*2-1,2,'#b46353');
      rect(u-2,v-h+6,4,7,ink);rect(u-1,v-h+7,2,4,gold);roof(u,v-h,w+2);
    }
    rect(x-26,y-4,52,6,f[0]);
    rect(x-22,y-17,45,17,ink);rect(x-21,y-15,43,13,'#e7b281');
    turret(x,y-1,10,29);turret(x-17,y,7,19);turret(x+17,y,7,19);
    rect(x-12,y-14,25,14,ink);rect(x-11,y-12,23,11,white);rect(x-11,y-13,23,3,f[4]);
    disk(x,y-6,6,ink);rect(x-6,y-6,13,6,ink);rect(x-4,y-7,9,6,'#754351');
    for(const side of [-1,1])rect(x+side*9-1,y-7,2,4,gold);
    rect(x,y-54,1,12,ink);
    for(let j=1;j<13;j++)rect(x+j,y-54+Math.sin(j*.6+t*3),1,7-j*.25,j<3?gold:f[4]);
    rect(x-1,y-55,3,2,gold);
  }
  function cat(x,y,n,t){
    const [c,d]=coats[n];
    x=Math.round(x);y=Math.round(y);
    rect(x-10,y,21,2,'#305567');rect(x-7,y-8,15,9,ink);rect(x-5,y-6,11,6,c);
    rect(x-6,y-6,13,3,n===0?'#e54d44':n===1?'#20886a':n===2?'#567de8':'#da659e');
    for(let h of [-1,1]){
      for(let j=0;j<8;j++){
        rect(x+h*9-j*.65-1,y-26+j,3+j*1.25,1,ink);
        if(j>1)rect(x+h*9-j*.5,y-26+j,1+j,1,c);
        if(j>3)rect(x+h*9-1,y-26+j,3,1,'#ff918b');
      }
      rect(x+h*5-2,y-2,5,2,white);
    }
    rect(x-13,y-18,27,9,ink);rect(x-11,y-20,23,13,ink);rect(x-8,y-21,17,15,ink);
    rect(x-11,y-17,23,7,c);rect(x-10,y-19,21,11,c);rect(x-7,y-20,15,13,c);
    for(let k=-1;k<=1;k++)rect(x+k*4-1,y-20,2,k?3:4,d);
    rect(x-9,y-12,19,4,'#fff7e1');rect(x-6,y-14,13,7,'#fff7e1');
    for(let h of [-1,1]){
      const blink=(t+n*.64)%4<.13;
      rect(x+h*6-2,y-15+(blink?2:0),4,blink?1:5,ink);
      if(!blink)rect(x+h*6-1,y-15,2,2,white);
      rect(x+h*9-1,y-11,3,2,'#f68477');
    }
    rect(x-1,y-12,3,1,ink);rect(x,y-11,1,1,ink);rect(x-2,y-10,2,1,ink);rect(x+1,y-10,2,1,ink);
  }
  function segment(a,b,i){
    return [a[0]+(b[0]-a[0])*i,a[1]+(b[1]-a[1])*i];
  }
  function route(a,b,color,t){
    const steps=Math.ceil(Math.hypot(a[0]-b[0],a[1]-b[1])/7);
    for(let i=0;i<steps;i++){
      const [x,y]=segment(a,b,(i+t*1.5%1)/steps);rect(x-2,y-2,4,4,ink);rect(x-1,y-1,2,2,color);
    }
  }
  function draw(ms){
    const t=less.matches?1:ms/1000,night=board.level===3;
    rect(0,0,432,188,night?'#22457c':sea);
    for(let i=0;i<288;i++){
      const x=(i*157)%440-5+Math.sin(i+t*1.3)*2,y=(i*71)%188;
      rect(x,y,4+i%9,1,night?'#4a79ad':i%3?'#4eb7c5':'#157dac');
      if(i%9===0)rect(x+3,y+1,5,1,'#b2ebd7');
    }
    for(let i=0;i<3;i++)land(ports[i][0],ports[i][1]-8,69,46,terrain[i],i+1);
    for(const [n,[x,y]] of homes.entries())land(x,y-4,25,13,terrain[n<2?0:2],n);
    peak(68,75,25,false);peak(111,68,19,false);peak(308,69,24,true);peak(363,68,32,true);
    peak(236,30,24,true);peak(183,33,19,true);
    for(const x of [43,54,132,145])palm(x,89+Math.sin(x)*6);
    for(const x of [162,175,188,246,258,267])pine(x,53+Math.cos(x)*7,5,false);
    for(const x of [289,303,374,386])pine(x,92+Math.sin(x)*5,5,true);
    for(let i=0;i<3;i++)fort(...ports[i],terrain[i],i,t);
    const done=start!==null&&(ms-start>=900||less.matches);
    const fraction=done?1:start===null?0:Math.max(0,(ms-start)/900);
    const town=ports[board.site];
    const positions=[];
    for(const [n,home] of homes.entries()){
      const c=board.rtt[n]>window.Expedition.levels[board.level].limit?'#ff7865':n===board.relay?gold:'#b2ffde';
      const end=[town[0]+(n-1.5)*(passed?27:3),town[1]-3];
      const mid=n===board.relay?relay:segment(home,end,.5);
      if(!done){
        route(home,mid,c,t);route(mid,end,c,t);
      }
      positions.push(fraction<.5?segment(home,mid,fraction*2):segment(mid,end,2*fraction-1));
    }
    if(board.relay>=0&&!done){
      const [x,y]=relay;
      disk(x,y,10,ink);disk(x,y,8,'#755657');disk(x,y,5,gold);
      rect(x-2,y-5,4,10,white);rect(x-5,y-2,10,4,white);
    }
    for(const [n,[x,y]] of positions.entries())cat(x,y+(fraction>0&&fraction<1?Math.sin(ms*.03+n)*2:0),n,t);
    if(done)for(let n=0;n<44;n++)rect((n*77)%432,(n*13+t*16)%188,2,3,n%2?gold:white);
  }
  function animate(ms){
    raf=0;if(!board||document.hidden)return;
    if(ms-last>(start!==null&&ms-start<950?17:72)){draw(ms);last=ms}
    if(!less.matches)raf=requestAnimationFrame(animate);
  }
  function resume(){cancelAnimationFrame(raf);last=-100;animate(performance.now())}
  document.addEventListener('visibilitychange',resume);less.addEventListener('change',resume);
  return (b,win,moving)=>{
    board=b;passed=win;start=win?performance.now()-(moving?0:950):null;resume();
  };
}
window.ExpeditionMap={ports,create};
})();
