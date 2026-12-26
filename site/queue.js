(function(){
'use strict';
const E=window.QueueEngine,$=id=>document.getElementById(id),dialog=$('dialog'),sheet=$('sheet');
let state,history=[],selected={workers:2,strategy:'steady',threshold:3},wins=[];
try{const old=JSON.parse(sessionStorage.getItem('amao.queue.wins'));wins=E.stages.map((_,i)=>old?.[i]===true)}catch{wins=E.stages.map(()=>false)}
const el=(tag,text='',cls='')=>{const n=document.createElement(tag);n.textContent=text;n.className=cls;return n};
const stage=()=>E.stages[state.level];
function init(level=0){state=E.start(level);history=[];selected={...state.settings};render()}
function setOption(key,value){if(state.result)return;selected={...selected,[key]:value};render()}
function run(){
  if(state.result){init(state.result==='win'?(state.level+1)%E.stages.length:state.level);return}
  history.push({state,selected:{...selected}});state=E.advance(state,selected);
  if(state.result==='win'){wins[state.level]=true;try{sessionStorage.setItem('amao.queue.wins',JSON.stringify(wins))}catch{}}
  render();
}
function undo(){const previous=history.pop();if(!previous)return;state=previous.state;selected={...previous.selected};render()}
function advice(){
  const p=E.preview(state,selected),s=stage();
  $('advice').classList.toggle('bad',!!state.result&&state.result!=='win');
  if(state.result==='win')return ['守住了！','积压 '+state.queue.filter(E.pending).length+'，确认 '+state.acked+' 条，去重 '+state.deduped+' 条。峰值积压 '+state.peak+'。'];
  if(state.result==='dead')return ['死信阈值被冲穿','隔离了 '+state.dead+' 条，超过本夜上限 '+s.deadBudget+'。回退到上一拍，把阈值留给真正的毒消息。'];
  if(state.result==='late')return ['天亮了，积压还没落线','还有 '+state.queue.filter(E.pending).length+' 条待处理，安全线是 '+s.safety+'。回退一拍，增加 worker 或改用更快的重试。'];
  if(!state.tick)return ['先配好第一拍','本拍新增 '+p.incoming.length+' 条，建议先用 3 个 worker。重试策略决定失败消息何时回来，阈值决定第几次失败进死信。'];
  if(p.afterIncoming>p.safe&&selected.workers<4)return ['积压亮黄了','本拍进来 '+p.incoming.length+' 条，加上待发 '+p.pending+' 条。把 worker 调到 4，先守住安全线。'];
  if(state.lastBatch.some(x=>x.type==='retry'))return ['有消息在等重试','本拍有 '+state.lastBatch.filter(x=>x.type==='retry').length+' 条失败。立即重试能压低积压，间隔重试会让 worker 更从容。'];
  return ['夜班平稳','当前待发 '+p.pending+' 条，安全线 '+p.safe+'。看流水确认重复消息是否被去重。'];
}
function render(){
  const s=stage(),counts=E.statusCounts(state.queue),pending=state.queue.filter(E.pending).length,win=state.result==='win',end=!!state.result,p=E.preview(state,selected);
  $('title').textContent='0'+(state.level+1)+' · '+s.name;
  $('clock').textContent=end?'夜班结束':'第 '+(state.tick+1)+' / '+s.ticks+' 拍';
  $('score').textContent='峰值 '+state.peak+' · 重试 '+state.retries;
  $('backlog').textContent='待发 '+pending;
  $('safe').textContent='安全线 ≤ '+s.safety;
  $('acked').textContent='确认 '+state.acked+' · 去重 '+state.deduped;
  $('dead').textContent='死信 '+state.dead+' / '+s.deadBudget;
  $('brief-text').textContent=end?(win?'天亮了，队列安静。可以查看本夜流水或进入下一夜。':s.brief):s.brief+'　本拍新增 '+p.incoming.length+' 条。';
  const lights=$('queue-lights');lights.replaceChildren();
  const view=state.queue.slice(-42);
  view.forEach(msg=>{const light=el('i','', 'light '+(msg.kind==='duplicate'&&msg.status==='acked'?'duplicate':msg.status));light.title=msg.key+' · '+msg.status;lights.append(light)});
  if(!view.length)lights.append(el('span','等待第一拍…','empty'));
  renderChoices('workers',E.workers.map(n=>({value:n,label:String(n)})),'workers');
  renderChoices('strategies',E.strategies.map(x=>({value:x.id,label:x.name})), 'strategy');
  renderChoices('thresholds',E.thresholds.map(n=>({value:n,label:n+' 次'})),'threshold');
  document.querySelectorAll('#settings button').forEach(b=>b.disabled=end);
  $('undo').disabled=!history.length;$('run').textContent=win?(state.level===E.stages.length-1?'查看战绩':'下一夜'):end?'重开本夜':state.tick?'执行下一拍':'开始守夜';
  $('hint').hidden=win;
  const [head,tip]=advice();$('head').textContent=head;$('tip').textContent=tip;
  $('batch').replaceChildren(...(state.lastBatch.length?state.lastBatch.map(item=>{
    const label=item.type==='acked'?'确认 '+item.key:item.type==='retry'?'重试 '+item.key:item.type==='dead'?'死信 '+item.key:'去重 '+item.key;
    return el('span',label,'event '+item.type);
  }):[el('span',state.tick?'本拍没有处理结果。点「执行下一拍」继续。':'队列灯会显示 ready、retry、dead 和已去重消息。','empty')]));
  $('reset').textContent=end?'再开一夜':'重开';
}
function renderChoices(id,items,key){
  const box=$(id);box.replaceChildren(...items.map(item=>{
    const b=el('button',item.label);b.type='button';b.setAttribute('aria-pressed',String(String(selected[key])===String(item.value)));b.onclick=()=>setOption(key,item.value);return b;
  }));
}
function popup(title,nodes){$('caption').textContent=title;sheet.replaceChildren(...nodes);dialog.showModal();sheet.scrollTop=0}
function help(){popup('守夜操作说明',[
  el('p','你的目标是天亮前把待发消息压到安全线以内。每拍会有新消息进来，当前参数决定这一拍最多处理多少条。'),
  el('p','Worker 数越多，吞吐越高。失败消息会按重试策略回来。立即重试最快，间隔重试更稳，指数退避会给反复失败的消息更多时间。'),
  el('p','同一业务编号的重复消息只做一次业务处理，绿色灯表示去重确认。毒消息一直失败，达到死信阈值就会隔离成红色灯。'),
  el('p','执行一拍后发现积压变红，可以点「回退」换参数。失败结算也能点「再开一夜」重玩，通关记录只保留在当前标签页。'),
  el('p','键盘数字 1 至 4 选 worker，按 R 执行一拍，按 Z 回退。')
])}
function levels(){
  popup('夜班记录 · '+wins.filter(Boolean).length+' / '+E.stages.length,E.stages.map((l,i)=>{const b=el('button',(wins[i]?'✓ ':'')+'0'+(i+1)+' · '+l.name+'　'+l.ticks+' 拍','record');b.onclick=()=>{dialog.close();init(i)};return b}))
}
function hint(){
  const move=E.solve(state);if(!move){popup('值班提示',[el('p','当前局面已经无法按时收尾。点「回退」或「重开」重新安排。')]);return}
  const plan=move[0],s=stage();
  const text='建议本拍使用 '+plan.workers+' 个 worker、'+E.strategies.find(x=>x.id===plan.strategy).name+'、失败 '+plan.threshold+' 次后进死信。';
  const apply=el('button','套用这组参数','record');apply.onclick=()=>{selected={...plan};dialog.close();render()};
  popup('值班提示',[el('p',s.brief),el('p',text),apply]);
}
function forecast(){
  const rows=[];
  if(!state.events.length)rows.push(el('p','还没有流水。执行第一拍后，这里会记录确认、重试、去重和死信。'));
  state.events.forEach(event=>{const row=el('section','','record'+(event.tick===state.tick?' current':''));row.append(el('b','第 '+event.tick+' 拍 · 新增 '+event.incoming+' · 处理 '+event.processed),el('p','结果　'+(event.batch.map(x=>x.type==='acked'?'确认':x.type==='retry'?'重试':x.type==='dead'?'死信':'去重').join(' / ')||'空')+'　· 待发 '+event.backlog+'　· 死信 '+event.dead));rows.push(row)});
  popup('值班流水',rows)
}
$('run').onclick=run;$('undo').onclick=undo;$('reset').onclick=()=>init(state.level);$('levels').onclick=levels;$('help').onclick=help;$('hint').onclick=hint;$('forecast').onclick=forecast;
document.addEventListener('keydown',e=>{if(dialog.open||e.metaKey||e.ctrlKey||e.altKey||e.repeat)return;const k=e.key.toLowerCase();if(/^[1-4]$/.test(k))setOption('workers',Number(k));if(k==='r')run();if(k==='z')undo()});
document.querySelector('main').hidden=false;init(0);
})();
