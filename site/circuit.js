(function(){
  'use strict';
  const C=window.Circuit;
  const $=function(id){return document.getElementById(id);};
  const key='amao:circuit:v1'+(window.name==='amao-night'?':night':'');
  const modal=$('modal');
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
  let state=C.createState();
  let selected='';
  function node(tag,text,cls){
    const el=document.createElement(tag);
    if(text!==undefined)el.textContent=text;
    if(cls)el.className=cls;
    return el;
  }
  function save(){
    try{sessionStorage.setItem(key,JSON.stringify(state));}catch(_){}
  }
  function restore(){
    try{
      const data=JSON.parse(sessionStorage.getItem(key));
      if(data&&C.validState(data))state=data;
    }catch(_){}
  }
  function modeName(mode){return mode==='open'?'OPEN':mode==='half'?'HALF-OPEN':'CLOSED';}
  function renderStrategies(){
    const box=$('strategies');
    box.replaceChildren();
    C.strategies.forEach(function(item,index){
      const button=node('button','', 'strategy');
      button.type='button';
      button.id='strategy-'+item.id;
      button.dataset.color=item.color;
      button.dataset.strategy=item.id;
      button.setAttribute('aria-label','选择'+item.name+'策略');
      button.append(node('b',(index+1)+' · '+item.name),node('small',item.short),node('p',item.desc));
      button.addEventListener('click',function(){play(item.id);});
      box.append(button);
    });
  }
  function renderHistory(){
    const box=$('history');
    box.replaceChildren();
    state.history.forEach(function(entry){
      let cls='history-cell success';
      if(entry.mode==='open')cls='history-cell open';
      else if(entry.failures>=2)cls='history-cell risk';
      const cell=node('span',String(entry.round),cls);
      cell.title='第'+entry.round+'轮 · '+entry.cycle+' · '+entry.strategy+' · 通过 '+entry.accepted+' · 拒绝 '+entry.rejected+' · 失败 '+entry.failures;
      box.append(cell);
    });
    for(let i=state.history.length;i<C.cycles.length;i++)box.append(node('span','·','history-cell'));
  }
  function paint(){
    const canvas=$('circuit-canvas');
    const context=canvas.getContext('2d');
    if(!context)return;
    const event=C.cycles[Math.min(state.round,C.cycles.length-1)];
    const color=state.breaker.mode==='open'?'#ff9d91':state.breaker.mode==='half'?'#ffd16c':'#79f0d0';
    context.imageSmoothingEnabled=false;
    context.fillStyle='#0b1421';
    context.fillRect(0,0,canvas.width,canvas.height);
    context.fillStyle='#1a3347';
    for(let x=12;x<canvas.width-8;x+=25)context.fillRect(x,16,12,3);
    for(let y=34;y<canvas.height-18;y+=24)context.fillRect(12,y,canvas.width-24,2);
    context.fillStyle=color;
    const width=Math.max(8,Math.round((event.load/14)*(canvas.width-36)));
    context.fillRect(18,canvas.height-25,width,4);
    context.fillStyle='#a8c7d0';
    for(let i=0;i<12;i++){
      const x=18+(i%6)*48;
      const y=43+Math.floor(i/6)*30;
      context.fillRect(x,y,28,14);
      context.fillStyle='#0b1421';
      context.fillRect(x+4,y+4,20,6);
      context.fillStyle='#a8c7d0';
    }
    context.fillStyle=color;
    context.fillRect(18,canvas.height/2-1,canvas.width-36,2);
  }
  function render(){
    const finished=state.ended;
    const event=C.cycles[state.round]||C.cycles[C.cycles.length-1];
    const mode=state.breaker.mode;
    $('round').textContent=finished?'值班结束 · '+state.round+' / '+C.cycles.length:'轮次 '+(state.round+1)+' / '+C.cycles.length;
    $('event-name').textContent=finished?'交接完成':event.name;
    $('brief-text').textContent=finished?'可以打开交接单复盘每一轮，也可以重开值班。':'本轮 '+event.load+' 个请求 · 上游失败率 '+Math.round(event.rate*100)+'% · 先选策略再放行。';
    $('load-value').textContent=finished?(state.last?state.last.load:'—'):event.load+' req';
    $('rate-value').textContent=finished?(state.last?Math.round((state.last.failures/Math.max(1,state.last.accepted))*100)+'%':'—'):Math.round(event.rate*100)+'%';
    $('load-bar').style.width=finished?'0%':Math.min(100,event.load/14*100)+'%';
    $('load-bar').classList.toggle('hot',!finished&&event.rate>=.55);
    $('tokens').textContent=state.tokens;
    $('accepted').textContent=state.last?state.last.accepted:'—';
    $('rejected').textContent=state.last?state.last.rejected:'—';
    $('latency').textContent=state.last?state.last.latency+' ms':'—';
    const chip=$('mode-chip');
    chip.textContent=modeName(mode);
    chip.className='mode '+mode;
    const rack=$('rack');
    rack.className='rack '+mode;
    $('rack-title').textContent=mode==='open'?'上游熔断中':mode==='half'?'恢复探针中':finished?'交接前状态稳定':'请求入口稳定';
    $('rack-detail').textContent=state.last?state.last.note:'等待第一轮流量';
    paint();
    $('health-badge').textContent='健康 '+state.health+'%';
    $('health-badge').classList.toggle('low',state.health<35);
    document.querySelectorAll('.strategy').forEach(function(button){
      button.disabled=finished;
      button.classList.toggle('selected',button.dataset.strategy===selected);
      button.setAttribute('aria-pressed',String(button.dataset.strategy===selected));
    });
    renderHistory();
    const report=$('report');
    report.classList.toggle('warn',state.health<35||state.result==='fail');
    if(!state.last){
      $('status').textContent='值班台在线';
      $('reason').textContent='每轮只能选一种策略。拒绝一部分请求，也比拖垮上游更安全。';
    }else if(state.result==='win'){
      $('status').textContent='交接成功 · 所有请求潮已处理';
      $('reason').textContent='健康 '+state.health+'% · 得分 '+state.score+' · 恢复 '+state.stats.recoveries+' 次。可以查看交接单。';
    }else if(state.result==='fail'){
      $('status').textContent='服务失守 · 健康值归零';
      $('reason').textContent='第 '+state.round+' 轮上游失败压垮了服务。重开后试着更早削峰或熔断。';
    }else{
      $('status').textContent='第 '+state.last.round+' 轮已处理 · '+state.last.strategy;
      $('reason').textContent='通过 '+state.last.accepted+' · 拒绝 '+state.last.rejected+' · 失败 '+state.last.failures+' · '+state.last.note;
    }
    $('action').textContent=finished?'查看交接单':'查看交接单';
    $('action').classList.add('gold');
  }
  function play(id){
    if(state.ended||modal.open)return;
    selected=id;
    state=C.apply(state,id);
    save();
    render();
    if(!reduced.matches)$('rack').animate([{filter:'brightness(1.35)'},{filter:'brightness(1)'}],{duration:260,easing:'steps(2,end)'});
    if(state.ended)$('action').focus({preventScroll:true});
  }
  function openDialog(title){
    $('caption').textContent=title;
    $('detail').replaceChildren();
    if(!modal.open)modal.showModal();
    modal.scrollTop=0;
  }
  function note(title,text){
    const p=node('p','');
    p.append(node('b',title),document.createTextNode(text));
    $('detail').append(p);
  }
  function help(){
    openDialog('值班台手册');
    note('一轮怎么做','看请求数和失败率，点一种策略。每轮会立刻结算，底下的 12 格是已经走过的轮次。');
    note('令牌桶','把尖峰放进队列，延迟较低但会拒绝多余流量。令牌读数会在每轮补给。');
    note('舱壁隔离','只让 4 个请求进入上游，失败伤害较小。它牺牲吞吐来保护核心服务。');
    note('熔断看门','失败达到阈值会 OPEN。保持选择熔断策略，等窗口结束后让探针进入 HALF-OPEN，探针成功就恢复 CLOSED。');
    note('成功条件','12 轮结束时健康值大于 0。数字键 1、2、3 也能选择策略，进度只保留在当前标签页。');
  }
  function handoff(){
    openDialog('值班交接单');
    note('总览','健康 '+state.health+'%　得分 '+state.score+'　通过 '+state.stats.accepted+'　拒绝 '+state.stats.rejected+'　上游失败 '+state.stats.failures);
    if(!state.history.length){note('还没有记录','先选择策略处理第一轮请求潮。');return;}
    const table=node('table','');
    const head=node('tr','');
    ['轮','策略','通过','拒绝','失败','延迟','状态'].forEach(function(text){head.append(node('th',text));});
    table.append(head);
    state.history.forEach(function(entry){
      const row=node('tr','');
      if(entry.round===state.round)row.setAttribute('aria-current','true');
      [entry.round,entry.strategy,entry.accepted,entry.rejected,entry.failures,entry.latency+' ms',modeName(entry.mode)].forEach(function(text){row.append(node('td',String(text)));});
      table.append(row);
    });
    $('detail').append(table);
  }
  $('help').addEventListener('click',help);
  $('report-button').addEventListener('click',handoff);
  $('action').addEventListener('click',handoff);
  $('reset').addEventListener('click',function(){
    if(modal.open)modal.close();
    state=C.createState();selected='';save();render();
    $('strategy-bucket').focus({preventScroll:true});
  });
  document.addEventListener('keydown',function(event){
    if(event.altKey||event.ctrlKey||event.metaKey||event.isComposing||modal.open)return;
    if(event.repeat&&['1','2','3'].includes(event.key)){event.preventDefault();return;}
    if(event.key==='1')play('bucket');
    if(event.key==='2')play('bulkhead');
    if(event.key==='3')play('breaker');
  });
  restore();
  renderStrategies();
  document.querySelector('main').hidden=false;
  render();
})();
