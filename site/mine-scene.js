// Pixel mine. The tunnel walls are cached, the carts follow simulation time.
(function(root){
'use strict';
function build(canvas){
  const ctx=canvas.getContext('2d');
  if(!ctx)return ()=>{};
  const bg=document.createElement('canvas');bg.width=384;bg.height=124;
  let c,seed,key;
  const ink='#110f27',orange='#ee9a45',light='#fff0b6',coal='#30283e';
  const gems=[
    ['#1362ae','#1bacd7','#3ee8ef','#abfffa','#edffff'],
    ['#713cac','#a662dd','#db83f4','#ffc8f8','#fff3ff']
  ];
  const rand=n=>Math.floor(((seed=(1664525*seed+1013904223)>>>0)/4294967296)*n);
  function box(x,y,w,h,col){c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),w,h)}
  function line(x,y,x2,y2,w,col){
    const n=Math.max(1,Math.abs(x2-x),Math.abs(y2-y));
    for(let j=0;j<=n;j++)box(x+(x2-x)*j/n,y+(y2-y)*j/n,w,w,col);
  }
  function disk(x,y,r,col){
    for(let j=-r;j<=r;j++){
      const a=Math.round(Math.sqrt(r*r-j*j));box(x-a,y+j,2*a+1,1,col);
    }
  }
  function twinkle(x,y,col){
    box(x-1,y,3,1,col);box(x,y-2,1,5,col);
  }
  function crystal(x,y,h,d,pal){
    const radius=Math.round(h/5);
    for(let row=0;row<h;row++){
      const z=row/h,w=Math.min(radius,Math.round((h-row)*.75)),cx=x+Math.round(z*d);
      box(cx-w-1,y-row,2*w+3,1,ink);
      box(cx-w,y-row,2*w+1,1,pal[z<.28?0:1]);
      box(cx-w,y-row,w+1,1,pal[z<.28?1:2]);
      const bevel=Math.max(0,Math.floor((z-.61)*radius*3));
      if(bevel)box(cx-w,y-row,Math.min(2*w+1,bevel+w),1,pal[3]);
      if(z>.91||z>.48&&z<.7)box(cx-w,y-row,1,1,pal[4]);
      if(z>.28&&z<.77)box(cx,y-row,1,1,pal[3]);
    }
    box(x+d,y-h,1,1,pal[4]);
  }
  function beam(x,y,w,h){
    box(x-1,y-1,w+2,h+2,ink);box(x,y,w,h,'#6c3938');
    box(x,y,w-2,h-2,'#9e5240');
    if(w>h){
      box(x,y,w-1,1,'#e29054');box(x+6,y+2,Math.floor(w/2),1,'#743542');
    }else{
      box(x,y,1,h-1,'#e29054');box(x+3,y+11,1,15,'#713448');
      for(let j=0;j<2;j++){
        box(x-1,y+5+j*30,w+2,4,ink);box(x-1,y+6+j*30,w+2,2,'#656178');
        box(x+3,y+6+j*30,1,1,light);
      }
    }
  }
  function background(level){
    seed=752;c=bg.getContext('2d');key=level;
    for(let i=0;i<2;i++){
      c.save();c.beginPath();c.rect(0,62*i,384,62);c.clip();
      const off=i*62,base=off+53,pal=gems[i],deep=i?'#2d214d':'#163457';
      box(0,off,384,62,deep);
      for(let k=0;k<5;k++){
        const x=63+rand(215),y=off+rand(44);
        disk(x,y,15+rand(10),i?'#3a235b':'#1e4562');
      }
      for(let x=0;x<384;x+=3){
        const h=2+rand(8)+Math.round(9*Math.abs(Math.sin(x/16)));
        box(x,off,4,h,i?'#221833':'#202344');
        box(x,off,5,Math.round(h*.6),ink);
        box(x,base-rand(6)-4,4,12,i?'#512e64':'#235274');
      }
      for(let k=0;k<30;k++){
        const x=rand(384),y=base-1-rand(6);
        crystal(x,y,4+rand(8),rand(6)-3,pal);
      }
      for(let k=0;k<170;k++)box(rand(384),off+rand(47),1,1,i?'#674782':'#386682');
      for(let k=0;k<18;k++){
        const x=rand(368),h=7+rand(15);
        for(let j=0;j<h;j++){
          const w=Math.round((h-j)/5);
          box(x-w,off+j,2*w+1,1,ink);
        }
      }
      for(const x of [0,100,210,292]){
        const w=x===0?105:x===100?113:x===210?85:87;
        for(let j=0;j<w;j++){
          const y=off+3+Math.sin(j*Math.PI/w)*9;
          box(x+j,y,1,1,ink);
          if(j%15===6){box(x+j-1,y+1,3,3,'#864338');box(x+j,y+2,1,2,light)}
        }
      }
      // Timbered entrance.
      disk(34,base-21,30,ink);disk(34,base-21,27,'#8c4a40');
      disk(34,base-21,23,ink);box(7,base-18,55,20,ink);
      for(const x of [5,56,109,206,287]){
        beam(x,off+7,8,45);beam(x-5,off+4,18,5);
        if(x>60){
          line(x-10,off+9,x,off+19,3,ink);line(x-9,off+9,x+1,off+19,1,'#a45d49');
          line(x+14,off+9,x+6,off+17,3,ink);line(x+15,off+9,x+7,off+17,1,'#a45d49');
        }
      }
      beam(0,off+6,68,6);
      for(const x of [9,32,58])box(x,off+8,3,2,'#5e3945');
      for(let a=0;a<4;a++){
        box(19+a*8,off+18,3,3,pal[2]);
        box(19+a*8,off+17,3,1,pal[3]);
      }
      for(let n=0;n<4;n++)disk(343,off+29,30-n*6,pal[0]);
      for(const [x,h,d] of [[307,18,6],[321,29,-12],[334,26,3],[347,47,-3],[360,35,8],[374,18,6],[352,23,9],[325,14,-4]])crystal(x,base-4,h,d,pal);
      for(let k=0;k<29;k++)box(300+rand(84),base-4-rand(5),4,3,pal[rand(3)]);
      // Ties, rails and gleaming caps.
      box(0,base-1,384,10,ink);
      for(let x=0;x<384;x+=14){
        box(x,base,9,7,'#78433e');box(x+1,base+1,3,5,'#c67949');
        box(x+1,base+5,2,1,ink);
      }
      box(0,base,384,2,'#65647c');box(0,base,384,1,'#f4cf9b');
      box(0,base+5,384,2,'#46445b');
      for(let x=0;x<384;x+=38)box(x,base+5,18,1,'#8c7990');
      c.restore();
    }
  }
  function lamp(x,y,t){
    const lit=Math.sin(t/380+x)>-.4;
    box(x,y,1,7,ink);box(x-3,y+5,7,9,ink);box(x-2,y+6,5,7,'#ef7741');
    box(x-1,y+7,3,5,lit?'#ffd961':'#ffaf58');box(x,y+7,1,3,light);
  }
  function cat(x,y,j,blink,load,muted){
    const fur=j?'#59516e':'#ff9d4a',cream='#ffefd0',hat=j?'#6da6c5':'#eaa33f';
    box(x-13,y-18,27,14,ink);box(x-10,y-21,21,20,ink);
    box(x-11,y-17,23,13,fur);box(x-8,y-18,17,16,fur);
    for(const d of [-1,1]){
      for(let k=0;k<6;k++){
        const a=d===1?12-k: -12;
        box(x+a-1,y-26+k,k+3,2,ink);box(x+a,y-25+k,k+1,1,fur);
      }
      box(x+5*d-1,y-12,3,blink?1:4,ink);
      if(!blink)box(x+5*d-1,y-12,1,1,cream);
      box(x+8*d-1,y-8,3,1,'#fc876a');
    }
    box(x-5,y-8,11,5,cream);box(x-2,y-9,5,5,cream);
    box(x-1,y-8,3,1,ink);box(x,y-7,1,1,ink);
    box(x-2,y-6,2,1,ink);box(x+1,y-6,2,1,ink);
    // Safety helmet and headlamp.
    box(x-9,y-23,19,6,ink);box(x-6,y-25,13,5,ink);
    box(x-8,y-22,17,6,hat);box(x-5,y-24,11,5,hat);
    box(x-10,y-18,21,4,ink);box(x-9,y-17,19,2,hat);
    box(x-5,y-23,3,5,light);box(x-3,y-22,7,6,ink);
    box(x-2,y-21,5,4,muted?'#c04d60':'#ffd85f');box(x-1,y-21,3,3,muted?'#ff837d':cream);
    for(const d of [-1,1]){
      disk(x+d*10,y+5,4,ink);disk(x+d*10,y+5,2,'#9685a7');
      box(x+d*10,y+5,1,1,cream);
    }
    box(x-15,y-5,31,10,ink);box(x-13,y-4,27,7,'#695b72');
    box(x-16,y-6,33,4,ink);box(x-15,y-5,31,2,'#c89979');
    for(let a=-1;a<=1;a++)box(x+a*10-2,y-2,5,4,ink);
    box(x-1,y-2,3,4,hat);
    for(const d of [-1,1])box(x+d*8-2,y-6,5,3,cream);
    if(load!==null)crystal(x+14,y-5,13,3,gems[load]);
  }
  function pos(state,j){
    const r=state.carts.find(k=>k.team===j);
    if(!r)return {x:39,y:j};
    const u=(state.now-r.at)/(r.eta-r.at);
    return {x:39+231*Math.sin(u*Math.PI),y:r.ore};
  }
  return (s,prev,t,progress,reduce)=>{
    if(key!==s.level)background(s.level);
    c=ctx;c.drawImage(bg,0,0);
    const now=reduce?520:t;
    for(const i of [0,1]){
      const y=62*i;
      for(const x of [83,162,256])lamp(x,y+4,now);
      for(let j=0;j<4;j++)twinkle(313+18*j,y+16+Math.round(7*Math.sin(now/290+j*4)),gems[i][4]);
      if(s.jobs[i]?.delivered){
        for(let k=0;k<3;k++)crystal(76+k*7,y+50,13+3*k,k*2-2,gems[i]);
        twinkle(85,y+26,light);
      }
    }
    const positions=[0,1].map(j=>{
      const old=pos(prev,j),next=pos(s,j),ratio=reduce?1:progress;
      return {x:old.x+(next.x-old.x)*ratio,y:44+62*(old.y+(next.y-old.y)*ratio)};
    });
    if(Math.abs(positions[0].y-positions[1].y)<30&&Math.abs(positions[0].x-positions[1].x)<40){
      const a=positions[0].x<positions[1].x?0:1;
      positions[a].x-=19;positions[1-a].x+=19;
    }
    for(let j=0;j<2;j++){
      const r=s.carts.find(k=>k.team===j),incoming=s.inbox.find(k=>k.team===j&&!k.repeat);
      const {x,y}=positions[j],load=r&&s.now-r.at>=(r.eta-r.at)/2?r.ore:incoming?.ore??null;
      cat(x,y+(progress<1&&!reduce?Math.round(Math.sin(progress*23)):0),j,
        (j===1&&s.level===0)||(now+420*j)%4200<110,load,r?.lost);
      if(r?.lost){
        for(let k=0;k<4;k++){
          const ax=x+16+Math.sin(now/550+k)*7,ay=y-17+k*4;
          box(ax,ay,19,2,'#a5a5c3');box(ax+3,ay-1,14,1,'#e2e4ff');
        }
        line(x-23,y-25,x-18,y-20,2,'#ff8c79');line(x-18,y-25,x-23,y-20,2,'#ff8c79');
      }
    }
    if(s.result==='win')for(let j=0;j<21;j++)twinkle((j*37)%384,(j*197+now/40)%119,light);
  };
}
root.MineScene={build};
})(globalThis);
