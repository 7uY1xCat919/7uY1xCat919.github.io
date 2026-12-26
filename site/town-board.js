(() => {
  'use strict';
  const engine=window.TownBoardEngine;
  const $=id=>document.getElementById(id);
  let state=engine.createState();
  const labels={server:'服务端',client:'客户端',planner:'策划',town:'小镇'};
  function renderMetrics(){
    $('metric-works').textContent=engine.works.length;
    $('metric-seq').textContent=state.confirmedSeq;
    $('metric-checkpoint').textContent=state.checkpoint;
    const open=engine.events.filter(e=>e.seq>state.confirmedSeq||e.state==='attention').length;
    $('metric-open').textContent=open;
    $('metric-open-note').textContent=open?'需要公告亭关注':'本轮没有待处理事件';
    $('header-phase').textContent=state.recovered?'已回到检查点':open?'观察中':'已确认';
    $('header-revision').textContent='revision '+String(state.confirmedSeq-1042+4).padStart(2,'0');
    $('round-status').textContent=state.recovered?'检查点已恢复':open?'恢复窗口开放':'本轮已确认';
  }
  function renderEvents(){
    const list=$('event-list');const rows=engine.visible(state);list.replaceChildren();$('event-empty').hidden=rows.length>0;
    rows.forEach(e=>{const b=document.createElement('button');b.type='button';b.className='event-card'+(e.id===state.selectedEvent?' is-selected':'');b.dataset.tone=e.tone;b.dataset.event=e.id;b.setAttribute('role','listitem');b.setAttribute('aria-pressed',e.id===state.selectedEvent?'true':'false');b.innerHTML='<span class="event-seq">#'+e.seq+'</span><span class="event-copy"><strong>'+e.title+'</strong><small>'+e.type+' · '+e.source+' · '+e.time+'</small></span><span class="event-state '+(e.state==='attention'?'attention':'')+'">'+(e.state==='attention'?'需关注':'已确认')+'</span>';list.append(b);});
  }
  function renderInspector(){
    const e=engine.eventById(state.selectedEvent);$('inspector-empty').hidden=true;$('inspector-content').hidden=false;$('inspector-state').textContent=e.state==='attention'?'需关注':'已确认';$('inspector-state').classList.toggle('attention',e.state==='attention');$('detail-seq').textContent='#'+e.seq;$('detail-time').textContent=e.time;$('detail-title').textContent=e.title;$('detail-summary').textContent=e.summary;$('detail-source').textContent=e.source;$('detail-next').textContent=e.next;$('detail-checkpoint').textContent=e.checkpoint;const ul=$('impact-list');ul.replaceChildren();e.impact.forEach(item=>{const li=document.createElement('li');li.textContent=item;ul.append(li);});$('detail-recovery').textContent=e.recovery;
  }
  function renderStations(){const grid=$('station-grid');grid.replaceChildren();engine.works.forEach((w,i)=>{const current=engine.events.find(e=>e.impact.includes(w.title)&&e.seq<=state.confirmedSeq);const attention=engine.events.some(e=>e.impact.includes(w.title)&&e.state==='attention'&&e.seq>state.checkpoint);const a=document.createElement('article');a.className='station';a.dataset.state=attention?'attention':'ready';a.setAttribute('role','listitem');a.innerHTML='<div class="station-head"><b>'+String(i+1).padStart(2,'0')+' · '+w.title+'</b><span class="station-state">'+(attention?'需关注':'已就绪')+'</span></div><small>'+w.lane+' · '+w.goal+'</small><small>最近序号 '+(current?current.seq:'—')+'</small>';grid.append(a);});}
  function render(){renderMetrics();renderEvents();renderInspector();renderStations();$('board-notice').textContent=state.notice;document.querySelectorAll('.filter').forEach(b=>{const active=b.dataset.filter===state.filter;b.classList.toggle('is-active',active);b.setAttribute('aria-pressed',String(active));});}
  document.addEventListener('click',e=>{const event=e.target.closest('[data-event]');if(event){state=engine.reduce(state,{type:'select',id:event.dataset.event});render();return;}const filter=e.target.closest('[data-filter]');if(filter){state=engine.reduce(state,{type:'filter',value:filter.dataset.filter});render();return;}if(e.target.closest('#advance-event')){state=engine.reduce(state,{type:'advance'});render();return;}if(e.target.closest('#restore-checkpoint')){state=engine.reduce(state,{type:'restore'});render();return;}if(e.target.closest('#reset-board')){state=engine.reduce(state,{type:'reset'});render();}});
  document.addEventListener('keydown',e=>{if(e.key==='r'&&!e.ctrlKey&&!e.metaKey){state=engine.reduce(state,{type:'restore'});render();}});
  try{engine.validate();$('loading').hidden=true;$('board').hidden=false;render();}catch(error){$('loading').textContent='公告亭暂时无法装载：'+error.message;}
})();
