(function(){
'use strict';
const $=id=>document.getElementById(id),F=window.Ferry,V=window.FerrySky;
const key='amao:ferry:v1',modal=$('dialog'),commands=F.commands;
const zone=i=>i===1?'一区':'二区';
const numerals=['一','二','三','四'];
let level=0,challenge=null,q=F.shuffled.slice(),choices={},plan={...F.defaults},done=0;
let run,cursor=0,timer=0,selected=-1,drag=null,undo=[],suppressClick=false;
const scene=()=>challenge===null?F.flights[level]:['故障 '+(challenge+1),F.describe(F.all[challenge]),F.all[challenge]],frame=()=>run.frames[cursor];
function node(tag,text,cn=''){
  const n=document.createElement(tag);if(text)n.textContent=text;n.className=cn;return n;
}
function button(text,fn,cn=''){
  const b=node('button',text,cn);b.onclick=fn;return b;
}
function note(title,body){
  const p=node('p');p.append(node('b',title),body);$('content').append(p);
}
function save(){
  try{sessionStorage.setItem(key,JSON.stringify({level,challenge,q,choices,plan,done,cursor}))}catch{}
}
function restore(){
  try{
    const s=JSON.parse(sessionStorage.getItem(key));
    if(!s||!F.validOrder(s.q)||!Number.isInteger(s.level)||!F.flights[s.level])return;
    if(Number.isInteger(s.challenge)&&F.all[s.challenge])challenge=s.challenge;
    level=s.level;q=s.q;done=Number.isInteger(s.done)&&s.done>=0&&s.done<=15?s.done:0;
    for(const [id,rule] of Object.entries(F.rules)){
      if(Object.hasOwn(rule.options,s.choices?.[id]))choices[id]=s.choices[id];
      if(Object.hasOwn(rule.options,s.plan?.[id]))plan[id]=s.plan[id];
    }
    if(Number.isInteger(s.cursor)&&s.cursor>=0)cursor=s.cursor;
  }catch{}
}
function rebuild(){
  run=F.simulate(q,scene()[2],choices);cursor=Math.min(cursor,run.frames.length-1);
}
function stop(){clearTimeout(timer);timer=0}
function message(title,body,kind=''){
  $('message').className=kind;$('headline').textContent=title;$('reason').textContent=body;
}
function hud(s){
  const left=s.writers.filter(n=>n===1).length,right=s.writers.includes(2);
  function mode(el,text,active=false,alarm=false){
    $(el).textContent=text;$(el).className=alarm?'offline':active?'active':'';
  }
  mode('leftMode',left>1?'双重登录':left?'可写':s.owner===2?'旧档':'停写',left===1,left>1);
  mode('rightMode',s.down?'离线':right?'可写':s.two?'暂存':'等待',right,s.down);
  const bag=a=>'v'+a.rev+' · '+a.fish+' 条鱼';
  $('leftBag').textContent=bag(s.one);
  $('rightBag').textContent=s.tickets.length>1?'重复导入 × 2':s.two?bag(s.two):'尚无存档';
  $('owner').textContent='归属 '+zone(s.owner)+' · 第 '+s.epoch+' 代';
  $('writers').textContent=s.writers.length?'可写会话 '+s.writers.length:'已停写';
  $('writers').className=s.writers.length>1?'wrong':'safe';
}
function updateCards(){
  const f=frame();
  [...$('queue').children].forEach((b,i)=>{
    const label=commands[q[i]][0];
    const skipped=f.state.cancelled&&i>q.indexOf('send');
    const current=!skipped&&f.slot===i;
    const finished=i<f.slot||(current&&f.kind==='step'&&cursor===run.frames.length-2&&run.ok);
    b.className='cmd'+(skipped?' skip':current?(f.kind==='fail'?' bad':' current'):finished?' done':'');
    b.setAttribute('aria-pressed',String(i===selected));
    b.firstChild.textContent=skipped?'–':finished&&!current?'✓':i+1;b.lastChild.textContent=skipped?'已跳过':label;
    b.setAttribute('aria-label',b.firstChild.textContent+' '+b.lastChild.textContent+'，第 '+(i+1)+' 步'+(skipped?'，'+label:current?'，当前步骤':''));
    b.title=skipped?label+' · 撤单后已跳过':commands[q[i]][1];b.dataset.action=q[i];
  });
}
let hintLevel=0;
function showHint(level){
  const h=F.hint(q,run.frames.slice(0,cursor+1));
  hintLevel=h?level:0;
  $('hint').hidden=!h;
  $('hint').textContent=['提示','看答案','收起'][hintLevel];
  $('hint').setAttribute('aria-expanded',String(hintLevel>0));
  $('clue').textContent=hintLevel===1?h.clue:hintLevel===2?h.answer:'';
  [...$('queue').children].forEach((b,i)=>b.classList.toggle('suggested',hintLevel===2&&!!h.slots?.includes(i)));
  for(const b of $('responses').children)b.classList.toggle('suggested',hintLevel===2&&b.id==='answer-'+h.choice);
}
$('hint').onclick=()=>{
  const level=(hintLevel+1)%3;
  if(timer||selected>=0){stop();selected=-1;render()}
  showHint(level);
};
function prompt(){
  const f=frame(),asking=f.kind==='ask',won=f.kind==='win',bad=f.kind==='fail';
  const retry=bad&&Object.keys(choices).length;
  $('back').disabled=!cursor;$('step').disabled=won||bad||asking;
  $('go').classList.toggle('gold',!asking);
  $('go').textContent=asking?'回到起点':won?(challenge!==null?'回演练':done===15?'查看航线':'下一航'):retry?'重选方案':bad?'重新起航':timer?'暂停':cursor?'继续航行':'启动迁移';
  $('responses').replaceChildren();$('responses').hidden=!asking;
  if(asking){
    for(const [id,title] of Object.entries(F.rules[f.ask].options)){
      const b=button(title,()=>answer(f.ask,id));b.id='answer-'+id;$('responses').append(b);
    }
  }
  showHint(0);
  $('tip').textContent=asking?'选择处理方式，结果会记入故障演练。':won?(challenge!==null?'这次的处理方式已写入演练方案。':'已保存航线成绩。可到「故障演练」检验其他情况。'):bad?'可以改动指令，或从航行日志回看每一步。':'拖动或点两张卡互换。键盘可用左右键调序。';
}
function render(animate=false){
  const f=frame();
  if(f.kind==='win'&&challenge===null)done|=1<<level;
  $('name').textContent=challenge===null?'第'+numerals[level]+'航 · '+scene()[0]:'自由挑战 · 第 '+(challenge+1)+' 组';
  $('flights').textContent='航线 '+done.toString(2).replace(/0/g,'').length+'/4';
  $('undo').disabled=!undo.length;
  hud(f.state);V.render(f,animate);updateCards();
  if(selected>=0)message(commands[q[selected]][0],commands[q[selected]][1]+' 再选一张卡与它互换。');
  else if(!cursor)message(f.title,scene()[1]);
  else message(f.title,f.detail,f.kind);
  prompt();save();
}
function jump(n,animated=false){
  stop();selected=-1;cursor=Math.max(0,Math.min(n,run.frames.length-1));
  const f=frame();
  if(f.kind==='decision'){
    dropFrom(f.ask);
    rebuild();
  }else if(n===0){choices={};rebuild()}
  render(animated);
}
function dropFrom(id){
  const list=Object.keys(choices);
  for(const k of list.slice(list.indexOf(id)))delete choices[k];
}
function start(at=0){
  stop();selected=-1;cursor=at;choices={};rebuild();render();
}
function tick(){
  stop();selected=-1;
  if(cursor<run.frames.length-1)cursor++;
  if(cursor<run.frames.length-1)timer=setTimeout(tick,frame().kind==='event'?1120:1220);
  render(true);
}
function play(){
  const f=frame();
  if(timer){stop();render();return}
  if(f.kind==='win'){
    if(challenge!==null){lab();return}
    const n=[1,2,3,4].map(i=>(level+i)%4).find(i=>!(done&(1<<i)));
    if(n===undefined)flights();else loadFlight(n);return;
  }
  if(f.kind==='ask'){start();return}
  if(f.kind==='fail'){
    const prev=run.frames.findLastIndex(x=>x.kind==='decision');
    if(prev!==-1){jump(prev);return}
    start();
  }
  tick();
}
function answer(k,id){
  if(frame().kind!=='ask'||frame().ask!==k)return;
  choices[k]=id;plan[k]=id;rebuild();tick();
  $('go').focus({preventScroll:true});
}
function changeOrder(next,focus){
  if(next.join()===q.join())return;
  undo.push(q);if(undo.length>36)undo.shift();q=next;start();
  if(focus!=null)$('queue').children[focus].focus({preventScroll:true});
}
function select(i){
  stop();
  if(selected===i)selected=-1;
  else if(selected<0)selected=i;
  else return changeOrder(F.swap(q,i,selected),i);
  render();
}
function paintDrag(){
  [...$('queue').children].forEach((b,i)=>{
    b.classList.toggle('over',!!drag&&drag.to===i&&drag.to!==drag.from);
  });
}
function dragEnd(e,cancelled=false){
  if(!drag||e.pointerId!==drag.pointer)return;
  const {source,from,to,moved}=drag;
  drag=null;source.classList.remove('drag');source.style.removeProperty('--move');paintDrag();
  if(!moved)return;
  suppressClick=true;setTimeout(()=>{suppressClick=false},0);
  if(!cancelled)changeOrder(F.swap(q,from,to),to);
}
for(let i=0;i<4;i++){
  const b=button('',e=>{if(!suppressClick||e.detail===0)select(i)},'cmd');
  b.id='slot'+i;b.append(node('b'),node('span'));
  b.onkeydown=e=>{
    if(!['ArrowLeft','ArrowRight'].includes(e.key)||e.altKey||e.metaKey||e.ctrlKey)return;
    e.preventDefault();const to=i+(e.key==='ArrowLeft'?-1:1);
    changeOrder(F.swap(q,i,to),to);
  };
  b.onpointerdown=e=>{
    if(e.button!==0||!e.isPrimary||drag)return;
    stop();prompt();
    drag={pointer:e.pointerId,from:i,to:i,x:e.clientX,moved:false,source:b};
    b.setPointerCapture(e.pointerId);
  };
  b.onpointermove=e=>{
    if(drag?.pointer!==e.pointerId)return;
    const dx=e.clientX-drag.x;
    if(Math.abs(dx)<7&&!drag.moved)return;
    const pitch=$('queue').children[1].offsetLeft-$('queue').firstChild.offsetLeft;
    drag.moved=true;drag.to=Math.max(0,Math.min(3,i+Math.round(dx/pitch)));
    b.classList.add('drag');b.style.setProperty('--move',Math.max(-i*pitch,Math.min(dx,(3-i)*pitch))+'px');paintDrag();
  };
  b.onpointerup=e=>dragEnd(e);b.onlostpointercapture=b.onpointercancel=e=>dragEnd(e,true);
  $('queue').append(b);
}
$('queue').addEventListener('touchmove',e=>{if(drag?.moved&&e.cancelable)e.preventDefault()},{passive:false});
function dialog(title){
  stop();prompt();$('caption').textContent=title;$('content').replaceChildren();
  if(!modal.open)modal.showModal();modal.scrollTop=0;
}
function loadFlight(i){if(modal.open)modal.close();challenge=null;level=i;start()}
function flights(){
  dialog('选择航线');
  F.flights.forEach(([title,desc],i)=>{
    const b=button((done&(1<<i)?'✓ ':'')+'第'+numerals[i]+'航 · '+title,()=>loadFlight(i),'entry');
    b.id='flight'+i;b.append(node('small',desc));b.setAttribute('aria-current',String(challenge===null&&level===i));$('content').append(b);
  });
  note('共享指令','切换航线会从起点重飞，沿用当前四张指令卡的顺序。航线进度和演练方案保存在当前标签页。');
}
function help(){
  dialog('迁移手册');
  note('卡住了就点「提示」','先看一条线索，想直接看下一步就再点「看答案」。查看时飞艇会暂停，选择仍由你决定。');
  note('一只猫，一份行李','一区有 12 条鱼，最后一条战利品等着入账。正常抵达会在二区再领 2 条。安全返航时只能带回原有的 13 条。');
  note('先排好四步，再启动','点两张指令卡互换，或直接拖动。也可聚焦卡片后用左右方向键交换。单步会停在下一条记录。修改指令会让本航从头开始。');
  note('暂存不等于可写','两边都能保存快照，但最多只有一个会话能操作物品。停写期间允许没有写入者。切换归属或撤单后，旧的写入许可都应失效。');
  note('故障处理','宕机只停止二区进程，已经保存的磁盘和归属记录还在。航行日志可回看或退回决策点。到故障演练里可以把一套方案放进 27 种情况逐一检查。');
  note('本地模拟','这里模拟单个角色的一次迁移。接收端按单号登记行李，归属登记可以一次性更新区服和许可代次。没有真实跨服连接。');
}
function summary(f){
  const a=f.state;
  return zone(a.owner)+' · 第 '+a.epoch+' 代　可写 '+a.writers.length+'　一区 '+a.one.fish+' / 二区 '+(a.two?a.two.fish:'—')+' 条';
}
function log(){
  dialog('航行日志');
  note('本航记录','选择一条记录回到当时的进度。退回故障决策时可以重新选择。');
  run.frames.slice(0,cursor+1).forEach((f,i)=>{
    const b=button(i+' · '+f.title,()=>{modal.close();jump(i)},'entry');
    b.setAttribute('aria-current',String(i===cursor));
    b.append(node('small',f.detail),node('small',summary(f)));$('content').append(b);
  });
}
function lab(){
  dialog('故障演练');
  note('沿用当前指令顺序',q.map(id=>commands[id][0]).join(' → '));
  const panel=$('content'),count=node('b'),grid=node('div'),sample=node('div');
  count.id='score';count.setAttribute('role','status');grid.id='grid';sample.id='sample';
  let report,index=challenge;
  function inspect(i){
    index=i;
    const {t,ok}=report.cases[i],r=F.simulate(q,t,plan),f=r.frames.at(-1);
    [...grid.children].forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
    const h=node('strong',(i+1)+' · '+F.describe(t),ok?'safe':'wrong');
    const details=node('details');details.append(node('summary','查看过程'));
    for(const [j,x] of r.frames.entries())details.append(node('p',j+' · '+x.title+'。'+x.detail));
    const launch=button('亲自接管这一航',()=>{modal.close();challenge=i;start();tick()},'gold');
    launch.id='launch';sample.replaceChildren(h,node('p',f.title+'。'+f.detail),details,launch);
  }
  function calculate(){
    report=F.audit(q,plan);
    count.textContent='通过 '+report.pass+' / 27　'+(report.pass===27?'全线安全':'点 × 查看事故');
    grid.replaceChildren(...report.cases.map(({ok,t},i)=>{
      const b=button(ok?'✓':'×',()=>inspect(i),'square'+(ok?' pass':''));
      b.title=F.describe(t);b.setAttribute('aria-label','第 '+(i+1)+' 组，'+b.title+(ok?'，通过':'，失败'));
      return b;
    }));
    const bad=report.cases.findIndex(x=>!x.ok);
    inspect(index??(bad<0?26:bad));save();
  }
  for(const [id,rule] of Object.entries(F.rules)){
    const label=node('label',rule.title,'line'),select=node('select');
    select.id='rule-'+id;
    for(const [value,title] of Object.entries(rule.options))select.add(new Option(title,value));
    select.value=plan[id];select.onchange=()=>{plan[id]=select.value;index=null;calculate()};
    label.append(select);panel.append(label);
  }
  panel.append(count,grid,sample);
  note('演练范围','3 种投递结果 × 3 个停机情形 × 3 种旧请求。选一格查看结果。接管后从头飞这一组，保留原有通关记录。');
  calculate();
}
$('flights').onclick=flights;$('help').onclick=help;$('log').onclick=log;$('lab').onclick=lab;
$('go').onclick=play;
$('step').onclick=()=>jump(cursor+1,true);
$('back').onclick=()=>jump(cursor-1);
$('reset').onclick=()=>{if(q.join()!==F.shuffled.join())changeOrder(F.shuffled.slice());else start()};
$('undo').onclick=()=>{if(undo.length){q=undo.pop();start()}};
document.addEventListener('visibilitychange',()=>{if(document.hidden&&timer){stop();prompt()}});
V.ready.then(()=>{
  restore();rebuild();$('loading').hidden=true;document.querySelector('main').hidden=false;render();
}).catch(e=>{$('loading').textContent='飞艇未能起飞，请检查文件是否完整。';console.error(e)});
})();
