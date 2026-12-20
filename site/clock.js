(function(){
'use strict';
const F=window.ClockEngine,$=id=>document.getElementById(id),draw=window.ClockScene.build($('village'));
const reduced=matchMedia('(prefers-reduced-motion: reduce)'),storeKey='amao.clock.wins';
let level,ch,queue,history,sim,index,checked,playing,finished,runStart,played=0,last=0,raf;
const interval=900;
let medals=[];
try{
  const saved=JSON.parse(sessionStorage.getItem(storeKey));
  medals=F.chapters.map((_,i)=>saved?.[i]===true);
}catch{}
function make(tag,text='',cls=''){
  const el=document.createElement(tag);el.textContent=text;el.className=cls;return el;
}
const tickets=F.chapters[0].events.map((_,id)=>{
  const button=make('button','','ticket');
  button.id='event'+id;button.onclick=()=>select(id);$('events').append(button);
  return button;
});
function edit(){
  sim=null;index=-1;finished=false;playing=false;played=0;
}
function init(i){
  level=i;ch=F.chapters[i];checked=false;queue=[];history=[];
  edit();render();
}
function change(next){
  history.push(queue);queue=next;edit();render();
}
function select(id){
  if(playing)return;
  change(F.toggle(ch,queue,id));
}
function undo(){
  if(playing||!history.length)return;
  queue=history.pop();edit();render();
}
function earned(){
  medals[level]=true;
  try{sessionStorage.setItem(storeKey,JSON.stringify(medals))}catch{}
}
function start(){
  if(finished){
    if(sim.won)init((level+1)%F.chapters.length);
    else {edit();render()}
    return;
  }
  const now=performance.now();
  if(playing){
    played=now-runStart;playing=false;
  }else{
    if(!sim){
      sim=F.simulate(ch,queue);index=0;played=0;
    }
    playing=true;runStart=now-played;
  }
  render();
}
function settle(){
  if(!sim||finished)return;
  finished=true;playing=false;index=sim.frames.length-1;
  if(sim.won)earned();
  render();
}
function stateAt(){
  return index<0?null:sim.frames[index];
}
function frame(now){
  // A frame timestamp may precede a click handled later in that same paint.
  const t=playing?Math.max(0,now-runStart):played;
  if(playing){
    const next=Math.floor(t/interval);
    if(next>=sim.frames.length){settle();return}
    if(next!==index){index=next;render();return}
  }
  if(!last||now-last>=45){
    const here=stateAt()?.at??ch.now;
    const next=sim?.frames[index+1]?.at??here;
    const progress=playing&&!reduced.matches?Math.max(0,Math.min(1,t/interval-index)):0;
    draw({level,minute:here+(next-here)*progress,at:now,playing,pulse:playing&&progress<.5,
      reduce:reduced.matches,done:!!(finished&&sim.won)});
    last=now;
  }
  if(playing||(!reduced.matches&&!$('dialog').open&&!sim)||(!reduced.matches&&finished&&sim.won&&!$('dialog').open))
    raf=requestAnimationFrame(frame);
}
function guide(){
  const current=stateAt();
  if(finished&&sim.won)return ['钟声准时响起！','补办了 '+queue.length+' 场，其余 '+(tickets.length-queue.length)+' 场按规则跳过。复盘里可以核对每一场。'];
  if(current){
    const e=ch.events[current.id],title='第 '+(current.id+1)+' 张 · '+e.region+e.name;
    if(current.code)return [title+' 没办成',F.causes[current.code]+' '+F.explain(ch,e)];
    return [(playing?'敲钟中':'已暂停')+' · '+title,F.explain(ch,e)+' 实际 '+F.time(current.at)+' 开场。'];
  }
  if(!queue.length)return ['按补办顺序点选场次','只补复机时已到点、未过期且没办过的场次。最晚一刻也能开场。'];
  const id=queue.at(-1),e=ch.events[id];
  const scheduled=ch.now+(queue.length-1)*F.cost;
  return ['第 '+(id+1)+' 张 · 排在 '+F.time(scheduled),F.explain(ch,e)+' 再点一次可取下。'];
}
function render(){
  const current=stateAt();
  const win=finished&&sim.won;
  $('title').textContent='第 '+(level+1)+' 班 · '+ch.title;
  $('time').textContent=(sim?'敲钟 ':'复机 ')+F.time(current?.at??ch.now);
  $('story').textContent=ch.story;
  tickets.forEach((button,id)=>{
    const e=ch.events[id],pos=queue.indexOf(id),picked=pos>=0;
    const title=make('b');
    title.append(make('i',String(id+1)),document.createTextNode(e.name));
    const label=make('small',e.region+' · 宽限'+e.grace+'分');
    const done=sim&&sim.frames.slice(0,index+1).some(f=>f.id===id&&!f.code);
    const issue=current?.id===id&&current.code;
    const status=issue?'待调整':done?'已敲钟':picked?'第 '+(pos+1)+' 响':checked&&e.stamp?'已办过':checked?'未办':e.stamp==='lost'?'回执丢失':'点选补办';
    button.replaceChildren(title,make('strong',e.label),label,make('span',status));
    button.disabled=!!playing;
    button.classList.toggle('live',!!(sim&&!finished&&current?.id===id));
    button.classList.toggle('failed',!!issue);button.classList.toggle('done',!!done);
    button.setAttribute('aria-pressed',String(picked));
    button.title=F.explain(ch,e);
  });
  $('order').replaceChildren();
  for(let i=0;i<tickets.length;i++){
    const item=make('li','','slot');
    item.classList.toggle('empty',i>=queue.length);
    item.append(make('i',queue[i]===undefined?'·':String(queue[i]+1)));
    const when=F.time(ch.now+i*F.cost);
    item.append(make('small',when.slice(-5)));
    item.classList.toggle('playing',!!sim&&i===index&&i<queue.length);
    item.title='第 '+(i+1)+' 响 · '+when;
    item.setAttribute('aria-label',item.title+(queue[i]===undefined?' 空位':' 第 '+(queue[i]+1)+' 张'));
    $('order').append(item);
  }
  const [head,text]=guide();
  $('head').textContent=head;$('tip').textContent=text;
  $('run').textContent=win?(level===F.chapters.length-1?'回到首班':'下一班'):finished?'再调整':playing?'暂停':sim?'继续敲钟':'敲钟试跑';
  $('reset').disabled=!!(playing||(!queue.length&&!sim));
  $('undo').disabled=!!(playing||!history.length);
  $('review').textContent=sim&&!finished?'看结果':'复盘';
  $('review').setAttribute('aria-haspopup',sim&&!finished?'false':'dialog');
  $('hint').disabled=!!win;
  cancelAnimationFrame(raf);last=0;frame(performance.now());
}
function modal(title){
  if(playing){played=performance.now()-runStart;playing=false}
  const box=$('content');box.replaceChildren();$('caption').textContent=title;
  $('dialog').showModal();render();return box;
}
function handover(){
  checked=true;
  const box=modal('交接簿 · '+F.time(ch.now)+' 复机');
  box.append(make('p','按活动、区服和原定时刻核对公会记录。回执丢失也能从这里确认有没有办过。'));
  for(const e of ch.events){
    const row=make('div','','line');
    row.append(make('b',(e.id+1)+' · '+e.region+e.name+'　'+(e.stamp?(e.stamp==='lost'?'已办，回执丢失':'已办'):'未办')),make('p',F.explain(ch,e)));
    box.append(row);
  }
}
function review(){
  if(sim&&!finished){settle();return}
  const box=modal('补办复盘');
  const test=sim||F.simulate(ch,queue);
  box.append(make('b',test.won?'这份顺序能补齐全部场次。':'从复机时刻开始试跑，遇到第一处问题就停下。'));
  test.frames.forEach(({id,at,code})=>{
    const row=make('div','','line'),e=ch.events[id];
    row.append(make('b',F.time(at)+'　'+(id+1)+' · '+e.region+e.name),
      make('p',code?F.causes[code]:'已补办，最晚可在 '+F.time(e.until)+' 开始。'));
    box.append(row);
  });
  if(test.won)for(const e of ch.events){
    const skip=F.reason(ch,e);
    if(skip)box.append(make('p',(e.id+1)+' · '+e.region+e.name+'　'+F.causes[skip],'line'));
  }
}
function hints(){
  const tip=F.hint(ch,queue),box=modal('钟楼学徒的提示');
  if(!tip){box.append(make('p','当前排班已经合适，敲钟试跑吧！'));return}
  const e=ch.events[tip.id];
  box.append(make('b',tip.why));
  box.append(make('p','把每场的当地时间换算成钟楼时间，加上宽限就是最晚开场时刻。第一响在复机时，每下一响再加 2 分钟。'));
  const detail=make('details'),answer=(tip.remove?'取下':'选中')+'第 '+(tip.id+1)+' 张';
  const button=make('button',answer,'gold');
  detail.append(make('summary','看具体场次'),make('p',answer+' · '+e.region+e.name+'。'+F.explain(ch,e)),button);
  button.onclick=()=>{$('dialog').close();select(tip.id);tickets[tip.id].focus()};
  box.append(detail);
}
function help(){
  const box=modal('守钟人手册');
  const lines=[
    '停机后，部分公会活动没能按时开始。钟楼恢复时，正常排班会接管未来场次。只需补办复机时已到点、未过期、没办过的场次。',
    '每张票上的数字是编号，时间是当地的计划时间。西港比钟楼慢 1 小时，东湾快 1 小时。「昨」「明」相对复机时钟楼的日期。交接簿列有对应的钟楼时间和办理记录。',
    '原定时刻加上宽限就是最晚开场时间。例如 08:08 的场次宽限 12 分钟，08:20 敲钟仍有效，08:22 就晚了。',
    '按希望补办的顺序点票，再点一次就能取下。首响从复机时开始，之后每隔 2 分钟一响。可以反复试跑，复盘不会改变原有记录。',
    '数字键 1 到 6 选票，R 试跑或暂停，Z 撤销。通关标记只保存在当前标签页。'
  ];
  lines.forEach(text=>box.append(make('p',text)));
}
function chapters(){
  const box=modal('守钟排班 · '+medals.filter(Boolean).length+' / '+F.chapters.length);
  F.chapters.forEach((chapter,i)=>{
    const button=make('button','第 '+(i+1)+' 班 · '+chapter.title+'　'+F.time(chapter.now)+(medals[i]?'　✓':''),i===level?'accent':'');
    button.onclick=()=>{$('dialog').close();init(i)};box.append(button);
  });
  box.append(make('p','选班会重新开始这一班。已通过的班次仍然保留。'));
}
$('chapters').onclick=chapters;$('book').onclick=handover;$('help').onclick=help;
$('run').onclick=start;$('undo').onclick=undo;$('reset').onclick=()=>change([]);
$('hint').onclick=hints;$('review').onclick=review;$('dialog').onclose=render;
document.addEventListener('keydown',e=>{
  if(e.repeat||e.ctrlKey||e.metaKey||e.altKey||$('dialog').open)return;
  if(/^[1-6]$/.test(e.key))select(Number(e.key)-1);
  if(e.key.toLowerCase()==='z')undo();
  if(e.key.toLowerCase()==='r')start();
});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&playing)start()});
reduced.addEventListener('change',render);
$('tower').closest('main').hidden=false;init(0);
})();
