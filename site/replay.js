(function(){
'use strict';
const B=window.BattleReplay,$=id=>document.getElementById(id),modal=$('modal'),sheet=$('sheet');
const key='amao-duel-1',low=matchMedia('(prefers-reduced-motion: reduce)');
let g=B.start(0),index=0,ed=null,patch='',trial=null,tip=0,notice=null;
let found=[],won=new Set(),timer=0,checking=null;
function node(type,parent,text){
 const el=document.createElement(type);el.textContent=text;parent.append(el);return el;
}
function save(){
 try{sessionStorage.setItem(key,JSON.stringify({level:g.level,index,found,won:[...won]}))}catch{}
}
function restore(){
 try{
  const v=JSON.parse(sessionStorage.getItem(key));
  if(!v||!Array.isArray(v.found)||v.found.length>3)return;
  let restored=B.start(v.level);
  for(const value of v.found){
   const r=B.verify(restored,value);
   if(!r.accepted)return;restored=r.trial;
  }
  if(!restored.moves[v.index]&&restored.moves[v.index]!=='')return;
  if(!Number.isInteger(v.index))return;
  won=new Set(v.won.filter(n=>Number.isInteger(n)&&B.cases[n]));
  g=restored;index=v.index;found=v.found;
 }catch{}
}
const slots=Array.from({length:8},(_,i)=>{
 const b=node('button',$('slots'),i+1);b.id='f'+(i+1);b.onclick=()=>seek(i);return b;
});
const patches=['0H','0S','0F','1H','1S','1F'].map(v=>{
 const b=node('button',$('patches'),B.label(v));b.id='add'+v;b.onclick=()=>edit(v);return b;
});
function side(id,s){
 const el=$(id),labels=el.querySelectorAll('span');
 labels.forEach((span,i)=>span.textContent=B.names[i]+' '+s.hp[i]+(s.shield[i]?' 盾'+s.shield[i]:''));
 const summary=s.events.map(e=>{
  const delta=e.kind==='S'?'盾+'+e.value:e.kind==='F'?'+'+e.value:(e.critical?'暴击 ':'')+'−'+e.value;
  return B.names[e.from]+B.skills[e.kind]+' '+delta;
 });
 el.querySelector('p').textContent=summary.join(' → ')||'没有指令';
}
function message(){
 if(checking)return ['正在重放第 '+(index+1)+' 帧','从开局开始，逐帧核对双方生命和护盾。'];
 if(g.won)return ['结案 · '+g.moves.length+' 帧全部吻合','修复了 '+found.length+' 处问题。可以拖动时间轴复看，或继续下一案。'];
 if(tip){
  if(tip===1)return ['线索一 · '+(ed?'比较本帧指令':'从前往后找'),ed?{insert:'看看原战报中，谁获得了护盾。',order:'同一帧也有先后。盾能抵挡已经结算的伤害吗？',seed:'同样的首次伤害可能来自不同种子。检查后面的暴击顺序。'}[ed.type]:'找到双方生命或护盾第一次不同的那一帧。再次点提示查看位置。'];
  return ['线索二 · 第 '+(g.first+1)+' 帧',ed?B.hint(g):'选中第 '+(g.first+1)+' 帧，点「锁定此帧」修复。'];
 }
 if(notice)return notice;
 if(ed){
  if(index!==g.first)return ['正在预览第 '+(index+1)+' 帧','编辑器仍指向第 '+(g.first+1)+' 帧，改动后会自动回去。'];
  return {insert:['补回缺失的指令','选择一条指令，观察复算画面。两边对上后，重新验算整场。'],order:['调整同帧的执行顺序','先执行的指令在前。交换两条指令，再看护盾能否挡下攻击。'],seed:['校准星斩的随机种子','点 − 或 ＋ 改种子。当前伤害吻合后，重新验算后续暴击。']}[ed.type];
 }
 return ['找出第一次分歧','拖动时间轴或点帧号。生命或护盾首次不同时，锁定那一帧。'];
}
function render(){
 if(clientMode){renderClient();return}
 const left=g.report[index],right=(trial||g).local[index],match=B.equal(left,right);
 $('name').textContent='第 '+(g.level+1)+' 案 · '+B.cases[g.level].title;
 $('cases').textContent='案件 '+won.size+'/4';
 $('match').textContent=match?'本帧吻合':'本帧有差异';
 $('match').classList.toggle('diff',!match);
 $('frame').textContent='第 '+(index+1)+' / '+g.moves.length+' 帧';
 $('seek').max=g.moves.length;$('seek').value=index+1;
 $('seek').setAttribute('aria-valuetext',$('frame').textContent);
 $('play').textContent=checking?'跳至结果':timer?'Ⅱ 暂停':'▶ 播放';
 $('seek').disabled=!!checking;
 slots.forEach((b,i)=>{
  b.hidden=i>=g.moves.length;b.disabled=!!checking;
  b.setAttribute('aria-pressed',String(i===index));
  b.classList.toggle('pass',g.won||!!checking&&i<=index&&B.equal(g.report[i],trial.local[i]));
 });
 side('report',left);side('local',right);
 window.replayScene(g.level,left,right);
 const [title,explain]=message();$('status').textContent=title;$('explain').textContent=explain;
 $('editor').hidden=!ed||!!checking;
 $('patches').hidden=ed?.type!=='insert';$('pair').hidden=ed?.type!=='order';$('dial').hidden=ed?.type!=='seed';
 if(ed){
   patches.forEach((b,i)=>b.setAttribute('aria-pressed',String(patch===ed.values[i])));
   $('sequence').textContent=B.describe(patch);$('seed').textContent='随机种子 '+patch[2];
 }
 $('message').toggleAttribute('data-game-result',g.won);
 $('hint').hidden=g.won;$('lock').hidden=!!ed||g.won;
 $('verify').hidden=!ed;$('verify').disabled=!patch||!!checking;
 $('next').hidden=!g.won;$('next').textContent=g.level===3?'查看成绩':'下一案';
 for(const id of ['hint','reset','cases','help','clientMode'])$(id).disabled=!!checking;
 save();
}
function stop(){clearInterval(timer);timer=0;slow=false}
function seek(i){
 if(checking)return;
 stop();index=i;notice=null;tip=0;render();
}
$('seek').oninput=e=>seek(Number(e.target.value)-1);
$('seek').onpointerdown=()=>{if(timer&&!checking){stop();render()}};
// Avoid synthetic click suppression after a native touch range drag. Only the
// time ruler owns the active finger; native keyboard and mouse paths remain.
let finger=null;
function scrub(event){
 const el=$('seek'),r=el.getBoundingClientRect();
 const touch=[...event.changedTouches].find(t=>t.identifier===finger);
 if(!touch)return;
 event.preventDefault();
 const f=Math.max(0,Math.min(1,(touch.clientX-r.left-8)/(r.width-16)));
 seek(Math.round(f*(g.moves.length-1)));
}
$('seek').addEventListener('touchstart',e=>{
 if(checking||finger!==null)return;
 finger=e.changedTouches[0].identifier;scrub(e);
},{passive:false});
$('seek').addEventListener('touchmove',scrub,{passive:false});
for(const event of ['touchend','touchcancel'])$('seek').addEventListener(event,e=>{
 if([...e.changedTouches].some(t=>t.identifier===finger))finger=null;
});
$('play').onclick=()=>{
 if(checking){finish();return}
 if(timer){stop();render();return}
 if(index===g.moves.length-1)index=0;
 notice=null;tip=0;
 timer=setInterval(()=>{index++;if(index>=g.moves.length-1)stop();render()},930);
 render();
};
function reset(level){
 stop();if(modal.open)modal.close();
 g=B.start(level);index=0;tip=0;trial=null;ed=null;found=[];notice=null;patch='';render();
}
$('lock').onclick=()=>{
 stop();tip=0;
 if(index===g.first){
  ed=B.editor(g);notice=null;patch=g.moves[index];render();
  $(ed.type==='insert'?'add0H':ed.type==='order'?'swap':'plus').focus({preventScroll:true});return;
 }
 notice=index<g.first?['这帧仍然吻合','向后查看，留意生命条下方的护盾数值。']:['已经错过第一处分歧','向前回看，找到两边刚刚开始不同的那一帧。'];render();
};
function edit(value){
 stop();patch=value;trial=B.preview(g,patch);index=g.first;notice=null;tip=0;render();
}
$('swap').onclick=()=>edit(ed.values[Number(patch===ed.values[0])]);
$('minus').onclick=()=>edit(ed.values[(ed.values.indexOf(patch)+5)%6]);
$('plus').onclick=()=>edit(ed.values[(ed.values.indexOf(patch)+1)%6]);
$('verify').onclick=()=>{
 stop();tip=0;notice=null;
 checking=B.verify(g,patch);trial=checking.trial;index=0;
 if(low.matches){finish();return}
 timer=setInterval(()=>{
  if(index===g.moves.length-1||!B.equal(g.report[index],trial.local[index]))finish();
  else {index++;render()}
 },265);
 render();$('play').focus({preventScroll:true});
};
function finish(){
 stop();
 const k=g.first;
 if(checking.accepted){
  found.push(patch);g=trial;ed=null;patch='';trial=null;
  if(g.won){index=g.moves.length-1;won.add(g.level)}
  else{index=k;notice=['第 '+(k+1)+' 帧已修复','后面又出现了分歧。继续找下一处开始不同的位置。']}
 }else{
  index=trial.first;
  notice=index===k?['这帧还没对上','比较两边的生命和护盾，再调整一次。']:['第 '+(index+1)+' 帧再次分歧','第一刀伤害吻合，但后面的暴击不同。再换一个种子。'];
 }
 checking=null;render();
 $(g.won?'next':ed?'verify':'lock').focus({preventScroll:true});
}
$('hint').onclick=()=>{stop();tip=tip%2+1;render()};
function popup(title){
 stop();render();sheet.replaceChildren();$('caption').textContent=title;modal.showModal();modal.scrollTop=0;
}
function choose(){
 popup('选择案件');
 if(clientMode){
  node('p',sheet,'选择案件会从头调查，已结案的记录保留。');
  C.tapes.forEach((t,i)=>{
   const b=node('button',sheet,(solved.has(i)?'✓ ':'')+(i+1)+' · '+t.title);
   b.id='tape'+i;b.onclick=()=>openTape(i);
  });
  return;
 }
 node('p',sheet,'重开案件会保留结案记录。');
 B.cases.forEach((v,i)=>{
  const b=node('button',sheet,(won.has(i)?'✓ ':'')+(i+1)+' · '+v.title);b.id='case'+i;b.onclick=()=>reset(i);
 });
}
$('cases').onclick=choose;
$('next').onclick=()=>g.level===3?choose():reset(g.level+1);
$('reset').onclick=()=>{
 popup('重查本案');node('p',sheet,'本案中的修复会清空。');
 const b=node('button',sheet,'从头重来');b.className='gold';b.id='confirm';b.onclick=()=>reset(g.level);
};
$('help').onclick=()=>{
 if(clientMode){
  popup('客户端侦查手册');
  for(const text of [
   '每刀都从满血开始。点「第 1 击」等按钮对比两边的冰盾。左侧或上方是 60 帧基准，另一边是本机。',
   '黄条是按住的时间，白线是画面刷新时刻。只在刷新时看按键，可能漏掉短按。松手那一刻已不算按住。',
   '冰盾动画从按下开始。第 4 格起盾，第 10 格消失。按 60 帧设计的动画若每次刷新只走一格，就会随帧率忽快忽慢。猫头顶的绿区是能挡刀的时间。',
   '选中第一刀漏挡，点一项修复，再点「跨帧率复验」。连点两次提示可看步骤。'
  ])node('p',sheet,text);
  return;
 }
 popup('侦探手册');
 for(const text of [
  '原战报来自模拟服务器。复算按已存的指令重放。点帧号，或在时间轴上拖动、按方向键。',
  '每只猫有 64 点生命。挥刀造成 10 点伤害，举盾增加 8 点护盾，吃鱼恢复 6 点生命。指令从左到右依次执行。',
  '星斩造成 8 点伤害，暴击时翻倍。第一次星斩设置种子，后续每次星斩都会推进同一条随机序列。',
  '锁定首个不同的帧，修复后点「重新验算」。连点两次提示可看步骤。'
 ])node('p',sheet,text);
};
// Client cases keep a separate record. Switching modes preserves a pending
// server edit in memory and never submits a fix for the other timeline.
const C=B.client,cKey='amao-frame-lab-v1',solved=new Set();
const ms=t=>Math.round(t*1000/120);
let clientMode=false,tape=0,rate=30,hit=0,flags,fix='',clue=0,result=null,slow=false;
const initial=i=>({queue:C.tapes[i].queue,clock:C.tapes[i].clock});
flags=initial(0);
function saveClient(){
 try{sessionStorage.setItem(cKey,JSON.stringify({tape,rate,hit,flags,done:[...solved]}))}catch{}
}
function restoreClient(){
 try{
  const v=JSON.parse(sessionStorage.getItem(cKey));
  if(!v||!Number.isInteger(v.tape)||!C.tapes[v.tape]||!C.rates.includes(v.rate)||
    ![0,1,2].includes(v.hit)||!Array.isArray(v.done))return;
  const start=initial(v.tape);
  if(!Object.keys(start).every(k=>typeof v.flags[k]==='boolean'&&(!start[k]||v.flags[k])))return;
  for(const i of v.done)if(Number.isInteger(i)&&C.tapes[i])solved.add(i);
  tape=v.tape;hit=v.hit;rate=v.rate;flags=v.flags;
 }catch{}
}
const reportBrief={...document.body.dataset};
function mode(client){
 if(checking)return;
 stop();slow=false;clientMode=client;
 Object.assign(document.body.dataset,client?{
  goal:'修好白雪漏挡的冰盾',
  start:'点三次攻击找首次漏挡',
  win:'三种帧率共挡住九刀'
 }:reportBrief);
 $('lab').hidden=client;$('frameLab').hidden=!client;
 $('clientMode').setAttribute('aria-pressed',String(client));
 $('serverMode').setAttribute('aria-pressed',String(!client));
 $('report').querySelector('b').textContent=client?'基准 60 帧':'原战报';
 $('local').querySelector('b').textContent=client?'本机':'复算';
 render();
}
$('clientMode').onclick=()=>mode(true);
$('serverMode').onclick=()=>mode(false);
function openTape(i){
 if(modal.open)modal.close();
 tape=i;hit=0;rate=C.tapes[i].rate;fix='';flags=initial(i);
 clientChange();$('strike1').focus({preventScroll:true});
}
function clientChange(){
 stop();slow=false;clue=0;result=null;renderClient();saveClient();
}
function frameFor(id,fps,rule,tick){
 const pose=C.trace(tape,fps,hit,rule,tick),el=$(id),clock=el.querySelectorAll('span');
 const hurt=pose.sample>=C.impact&&!pose.guard;
 clock[0].textContent='赤枫 64';
 clock[1].textContent='白雪 '+(hurt?'54':'64');
 el.querySelector('p').textContent=pose.label+(pose.sample<C.impact?'':hurt?' · 受伤 10':' · 挡住');
 return {pose,hp:[64,hurt?54:64],shield:[0,pose.guard?8:0],events:[{from:0,to:1,kind:'H'}]};
}
function showTick(tick){
 const left=frameFor('report',60,{queue:true,clock:true},tick);
 const right=frameFor('local',rate,flags,tick);
 window.replayScene(4+tape,left,right);
 $('cursor').style.left=(tick/C.impact*100)+'%';
}
function showRuler(pose){
 const start=hit*C.span,{down,up,period,next}=pose;
 $('tap').textContent='按住 '+ms(start+down)+'–'+ms(start+up)+' ms';
 const prev=next===down?next:next-period;
 $('sample').textContent=flags.queue?'已记录 '+ms(start+down)+' ms 的按键':
  '采样 '+(prev===next?'':ms(start+prev)+' / ')+ms(start+next)+' ms';
 $('pulse').style.left=down/C.impact*100+'%';
 $('pulse').style.width=(up-down)/C.impact*100+'%';
 $('dots').replaceChildren();
 for(let t=0;t<=C.impact;t+=period){
  const dot=node('i',$('dots'),'');dot.style.left=t/C.impact*100+'%';
  if(t>=down&&t<up)dot.className='on';
 }
}
function clientText(issue,pose){
 if(!issue)return ['结案 · 9 次格挡全通过','30、60、120 帧都接住了三刀。切换帧率或慢放，可以复查修好的时刻。'];
 if(result)return result;
 if(clue===2)return ['修复步骤 · '+issue.rate+' 帧','点「第 '+(issue.hit+1)+' 击」和「'+$(issue.fix==='queue'?'inputFix':'clockFix').textContent+'」，再点「跨帧率复验」。'];
 if(issue.rate!==rate)return ['这一档全挡住了','把本机切到 '+issue.rate+' 帧，找第一次漏挡。只改帧率不能修复其他设备。'];
 if(clue)return ['线索 · 第 '+(issue.hit+1)+' 击',issue.fix==='queue'?'黄条落在两次采样之间。怎样才能记住短按？':'按键收到了，冰盾却没赶上。动画应该跟刷新次数走，还是跟时间走？'];
 if(pose.cause==='queue')return ['短按消失了','下次采样时按键已经松开。选择一项修复，再跨帧率复验。'];
 if(pose.cause==='clock')return [pose.phase<8?'冰盾还没抬起':'冰盾提前消失','每次刷新只走一格。第 4 到 9 格能挡刀，命中时走到了第 '+Math.floor(pose.phase/2)+' 格。'];
 return ['找到第一次漏挡','切换三次攻击，对比白雪的冰盾。选中第一次受伤的那一击，再修复。'];
}
function renderClient(){
 const t=C.tapes[tape],issue=C.diagnose(tape,flags,rate),pose=C.trace(tape,rate,hit,flags);
 $('name').textContent='第 '+(tape+1)+' 案 · '+t.title;
 $('cases').textContent='案件 '+solved.size+'/3';
 $('match').textContent=pose.guard?'两边都挡住了':'本机漏挡';
 $('match').classList.toggle('diff',!pose.guard);
 $('local').querySelector('b').textContent='本机 '+rate+' 帧';
 $('cPlay').textContent=slow?'跳至命中':'▶ 慢放';
 C.rates.forEach(r=>$('fps'+r).setAttribute('aria-pressed',String(rate===r)));
 t.taps.forEach((_,i)=>{
  const b=$('strike'+(i+1));
  b.textContent='第 '+(i+1)+' 击 · '+ms(C.span*i+C.impact)+' ms';
  b.setAttribute('aria-pressed',String(hit===i));
 });
 showTick(C.impact);showRuler(pose);
 const [head,note]=clientText(issue,pose);
 $('finding').textContent=head;$('reason').textContent=note;
 $('fixes').hidden=$('cHint').hidden=$('cCheck').hidden=!issue;$('cRetry').hidden=$('cNext').hidden=!!issue;
 $('diagnosis').toggleAttribute('data-game-result',!issue);
 $('cNext').textContent=tape===2?'查看案件':'下一案 ▶';
 $('inputFix').setAttribute('aria-pressed',String(fix==='queue'));
 $('clockFix').setAttribute('aria-pressed',String(fix==='clock'));
}
function setFix(k){fix=k;clientChange()}
$('inputFix').onclick=()=>setFix('queue');
$('clockFix').onclick=()=>setFix('clock');
C.rates.forEach(r=>$('fps'+r).onclick=()=>{rate=r;clientChange()});
for(let i=0;i<3;i++)$('strike'+(i+1)).onclick=()=>{hit=i;clientChange()};
$('cPlay').onclick=()=>{
 if(slow){clientChange();return}
 clientChange();slow=true;$('cPlay').textContent='跳至命中';
 let tick=0;showTick(tick);
 timer=setInterval(()=>{
   tick+=low.matches?4:1;
   if(tick>=C.impact)clientChange();else showTick(tick);
 },low.matches?210:65);
};
$('cHint').onclick=()=>{stop();slow=false;clue=clue%2+1;result=null;renderClient()};
$('cCheck').onclick=()=>{
 stop();slow=false;clue=0;
 const issue=C.diagnose(tape,flags,rate);
 if(!issue)return;
 const updated=C.correct(tape,flags,rate,hit,fix);
 if(issue.rate!==rate){
  rate=issue.rate;
  result=['换一档就漏挡了','已切到 '+rate+' 帧。找出这台设备第一次没挡住的刀。'];
 }else if(hit!==issue.hit){
  result=hit>issue.hit?['前面还有一次漏挡','向前看，找到第一刀没挡住的时刻。']:['这一击挡住了','接着查看下一击，找出第一刀漏挡。'];
 }else if(!fix)result=['还没选方案','选「记录按键事件」或「动画按时间走」，再复验。'];
 else if(!updated)result=issue.fix==='queue'?['还是没收到按键','动画只能播放收到的指令。先找回丢掉的短按。']:['冰盾仍然错位','按键已经收到了，检查动画每秒推进的格数。'];
 else{
  flags=updated;fix='';
  const remaining=C.diagnose(tape,flags,rate);
  if(!remaining){solved.add(tape);result=null}
  else{
   rate=remaining.rate;
   result=[issue.fix==='queue'?'已找回短按 · 仍有漏挡':'动画已校准 · 仍有漏挡','切到 '+rate+' 帧，继续排查第一次漏挡的原因。'];
  }
 }
 renderClient();saveClient();if($('cCheck').hidden)$('cNext').focus({preventScroll:true});
};
$('cRetry').onclick=()=>openTape(tape);
$('cNext').onclick=()=>tape===2?choose():openTape(tape+1);
document.addEventListener('keydown',e=>{if(e.repeat&&(e.key==='Enter'||e.key===' '))e.preventDefault()});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&timer&&!checking){stop();render()}});
restore();restoreClient();
for(const id of ['modes','cases','help'])$(id).hidden=false;
document.querySelector('main').hidden=false;
mode(location.hash==='#client'||window.name==='amao-client');
})();
