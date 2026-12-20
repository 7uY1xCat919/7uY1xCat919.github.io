// The room is redrawn on resize and ticket changes. The desk stays anchored to the cat.
(() => {
  const canvas = document.querySelector('#room'), ctx = canvas.getContext('2d');
  const sheet = new Image();
  let item = 7, closed = false;
  function draw() {
    const {width:w, height:h} = canvas.getBoundingClientRect();
    if (!w || !h || !sheet.naturalWidth) return;
    const small = matchMedia('(max-width: 860px)').matches;
    const unit = small ? Math.min(w/228,h/119) : Math.min(w/448,h/230,3.8);
    const W = canvas.width = Math.ceil(w/unit), H = canvas.height = Math.ceil(h/unit);
    ctx.imageSmoothingEnabled = false;
    const left = Math.round(small ? W/2 - 113 : Math.max(W*.245-112,W*.5-260));
    const top = Math.round(small ? H - 206 : H*.53 - 134);
    ctx.translate(left,top);
    const k='#271e3b', ink='#18172f', navy='#353057', plum='#664060', lilac='#9883b3',
      wood='#a55345', edge='#5c3241', light='#ffc478', cream='#fff4b6', glow='#ffe270',
      red='#ed6846', teal='#5ee4d4', blue='#407d98';
    const r=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h)};
    const line=(x,y,x2,y2,t,c)=>{
      const n=Math.max(Math.abs(x2-x),Math.abs(y2-y),1);
      for(let a=0;a<=n;a++)r(Math.round(x+(x2-x)*a/n),Math.round(y+(y2-y)*a/n),t,t,c);
    };
    const ellipse=(x,y,w,h,c)=>{
      for(let j=-h;j<=h;j++){
        const dx=Math.round(w*Math.sqrt(1-(j/(h+.2))**2));
        r(x-dx,y+j,dx*2+1,1,c);
      }
    };
    const box=(x,y,w,h,c,b=k)=>{
      r(x+2,y,w-4,h,b); r(x,y+2,w,h-4,b);
      r(x+2,y+2,w-4,h-4,c);
    };
    const icon=(i,x,y,size)=>ctx.drawImage(sheet,i%4*48,Math.floor(i/4)*48,48,48,x,y,size,size);
    let seed=314;
    const dice=n=>Math.floor((seed=seed*16807%2147483647)*n/2147483647);
    const strip=(y,h,c)=>r(-left,y,W,h,c);
    strip(-top,H,'#443255');
    for(let x=-left;x<W-left;x+=14){r(x,-top,2,H,'#4d3759');r(x+2,-top,1,H,'#38294b')}
    strip(140,38,navy);strip(139,3,k);strip(142,2,plum);
    // Window, stars and apartment lights
    const start=-left-12, end=166, win=end-start;
    r(start,-top,win,138+top,k);
    for(const [y,c] of [[Math.min(-top,0),'#191b47'],[32,'#292962'],[52,'#34397b'],[70,'#444890'],[82,'#5c529e'],[94,'#a767a5'],[106,'#f38d98']])
      r(start,y,win-6,130-y,c);
    for(let i=0;i<135;i++){
      const x=dice(200)-40, y=dice(85)+6;
      r(x,y,1,1,i%4===0?cream:lilac);
      if(i%17===0){r(x-1,y,3,1,cream);r(x,y-2,1,5,cream)}
    }
    ellipse(66,63,14,14,'#555099');ellipse(66,63,12,12,cream);
    ellipse(71,59,11,11,'#3d4085');
    for(const [x,y] of [[12,74],[85,82],[117,56],[62,88],[32,52]]){
      r(x,y,26,2,'#7363ad');r(x+10,y-2,9,2,'#7363ad');r(x-8,y+4,12,1,'#9781bc')
    }
    for(let l=0;l<2;l++){
      for(let x=start;x<157;){
        const w=8+dice(12),y=80+l*14+dice(26),c=l?'#27274f':'#48427c';
        r(x,y,w,130-y,c);r(x+2,y-3,w-6,3,c);
        if(dice(3)===1){r(x+3,y-12,1,12,c);r(x+3,y-12,1,1,'#ffaba3')}
        for(let j=x+2;j<x+w-2;j+=4)for(let i=y+3;i<128;i+=5)
          r(j,i,2,2,[l?blue:lilac,c,'#ffa885',c,c,'#ffe892'][dice(6)]);
        x+=w+1;
      }
    }
    for(const x of [29,101,157]){r(x,-top,6,131+top,k);r(x,-top,1,131+top,'#615175')}
    r(start,38,win,5,k);r(start,38,win,1,plum);
    box(start,130,win+5,9,wood);r(start,132,win+2,2,'#e18a62');
    for(let i=0;i<4;i++){
      const x=141+i*6;
      line(x,0,x+9,92,8,['#3a274d',plum,'#51345a',navy][i]);
      line(x+9,92,x-3,126,9,['#3a274d',plum,'#51345a',navy][i]);
    }
    r(149,89,27,4,edge);r(151,89,23,2,light);
    function pot(x,y) {
      for(const [dx,dy] of [[-14,-6],[11,-13],[-8,-18],[5,-19],[-15,-13],[14,-5],[0,-10]]){
        line(x,y,x+dx,y+dy,3,k);line(x,y,x+dx,y+dy,2,'#3a8d74');
        ellipse(x+dx,y+dy,4,3,k);ellipse(x+dx,y+dy,3,2,'#53b781');
        r(x+dx-2,y+dy-2,3,1,'#abe175')
      }
      box(x-10,y,22,15,red);r(x-7,y+5,4,7,light);r(x+5,y+3,4,10,wood);
      box(x-12,y-1,26,7,'#ff9d56');
    }
    pot(13,115);
    // Bookshelf and notes
    box(176,68,77,9,wood);r(178,70,73,2,light);
    for(const [x,h,c] of [[182,22,blue],[190,29,red],[198,24,light],[206,26,'#8073ad']]){
      box(x,68-h,9,h,c);r(x+2,72-h,5,2,cream);r(x+2,62,5,1,k)
    }
    pot(235,53);
    for(const [x,y,c] of [[187,87,light],[209,97,'#e18b84']]){
      box(x,y,19,22,c);r(x+7,y-1,5,4,red);r(x+5,y+7,10,2,wood);r(x+5,y+11,7,2,wood);
    }
    for(let x=-10;x<177;x++){
      const t=((x+90)%90)/90,y=Math.round(19+18*(4*t*(1-t)));
      r(x,y,1,2,ink);
      if(x%18===8){r(x,y,2,5,k);ellipse(x,y+6,4,4,wood);ellipse(x,y+6,3,3,glow);r(x-1,y+4,2,3,cream)}
    }
    // Chair and oak desktop
    box(101,116,66,76,'#433860');box(105,120,58,70,'#865271',navy);
    strip(174,H,k);strip(177,44,'#bb634c');strip(181,24,'#d67a53');
    strip(206,2,wood);strip(215,3,'#ffae62');strip(222,6,edge);strip(228,2,ink);
    for(let i=0;i<56;i++)r(dice(265)-20,180+dice(34),dice(21)+3,1,[wood,'#ec9460'][i%2]);
    for(let x=-74;x<W-left;x+=92){
      box(x,231,91,70,edge,ink);box(x+2,234,87,24,'#794050');r(x+6,236,79,2,'#a5554b');
      box(x+36,242,20,7,light);box(x+2,259,87,28,'#724052');box(x+36,268,20,7,light);
    }
    // Amber reading lamp
    for(let i=0;i<4;i++)ellipse(196,184,48-i*9,13-i*2,['#df8856','#ef975a','#ffac61',light][i]);
    ellipse(209,181,15,5,k);ellipse(209,180,13,3,red);ellipse(209,179,11,2,light);
    line(207,177,219,145,5,k);line(208,177,220,145,2,red);
    line(219,145,199,122,5,k);line(220,145,200,122,2,light);
    ellipse(221,147,5,5,k);ellipse(221,147,3,3,red);r(220,146,2,2,light);
    line(199,123,187,132,6,k);ellipse(189,140,7,7,glow);ellipse(189,141,5,5,cream);
    for(let i=0;i<16;i++){
      const w=6+Math.floor(i*.67);
      r(189-w,125+i,2*w+1,1,k);
      if(i>1&&i<14){r(191-w,125+i,2*w-3,1,red);r(192-w,125+i,4,1,light)}
    }
    r(175,139,29,2,light);
    ellipse(125,190,51,6,wood);icon(0,82,97,98);
    // Keyboard under paws, mouse
    box(73,187,67,14,blue);r(75,189,63,8,'#b3c7cf');
    for(let i=0;i<12;i++){r(76+i*5,190,4,2,cream);r(77+i*5,194,4,2,cream)}
    r(95,194,23,2,cream);
    line(155,193,169,183,1,k);ellipse(154,194,8,5,k);ellipse(154,193,6,4,lilac);r(152,190,4,2,cream);
    // Chunky CRT and activity LEDs
    ellipse(51,193,41,5,wood);box(30,168,42,25,plum);box(24,188,55,7,lilac);
    box(8,111,87,70,'#807097');box(16,108,82,71,'#cead9d');r(19,110,76,3,'#ffe0ad');
    r(18,115,3,59,'#eec59e');r(93,114,3,60,'#a57c81');
    box(23,115,68,51,ink,navy);box(26,118,62,45,'#175269',k);
    for(let i=0;i<10;i++)r(29,121+i*4,56,1,'#205e72');
    r(31,122,9,1,teal);r(73,156,8,1,teal);
    if(closed){line(45,139,53,147,4,teal);line(53,147,68,130,4,teal)}
    else icon(item,37,120,40);
    for(let i=0;i<7;i++)r(27+i*4,169,2,5,plum);
    box(73,168,14,7,teal);
    // Steaming tea and notebooks
    ellipse(192,199,19,4,wood);box(199,179,11,14,light);r(201,183,6,6,wood);
    box(179,173,24,26,cream);r(197,176,4,19,'#f6b36c');r(181,175,20,4,edge);
    r(184,175,12,2,wood);r(188,186,6,5,red);r(187,184,3,4,red);r(192,184,3,4,red);
    for(let i=0;i<2;i++)for(let y=0;y<16;y++)r(186+i*8+Math.round(Math.sin(y*.45+i)),154+y,2,1,'#fff2bcaa');
    for(const [x,y,c] of [[-18,201,red],[-12,195,blue]]){
      box(x,y,46,11,c);r(x+9,y+3,35,5,cream);r(x+4,y+2,2,6,light)
    }
  }
  window.setMonitor = (frame, done) => { if(item!==frame || closed!==done){item=frame; closed=done; draw();} };
  new ResizeObserver(draw).observe(canvas);
  sheet.onload=draw;
  sheet.src='./pixels/shift.png';
})();
