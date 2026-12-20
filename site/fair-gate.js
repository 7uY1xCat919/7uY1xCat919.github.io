// Three independent evenings. The square gets the actual departures from this FIFO.
(function(root){
'use strict';
const names=['首夜','次夜','末夜'];
const helpers=6,slots=18;
const initial={limit:[6,6,6],boost:[0,0,0],spread:[false,false,false]};
const copy=c=>({limit:c.limit.slice(),boost:c.boost.slice(),spread:c.spread.slice()});
const sum=a=>a.reduce((s,n)=>s+n,0);
const triple=(a,ok)=>Array.isArray(a)&&a.length===3&&Array.from(a).every(ok);
const integer=(a,b)=>n=>Number.isInteger(n)&&n>=a&&n<=b;
const capacity=level=>6+level*2;
const rush=[4,2,2,1,1,0,0,0,0,0];

function compute(input,config){
  if(!input||!triple(input.arrivals,n=>integer(0,90)(n)&&n%10===0)||
    input.total!==sum(input.arrivals)||!config||typeof config!=='object'||Array.isArray(config)||
    Object.keys(config).sort().join(',')!=='boost,limit,spread'||
    !triple(config.limit,integer(4,10))||!triple(config.boost,integer(0,2))||
    !triple(config.spread,b=>typeof b==='boolean'))return null;
  const spent=sum(config.boost)+config.spread.filter(Boolean).length;
  if(spent>helpers)return null;
  let delay=0;
  const nights=input.arrivals.map((n,d)=>{
    const rate=Math.min(config.limit[d],capacity(config.boost[d]));
    const line=[];
    let entered=0;
    const ticks=rush.map((share,t)=>{
      const arriving=n/10*(config.spread[d]?1:share);
      for(let i=0;i<arriving;i++)line.push(t);
      const admitted=line.splice(0,rate);
      for(const start of admitted)delay+=t-start;
      // Admit first, then reserve up to 18 places for the next beat, except at closing.
      const left=line.splice(t===9?0:slots).length;
      entered+=admitted.length;
      return {arriving,in:admitted.length,waiting:line.length,left};
    });
    return {rate,ticks,entered,missed:n-entered};
  });
  const waves=nights.map(n=>n.ticks.map(t=>t.in));
  const entered=sum(waves.flat());
  return {waves,entered,missed:input.total-entered,peak:Math.max(...waves.flat()),
    wait:entered?Math.round(delay*10/entered)/10:0,nights,spent};
}

// A guide that works for every market schedule, including a quiet middle night.
function guide(arrivals){
  const limit=arrivals.map(n=>Math.max(6,n/10));
  const boost=limit.map(n=>Math.ceil((n-6)/2));
  const spare=helpers-sum(boost);
  const order=arrivals.map((n,d)=>d).sort((a,b)=>arrivals[b]-arrivals[a]);
  const spread=arrivals.map((n,d)=>n>0&&order.indexOf(d)<spare);
  return {limit,boost,spread};
}

// Draw the two sides of the gate on a fixed grid. Each cat is one visitor.
function prepare(canvas){
  const W=canvas.width,H=canvas.height,back=document.createElement('canvas');
  back.width=W;back.height=H;
  let ctx=back.getContext('2d');
  const ink='#211731',gold='#ffcb55',light='#fff2bf',red='#d33a59',mint='#88f2d4';
  const rect=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h)};
  function disc(x,y,r,c){
    for(let i=-r;i<=r;i++){
      const k=Math.round(Math.sqrt(r*r-i*i));
      rect(x-k,y+i,2*k+1,1,c);
    }
  }
  function lantern(x,y){
    disc(x,y,6,'#ffbe4719');
    rect(x-2,y-4,5,9,ink);rect(x-3,y-2,7,5,ink);
    rect(x-1,y-3,3,7,red);rect(x-2,y-2,5,5,'#ff7246');rect(x-1,y-2,3,4,gold);
    rect(x-1,y-1,2,2,light);rect(x,y+4,1,2,gold);
  }
  // Twilight above the harbour. Far lanterns sit on two sagging cables.
  for(const [y,c] of [[0,'#282055'],[8,'#3e3076'],[16,'#62519b'],[22,'#a564a1'],[27,'#e48288']])rect(0,y,W,H-y,c);
  for(let i=0;i<34;i++)rect((i*59)%W,(i*i*7+3)%20,1,1,i%3?light:'#bf98c7');
  disc(33,15,14,'#fff0c017');disc(33,15,11,'#fff0c02a');disc(33,15,9,light);
  rect(23,17,12,1,'#ffda8a');rect(18,19,15,1,'#ffd186');
  for(let x=0;x<W;x++){
    const h=Math.round(7+Math.sin(x*.14)*3+Math.cos(x*.22)*2);
    rect(x,33-h,1,h,'#56407f');
    const u=x%96;
    rect(x,Math.round(2+Math.sin(u*Math.PI/96)*11),1,1,ink);
  }
  for(const x of [7,22,42,61,76,119,135,154,172,188])lantern(x,Math.round(6+Math.sin((x%96)*Math.PI/96)*11));
  for(let x=-4;x<W;x+=13){
    const y=23+(x*11%7);
    rect(x,y,13,15,'#332851');
    for(let j=0;j<5;j++)rect(x-1+j,y-j,15-2*j,1,j===0?ink:'#322b5d');
    for(let j=0;j<3;j++)rect(x+2+4*j,y+2,2,3,(x+j)%3?gold:'#cb6a53');
  }
  rect(0,33,W,H-33,ink);
  rect(0,34,W,2,'#bf7b87');rect(0,36,W,2,'#6b4771');
  for(let x=1;x<W;x+=9)rect(x,31,3,8,ink);
  for(let y=39;y<H;y+=7){
    for(let x=y%2?-8:0;x<W;x+=17){
      rect(x,y,16,6,x<90?'#504264':'#365069');rect(x,y,16,1,x<90?'#766288':'#517689');
    }
  }
  // Stone abutments, arched passage and a tiled roof with upturned eaves.
  rect(73,29,46,49,ink);
  for(let y=30;y<76;y+=6)for(let x=74;x<117;x+=11){
    rect(x,y,10,5,'#71486b');rect(x,y,10,1,'#ba7983');
  }
  for(const [r,c] of [[17,ink],[15,'#dc7b58'],[14,gold],[13,ink],[12,'#62335c'],[10,'#f9a353']]){
    disc(96,55,r,c);rect(96-r,55,2*r+1,23,c);
  }
  for(let i=0;i<5;i++)rect(87-i,68+i*3,19+i*2,3,i%2?'#a55b69':'#d98261');
  for(const x of [76,116]){
    rect(x-2,27,5,43,ink);rect(x-1,29,3,40,red);rect(x-1,30,1,37,'#f37256');
    rect(x-3,67,7,8,ink);rect(x-2,68,5,2,gold);
    rect(x-2,30,5,2,gold);
  }
  for(let x=-33;x<=33;x++){
    const a=Math.abs(x),y=4+Math.round(17*Math.sin(a/20)-Math.max(a-26,0)*.85);
    rect(96+x,y,1,24-y,ink);
    rect(96+x,y+1,1,21-y,x%4===0?'#8de1c9':x<0?'#417c91':'#36567d');
    rect(96+x,y,1,1,gold);
    rect(96+x,24-Math.max(0,a-26),1,4,ink);
    rect(96+x,24-Math.max(0,a-26),1,1,'#ffaf51');
  }
  rect(69,25,55,4,ink);rect(71,26,51,2,red);
  rect(72,27,49,1,'#fa8360');rect(95,0,3,5,gold);
  for(const x of [67,125]){rect(x,24,1,8,ink);lantern(x,32)}
  disc(96,27,10,ink);disc(96,27,9,gold);disc(96,27,8,'#9f324b');
  for(const [x,y] of [[91,26],[94,23],[98,23],[101,26]])rect(x-1,y-1,2,3,light);
  rect(93,29,7,3,light);rect(94,27,5,3,light);
  for(const x of [90,97])for(let j=0;j<3;j++){
    rect(x+j,62+j,2,1,light);
    rect(x+j,66-j,2,1,light);
  }
  const coats=['#ffd477','#fff3de','#f6a882','#aaa9e0','#ade3dc','#ffe5b8'];
  const pattern=['.#.....#.','.#o###o#.','.#okkko#.','#kkkkkkk#','#kk#kk#k#','#kkkwkwk#','.#kwwww#.','..#sss#..','.#skkks#.','.#kkkkk#.','..##.##..'];
  function cat(x,y,i,step,inGate){
    const key={'#':ink,k:coats[i%coats.length],o:'#ed7277',w:'#fffadd',s:inGate?mint:gold};
    rect(x-5,y,10,2,'#19162d88');
    const walk=step>0&&step<1;
    const dx=-Math.round(4*(1-step)),dy=walk&&Math.sin(step*6+i)>0?-1:0;
    rect(x-5+dx,y-4+dy,2,3,ink);rect(x-5+dx,y-5+dy,1,2,key.k);
    pattern.forEach((row,j)=>{
      for(let a=0;a<row.length;a++)if(key[row[a]])rect(x-4+a+dx,y-10+j+dy,1,1,key[row[a]]);
    });
  }
  ctx=canvas.getContext('2d');
  return (frame,offset,phase)=>{
    ctx.drawImage(back,0,0);
    for(let i=0;i<18;i++){
      const x=66-(i%6)*11,y=51+14*Math.floor(i/6);
      rect(x-4,y+1,9,1,'#c68f92');
      if(i<frame.waiting)cat(x,y,offset+i+frame.in,phase,false);
    }
    for(let i=0;i<frame.in;i++)cat(128+i%5*14,56+20*Math.floor(i/5),offset+i,phase,true);
    for(let i=0;i<frame.in;i++)rect(88+(i%5)*4,54+4*Math.floor(i/5),2,2,light);
  };
}

