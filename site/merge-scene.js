(function(){
'use strict';
const ink='#402f45',cream='#fff3cf',M=window.MergeEngine;
const colors=[
  ['#893d43','#df5b47','#ff9560','#ffc775'],
  ['#225964','#278b85','#53c4a0','#a1ebac'],
  ['#624063','#905584','#cc79b1','#ffb2bb']
];
function build(canvas){
  const c=canvas.getContext('2d'),media=matchMedia('(prefers-reduced-motion: reduce)');
  c.imageSmoothingEnabled=false;
  let s,prior,start=0,raf,last=0;
  const r=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(Math.floor(x),Math.floor(y),w,h)};
  const box=(x,y,w,h,col,border=ink)=>{r(x,y,w,h,border);r(x+1,y+1,w-2,h-2,col)};
  function blob(x,y,w,h,col){
    r(x-w+3,y-h,2*w-6,2*h,col);r(x-w,y-h+3,w*2,2*h-6,col);r(x-w+1,y-h+1,2*w-2,2*h-2,col);
  }
  function bloom(x,y,col){
    r(x-1,y,3,4,'#538e46');r(x-3,y+2,6,1,'#7ca443');
    r(x-2,y-1,5,2,col);r(x-1,y-2,3,4,col);r(x,y,1,1,'#ffbd43');
  }
  function bush(x,y){
    for(let i=-1;i<2;i++){
      const px=x+i*8,py=y+Math.abs(i)*4;
      blob(px,py,9,8,'#286454');blob(px,py-3,8,6,'#4f9650');blob(px,py-5,6,4,'#84c74b');
      r(px-3,py-7,5,2,'#c0e25c');r(px+4,py-3,2,2,'#a8dc4b');
    }
  }
  function backdrop(){
    for(const [y,col] of [[0,'#64bcd8'],[14,'#81d6e0'],[29,'#afecec'],[42,'#feeabb']])r(0,y,360,63-y,col);
    for(let i=0;i<8;i++){
      const x=10+i*51,y=4+(i*19)%17;
      r(x-9,y+9,41,2,'#ccf4ea');r(x-2,y+5,22,4,cream);r(x+2,y+2,10,4,cream);
      r(x+13,y+6,14,3,cream);r(x+25,y+11,14,1,'#dcf7ed');
    }
    for(let i=0;i<360;i+=3){
      let y=32+Math.floor(9*Math.sin(i*.056)+5*Math.cos(i*.1));
      r(i,y,3,63-y,'#76c7bb');r(i,y,3,4,'#91dace');
      y=42+Math.floor(6*Math.cos(i*.08));r(i,y,3,64-y,'#49a59c');
    }
    for(let i=0;i<360;i+=9){
      let h=5+i%13;
      r(i+3,63-h-6,3,h,'#338881');r(i+1,63-h,7,h,'#337e76');r(i,68-h,9,h,'#337e76');
    }
    r(0,63,360,43,'#9fd056');r(0,80,360,6,'#c6df62');
    r(0,86,360,16,'#f1b368');r(0,88,360,12,'#ffda88');r(0,100,360,1,'#d8874f');
    for(let i=0;i<130;i++){
      const x=i*73%361,y=i*47%39+66;
      r(x,y,i%6+1,1,y<86||y>101?(i%2?'#d9e96a':'#63a646'):i%2?'#ffe7a1':'#f5bf6a');
    }
    for(const y of [64,70]){r(0,y,360,4,'#a46346');r(0,y,360,2,'#ffe7a6')}
    for(let i=0;i<360;i+=13){
      r(i,61,5,17,'#8e5544');r(i,60,4,16,'#f1b365');r(i,60,2,16,'#ffe7a6');r(i+1,59,2,2,cream);
    }
    for(const x of [5,58,113,201,280,358])bush(x,72);
    for(let i=0;i<12;i++)bloom((i*73)%359,i%3===0?101:80,i%2?'#fff1c7':'#fe7290');
    // Cherry trees frame the street.
    for(const [x,mirror] of [[6,1],[354,-1]]){
      r(x-6,9,12,64,'#5b3743');r(x-4,27,4,45,'#9a5443');r(x,39,2,27,'#be7449');
      for(let k=0;k<12;k++)r(x+mirror*2*k-4,42-2*k,8,5,'#793f44');
      for(let k=0;k<12;k++){
        const dx=(k*11)%39,px=x+mirror*dx,py=((k*13)%26)-dx/5;
        blob(px,py,17,14,'#a14768');blob(px,py-4,16,14,'#e96781');blob(px,py-9,16,13,'#ff94a1');
        r(px-10,py-4,7,3,'#ffccbd');r(px+7,py,3,2,'#ffd2c2');
      }
    }
  }
  function cottage(x,j,home){
    const [dark,mid,tone,light]=colors[j];
    r(x-30,75,60,4,'#6f994e');r(x-24,78,48,2,'#81ae4d');
    box(x+11,20,9,19,'#a54d40');box(x+10,18,11,5,'#df7649');r(x+12,19,8,1,'#ffbf7a');
    box(x-24,40,48,36,'#dc854e');r(x-21,50,42,21,'#ffdb8d');
    r(x-21,52,42,3,'#f4b36c');r(x-23,75,46,2,'#954747');
    for(let a=0;a<13;a++){
      const w=6+2*a,y=22+2*a;
      r(x-w,y,2*w,8,ink);r(x-w+2,y+1,2*w-4,6,dark);
      r(x-w+2,y+1,2*w-5,4,tone);r(x-w+3,y+2,2*w-7,3,mid);
      if(a%2===0)for(let k=-w+4;k<w-4;k+=8)r(x+k,y+3,1,2,dark);
    }
    r(x-29,49,58,2,dark);r(x-29,48,58,1,tone);
    for(let k=0;k<4;k++){
      const w=4+3*k;r(x-w,28+k*3,2*w,8,dark);r(x-w+2,29+k*3,2*w-4,6,'#ffdb8d');
    }
    // Pixel number plates use the same digits and colors as the selectable doors.
    if(home.id){
      const digits={1:'010110010010111',2:'111001111100111',3:'111001111001111',4:'101101111001001'};
      box(x-10,32,21,14,dark,ink);
      [...String(home.id)].forEach((n,col)=>[...digits[n]].forEach((v,i)=>{
        if(v==='1')r(x-7+col*8+i%3*2,34+2*Math.floor(i/3),2,2,cream);
      }));
    }else{
      box(x-7,34,15,11,cream);for(let k=0;k<6;k++){r(x-6+k,35+k,2,1,dark);r(x+5-k,35+k,2,1,dark)}
    }
    for(const dx of [-15,15]){
      box(x+dx-5,56,10,12,'#ec8955','#8a4240');r(x+dx-3,58,6,8,'#fff5a7');
      r(x+dx-1,57,2,10,'#d48350');r(x+dx-4,61,8,2,'#a96445');
      r(x+dx-6,67,12,2,dark);
    }
    box(x-7,55,14,21,dark);r(x-5,57,10,17,mid);r(x-5,57,1,16,tone);r(x+2,65,2,2,light);
    box(x-10,75,20,4,'#f9ca80','#96493b');
    if(home.hold){box(x-12,52,24,25,'#b55649');box(x-10,55,20,19,'#ffbd68');r(x-7,59,14,3,ink);r(x+4,67,3,3,'#833c3e')}
    for(const k of [-21,21]){
      box(x+k-4,70,8,6,dark);r(x+k-3,71,6,2,mid);
      bloom(x+k,68,k<0?'#ff8990':cream);bloom(x+k+2,66,'#ffcc4c');
    }
  }
  function cat(x,y,kind,blink){
    const [fur,shade]=[['#ffb04c','#ce5543'],['#fff5d6','#847897'],['#76677d','#4b425d'],['#c97758','#955045']][kind];
    r(x-8,y+7,16,2,'#ac704b');
    box(x-5,y-2,11,10,cream);
    r(x-6,y+5,4,3,ink);r(x+3,y+5,4,3,ink);r(x-5,y+5,3,2,fur);r(x+3,y+5,3,2,fur);
    for(const k of [-7,3]){
      r(x+k,y-12,5,8,ink);r(x+k+1,y-13,2,1,ink);
      r(x+k+1,y-11,3,6,fur);r(x+k+2,y-10,1,4,'#f98c87');
    }
    r(x-7,y-9,15,11,ink);r(x-8,y-7,17,7,ink);r(x-5,y+2,11,1,ink);
    r(x-6,y-8,13,9,fur);r(x-7,y-6,15,6,fur);r(x-4,y-3,9,5,cream);
    for(const k of [-4,4]){
      r(x+k-1,y-5,3,blink?1:4,ink);if(!blink)r(x+k-1,y-5,1,1,'#fff');
      r(x+k-2*Math.sign(-k)-1,y-1,2,1,'#ff9284');
    }
    r(x-1,y-2,3,1,'#a34d4c');r(x,y-1,1,1,'#883641');r(x-2,y-8,1,2,shade);r(x+1,y-8,1,3,shade);
    r(x-4,y+3,9,2,kind===1?'#c05277':'#288f85');r(x,y+4,2,2,'#ffdf74');
  }
  function truck(){
    r(17,91,75,4,'#cd8454');
    box(23,44,42,38,'#cc8353');r(24,45,39,29,'#ffe3a4');
    for(const x of [26,44]){
      box(x,52,17,13,'#c77b49');r(x+1,53,15,2,'#ffcc7a');r(x+7,53,3,6,cream);
    }
    box(16,64,52,23,'#21817c');r(18,66,49,3,'#96deb2');r(18,71,49,7,'#53b397');
    box(35,66,14,15,'#fff3cf','#24555a');
    r(39,73,6,4,'#b04947');r(40,72,4,1,'#b04947');
    for(const [dx,dy] of [[37,71],[40,69],[43,69],[46,71]])r(dx,dy,2,2,'#b04947');
    box(65,53,20,34,'#43aa94');box(68,56,14,15,'#385372');r(70,57,6,11,'#77d5dc');r(70,57,2,11,'#caffe7');
    box(83,69,11,18,'#52c8a2');r(83,70,8,15,'#52c8a2');r(91,73,3,5,cream);
    box(15,82,81,6,'#326570');
    for(const x of [28,77]){blob(x,87,7,7,ink);box(x-4,83,8,8,'#b4cede','#434961');r(x-2,85,4,4,'#5c6991')}
    r(19,76,3,4,'#ef6552');r(88,82,7,3,'#fee3a3');
  }
  const centers=n=>n===2?[178,284]:[141,221,301];
  function position(st,p){
    const level=M.levels[st.level],j=st.plan[p],l=st.plan.slice(0,p).filter(d=>d===j).length;
    if(j<0)return [34+p%2*19,56-Math.floor(p/2)*22];
    const x=centers(level.homes.length)[j],resident=level.homes[j].resident;
    const slot=l+(resident?1:0);
    return [x+[0,18,-18,18,-18][slot],slot>2?65:83];
  }
  function draw(ms){
    const stage=M.levels[s.level],xs=centers(stage.homes.length);
    const tick=media.matches?0:ms,progress=prior&&s.level===prior.level&&!media.matches?Math.min(1,Math.max(0,(ms-start)/330)):1;
    backdrop();
    xs.forEach((x,j)=>{
      for(let v=0;v<3;v++){
        const drift=Math.round((tick/170+v*6)%18);
        r(x+13+Math.floor(drift/3),15-drift,3+v,2,'#fff7dd');
      }
      cottage(x,j,stage.homes[j]);
    });
    truck();
    for(let i=0;i<8;i++){
      const x=8+(i*59+Math.round(tick/115))%349,y=(i*17+Math.round(tick/75))%88;
      r(x,y,3,1,'#fff1e5');r(x+1,y+1,2,1,'#ffadb4');
    }
    stage.homes.forEach((h,j)=>{if(h.resident)cat(xs[j],83,h.resident.cat,tick%3450>3250)});
    stage.tasks.forEach((t,i)=>{
      const [ex,ey]=position(s,i),[ox,oy]=progress<1?position(prior,i):[ex,ey];
      const x=Math.round(ox+(ex-ox)*progress),y=Math.round(oy+(ey-oy)*progress-(ox===ex?0:Math.sin(progress*Math.PI)*21));
      if(t.kind==='居民')cat(x,y,t.owner.cat,(tick+i*1120)%3710>3510);
      else if(t.kind==='邮件'){
        box(x-7,y-6,15,11,'#fff6d6');for(let k=0;k<6;k++){r(x-6+k,y-5+k,2,1,'#b9664c');r(x+5-k,y-5+k,2,1,'#b9664c')}
        r(x-1,y-1,3,3,'#dd5346');
      }else{
        r(x-7,y-11,2,18,ink);box(x-6,y-10,13,10,colors[i%3][1]);r(x-1,y-8,3,5,'#ffda7c');r(x-2,y-7,5,3,'#ffda7c');
      }
      if(i===s.selected&&!s.done){
        const top=y-(t.kind==='邮件'?15:20)+Math.round(1.6*Math.sin(tick/260));
        for(let d=0;d<5;d++){r(x-5+d,top+d,11-2*d,2,ink);r(x-4+d,top+d,9-2*d,1,'#ffe26a')}
      }
    });
    if(s.done)for(let i=0;i<24;i++)r(i*83%336+12,(Math.floor(tick/42)+i*23)%86,2,3,['#ffdf76','#fffadb','#ff8c84'][i%3]);
  }
  function loop(ms){
    if(ms-last>65){draw(ms);last=ms}
    if(!media.matches&&!document.hidden)raf=requestAnimationFrame(loop);
  }
  function restart(){cancelAnimationFrame(raf);draw(performance.now());if(!media.matches&&!document.hidden)raf=requestAnimationFrame(loop)}
  media.addEventListener('change',restart);document.addEventListener('visibilitychange',restart);
  return {show(next){prior=s;s=next;start=performance.now();restart()}};
}
window.MergeScene={build};
})();
