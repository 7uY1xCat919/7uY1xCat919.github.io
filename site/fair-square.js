// The square models a per-beat rendering budget. No frame timing is measured.
(function(root){
'use strict';
const budget=120, stage=16;
const modes=[
  {id:'detail',name:'精绘',rate:2,loss:0},
  {id:'batch',name:'合批',rate:1,loss:4},
  {id:'cache',name:'缓存',rate:0.6,loss:16}
];
const shells=[
  {name:'星火',cost:12,score:40},
  {name:'花环',cost:34,score:66},
  {name:'猫焰',cost:58,score:78}
];
const defaults=()=>({mode:'detail',nights:Array.from({length:3},()=>({beat:10,level:3}))});
const copy=c=>({mode:c.mode,nights:c.nights.map(n=>({...n}))});
const list=(v,n,test)=>Array.isArray(v)&&v.length===n&&Array.from(v).every(test);
const inRange=(x,min,max)=>Number.isInteger(x)&&x>=min&&x<=max;
const record=(x,a,b)=>!!x&&typeof x==='object'&&!Array.isArray(x)&&
  Object.keys(x).length===2&&Object.hasOwn(x,a)&&Object.hasOwn(x,b);
const sum=values=>values.reduce((a,b)=>a+b,0);

function compute(input,config){
  if(!record(config,'mode','nights')||
    !list(config.nights,3,n=>record(n,'beat','level')&&inRange(n.beat,1,10)&&inRange(n.level,1,3))||
    !list(input?.waves,3,w=>list(w,10,n=>inRange(n,0,90))&&sum(w)<=90))return null;
  const mode=modes.find(m=>m.id===config.mode);
  if(!mode)return null;
  const nights=config.nights.map(({beat,level},i)=>{
    const shell=shells[level-1];
    let crowd=0;
    const frames=input.waves[i].map((arrived,j)=>{
      crowd+=arrived; // Visitors stay in the square until closing.
      const guests=Math.ceil(crowd*mode.rate);
      const fire=j+1===beat?shell.cost:0;
      const cost=stage+guests+fire;
      return {arrived,crowd,guests,fire,cost};
    });
    const seen=frames[beat-1].crowd;
    const beauty=crowd? shell.score-mode.loss+Math.round(22*seen/crowd) : 0;
    return {frames,seen,total:crowd,beauty,over:frames.filter(t=>t.cost>budget).length,
      peak:Math.max(...frames.map(t=>t.cost))};
  });
  const open=nights.filter(n=>n.total);
  const beauty=open.length?Math.round(sum(open.map(n=>n.beauty))/open.length):0;
  return {over:sum(nights.map(n=>n.over)),peak:Math.max(...nights.map(n=>n.peak)),budget,beauty,nights};
}

// The busiest beat that still fits earns the greatest reach for a cat burst.
// For each candidate, compare the full thirty beats using the game rules.
function suggestion(input){
  const candidates=modes.map(({id:mode})=>{
    const config={...defaults(),mode};
    const {nights}=compute(input,config);
    nights.forEach(({frames,total},i)=>{
      const fits=frames.filter(t=>stage+t.guests+shells[2].cost<=budget).length;
      const reached=frames[Math.max(0,fits-1)].crowd;
      config.nights[i].beat=total?frames.findIndex(t=>t.crowd===reached)+1:10;
    });
    return {config,result:compute(input,config)};
  });
  return candidates.sort((a,b)=>a.result.over-b.result.over||b.result.beauty-a.result.beauty)[0].config;
}

// Each back-facing spectator gets a fixed seat in order of arrival.
const spectator=[
  '.##.....##.',
  '.#a#####a#.',
  '.#aawawaa#.',
  '#waaabaaaw#',
  '#aaababaaa#',
  '#baaabaaab#',
  '.#bbbbbbs#.',
  '.#cccwccc#.',
  '.#bbbaa#s#.',
  '.#######.#.'
];
const coats=[
  ['#ffb052','#dc6535','#f05960'],['#fff1c8','#d69777','#32b7ab'],
  ['#bdafdc','#8464aa','#f57676'],['#fff7f3','#dfa8b5','#ea5075'],
  ['#72679f','#474068','#ffbb51'],['#ffc470','#e07940','#57d9cc']
];
const ink='#231636',gold='#ffda77',white='#fff9da',peach='#ff8853',aqua='#88f2d4';
const sparks=[
  [gold,'#ff666a',aqua],['#ffa6e3',aqua,gold],[aqua,gold,'#ff8aac']
];
function theatre(canvas){
  const ctx=canvas.getContext('2d');
  const {width:W,height:H}=canvas;
  function rect(x,y,w,h,c){
    ctx.fillStyle=c;
    ctx.fillRect(Math.round(x),Math.round(y),w,h);
  }
  function glow(x,y,r,c){
    const g=ctx.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,c+'82');g.addColorStop(1,c+'00');
    rect(x-r,y-r,r*2,r*2,g);
  }
  function star(x,y,c){
    rect(x-1,y,3,1,c);rect(x,y-1,1,3,c);rect(x,y,1,1,white);
  }
  function lantern(x,y){
    glow(x,y,11,peach);
    rect(x-1,y-4,3,10,ink);rect(x-3,y-2,7,5,'#c63548');
    rect(x-2,y-3,5,7,'#ff7043');rect(x-1,y-2,3,5,gold);
    rect(x-1,y-2,1,3,white);rect(x,y+5,1,3,peach);
  }
  function stall(){
    rect(0,51,35,49,ink);rect(0,60,32,16,'#a2434a');rect(0,65,29,11,'#ff9754');
    for(let i=0;i<5;i++){
      rect(0,40+i*3,19+i*4,4,'#45214d');
      rect(0,41+i*3,18+i*4,2,i%2?'#984366':'#bd5361');
      rect(16+i*4,41+i*3,4,1,peach);
    }
    rect(0,55,37,6,ink);
    for(let i=0;i<6;i++)rect(i*6,55,6,4,i%2?'#f55753':'#ffde89');
    rect(0,76,33,2,gold);rect(0,78,34,3,'#a24744');
    for(let i=0;i<4;i++){
      rect(i*7,71,5,5,'#612545');rect(i*7+1,69,3,3,white);
      rect(i*7,72,5,2,i%2?peach:aqua);rect(i*8,81,7,19,'#63304b');
    }
    rect(29,60,3,39,ink);rect(29,61,1,37,'#d05e4c');
    lantern(10,63);lantern(34,63);
    for(let i=0;i<66;i++)rect(i,Math.sin(i/35)*12+6,1,1,'#e59f87');
    for(const x of [5,25,45,65]){
      const y=Math.round(Math.sin(x/35)*12)+6;
      rect(x,y,1,4,ink);lantern(x,y+6);
    }
  }

  function backdrop(night){
    const sky=ctx.createLinearGradient(0,0,0,60);
    sky.addColorStop(0,['#131640','#221443','#102449'][night]);
    sky.addColorStop(.64,['#584085','#823e79','#355e8b'][night]);
    sky.addColorStop(1,'#f18770');rect(0,0,W,60,sky);
    for(let i=0;i<98;i++){
      const x=i*167%331,y=(i*i+3)%48;
      if(i%11===0)star(x,y,gold);
      else rect(x,y,1,1,i%2?'#96b2ef':'#f3cec6');
    }
    for(let x=0;x<W;x+=2){
      const h=Math.round(7+3*Math.sin(x/9)+4*Math.cos(x/21));
      rect(x,57-h,2,h,'#553667');
    }
    for(let x=0;x<W;x+=8){
      const h=5+x%7;
      rect(x,59-h,8,h,'#382755');
      for(let j=0;j<3;j++)rect(x+j,59-h-j,8-2*j,1,'#382755');
      rect(x+1,60-h,2,2,x%3?gold:peach);
    }
    rect(0,58,W,H-58,'#39294f');
    for(let i=0;i<5;i++){
      for(let j=0;j<24;j++)rect(j*15-(i%2)*8,59+i*9,14,8,(i+j)%3?'#644369':'#583963');
    }
    rect(0,58,W,1,'#efa478');
    for(let x=42;x<310;x+=18){rect(x,54,2,7,ink);rect(x-1,53,4,2,gold)}
    stall();ctx.save();ctx.translate(W,0);ctx.scale(-1,1);stall();ctx.restore();
  }
  function audience(n,mode,bounce){
    for(let i=0;i<n;i++){
      const row=Math.floor(i/23),seat=i%23;
      const x=163+Math.ceil(seat/2)*(seat%2?-11:11)+(row%2?2:-2);
      const y=60+9*row-(mode!=='cache'&&i%3===bounce?1:0);
      const [a,b,c]=coats[mode==='cache'?i%2:mode==='batch'?(i+row)%4:(i*7+row+Math.floor(i/5))%6];
      const colors={'#':ink,a,b,c,w:white,s:'#814052'};
      spectator.forEach((line,dy)=>{
        for(let dx=0;dx<line.length;dx++){
          const pixel=line[dx];
          if(pixel!=='.')rect(x+dx,y+dy,1,1,colors[pixel]);
        }
      });
    }
  }
  function burst(x,y,r,color,t,ring=false){
    const size=Math.sin(t*Math.PI/2)*r;
    glow(x,y,r+4,color);
    const rays=ring?28:16;
    for(let i=0;i<rays;i++){
      const a=Math.PI*2*i/rays,dx=Math.cos(a),dy=Math.sin(a);
      const reach=size*(i%2?.84:1);
      for(let j=0;j<5;j++){
        const dist=reach-j*(ring?1:1.6);
        if(dist<(ring?16:2))break;
        const u=x+dx*dist,v=y+dy*dist+t*t*4;
        if(!j&&i%4===0)star(u,v,color);
        else rect(u,v,1,1,j===0?white:j>2?color+'98':color);
      }
    }
  }
  function face(x,y){
    glow(x,y,20,peach);
    for(const side of [-1,1]){
      const pix=(u,v,c=gold)=>rect(x+side*u,y+v,1,1,c);
      for(let i=0;i<=6;i++){
        pix(i,-7);pix(5+i,-7-i);pix(11,-13+i);
        pix(13,-4+i);pix(i,9);
      }
      for(let i=0;i<4;i++){
        pix(12,-7+i);pix(12,3+i);pix(11-i,6+i);pix(11-i,7+i);
        pix(9+i,2,'#ff8199');pix(14+i,-1,white);pix(14+i,3+Math.round(i/2),white);
      }
      pix(7,0,white);pix(6,-1,white);pix(5,-1,white);pix(4,0,white);
      pix(3,3);pix(2,4);pix(1,4);pix(0,3,white);pix(0,2,'#ff94a6');
    }
  }
  return (night,frame,mode,t=1)=>{
    backdrop(night);
    if(frame.fire){
      const [center,left,right]=sparks[night];
      const level=shells.findIndex(s=>s.cost===frame.fire)+1;
      burst(168,23,level===1?14:25,center,t,level===3);
      if(level>=2){
        burst(101,21,18,left,t);burst(235,21,18,right,t);
      }
      if(level===3){
        burst(66,36,9,right,t);burst(270,36,9,left,t);
        if(t>.45)face(168,25);
      }
    }
    audience(frame.crowd,mode,t===1?-1:Math.floor(t*6)%3);
  };
}

const labels=['首夜','次夜','末夜'];
const cap=s=>s[0].toUpperCase()+s.slice(1);
function mount(host,input,draft,save,done){
  const config=compute(input,draft)?copy(draft):defaults();
  const wrap=document.createElement('div');
  wrap.className='fs';
  wrap.innerHTML=`
    <div class="fs-score">
      <span>三夜目标　超支 0 拍 · 观赏 ≥80</span>
      <b id="fsScore"></b>
    </div>
    <div class="fs-scene">
      <canvas id="fsStage" width="336" height="100" role="img"></canvas>
      <div class="fs-caption"><b id="fsCrowd"></b><span id="fsCost"></span></div>
    </div>
    <div class="fs-switch" id="fsNights" role="group" aria-label="选择要编排的夜晚"></div>
    <div class="fs-choices">
      <div>
        <div class="fs-label">三夜画法 <span>每人开销 · 观赏扣分</span></div>
        <div class="fs-switch" id="fsModes" role="group" aria-label="三夜通用画法"></div>
      </div>
      <div>
        <div class="fs-label">本夜烟花 <span>燃放开销 · 观赏底分</span></div>
        <div class="fs-switch" id="fsLevels" role="group" aria-label="本夜烟花"></div>
      </div>
    </div>
    <div>
      <div class="fs-label">点选燃放拍 <span>各拍模拟开销 · 虚线为预算 ${budget}</span></div>
      <div id="fsBeats" role="group" aria-label="更换燃放拍，左右键切换"></div>
    </div>
    <div class="fs-tip" role="status" aria-atomic="true">
      <b id="fsSummary"></b> <span id="fsNote"></span>
    </div>
    <div class="fs-actions">
      <button type="button" id="fsHint">提示</button>
      <button type="button" id="fsRun">试放本夜</button>
      <button type="button" id="fsDone">确认开幕</button>
    </div>
    <details class="fs-help">
      <summary>如何算开销和观赏分？</summary>
      每晚放一次烟花。游客按城门放行的节奏入场，每只猫代表 1 人，留到当晚结束。布景每拍花 ${stage}，加上同屏游客开销（向上取整）和当拍烟花。大于 ${budget} 算超支。这是模拟值，不代表设备帧率。
      <br>精绘保留每只猫的细节，合批让游客共用造型，缓存复用静态画面。本夜观赏分等于烟花底分减去画法扣分，再按看到烟花的人数占比加 0～22 分。三夜取平均，无人入场的夜晚不计分。
    </details>`;
  host.replaceChildren(wrap);
  const el=id=>wrap.querySelector('#fs'+id);
  const write=(id,s)=>{el(id).textContent=s};
  const warn=(node,bad)=>node.classList.toggle('fs-warn',bad);
  const motion=root.matchMedia('(prefers-reduced-motion: reduce)');
  const draw=theatre(el('Stage'));
  const guide=suggestion(input);
  let night=Math.max(0,input.waves.findIndex(w=>sum(w)>0));
  let result,hint=0,timer,closed=false,playing=false;
  const listen=new AbortController();
  function on(target,event,fn){target.addEventListener(event,fn,{signal:listen.signal})}
  function choice(group,key,title,subtitle,click){
    const b=document.createElement('button');
    b.type='button';b.id='fs'+key;
    b.textContent=title;
    const sub=document.createElement('small');
    sub.textContent=subtitle;b.append(sub);
    el(group).append(b);
    on(b,'click',()=>{
      if(closed)return;
      stop();
      if(click())save(copy(config));
      update();
    });
    return b;
  }
  const tabs=labels.map((name,i)=>choice('Nights','Night'+i,name,'',()=>{night=i}));
  const renderers=modes.map(m=>choice('Modes','Mode'+cap(m.id),m.name,
    m.rate+'/人 · '+(m.loss?'−'+m.loss:'0')+'分',()=>{
      if(config.mode===m.id)return false;
      config.mode=m.id;return true;
    }));
  const levels=shells.map((s,i)=>choice('Levels','Level'+(i+1),s.name,
    s.cost+' · '+s.score+'分',()=>{
      if(config.nights[night].level===i+1)return false;
      config.nights[night].level=i+1;return true;
    }));
  const beats=Array.from({length:10},(_,i)=>{
    const b=choice('Beats','Beat'+(i+1),(i+1)+'拍','',()=>{
      if(config.nights[night].beat===i+1)return false;
      config.nights[night].beat=i+1;return true;
    });
    b.insertAdjacentHTML('afterbegin','<i aria-hidden="true"></i>');
    return b;
  });
  for(const group of [tabs,renderers,levels,beats]){
    group.forEach((b,i)=>on(b,'keydown',e=>{
      if(closed||e.altKey||e.ctrlKey||e.metaKey)return;
      const step=e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0;
      if(!step)return;
      e.preventDefault();e.stopPropagation();
      const next=group[(i+step+group.length)%group.length];
      next.focus();next.click();
    }));
  }
  function stop(){
    clearTimeout(timer);playing=false;
    write('Run','试放本夜');
  }
  function show(j,t=1){
    const f=result.nights[night].frames[j];
    const shell=shells[config.nights[night].level-1];
    const label=labels[night]+'第 '+(j+1)+' 拍';
    draw(night,f,config.mode,t);
    el('Stage').setAttribute('aria-label',label+'。'+f.crowd+' 只猫在广场'+(f.fire?'看'+shell.name+'烟花。':'等待。'));
    write('Crowd',label+' · 入场 '+f.arrived+' · 同屏 '+f.crowd+' 人');
    write('Cost',`布景 ${stage} + 游客 ${f.guests} + 烟花 ${f.fire} = ${f.cost} / ${budget}`);
    warn(el('Cost'),f.cost>budget);
    beats.forEach((b,i)=>b.classList.toggle('fs-live',playing&&i===j));
  }
  function select(group,i){
    group.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
  }
  function update(){
    result=compute(input,config);
    const r=result.nights[night],c=config.nights[night];
    write('Score',`超支 ${result.over} 拍 · 观赏 ${result.beauty} 分`);
    const hit=result.over===0&&result.beauty>=80;
    warn(el('Score'),!hit);
    tabs.forEach((b,i)=>{
      const n=result.nights[i];
      b.lastElementChild.textContent=n.total+' 人 · '+(n.over?'超 '+n.over+' 拍':'未超支');
      warn(b.lastElementChild,n.over>0);
    });
    select(tabs,night);
    select(renderers,modes.findIndex(m=>m.id===config.mode));
    select(levels,c.level-1);
    select(beats,c.beat-1);
    const scale=Math.max(budget*1.25,r.peak);
    el('Beats').style.setProperty('--fs-limit',(100*budget/scale)+'%');
    beats.forEach((b,i)=>{
      const f=r.frames[i];
      b.style.setProperty('--fs-usage',(100*f.cost/scale)+'%');
      warn(b,f.cost>budget);
      b.lastElementChild.textContent=(f.cost>budget?'!':'')+f.cost;
      const title=`第 ${i+1} 拍，入场 ${f.arrived}，同屏 ${f.crowd} 人，开销 ${f.cost}${f.cost>budget?'，超支':''}`;
      b.title=title;b.setAttribute('aria-description',title);
    });
    show(c.beat-1);
    write('Summary',r.total?`${labels[night]} ${r.seen}/${r.total} 人看到 · ${r.beauty} 分`:`${labels[night]}无人入场`);
    const advice=!r.total?'空场夜不计分，选有游客的夜晚排烟花。':
      hit?'三夜达标！可以试放，或确认开幕。':
      result.over?'越晚放，观众越多。换画法或提前放，试着消除所有「!」。':
      '没有超支。试试更绚丽的烟花，或晚几拍再放，让更多游客看到。';
    const hints=[
      advice,
      '游客进场后留到散场。先看三夜画法，合批和缓存能为烟花留出预算。',
      '按夜选猫焰。用 120 减去布景 16 和烟花 58，游客最多可花 46。尽量晚放。',
      '试试三夜选'+modes.find(m=>m.id===guide.mode).name+'和猫焰，'+
        guide.nights.map((n,i)=>labels[i]+'第 '+n.beat+' 拍').join('，')+'。'
    ];
    write('Note',hints[hint]);
    write('Hint',['提示','提示 1/3','提示 2/3','收起提示'][hint]);
  }
  on(el('Hint'),'click',()=>{
    stop();hint=(hint+1)%4;update();
  });
  on(el('Run'),'click',()=>{
    if(playing){stop();update();return}
    if(motion.matches){
      update();
      const n=result.nights[night];
      write('Note',`静态试放停在燃放拍。本夜峰值 ${n.peak} / ${budget}，超支 ${n.over} 拍。`);
      return;
    }
    playing=true;
    write('Run','停止试放');
    write('Note','跟着亮框看游客入场。试放结束后回到燃放拍。');
    // The controls can be below the entire panorama on short phones.
    wrap.querySelector('.fs-scene').scrollIntoView({block:'nearest'});
    function play(j,tick){
      if(closed||!playing)return;
      if(j===10||motion.matches){stop();update();return}
      const fire=result.nights[night].frames[j].fire;
      show(j,fire?tick/8:1);
      timer=fire&&tick<8?setTimeout(()=>play(j,tick+1),65):
        setTimeout(()=>play(j+1,1),fire?700:290);
    }
    play(0,1);
  });
  function close(){
    closed=true;clearTimeout(timer);listen.abort();
  }
  on(el('Done'),'click',()=>{
    if(closed)return;
    close();done(copy(config));
  });
  update();
  return close;
}
const api={compute,mount};
if(typeof module==='object'&&module.exports)module.exports=api;
else root.FairSquare=api;
})(globalThis);