function mount(host,input,draft,save,done){
  const target=guide(input.arrivals);
  let config=copy(compute(input,draft)?draft:initial),result=compute(input,config);
  let day=0,beat=0,hint=0,raf=0,reveal=0,closed=false;
  const motion=root.matchMedia('(prefers-reduced-motion: reduce)');
  const wrap=document.createElement('div');
  wrap.className='fg';
  wrap.innerHTML=`
    <div class="fg-score" aria-live="polite" aria-atomic="true">
      <div>入场 <strong id="fgTotal"></strong> 人次</div>
      <span id="fgMissed"></span><b id="fgBudget"></b>
    </div>
    <div class="fg-nights" role="group" aria-label="选择要安排的夜晚"></div>
    <div class="fg-game">
      <div class="fg-view">
        <div class="fg-caption"><b id="fgBeat"></b><span>左边排队 · 右边入场</span></div>
        <canvas id="fgStage" width="192" height="84" role="img"></canvas>
        <div class="fg-caption" id="fgRead"></div>
        <div class="fg-track" role="group" aria-label="逐拍入场人数，点选或用方向键查看"></div>
        <div class="fg-caption"><span>点数字看每拍入场</span><button type="button" id="fgRun"></button></div>
      </div>
      <div class="fg-panel">
        <div class="fg-caption"><b id="fgRate"></b><span>每夜 10 拍</span></div>
        <div class="fg-controls">
          <div><b>限流</b><small>每拍放行上限</small></div>
          <div class="fg-step">
            <button type="button" id="fgLimitMinus" aria-label="调低限流">−</button>
            <b id="fgLimit"></b>
            <button type="button" id="fgLimitPlus" aria-label="调高限流">＋</button>
          </div>
          <div><b>扩容</b><small id="fgHands"></small></div>
          <div class="fg-step">
            <button type="button" id="fgBoostMinus" aria-label="撤回扩容帮手">−</button>
            <b id="fgCapacity"></b>
            <button type="button" id="fgBoostPlus" aria-label="派帮手扩容">＋</button>
          </div>
          <div><b>错峰</b><small>1 名帮手均分客流</small></div>
          <button type="button" id="fgSpread"></button>
        </div>
        <div class="fg-rules">每拍按限流和容量中较小的数放行。余下的人依次排队，超出 18 个等候位或等到闭门就离开。</div>
      </div>
    </div>
    <div class="fg-note" role="status" aria-atomic="true">
      <b id="fgStats"></b><span id="fgTip"></span>
    </div>
    <div class="fg-actions">
      <button type="button" id="fgReset">重排</button>
      <button type="button" id="fgHint">提示</button>
      <button type="button" id="fgDone">送去广场</button>
    </div>`;
  host.replaceChildren(wrap);
  const $=id=>wrap.querySelector('#fg'+id);
  const text=(id,value)=>{$(id).textContent=value};
  const draw=prepare($('Stage'));
  function button(group,id){
    const b=document.createElement('button');
    b.type='button';b.id='fg'+id;wrap.querySelector('.fg-'+group).append(b);
    return b;
  }
  const tabs=names.map((name,d)=>{
    const b=button('nights','Night'+d);
    b.append(name,document.createElement('span'));
    return b;
  });
  const cells=rush.map((_,t)=>button('track','Tick'+t));
  const reading=(t,f)=>names[day]+'第 '+(t+1)+' 拍，到达 '+f.arriving+'，入场 '+f.in+'，排队 '+f.waiting+'，离开 '+f.left;
  function paint(phase){
    const ticks=result.nights[day].ticks;
    const offset=ticks.slice(0,beat).reduce((n,f)=>n+f.in,0);
    draw(ticks[beat],offset,phase);
  }
  function show(t){
    beat=t;
    const f=result.nights[day].ticks[t];
    text('Beat',names[day]+' · 第 '+(t+1)+' 拍');
    text('Read','到达 '+f.arriving+'　排队 '+f.waiting+'　入场 '+f.in+'　离开 '+f.left);
    $('Stage').setAttribute('aria-label',reading(t,f));
    cells.forEach((b,i)=>{
      b.setAttribute('aria-pressed',String(i===t));b.tabIndex=i===t?0:-1;
    });
    paint(1);
  }
  function stop(){
    cancelAnimationFrame(reveal);reveal=0;
    cancelAnimationFrame(raf);raf=0;
    text('Run',motion.matches?'下一拍':beat>0&&beat<9?'继续演练':'演练本夜');
    paint(1);
  }
  function run(){
    if(raf){stop();return}
    if(motion.matches){show((beat+1)%10);return}
    cancelAnimationFrame(reveal);reveal=0;
    const start=performance.now(),first=beat===9?0:beat;
    text('Run','暂停演练');
    function advance(now){
      const p=Math.max(0,now-start)/650+first;
      if(p>=10){show(9);stop();return}
      if(Math.floor(p)!==beat)show(Math.floor(p));
      paint(Math.min(1,(p-beat)*2.2));
      raf=requestAnimationFrame(advance);
    }
    raf=requestAnimationFrame(advance);
  }

  // Free any surplus help before requesting more. Highlight a single next action.
  function suggest(){
    for(const refund of [true,false])for(let d=0;d<3;d++){
      const change=(id,action)=>{
        (d===day?$(id):tabs[d]).classList.add('fg-suggest');
        return names[d]+' '+input.arrivals[d]+' 人。'+action;
      };
      if(config.spread[d]===refund&&target.spread[d]!==refund)
        return change('Spread',refund?'取消错峰，腾出 1 名帮手。':'开启错峰，每拍来 '+input.arrivals[d]/10+' 人。');
      const diff=config.boost[d]-target.boost[d];
      if(diff&&(diff>0)===refund)
        return change(refund?'BoostMinus':'BoostPlus','点扩容的「'+(refund?'−':'＋')+'」，把容量调到 '+capacity(target.boost[d])+'。');
    }
    for(let d=0;d<3;d++)if(result.nights[d].missed&&config.limit[d]<target.limit[d]){
      (d===day?$('LimitPlus'):tabs[d]).classList.add('fg-suggest');
      return names[d]+'点限流的「＋」，把每拍上限调到 '+target.limit[d]+'。';
    }
    return '这批人太多了，优先给最拥挤的夜晚安排帮手。';
  }
  function tip(){
    const d=result.nights[day],n=input.arrivals[day];
    if(!input.total)return '没有游客，请先安排摊位。';
    if(!result.missed)return '三夜全员入场！把每拍的入场人数送给广场安排烟花。';
    if(hint===3)return suggest();
    if(hint===2)return '人多的夜晚先开错峰，再把容量和限流都调到至少当夜人数 ÷ 10。';
    if(hint===1)return '看最先有人离开的那一拍。队满了就分散到场，闭门才离开就要加快放行。';
    if(!d.missed)return names[day]+(n?'全员入场。':'没有游客。')+'点「'+names[result.nights.findIndex(o=>o.missed)]+'」再调一晚。';
    if(!config.spread[day]&&d.ticks.slice(0,9).some(f=>f.left))return '前几拍就排满了。试试开错峰，让 '+n+' 人分 10 拍来。';
    if(capacity(config.boost[day])<n/10)return '容量只够每拍 '+capacity(config.boost[day])+' 人。派帮手扩容，再检查限流。';
    return '闭门时还有人排队。调高限流，让更多游客赶上烟花。';
  }
  function render(warning='',animate=true){
    const d=result.nights[day];
    text('Total',result.entered+' / '+input.total);
    text('Missed',!input.total?'未到场':result.missed?'未进 '+result.missed:'全员入场');
    $('Missed').classList.toggle('fg-all',result.missed===0);
    text('Budget','余 '+(helpers-result.spent)+' / '+helpers+' 名帮手');
    wrap.querySelectorAll('.fg-suggest').forEach(b=>b.classList.remove('fg-suggest'));
    tabs.forEach((b,i)=>{
      const r=result.nights[i];
      b.setAttribute('aria-pressed',String(day===i));
      b.lastChild.textContent=input.arrivals[i]?r.entered+' / '+input.arrivals[i]+(r.missed?'':' ✓'):'无人到场';
      b.setAttribute('aria-label',b.textContent+'，已进 '+r.entered+'，未进 '+r.missed+'，帮手 '+(config.boost[i]+Number(config.spread[i])));
    });
    cells.forEach((b,i)=>{
      const f=d.ticks[i];b.textContent=f.in;
      b.title=reading(i,f);b.setAttribute('aria-label',b.title);
      b.style.setProperty('--fg-pass',f.in*10+'%');
    });
    text('Rate',names[day]+' · 最多 '+d.rate+' 人 / 拍');
    text('Limit',config.limit[day]);text('Capacity',capacity(config.boost[day]));
    text('Hands','每人加 2 · 已派 '+config.boost[day]+' 人');
    for(const id of ['LimitMinus','LimitPlus'])$(id).setAttribute('aria-describedby','fgLimit');
    for(const id of ['BoostMinus','BoostPlus'])$(id).setAttribute('aria-describedby','fgCapacity fgHands');
    for(const [id,off] of [['LimitMinus',config.limit[day]===4],['LimitPlus',config.limit[day]===10],
      ['BoostMinus',config.boost[day]===0],['BoostPlus',config.boost[day]===2]]){
      $(id).setAttribute('aria-disabled',String(off));
    }
    text('Spread',config.spread[day]?'已错峰 ✓':'开错峰');
    $('Spread').setAttribute('aria-pressed',String(config.spread[day]));
    text('Stats','峰值 '+result.peak+' 人 · 平均等 '+result.wait.toFixed(1)+' 拍');
    text('Tip',warning||tip());
    text('Hint',['提示','再提示','看排法','收提示'][hint]);
    $('Done').disabled=result.entered===0;
    show(0);stop();
    if(animate&&!warning&&!motion.matches){
      const start=performance.now();
      function arrive(now){
        const f=Math.min(1,Math.max(0,now-start)/240);
        paint(f);
        if(f<1)reveal=requestAnimationFrame(arrive);
      }
      arrive(start);
    }
  }
  function click(e){
    const b=e.target.closest('button');
    if(closed||!b||b.getAttribute('aria-disabled')==='true')return;
    if(tabs.includes(b)){day=tabs.indexOf(b);render();return}
    if(cells.includes(b)){show(cells.indexOf(b));stop();return}
    if(b===$('Run')){run();return}
    if(b===$('Hint')){hint=(hint+1)%4;render('',false);return}
    if(b===$('Done')){
      if(!result.entered)return;
      cleanup();done(copy(config));return;
    }
    let next=copy(config);
    if(b===$('Reset')){next=copy(initial);day=hint=0}
    else if(b===$('Spread'))next.spread[day]=!next.spread[day];
    else if(b===$('LimitPlus')||b===$('LimitMinus'))next.limit[day]+=b===$('LimitPlus')?1:-1;
    else if(b===$('BoostPlus')||b===$('BoostMinus'))next.boost[day]+=b===$('BoostPlus')?1:-1;
    else return;
    const r=compute(input,next);
    if(!r){render('帮手都派出去了。先降低其他夜的容量或取消错峰，收回帮手。');return}
    config=next;result=r;save(copy(config));render();
  }
  function move(e){
    if(e.altKey||e.metaKey||e.ctrlKey||!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;
    const group=tabs.includes(e.target)?tabs:cells.includes(e.target)?cells:null;
    if(!group)return;
    e.preventDefault();
    const n=group.length;
    const i=e.key==='Home'?0:e.key==='End'?n-1:(group.indexOf(e.target)+(e.key==='ArrowRight'?1:-1)+n)%n;
    group[i].click();group[i].focus();
  }
  function cleanup(){
    if(closed)return;
    closed=true;stop();
    wrap.removeEventListener('click',click);wrap.removeEventListener('keydown',move);
    motion.removeEventListener('change',stop);
  }
  wrap.addEventListener('click',click);wrap.addEventListener('keydown',move);
  motion.addEventListener('change',stop);render();
  return cleanup;
}
const api={compute,mount};
if(typeof module==='object'&&module.exports)module.exports=api;
else root.FairGate=api;
})(globalThis);
