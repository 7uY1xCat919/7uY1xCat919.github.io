// 低分辨率底图只在画面或海域改变时重绘。波光用同一组固定坐标。
window.drawPostSea=function(canvas,sheet,chapter,skyHeight=.194){
  const c=canvas.getContext('2d');
  const scale=canvas.clientWidth<610 ? 2 : canvas.clientWidth<1160 ? 2.5 : 3;
  const w=canvas.width=Math.round(canvas.clientWidth/scale);
  const h=canvas.height=Math.round(canvas.clientHeight/scale);
  const horizon=Math.round(h*skyHeight);
  c.imageSmoothingEnabled=false;
  let seed=9281+chapter;
  function n(size){seed=seed*16807%2147483647;return Math.floor(seed/2147483647*size)}
  function bar(x,y,width,height,color){
    c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),Math.round(width),Math.round(height));
  }
  function round(x,y,rx,ry,color){
    for(let i=-ry;i<=ry;i++){
      const d=Math.round(rx*Math.sqrt(1-i*i/((ry+.1)**2)));
      bar(x-d,y+i,d*2+1,1,color);
    }
  }
  function art(id,x,y,z){
    c.drawImage(sheet,(id%4)*64,Math.floor(id/4)*56,64,56,Math.round(x-32*z),Math.round(y-28*z),Math.round(64*z),Math.round(56*z));
  }
  const [sky,cloud,far,sea,caps,sand]=[
    [['#70c7f9','#8ad8fd','#a6e6ff','#c4f1f9'],['#fffbee','#e9fbfc','#c1eff9'],['#7acbd5','#4eb2ba','#398da4'],
      ['#309fd3','#2bafdb','#31bbdc','#39c6dc','#49d6d8','#62e2d2'],'#d3fff1','#ffe7a1'],
    [['#a488db','#df96b4','#ffaf91','#ffd28d'],['#fff0bd','#ffd192','#f19e87'],['#b37492','#935c84','#774e7d'],
      ['#8068b8','#657dbe','#5c8fc5','#4d9fca','#56b6c3','#82ccbf'],'#ffedd9','#ffce90'],
    [['#27285f','#37347c','#5151a0','#826ac1'],['#948dd3','#776dc2','#5c579d'],['#494a91','#333e80','#263267'],
      ['#282e75','#2b448e','#2c529f','#2c60a1','#2a79a6','#3196a2'],'#98efff','#cba9c0']
  ][chapter];
  bar(0,0,w,h,sky[0]);
  for(let i=1;i<4;i++)bar(0,horizon*(.18+i*.19),w,horizon,sky[i]);
  if(chapter===2)for(let i=0;i<w*.2;i++)bar(n(w),n(horizon),1,1,'#fff6ce');
  const sun=Math.round(w*.664);
  round(sun,horizon-12,12,12,'#fff7cc60');
  round(sun,horizon-12,9,9,'#fff5ae');
  round(sun,horizon-13,8,8,'#fffdd9');
  for(let i=0;i<Math.ceil(w/41);i++){
    const x=n(w),y=Math.round(horizon*(.44+n(50)/100));
    bar(x-19,y,39,2,cloud[2]);bar(x-16,y-3,32,3,cloud[1]);
    for(const j of [-12,-4,5,11]){
      const r=4+n(5);
      round(x+j,y-3,r+2,r,cloud[0]);bar(x+j-r-2,y-2,r*2+5,r,sky[3]);
    }
    bar(x-19,y-2,40,2,cloud[0]);bar(x-22,y,47,2,cloud[1]);bar(x-10,y+3,33,1,cloud[1]);
  }
  for(let i=0;i<3;i++){
    let m=0;
    for(let x=0;x<w;x+=2){
      const f=x/w;
      m=.75*m+n(4)-1.5;
      const height=Math.max(0,Math.round((.55-Math.sin(f*Math.PI)*.55)*horizon*(.94-.22*i)+
        Math.sin(x*.072+i*15)*4+Math.sin(x*.13)*1.7+m));
      bar(x,horizon-height,2,height,far[i]);
    }
  }
  for(let i=0;i<sea.length;i++){
    const y=horizon+(h-horizon)*[0,.035,.11,.29,.63,.87][i];
    bar(0,y,w,h,sea[i]);
    for(let j=0;j<w/5;j++)bar(n(w),y+n(7)-3,n(15)+2,1,sea[Math.max(0,i-1)]);
  }
  bar(0,horizon,w,1,caps);
  for(let j=0;j<42;j++)bar(sun-14+n(23),horizon+n(24),3+n(10),1,'#fff9d68c');
  for(let i=0;i<w*h/86;i++){
    const x=n(w),y=horizon+1+n(h-horizon-1),len=2+n(9);
    bar(x,y,len,1,i%2?'#055f9926':'#e0ffff38');
    if(i%7===0){bar(x-2,y+1,3,1,'#e4fffa6e');bar(x+len,y+1,2,1,'#e4fffa6e')}
  }
  for(let j=0;j<w*h/1400;j++){
    const x=n(w),y=horizon+n(h-horizon);
    bar(x,y,3,1,caps);bar(x+1,y-1,1,3,caps);
  }
  for(let j=0;j<6;j++){
    const x=(j<3?.19:.79)*w+((j%3)*16),y=horizon-6-(j%3)*4;
    if(w>=300)art(10,x,y,j%3===1?.78:.58);
  }
  // 港湾岸线。沿两边布景，留出海图正中的航路。
  for(const side of [0,1]){
    c.save();
    if(side){c.translate(w,0);c.scale(-1,1)}
    const radius=Math.round(Math.min(w*.29,110)),rise=Math.round(h*(w<310?.17:.20));
    const border=[];
    for(let x=0;x<radius;x++)border.push(Math.round(h-rise*Math.sqrt(1-(x/radius)**1.2)+Math.sin(x*.14)*2+n(2)));
    for(const [off,col] of [[-8,'#a8fff342'],[-4,caps],[-2,'#fffbca'],[0,sand],[6,'#eab262'],[9,'#64af55'],[12,'#9ddf55']]){
      for(let x=0;x<border.length;x++)bar(x,border[x]+off,1,h,col);
    }
    for(let i=0;i<15;i++)bar(n(radius),h-3-n(rise*.62),n(4)+1,1,'#fffdaf');
    art(8,radius*.84,h-rise*.62,.96);
    art(8,w*.035,h*.34+side*h*.22,.65);
    art(9,radius*.24,h-rise*.91,w<310?1.14:1.93);
    for(let i=0;i<5;i++)art(7,n(radius*.8),h-n(rise*.32),.7+n(6)/10);
    c.restore();
  }
  if(chapter){
    bar(0,horizon,w,h,chapter===1?'#ff906219':'#19124b27');
  }
};
