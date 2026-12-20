(function(){
'use strict';
const stops=['market','gate','arena'];
const ink='#371f3c',butter='#fff4ac',gold='#ffbf4f',peach='#ff7b49',red='#bd3650';
const ruby=[red,'#ff6251','#ffb640'],lemon=['#cd6432','#ffbd41',butter],aqua=['#268c9e','#4ce4bf','#c4fff2'];
let g,backdrop,plan,phase;
function box(x,y,w,h,c){
  g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),w,h);
}
function oval(x,y,w,h,c){
  for(let j=-h;j<=h;j++){
    const dx=Math.round(w*Math.sqrt(1-j*j/(h*h)));
    box(x-dx,y+j,dx*2+1,1,c);
  }
}
function glow(x,y,r,c){
  const light=g.createRadialGradient(x,y,0,x,y,r);
  light.addColorStop(0,c+'99');light.addColorStop(.43,c+'51');light.addColorStop(1,c+'00');
  box(x-r,y-r,r*2,r*2,light);
}
function glint(x,y,c){
  box(x-2,y,5,1,c);box(x,y-2,1,5,c);box(x,y,1,1,'#ffffff');
}
// Draw in whole pixels, including the curved line carrying the lanterns.
function garland(x,y,u,v,sag,count){
  const at=i=>y+(v-y)*i+4*sag*i*(1-i);
  for(let k=0;k<=u-x;k++){
    const b=at(k/(u-x));box(x+k,b,1,2,ink);box(x+k,b,1,1,'#d07b63');
  }
  for(let i=1;i<count;i++){
    const a=Math.round(x+(u-x)*i/count),b=Math.round(at(i/count));
    const [rim,cloth,shine]=[aqua,ruby,lemon,ruby][i%4];
    if(i%2===1){
      glow(a,b+5,10,'#ff8e41');box(a-1,b+1,3,8,ink);box(a-2,b+3,5,4,rim);
      box(a-1,b+2,3,6,cloth);box(a-1,b+3,2,4,shine);box(a,b+9,1,2,gold);
    }else{
      for(let k=0;k<4;k++)box(a+k-3,b+k*2+1,7-k*2,2,k?cloth:shine);
    }
  }
}
function lantern(x,y,[rim,cloth,shine]){
  glow(x,y,19,'#ff913b');
  box(x-3,y-7,7,14,ink);box(x-2,y-6,5,12,gold);
  for(const [w,h,c] of [[5,5,ink],[4,5,rim],[3,4,cloth],[1,4,shine]])oval(x,y,w,h,c);
  for(const k of [-2,2])box(x-3,y+k,7,1,'#ffed7f70');
  box(x-1,y+7,3,2,red);box(x,y+7,1,4,gold);box(x-1,y-3,1,2,butter);
}
function stall(x,y,cool){
  const [rim,cloth,shine]=cool?aqua:ruby;
  glow(x,y-10,24,'#ff9040');
  box(x-13,y-23,27,24,ink);box(x-11,y-16,23,13,'#7d3945');
  box(x-10,y-15,21,11,'#df7451');box(x-8,y-14,17,9,'#ffbb62');
  for(let k=0;k<6;k++)box(x-12-k,y-26+k,25+2*k,1,ink);
  for(let i=-2;i<=2;i++){
    const a=x+6*i,b=i%2?butter:cloth;
    for(let k=0;k<5;k++)box(x+i*(5+k*.25)-2,y-25+k,5+(k>1),1,b);
    box(a-3,y-21,7,5,ink);box(a-2,y-21,5,6,i%2?gold:rim);box(a-2,y-21,5,4,b);
    box(a-2,y-24,4,1,i%2?'#fff9d2':shine);
  }
  box(x-15,y-7,31,8,ink);box(x-14,y-6,29,1,butter);box(x-13,y-5,27,5,rim);
  for(let j=-1;j<=1;j++){
    const a=x+j*8;
    box(a-3,y-5,7,4,cloth);box(a-1,y-4,3,2,shine);
    for(let k=0;k<3;k++){
      const u=a+(k===2?0:k*5-2),b=y-9-(k===2?3:0);
      oval(u,b,2,2,j?red:'#32867e');box(u-1,b-1,3,2,j?peach:aqua[1]);box(u-1,b-1,1,1,butter);
    }
  }
}
function decorate(map,step){
  // Redraw the still parts only on a layout or quest change.
  plan=map;phase=step;
  backdrop=document.createElement('canvas');backdrop.width=map.W;backdrop.height=map.H;
  g=backdrop.getContext('2d');
  const {tall,lights,sites,W}=map;
  const [x,y,u,v]=tall?[32,78,113,39]:[144,52,222,37];
  garland(x,y,u,v,11,8);garland(W-u,v,W-x,y,11,8);
  if(tall)garland(114,294,178,294,7,6);
  else garland(214,224,298,224,9,8);
  const a=tall?114:160,b=tall?155:120;
  stall(a,b,false);stall(W-a,b,true);
  for(const [i,[lx,ly]] of lights.entries())lantern(lx,ly-16,i%4===1||i%4===2?lemon:ruby);
  for(const s of sites){
    const index=stops.indexOf(s.id);
    if(index<0||index>step)continue;
    const active=index===step;
    const side=tall?17:20;
    for(const d of [-1,1])lantern(s.x+d*side,s.y-(tall?20:23),active?lemon:aqua);
    if(active){
      glow(s.x,s.y,36,'#ff9737');
      oval(s.x,s.y+11,18,8,'#863444');oval(s.x,s.y+11,17,7,gold);
      oval(s.x,s.y+11,16,6,'#e1513a');oval(s.x,s.y+11,11,4,peach);
    }
  }
}
// The spark tips slow down, then drop as the trails burn away.
function burst(x,y,r,time,palette){
  const t=Math.min(1,time);
  if(t>=1)return;
  const [rim,cloth,shine]=palette,d=1-(1-t)**3;
  glow(x,y,Math.round(r*(1.2-.72*t)),rim);
  if(t<.32)glint(x,y,shine);
  for(let i=0;i<18;i++){
    const angle=i*Math.PI/9+.07;
    const len=r*(i%2?.68:1),dx=len*Math.cos(angle),dy=len*Math.sin(angle);
    const h=y+Math.round(t*t*r*.4);
    for(let k=0;k<7;k++){
      const f=d-k*(1-t)*.14;
      if(f<0||t>.98-(i%3)*.06-k*.055)continue;
      const c=k===0?(t<.62?shine:cloth):k<3?cloth:rim;
      const w=k===0&&t<.64?2:1;
      box(x+f*dx,h+f*dy,w,w,c);
    }
    if(t>.3&&t<.65&&i%6===1)glint(x+dx*d,h+dy*d,shine);
  }
}
function draw(ctx,map,pos,now,step){
  if(plan!==map||phase!==step)decorate(map,step);
  g=ctx;g.save();g.drawImage(backdrop,0,0);
  const {sites,tall,W,H}=map;
  for(let i=0;i<step;i++){
    const t=now?(now/1900+.37+i*.49)%1.55:.42+i*.08;
    const x=tall?54:184;
    if(i===2)burst(tall?33:48,H-32,20,t,lemon);
    else burst(i?W-x:x,tall?35:25,23,t,i?aqua:ruby);
  }
  const target=sites.find(s=>s.id===stops[step]);
  if(target){
    const {x,y,door}=target;
    for(const d of [-1,1])glint(x+d*17,y+10+Math.round(3*Math.sin(now/390+d)),butter);
    if(Math.hypot(pos[0]-door[0],pos[1]-door[1])>22){
      const h=y-12+Math.round(2*Math.sin(now/290));
      for(let i=0;i<9;i++)box(x+i-8,h+i,17-i*2,2,ink);
      for(let i=0;i<6;i++)box(x+i-5,h+i+2,11-i*2,1,i<2?butter:gold);
    }
  }
  g.restore();
}
function harbour(now,step){
  for(const [i,c] of ['#172352','#232d69','#343b84','#514995','#865698','#cb6c94','#fc9888'].entries()){
    box(0,i*10,360,10,c);
  }
  for(let i=0;i<80;i++){
    const x=(i*67+5)%360,y=(i*27+i*i+3)%45;
    if(i%11===0)glint(x,y,butter);
    else box(x,y,i%5?1:2,1,Math.sin(now/500+i)>.3?butter:'#928bd4');
  }
  for(let i=0;i<17;i++){
    const x=(i*97)%360,y=34+(i*17)%16;
    box(x,y,19,1,'#fa9d9d88');box(x+5,y-2,9,2,'#d581ac99');
  }
  for(const [i,x] of [96,249,286,62].entries()){
    if(i>step+1)break;
    const t=now?(now/1750+i*.63+.25)%1.48:.33+.06*i;
    burst(x,i>1?14:26,i>1?15:26,t,[ruby,aqua,lemon,lemon][i]);
  }
  for(let x=0;x<360;x++){
    const y=Math.round(52+4*Math.sin(x*.11)+2*Math.sin(x*.22));
    box(x,y,1,70-y,'#413878');
  }
  for(let i=0;i<39;i++){
    const x=i*10-3,y=52+(i*7)%6;
    box(x-4,y,9,62-y,'#24234e');
    for(let k=0;k<6;k++)box(x-k,y-5+k,2*k+1,1,'#352652');
    box(x-3,y+1,2,2,i%3?peach:gold);box(x+1,y+1,2,2,i%2?gold:butter);
  }
  box(0,62,360,38,'#264384');
  for(let i=0;i<98;i++){
    const x=(i*79+Math.round(2*Math.sin(now/520+i)))%360,y=63+i*11%24;
    box(x,y,4+i%9,1,i%3?'#4874a9':'#1d365e');
  }
  for(const x of [76,119,237,286]){
    for(let i=0;i<9;i++){
      const a=x+Math.round((i+2)*Math.sin(now/490+i+x));
      box(a-i/2,62+i*2,3+i,1,i%3?'#ee8578':'#ffd58e');
    }
  }
}
function sweets(cool){
  const [rim,cloth,shine]=cool?aqua:ruby;
  box(8,0,5,99,ink);box(9,0,2,93,'#864354');
  garland(10,4,93,54,7,8);
  box(0,44,60,54,ink);box(0,47,56,40,'#91414f');
  box(0,53,53,30,'#ec8156');box(0,56,50,19,'#ffbd5f');
  glow(31,68,33,'#ffe76c');
  for(let k=0;k<14;k++)box(0,31+k,56+k,1,ink);
  box(0,44,69,8,ink);
  for(let i=0;i<6;i++){
    const a=6+i*11;
    for(let k=0;k<12;k++)box(i*(9+k/6),33+k,10+(k>5),1,i%2?cloth:butter);
    box(a-5,44,11,10,ink);box(a-4,54,9,1,ink);box(a-4,45,9,8,i%2?rim:gold);
    box(a-3,53,7,1,i%2?rim:gold);box(a-4,45,9,4,i%2?cloth:butter);
    box(a-4,48,9,1,i%2?shine:'#fffce7');
  }
  if(cool)for(let i=0;i<5;i++){
    const a=6+i*10,b=70-(i%2)*3;
    box(a,b-10,1,20,'#85444e');
    for(let k=0;k<3;k++){
      const h=b+3-6*k;
      oval(a,h,4,4,'#9f3c51');oval(a,h-1,3,3,[aqua[1],butter,'#ff7684'][k]);
      box(a-2,h-3,2,2,'#fff7c6');
    }
  }else for(let i=0;i<4;i++){
    const a=6+i*12,b=67-(i%2)*3;
    box(a-1,b,3,15,'#8c4153');box(a,b,1,15,ink);
    oval(a,b,6,6,ink);oval(a,b,5,5,'#b72249');oval(a,b-1,5,4,'#ff4451');
    box(a-3,b-4,3,2,butter);box(a-4,b-2,2,2,'#ffaa6b');
  }
  box(0,77,64,23,ink);box(0,79,62,3,gold);box(0,82,59,18,'#a33949');
  for(let i=0;i<6;i++)box(i*10,84,8,16,'#e25047');
  lantern(58,61,lemon);
  // Oversize paper lantern in the foreground.
  g.save();g.translate(19,13);g.scale(2,2);lantern(0,0,ruby);g.restore();
}
function rail(){
  box(0,86,360,14,ink);box(0,88,360,3,gold);box(0,91,360,6,'#b7504a');
  for(let i=0;i<39;i++)box(i*17%360,91+i%5,i%8+2,1,'#7e344d');
  for(const a of [91,269]){
    box(a-7,75,15,25,ink);box(a-5,76,11,24,'#803c54');box(a-5,76,3,24,'#d4624b');
    box(a-9,72,19,8,ink);box(a-7,72,15,6,'#dc754b');box(a-7,72,15,3,butter);
    box(a-4,82,9,7,ink);box(a-2,83,5,4,gold);
    lantern(a,64,ruby);
  }
}
// Paint the portrait in mirrored halves, from ear tips down to the paws.
function portrait(now){
  const fur='#ff9c41',cream='#fff6da',apricot='#ffd398',stripe='#da5a31',blush='#ff8a74';
  const wink=now%5100>4860;
  for(const d of [-1,1]){
    g.save();g.translate(180,0);g.scale(d,1);
    g.beginPath();g.rect(0,0,80,100);g.clip();
    oval(0,92,35,25,ink);oval(0,92,32,23,fur);oval(0,92,24,23,cream);
    box(-1,69,28,12,ink);box(-1,71,26,8,red);box(-1,71,26,4,'#ff5545');
    // Each row gives the left edge and width of this ear.
    for(let j=0;j<34;j++){
      const a=Math.max(10,35-j*1.3),b=Math.min(43,39+j*.58);
      box(a,7+j,Math.round(b-a),1,ink);
      if(j<3)continue;
      const u=Math.round(a+4),v=Math.round(b-3);
      if(v>u)box(u,7+j,v-u,1,j<7?butter:fur);
      if(j>=8)box(35-j+8,7+j,j-6,1,j<10?blush:'#fa6b62');
    }
    for(const [y,w,h,c] of [[52,48,23,ink],[50,46,26,ink],[44,40,24,ink],
      [46,42,23,gold],[49,43,24,fur],[52,45,20,apricot],[51,44,18,cream]]){
      oval(0,y,w,h,c);
    }
    // The cap of orange fur ends at a little central blaze.
    for(let j=0;j<22;j++){
      const w=Math.round(17+23*Math.sqrt(1-((j-21)/22)**2));
      const h=j<2?butter:j<4?gold:fur;
      box(-w,21+j,2*w,1,h);
    }
    box(0,26,3,9,stripe);box(8,26,4,11,stripe);box(16,26,4,9,stripe);
    box(17,26,2,2,peach);
    for(let j=0;j<7;j++)box(0,37+j,2+j,1,cream);
    for(let j=0;j<3;j++)box(38,41+j*6,6-j,3,fur);
    oval(31,55,6,3,'#ffb49a');box(27,54,5,2,blush);
    for(const [x,y,w] of [[39,55,15],[48,53,10],[42,59,11],[51,61,5]]){
      box(x,y,w,2,ink);
    }
    if(wink&&d===1){
      box(16,48,12,3,ink);box(14,49,3,3,ink);box(26,49,4,3,ink);
    }else{
      oval(22,46,10,10,'#ffffff');oval(21,46,9,10,ink);
      oval(21,46,7,8,'#281e37');box(17,51,9,3,'#823a42');box(18,52,5,1,peach);
      box(19-d*3,40,5,5,'#ffffff');box(20+d*3,48,3,3,cream);
      box(14,37,15,2,ink);
    }
    box(0,55,2,4,ink);box(2,58,6,2,ink);box(7,56,3,3,ink);
    oval(24,91,13,9,ink);oval(24,91,11,7,apricot);oval(24,90,11,6,cream);
    box(20,93,2,4,'#e7997d');box(27,93,2,4,'#e7997d');
    g.restore();
  }
  box(176,52,8,3,'#6d3340');box(178,55,4,1,'#6d3340');box(178,52,3,1,'#ff987c');
  oval(180,81,8,8,ink);oval(180,81,6,6,'#f88d33');oval(180,79,5,5,gold);
  box(176,77,5,2,butter);box(175,81,11,2,'#ae4936');box(179,82,3,4,'#ae4936');
  // A plum blossom pinned beside the ear.
  for(const [x,y] of [[-6,-1],[-4,5],[4,5],[6,-1],[0,-5]]){
    oval(214+x,26+y,5,5,'#913043');
  }
  for(const [x,y] of [[-6,-1],[-4,5],[4,5],[6,-1],[0,-5]]){
    oval(214+x,26+y,4,4,'#f24257');box(212+x,23+y,3,2,'#ff9192');
  }
  oval(214,26,4,4,'#c62d41');oval(214,26,3,3,gold);box(212,24,3,3,butter);
}
function banner(canvas,now,step){
  if(canvas.width!==360)canvas.width=360;
  if(canvas.height!==100)canvas.height=100;
  g=canvas.getContext('2d');g.save();g.imageSmoothingEnabled=false;
  harbour(now,step);sweets(false);
  g.save();g.translate(360,0);g.scale(-1,1);sweets(true);g.restore();
  rail();portrait(now);g.restore();
}
window.FairArt={draw,banner};
})();
