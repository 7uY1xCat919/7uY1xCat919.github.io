(function(){
'use strict';
const F=window.MineEngine,$=id=>document.getElementById(id),draw=window.MineScene.build($('mine'));
const reduced=matchMedia('(prefers-reduced-motion: reduce)'),storage='amao.mine.wins';
let states,actions,stage,s,previous,began=0,raf,last=0,completed=[];
try{
  const saved=JSON.parse(sessionStorage.getItem(storage));
  completed=F.levels.map((_,i)=>saved?.[i]===true);
}catch{}
function node(tag,text='',cls=''){
  const el=document.createElement(tag);el.className=cls;el.textContent=text;return el;
}
function init(i){
  stage=F.levels[i];s=F.start(i);previous=s;states=[s];actions=[];render();
}
function perform(id){
  if(!F.choices(s).includes(id))return;
  previous=s;s=F.advance(s,id);states.push(s);actions.push(id);began=performance.now();
  if(s.result==='win'){
    completed[s.level]=true;
    try{sessionStorage.setItem(storage,JSON.stringify(completed))}catch{}
  }
  render();
}
function back(n){
  if(n>actions.length)return;
  states.length-=n;actions.length-=n;previous=s=states.at(-1);began=0;render();
}
function frame(now){
  const ratio=reduced.matches?1:Math.min(1,Math.max(0,(now-began)/440));
  if(!last||now-last>=40){
    draw(s,previous,now,ratio,reduced.matches);last=now;
  }
  if(!reduced.matches&&!$('dialog').open&&!document.hidden)raf=requestAnimationFrame(frame);
}
function describe(r){return F.ores[r.ore]+' · '+F.teams[r.team]+' '+r.gen+' 号证'}
const rails=F.ores.map((ore,i)=>{
  const panel=node('div','','shaft'),row=node('div','','row'),head=node('h3',ore),status=node('strong');
  const bars=node('div','','bars'),info=node('p'),commands=node('div','','commands');
  row.append(head,status);
  for(let k=0;k<4;k++)bars.append(node('i'));
  const buttons=[F.code(i,0),F.code(i,1),'renew'+i].map((id,k)=>{
    const b=node('button','',k===2?'renew':'');b.id=id;b.onclick=()=>perform(id);
    commands.append(b);return b;
  });
  panel.append(row,bars,info,commands);$('rails').append(panel);
  return {panel,status,bars,info,commands,buttons};
});
function lane(i){
  const {panel,status,bars,info,commands,buttons}=rails[i],j=s.jobs[i];
  const active=j&&F.current(s,i),left=active?j.until-s.now:0;
  const busy=s.carts.filter(c=>c.ore===i),gate=s.inbox.length>0;
  panel.classList.toggle('closed',!j);panel.classList.toggle('ready',!!j?.delivered);
  [...bars.children].forEach((el,k)=>el.classList.toggle('lit',j?.delivered||k<left));
  commands.hidden=!j||j.delivered||gate||!!s.result;
  if(!j){
    status.textContent='封存';info.textContent='第三班开放双轨';return;
  }
  status.textContent=j.delivered?'已收 1 车':active?F.teams[j.team]+' '+j.gen+' 号证 · 余 '+left+' 分':j.gen?'旧证已到期':'等待派车';
  const carts=busy.map(c=>F.teams[c.team]+(c.lost?'失联':(c.eta-s.now)+' 分回站'));
  info.textContent=j.delivered?'第 '+j.gen+' 号证已核销':active?'第 '+j.until+' 分到期 · '+(carts.join(' / ')||'已回站'):carts.join(' / ')||'派车签发 3 分钟矿证';
  const allowed=F.choices(s);
  buttons.forEach((b,k)=>{
    const n=stage.runs[i][k];
    b.hidden=k===2?!active:active;
    b.disabled=!allowed.includes(b.id);
    b.textContent=k===2?(F.offline(s,i)?'失联，无法续期':'续期 +2 分 · 剩 '+s.fuel+' 次'):
      F.teams[k]+(!n?'休息':F.busy(s,k)?'出车中':' · '+n+' 分');
  });
}
function message(){
  if(s.result==='win')return ['本班结清！','已入库 '+s.jobs.length+' 车。所有旧回执都处理完了，可以打开账本复盘。'];
  if(s.result)return ['交付中断',F.reasons[s.result]+' 可撤销或看提示。'];
  if(s.inbox.length)return ['验收不耗时','核对队伍、证号和剩余时间。只收当前有效矿证的第一份回执。'];
  if(s.jobs.every(j=>j.delivered))return ['还没交班','按「前进 1 分」查完迟到的回执，避免重复入库。'];
  const risk=s.carts.find(c=>F.current(s,c.ore)&&!c.lost&&c.eta>=s.jobs[c.ore].until);
  if(risk)return [F.teams[risk.team]+'会赶不上','到期那一刻矿证就失效。续期能把到期时间推迟 2 分钟。'];
  if(s.jobs.some((j,i)=>!j.delivered&&j.gen&&!F.current(s,i)))return ['可以换队了','旧证已失效。派空闲队伍接管，会得到新证号。'];
  if(s.carts.some(c=>c.lost))return ['失联不等于到期','旧队可能还在干活。矿证到期前不能把同一单交给别人。'];
  return [s.carts.length?'矿车出发了':'点矿轨下的队伍派车','派车、续期或前进各耗 1 分钟。按钮上的时间是矿车往返用时。'];
}
function render(){
  const win=s.result==='win';
  $('title').textContent='0'+(s.level+1)+' · '+stage.name;
  $('timer').textContent=s.now>stage.limit?'关井查账':'第 '+s.now+'/'+stage.limit+' 分';
  $('score').textContent='入库 '+s.jobs.filter(j=>j.delivered).length+'/'+s.jobs.length;
  $('story').textContent=stage.story;
  lane(0);lane(1);
  $('gate').hidden=!s.inbox.length||!!s.result;
  $('receipt').textContent=s.inbox.length?'回执 · '+describe(s.inbox[0]):'';
  $('wait').disabled=!!s.inbox.length&&!s.result;
  $('wait').textContent=win?(s.level===F.levels.length-1?'回到首班':'下一班'):s.result?'退回一步':'前进 1 分';
  $('undo').disabled=!actions.length;$('hint').disabled=win;
  const [head,tip]=message();$('head').textContent=head;$('tip').textContent=tip;
  cancelAnimationFrame(raf);last=0;frame(performance.now());
}
function modal(title){
  const box=$('content');box.replaceChildren();$('caption').textContent=title;
  $('dialog').showModal();return box;
}
function hint(){
  const move=F.assist(states),box=modal('矿长提示');
  const before=states[states.length-1-move.back],id=move.id;
  if(move.back)box.append(node('b','现在已无法按时交货，撤销 '+move.back+' 步还能挽回。'));
  const why=before.inbox.length?F.reasons[F.validate(before)]:
    id.startsWith('send')?'留足往返时间。证号随每次接管递增，之前的矿证都作废。':
    id.startsWith('renew')?'到站时间必须早于到期时间。趁还联络得上，花一次续期机会。':
    '暂时不用派单，让矿车再前进一分钟。';
  box.append(node('p',why));
  const detail=node('details'),btn=node('button','按建议操作','gold');
  const which=id.startsWith('send')?'在'+F.ores[id[4]]+'轨点「'+F.teams[id[5]]+' · '+stage.runs[id[4]][id[5]]+' 分」':id.startsWith('renew')?'点'+F.ores[id[5]]+'轨的「续期 +2 分」':'点「'+F.label(id)+'」';
  detail.append(node('summary','看这一步怎么做'),node('p',(move.back?'撤销后，':'')+which+'。'),btn);
  btn.onclick=()=>{$('dialog').close();if(move.back)back(move.back);perform(id)};
  box.append(detail);
}
function ledger(){
  const box=modal('矿井账本');
  box.append(node('b',stage.name+' · 剩余续期 '+s.fuel+' 次'));
  if(stage.lost)box.append(node('p','第 0 分　橘队领蓝晶 1 号证，第 1 分失联。'));
  if(!actions.length)box.append(node('p','本班还没有新操作。'));
  actions.forEach((id,i)=>{
    const old=states[i],next=states[i+1],r=old.inbox[0];
    let text=F.label(id);
    if(r)text+=' · '+describe(r)+'。'+F.reasons[F.validate(old)];
    else if(id!=='wait'){
      const j=next.jobs[Number(id.startsWith('renew')?id[5]:id[4])];
      text+=' · '+j.gen+' 号证，第 '+j.until+' 分到期。';
    }
    box.append(node('p','第 '+old.now+' 分　'+text,'line'));
  });
}
function levels(){
  const box=modal('矿工排班 · '+completed.filter(Boolean).length+' / 4');
  F.levels.forEach((entry,i)=>{
    const b=node('button','0'+(i+1)+'　'+entry.name+' · '+entry.limit+' 分钟'+(completed[i]?'　✓':''),i===s.level?'mint':'');
    b.onclick=()=>{$('dialog').close();init(i)};box.append(b);
  });
  box.append(node('p','选班将从头开始。当前标签页会记住通关标记。'));
}
function help(){
  const box=modal('矿车调度手册');
  for(const line of [
    '在关井前收齐每条开放矿轨的一车货，再核对所有回执。每分钟只能派一队、续一次矿证，或者等车前进。矿轨下的数字是往返用时。',
    '每次派车签发一张 3 分钟矿证。第 0 分派车，第 3 分证就失效。续期会把到期时间推迟 2 分钟，两个矿区共用续期次数。',
    '旧队失联后无法续期。等旧证到期，才能让空闲队接管。旧队可能仍在路上，回站时务必核对证号。',
    '验收不耗时间。只接收本矿区当前有效证号的第一次交付。旧证、到期证、重复回执都要退回。逾期后只允许核查回执，不再开工。',
    'Tab 选择，回车确认。N 前进，Z 撤销。账本保留当前分支的派单和回执。'
  ])box.append(node('p',line));
}
$('wait').onclick=()=>s.result==='win'?init((s.level+1)%4):s.result?back(1):perform('wait');
$('accept').onclick=()=>perform('accept');$('reject').onclick=()=>perform('reject');
$('undo').onclick=()=>back(1);$('reset').onclick=()=>init(s.level);
$('help').onclick=help;$('levels').onclick=levels;$('log').onclick=ledger;$('hint').onclick=hint;
$('dialog').onclose=render;
document.addEventListener('keydown',e=>{
  if(e.repeat||e.ctrlKey||e.altKey||e.metaKey||$('dialog').open)return;
  if(e.key.toLowerCase()==='z')back(1);
  if(e.key.toLowerCase()==='n')perform('wait');
});
document.addEventListener('visibilitychange',render);
reduced.addEventListener('change',render);
$('field').closest('main').hidden=false;init(0);
})();
