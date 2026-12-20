(function(){
'use strict';
const cv=document.getElementById('sky'),g=cv.getContext('2d');
const backdrop=document.createElement('canvas'),p=backdrop.getContext('2d');
const sheet=new Image();sheet.src='./pixels/ferry.png';
const quiet=matchMedia('(prefers-reduced-motion: reduce)');
let W,H,small,y,size,view=null,raf=0,last=0,offset=0,dest=0,began=-1000,at=0;
function sprite(ctx,id,x,y,s){
  ctx.imageSmoothingEnabled=false;
  ctx.drawImage(sheet,id%2*96,Math.floor(id/2)*96,96,96,Math.round(x),Math.round(y),s,s);
}
function rect(ctx,x,y,w,h,col){ctx.fillStyle=col;ctx.fillRect(Math.round(x),Math.round(y),w,h)}
function oval(ctx,x,y,a,b,col){
  for(let j=-b;j<=b;j++){
    const half=Math.floor(a*Math.sqrt(1-(j/(b+.3))**2));rect(ctx,x-half,y+j,half*2+1,1,col);
  }
}
function terrain(){
  small=cv.clientWidth<610;
  W=small?264:396;H=small?163:144;size=small?96:117;y=H-size+3;
  cv.width=backdrop.width=W;cv.height=backdrop.height=H;
  let seed=3747;
  const rnd=n=>{seed=seed*16807%2147483647;return Math.floor(seed/2147483647*n)};
  const r=(...args)=>rect(p,...args);
  const skies=['#55b8ed','#64c6f1','#72d3f7','#83dcfc','#99e6f9','#a8eef6','#ccf6ee','#fff5be'];
  skies.forEach((col,i)=>r(0,i*14,W,15,col));r(0,112,W,60,'#91d6da');
  // The cloud banks and distant islands are static. Only the foreground
  // mist, birds, waterfalls, vehicle and crew use the live layer.
  function cloud(x,z,k){
    for(const [dx,dy,a,b] of [[0,0,16,4],[-6,-2,7,5],[2,-6,6,6],[8,-3,5,4]]){
      const w=a*k,h=b*k,left=x+dx*k,top=z+dy*k;
      oval(p,left,top,w,h,'#b5edf7');
      oval(p,left,top-2*k,w,Math.max(1,h-1),'#fffdea');
    }
    r(x-17*k,z-1,32*k,2,'#fffdea');
  }
  for(let j=0;j<12;j++)cloud(rnd(W),rnd(36)+39,1);
  for(let j=0;j<11;j++)cloud(rnd(W),rnd(24)+80,2);
  for(let i=0;i<6;i++){
    const x=i*W/5+4,z=63+rnd(38);
    r(x,z,14,5,'#66b7c3');r(x+3,z+4,7,6,'#66b7c3');
    r(x-2,z-1,18,3,'#8dcfb3');r(x+2,z-8,4,8,'#69b8ae');r(x+6,z-5,4,4,'#69b8ae');
    r(x+9,z+3,2,16,'#cafcfc');
  }
  for(let i=0;i<3;i++){
    for(let x=0;x<W;x++){
      const h=Math.round(H-45+i*13+9*Math.cos(x/27+i)+6*Math.sin(x/16-i)+rnd(3));
      r(x,h,1,H-h,['#9ad8cb','#65bfc2','#459fae'][i]);
    }
  }
  for(let i=0;i<10;i++)cloud(rnd(W),H-2+rnd(25),2);
  for(let i=0;i<2;i++){
    const x=i?W-size-3:3;
    r(x+18,y+68,8,H,'#5caadc');r(x+19,y+66,5,H,'#8adcf1');
    sprite(p,i,x,y,size);
    const wy=y+Math.floor(size*.673);
    r(x+17,wy,10,4,'#b1fcff');r(x+18,wy+2,8,7,'#8fe6f9');r(x+19,wy+3,3,5,'#eeffff');
    r(x+18,wy+8,8,H,'#66cce6');r(x+21,wy+9,3,H,'#9cebf9');
  }
}
function pos(t){
  const k=Math.max(0,Math.min(1,(t-began)/720));
  return quiet.matches?dest:offset+(dest-offset)*k*k*(3-2*k);
}
function tick(now){
  raf=0;
  if(!view||document.hidden)return;
  const reduced=quiet.matches,t=reduced?0:now,moving=!reduced&&now-began<720;
  if(!reduced&&now-last<(moving?22:74)){raf=requestAnimationFrame(tick);return}
  last=now;
  const r=(...args)=>rect(g,...args),s=view.state;
  g.imageSmoothingEnabled=false;g.drawImage(backdrop,0,0);
  for(let j=0;j<6;j++){
    const x=(j*91+Math.floor(t/175))%W,py=35+(j%3)*8+(j%2)*14;
    const a=Math.cos(t/180+j)<0?1:-1;
    r(x,py,2,1,'#3179a3');r(x+2,py+a,4,1,'#3179a3');r(x+6,py,2,1,'#3179a3');
  }
  for(let i=0;i<2;i++){
    const cx=i?W-size-3:3,z=y+Math.floor(size*.673);
    for(let j=0;j<6;j++){
      const m=(j*7+Math.floor(t/43))%34;
      r(cx+18+j%3*3,z+3+m,2,4,'#cdfaff');
    }
    for(let j=0;j<5;j++)oval(g,cx+13+j*5,H-2+Math.floor(Math.sin(t/310+j)*2),7,4,'#d2fcff');
    if(i&&s.down){
      // Storm over the destination. The disk survives.
      const x=W-size/2,y0=y+7;
      for(let a=-2;a<=2;a++)oval(g,x+a*10,y0+Math.abs(a)*3,13,10,a%2?'#486088':'#657497');
      for(let j=0;j<14;j++)r(x-26+j*4,y0+14+(j*29+Math.floor(t/29))%42,1,5,'#c3edff');
      for(let j=0;j<11;j++)r(x+3-Math.floor(j/2),y0+7+j,5,1,'#ffdb59');
      for(let j=0;j<11;j++)r(x+6-Math.floor(j/2),y0+16+j,5-Math.floor(j/3),1,'#ffef98');
    }
  }
  const frac=pos(now),span=small?26:56;
  const cx=Math.round(W/2+(frac*2-1)*span),cy=(small?45:15)+Math.round(1.5*Math.sin(t/370))-(moving?Math.round(10*Math.sin(Math.PI*(now-began)/720)):0);
  const n=small?64:77;
  const cy0=cy+n-6;
  // Dashed flight path. The pilot only stands at an island with a live session.
  for(let j=0;j<17;j++){
    const x=size*.86+j*(W-1.72*size)/16;
    const h=y+size*.52-Math.sin(Math.PI*j/16)*10;
    if(Math.abs(x-cx)>7||h>cy0+6)r(x,h,3,2,j/16<frac?'#167c87':'#fffce2');
  }
  sprite(g,2,cx-n/2,cy,n);
  if(moving){
    const dir=dest>offset?-1:1;
    for(let j=0;j<5;j++)r(cx+dir*(35+(j*17+Math.floor(t/11))%26),cy+22+j*5,7,1,'#fff9cf');
  }
  for(let j=0;j<s.writers.length;j++){
    const x=s.writers[j]===1?size*.76:W-size*.75;
    const a=s.writers.length>1&&s.writers[0]===s.writers[1]?j*23:0;
    const h=y+size*.625;
    oval(g,x-a,h,16,3,'#146475');
    g.drawImage(sheet,120,120,48,48,Math.round(x-20-a),Math.floor(h-39),40,40);
  }
  if(view.kind==='win')for(let j=0;j<45;j++)r((j*71)%W,(j*41+Math.floor(t/55))%H,2,2,['#ffd044','#fe644c','#1f9d7c','#fffdea'][j%4]);
  if(!reduced)raf=requestAnimationFrame(tick);
}
function refresh(){cancelAnimationFrame(raf);last=-200;raf=requestAnimationFrame(tick)}
function render(f,animated){
  const now=performance.now();
  at=pos(now);view=f;dest=f.state.flight;
  offset=animated?at:dest;began=animated&&offset!==dest?now:now-800;
  refresh();
}
const ready=sheet.decode().then(()=>{
  terrain();new ResizeObserver(()=>{terrain();refresh()}).observe(cv);
  quiet.addEventListener('change',refresh);
  document.addEventListener('visibilitychange',refresh);
});
window.FerrySky={ready,render};
})();
