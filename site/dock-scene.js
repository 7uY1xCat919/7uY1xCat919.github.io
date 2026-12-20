// Native 384 x 144 pixel stage. All geometry snaps to the pixel grid.
(function(){
'use strict';
window.harborScene=function(canvas){
  const g=canvas.getContext('2d'),reduce=matchMedia('(prefers-reduced-motion: reduce)');
  const ink='#322341',cream='#ffefbf',snow='#fff9de',wood='#bf6741',sand='#ffbb64';
  const flags=[['#a33248','#ed5546','#ff9a56'],['#176177','#149b95','#63eed3'],['#67478f','#9364cd','#ffade0']];
  const skies=[
    ['#7fcbe9','#a3e5ef','#ffedbf','#8bb5c1','#547f93','#3a92ac','#48b5c1','#245e84'],
    ['#828cd7','#f7a0ad','#ffd07c','#b57c9d','#785783','#377d9d','#57b1be','#254f78'],
    ['#92578e','#f48384','#ffce6a','#ac5773','#684672','#4a6497','#5988ab','#293961'],
    ['#292960','#46458b','#cb7f99','#5b4879','#3f3565','#314678','#396492','#172d54']
  ];
  const r=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))};
  function disk(x,y,radius,c){
    for(let k=-radius;k<=radius;k++){
      const d=Math.floor(Math.sqrt(radius*radius-k*k));r(x-d,y+k,2*d+1,1,c);
    }
  }
  function house(x,y,w,h,f){
    r(x-w,y-h,w*2,h,ink);r(x-w+1,y-h+1,w*2-2,h-2,cream);r(x+2,y-h+2,w-3,h-3,sand);
    for(let j=0;j<4;j++)r(x-w-1+j,y-h-j*2,2*(w+1-j),2,f[j===0?0:1]);
    r(x-w+3,y-h-7,2*w-6,1,f[2]);r(x-2,y-5,4,5,ink);
  }
  function flag(x,y,f,t){
    r(x,y,2,13,ink);r(x,y,1,12,cream);r(x-1,y-1,4,3,sand);
    for(let j=0;j<12;j++)r(x+2+j,y+1+Math.sin(t*4+j*.48),1,6-Math.abs(j-6)*.25,j<2?f[0]:f[1]);
  }
  function tower(x,y){
    r(x-6,y-29,12,31,ink);r(x-5,y-28,10,29,snow);
    for(let j=0;j<2;j++)r(x-5,y-23+j*12,10,6,flags[0][1]);
    r(x-8,y-28,16,3,ink);r(x-5,y-36,10,8,ink);r(x-3,y-35,6,6,'#ffee6c');
    for(let j=0;j<4;j++)r(x-7+j*2,y-37-j*2,14-j*4,2,flags[0][j%2]);
    r(x-1,y-45,2,3,ink);
  }
  function plant(x,y,d){
    for(let i=0;i<12;i++){r(x+i*d,y-3*i,5,4,ink);r(x+i*d+1,y-3*i,3,3,wood)}
    for(let j=-2;j<3;j++)for(let i=0;i<9;i++){
      const a=x+11*d+2+j*i,b=y-33-i*(3-Math.abs(j))*.9+i*i*.135;
      r(a-3,b-2,6,5,'#114454');r(a-2,b-2,5,3,j===0?'#86bf59':'#259460');r(a-2,b-3,3,1,'#bada60');
    }
    disk(x+11*d+3,y-32,3,wood);
  }
  function berth(h,p,t){
    const x=64+h*128,y=62,f=flags[h];
    r(x-29,y+9,58,4,p[7]);r(x-23,y+13,46,3,p[7]);
    for(let j=-2;j<=2;j++){r(x+j*12-2,y+2,5,10,ink);r(x+j*12-1,y+3,2,7,wood)}
    r(x-29,y-1,58,8,ink);r(x-28,y,56,3,sand);r(x-28,y+3,56,2,wood);
    for(let j=0;j<7;j++)r(x-27+j*8,y+1,6,1,cream);
    for(const k of [-1,1]){
      r(x+k*26-2,y-5,5,9,ink);r(x+k*26-1,y-4,3,6,wood);r(x+k*26-1,y-4,3,2,cream);
    }
    r(x-18,y-20,36,19,ink);r(x-16,y-18,32,16,cream);r(x+9,y-18,7,16,sand);r(x-16,y-15,32,3,wood);
    r(x-6,y-15,12,14,ink);r(x-4,y-12,8,11,'#65405b');
    for(const k of [-1,1]){r(x+k*11-3,y-11,6,7,ink);r(x+k*11-2,y-10,4,5,'#ffe465');r(x+k*11-2,y-10,4,2,snow)}
    flag(x-1,y-39,f,t);
    for(let j=0;j<8;j++){
      const w=22-j*2;r(x-w,y-16-j*2,w*2,3,ink);
      r(x-w+2,y-16-j*2,w*2-4,2,f[1]);
      r(x-w+2,y-16-j*2,4,2,f[2]);r(x+w-6,y-16-j*2,4,2,f[0]);
    }
    r(x-19,y-15,38,2,f[0]);r(x-20,y-17,40,1,f[2]);
    disk(x,y-21,7,ink);disk(x,y-21,6,cream);disk(x,y-21,4,f[0]);
    r(x-1,y-24,2,4,cream);r(x-2,y-23,4,1,cream);r(x-3,y-20,6,1,cream);r(x-3,y-21,1,2,cream);r(x+2,y-21,1,2,cream);
  }
  function kitten(x,y,c,hat,blink){
    for(const k of [-1,1]){
      for(let j=0;j<6;j++){
        r(x+k*7-1-j*.5,y-17+j,2+j,1,ink);
        if(j>1)r(x+k*7-j*.5,y-17+j,j,1,'#fa8974');
      }
    }
    r(x-10,y-12,20,10,ink);r(x-8,y-14,16,14,ink);
    r(x-9,y-11,18,8,c);r(x-7,y-13,14,12,c);r(x-5,y-7,10,6,snow);r(x-8,y-5,16,3,snow);
    for(const k of [-1,1]){
      r(x+k*5-1,y-9+(blink?2:0),2,blink?1:4,ink);if(!blink)r(x+k*5-1,y-9,1,1,snow);
      r(x+k*7-1,y-5,2,1,'#ff8c79');
    }
    r(x-1,y-6,2,1,ink);r(x-2,y-4,4,1,ink);
    if(hat){
      r(x-7,y-19,14,7,ink);r(x-9,y-18,18,4,ink);r(x-7,y-17,14,3,snow);
      r(x-6,y-18,12,1,cream);r(x-7,y-14,14,2,'#244375');r(x-1,y-16,2,3,sand);
    }
  }
  function boat(x,y,f,t,scale,large){
    if(!large){
      r(x-12,y-6,24,4,ink);r(x-10,y-2,20,2,ink);r(x-8,y,16,1,ink);
      r(x-11,y-5,22,1,cream);r(x-10,y-4,20,2,f[1]);r(x-8,y-2,16,1,f[0]);
      r(x-6,y-11,12,5,ink);r(x-5,y-10,10,4,cream);
      r(x-4,y-9,3,2,'#245e84');r(x+1,y-9,3,2,'#245e84');
      r(x+6,y-14,1,8,ink);r(x+7,y-14,6,3,f[1]);r(x+7,y-14,6,1,f[2]);
      return;
    }
    g.save();g.translate(Math.round(x),Math.round(y));g.scale(scale,scale);
    flag(23,-34,f,t);
    kitten(6,-9,'#fe9a45',true,t%3.4<.14);
    kitten(-13,-8,'#f1d5a2',false,(t+1.6)%4<.12);
    r(-28,-10,56,4,ink);r(-26,-9,52,2,cream);
    for(let i=0;i<4;i++){
      r(-26+i*3,-6+i*2,52-i*6,2,ink);r(-23+i*3,-6+i*2,46-i*6,2,i<2?f[1]:f[0]);
    }
    r(-17,2,34,1,ink);r(-22,-6,44,1,f[2]);
    for(const x of [-15,15]){r(x-2,-6,4,4,ink);r(x-1,-5,2,2,cream)}
    disk(0,-6,5,ink);disk(0,-6,4,cream);disk(0,-6,2,f[0]);r(-1,-10,2,2,'#f06147');r(-1,-3,2,2,'#f06147');
    g.restore();
  }
  let board,level,flight,focus=-1,raf=0,last=-Infinity;
  function draw(ms){
    const t=reduce.matches?1.72:ms/1000,p=skies[level];
    r(0,0,384,20,p[0]);r(0,20,384,19,p[1]);r(0,39,384,23,p[2]);
    disk(128,31,19,level===3?'#ede4fa':'#ffeb96');disk(128,31,15,snow);
    for(let i=0;i<12;i++){
      const x=((i*113+t*2)%450)-30,y=4+(i*13)%33;
      if(level===3){r(x,y,2,2,cream);r(x-1,y,4,1,cream);continue}
      r(x,y+5,31,3,cream);r(x+5,y+1,19,5,snow);r(x+9,y-2,10,5,snow);r(x+3,y+4,25,2,snow);
    }
    for(let i=0;i<384;i+=3){
      const dy=Math.abs(Math.sin(i*.037)+Math.cos(i*.13)*.32);
      r(i,48-dy*9,3,20,p[3]);r(i,54-dy*6,3,15,p[4]);
    }
    for(let i=0;i<21;i++){
      const x=(i*53)%391;if(x>102&&x<154)continue;
      house(x,59,5+i%4,7+i%6,flags[i%3]);
    }
    tower(24,57);r(0,57,384,89,p[7]);r(0,59,384,40,p[5]);r(0,99,384,20,p[6]);r(0,119,384,27,p[5]);
    for(let i=0;i<190;i++){
      const x=((i*119+Math.round(Math.sin(t*1.6+i)*4))%389)-5,y=62+i*47%83;
      r(x,y,3+i%11,i%4?1:2,i%5===0?'#87dcdb':i%4===0?p[7]:p[6]);
    }
    for(let i=0;i<22;i++)r(122+Math.cos(i*3+t)*i*.65,61+i*4,4+i%12,1,i%3?cream:snow);
    plant(382,65,-1);plant(-8,73,1);
    for(let h=0;h<3;h++){
      berth(h,p,t);
      const x=64+h*128;
      for(const [j,a] of board.rooms[h].entries()){
        if(flight&&a.i===board.i-1)continue;
        const xx=x+(2*j+1-board.rooms[h].length)*14;
        boat(xx,80+Math.sin(2*t+h+j)*1.2,flags[h],t,.5,false);
      }
      if(focus===h||board.state==='won'){
        for(let j=0;j<3;j++)r(x-5+j*2,7+j*2+Math.sin(t*4)*1.4,10-4*j,2,'#fff289');
      }
    }
    const end=board.state==='won';
    const u=flight?Math.min(1,(ms-flight.start)/430):0;
    const v=u*u*(3-2*u);
    const x=192+(flight?flight.end-192:0)*v,y=132+Math.sin(t*2)*1.5-52*v;
    for(let j=-1;j<=1;j+=2){
      r(x+j*24-11,y+3,21,2,'#9ce3d8');r(x+j*27-8,y+2,12,1,snow);r(x+j*27-3,y+6,10,1,cream);
    }
    if(!end||flight)boat(x,y,flags[flight?.h??focus]||flags[0],t,1-.5*v,true);
    if(end&&!flight){
      boat(192,y,flags[1],t,1,true);
      for(let j=0;j<60;j++)r(j*113%380,(j*27+t*22)%144,2,3,j%3?flags[j%3][2]:cream);
    }
    if(flight&&u>=1)flight=null;
  }
  function loop(ms){
    raf=0;
    if(document.hidden)return;
    if(ms-last>=(flight?16:58)){draw(ms);last=ms}
    if(!reduce.matches)raf=requestAnimationFrame(loop);
  }
  function refresh(){
    cancelAnimationFrame(raf);if(reduce.matches)flight=null;
    last=-Infinity;loop(performance.now());
  }
  document.addEventListener('visibilitychange',refresh);
  reduce.addEventListener('change',refresh);
  return {
    render(l,b,h){
      level=l;board=b;focus=-1;
      flight=h==null||reduce.matches?null:{h,start:performance.now(),end:64+h*128+(board.rooms[h].length-1)*14};
      refresh();
    },
    focus(h){focus=h;refresh()}
  };
};
})();
