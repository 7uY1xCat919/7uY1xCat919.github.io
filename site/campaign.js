(function(){
'use strict';
const $=id=>document.getElementById(id),E=window.CampaignEngine,draw=window.CampaignScene.build($('sky'));
const storage='amao.campaign.last.v1',dialog=$('dialog'),trace=$('trace');
let history,s,previous=null,last=null;
try{
  const v=JSON.parse(sessionStorage.getItem(storage));
  if(v&&[41,42].includes(v.east)&&['补报','快照'].includes(v.route)&&typeof v.winner==='string'&&[2,3].includes(v.turns))last=v;
}catch{}
function el(tag,text,cls){
  const n=document.createElement(tag);n.textContent=text;if(cls)n.className=cls;return n;
}
function button(id,label,fn){
  const b=el('button',label);b.id=id;b.onclick=fn;return b;
}
function begin(team){
  previous=last;
  history=team?history.slice(0,3):[E.start()];
  s=history.at(-1);render();
  if(team)$('hit').focus();
}
function play(id){
  const next=E.advance(s,id);if(next===s)return;
  const focus=document.activeElement.id===id;
  if(!next.warning)history.push(next);
  const landed=s.frames.length<next.frames.length;
  s=next;
  if(s.stage==='done'){
    last=E.summary(s);
    try{sessionStorage.setItem(storage,JSON.stringify(last))}catch{}
  }
  render(landed);
  if(focus){
    const control=$(id);
    (control&&!control.disabled&&!control.hidden?control:$('actions').querySelector('button:enabled'))?.focus({preventScroll:true});
  }
}
function card(id,label,sub){
  const b=button(id,'',()=>play(id));b.append(el('b',label),el('span',sub));
  $('actions').append(b);return b;
}
function stage(title,meter,task,record,note){
  $('title').textContent=title;$('meter').textContent=meter;
  $('task').textContent=task;trace.textContent=record;
  $('note').textContent=s.warning||note;
}
function oldReport(a){
  return a.turns+' 帧 · 缺 '+a.gap+' 条 · '+a.route+' '+a.duration+' 拍 · '+a.winner+'获奖';
}
function comparison(){
  if(!last||!previous||previous.east!==last.east)return '';
  const dt=last.turns-previous.turns,dr=last.duration-previous.duration;
  if(!dt&&!dr)return '';
  const fight=dt===0?'战斗用时相同':(dt>0?'晚 ':'早 ')+Math.abs(dt)+' 帧击败首领';
  const recovery=dr===0?'重连用时相同':'重连'+(dr>0?'多花 ':'节省 ')+Math.abs(dr)+' 拍';
  return '同一支队伍，这次'+fight+'，'+recovery+'。'+(last.winner!==previous.winner?'尾刀也换人了。':'');
}
function frame(){
  const cost=E.queue(s),t=s.frames.length+1;
  stage('第 '+t+' 帧 · 岩羽王','首领生命 '+s.hp+' / '+E.boss,
    '本帧 10 ms。队长主攻必选，余下时间可让队友助攻，也可发出最早的一条战报。','',
    s.hp<=24?'主攻已经足够击败首领。勾选「写战报」可以少积一条。':'每次攻击产生一条战报。助攻能更快取胜，但会给掉线重连留下更多缺口。');
  const info=el('div','','segment');
  info.append(el('strong',cost.ms+' / '+E.limit+' ms',cost.ms>E.limit?'active':''),el('span','已收战报 '+s.ack+' · 积压 '+E.backlog(s)+' 条'));
  const bar=el('div','','ticks');bar.setAttribute('aria-hidden','true');
  for(const job of cost.picked)for(let i=0;i<job.ms&&bar.children.length<10;i++)bar.append(el('i','','j'+job.k));
  while(bar.children.length<10)bar.append(el('i',''));
  trace.append(info,bar);
  E.keys.forEach((key,i)=>{
    const b=card(key,['主攻','助攻','写战报'][i],['6 ms · 伤 24','4 ms · 伤 12','4 ms · 发 1 条'][i]);
    b.disabled=i===1&&s.hp<=24;
    b.setAttribute('aria-pressed',String(!!(s.mask&(1<<i))));
  });
}
function dropped(){
  const r=E.reconnect(s);
  stage('打赢了，却掉线了','缺 '+r.gap+' 条',
    '最后收到 '+s.ack+' 号。战后多了一条结算记录。服务器只保留 '+r.oldest+' 到 '+r.latest+' 号，选最快可行的恢复方式。','',
    '从 '+r.first+' 号开始，金色可补，划线已过期。要按顺序补齐，才能认出尾刀得主。');
  const chips=el('div','','events');
  for(let i=r.first;i<=r.latest;i++){
    const stale=i<r.oldest;
    const chip=el('span',i,stale?'stale':'active');
    chip.setAttribute('aria-label',i+' 号'+(stale?'已过期':'可补报'));chips.append(chip);
  }
  trace.append(chips);
  card('resume','连续补报','每条 1 拍');
  card('snapshot','完整快照',E.snapshotCost+' 拍取全部');
}
function render(landed=false){
  const {stage:now}=s;
  const index=['map','team','fight','reconnect','mail','receipt','done'].indexOf(now);
  const done=now==='done';
  Array.from($('trail').children).forEach((li,i)=>{
    li.className=i<Math.min(index,done?5:4)?'past':'';
    if(!done&&i===Math.min(4,index))li.setAttribute('aria-current','step');else li.removeAttribute('aria-current');
  });
  $('undo').disabled=history.length<2||done;
  $('run').hidden=now!=='fight';$('hint').hidden=done;
  $('report').className='row '+(s.warning?'warn':done?'done':'');
  $('actions').replaceChildren();
  if(now==='map'){
    stage('两位阿橘搬新家','双城合服',
      '东港和西湾各有一位 7 号阿橘。先给东港选新门牌，西湾住另一间。',
      '蓝巾 · 东港 7 号　　红巾 · 西湾 7 号',
      previous?'上局 · '+oldReport(previous):'两种安排都能赢。记住新门牌，后面要靠它组队、寄奖品。');
    for(const n of [41,42])card('map'+n,'东港住 '+n+' 号','西湾住 '+(83-n)+' 号');
  }else if(now==='team'){
    stage('给云朵会选队长','两人出战',
      '会旗的主人是原东港 7 号。两位阿橘都会参战，把会旗交给她负责主攻。','',
      '队长负责主攻，另一位可以助攻。打出最后一击的人能收到唯一的星羽奖章。');
    trace.textContent='东港 7 → '+E.number(s,E.east)+' 号　　西湾 7 → '+E.number(s,E.west)+' 号';
    for(const n of [41,42])card('lead'+n,E.identity(s,n),'交给她带队');
  }else if(now==='fight')frame();
  else if(now==='reconnect')dropped();
  else if(now==='mail'){
    stage('投递星羽奖章',(s.route==='resume'?'补报':'快照')+' · '+s.duration+' 拍',
      '战况已同步。把唯一的奖章寄给尾刀得主。','尾刀 · '+E.identity(s,s.winner)+'　结算 '+s.ack+' 号',
      '两位阿橘原先都是 7 号。打出最后一击的人可能是队长，也可能是助攻。');
    for(const n of [41,42])card('mail'+n,E.identity(s,n),s.leader===n?'队长':'队员');
    card('mail7','旧 7 号','原始编号');
  }else if(now==='receipt'){
    stage('回执没有回来','等待确认',
      '投递请求已经发出，但你没收到回执。怎样确认得主收到奖章，又不会多寄一份？',
      '原单 A07　收件人 · '+E.identity(s,s.winner),
      '按原单号重试会查到第一次的投递结果。换单号有可能被当成另一份奖励。');
    card('retry','重试 A07','沿用原单');card('fresh','新开 B08','重新发放');
  }else{
    stage('首战告捷！','奖章 × '+s.inbox.length,'本局 · '+oldReport(last),
      previous?'上局 · '+oldReport(previous):'首封邮件 A07 已送达。重试查到旧回执，奖章只发了一次。',
      comparison()||(s.route==='snapshot'?'保留队伍再战，试试每帧主攻并写战报，比较两局的恢复时间。':'保留队伍再战，试试连续两帧主攻加助攻，看看谁拿尾刀。'));
    card('again','原队再战','只改排程').onclick=()=>begin(true);
    card('review','查看复盘','逐帧对照').onclick=review;
  }
  draw(s,landed);
}
function open(title,...items){
  $('caption').textContent=title;
  $('content').replaceChildren(...items.map(item=>typeof item==='string'?el('p',item):item));
  dialog.showModal();dialog.scrollTop=0;
}
function review(){
  const rows=[];
  if(s.stage!=='map')rows.push('合服　东港 7 → '+E.number(s,E.east)+' 号，西湾 7 → '+E.number(s,E.west)+' 号。');
  if(s.leader)rows.push('组队　队长 '+E.identity(s,s.leader)+'，队员 '+E.identity(s,s.mate)+'。');
  for(const f of s.frames)rows.push('第 '+f.frame+' 帧　主攻'+(f.mask&2?' + 助攻':'')+(f.mask&4?' + 写战报':'')+' · '+f.ms+' ms。首领余血 '+f.hp+'，积压 '+f.pending+' 条。');
  if(s.records.length)rows.push(s.records.map(e=>'战报 '+e.id+' · '+E.identity(s,e.by)+(e.seal?' 尾刀结算':' 造成 '+e.damage+' 伤害')).join('。'));
  if(!s.hp){
    const r=E.reconnect({...s,ack:s.offlineAt??s.ack});
    rows.push('断线　缺 '+r.first+' 到 '+r.latest+' 号，只保留最后 '+E.retain+' 条。'+(s.route?(s.route==='resume'?'逐条补报':'装载快照')+'用了 '+s.duration+' 拍。':'等待重连。'));
  }
  if(s.stage==='done')rows.push('发奖　A07 → '+E.identity(s,s.winner)+'。重试沿用同一张单，邮箱有 '+s.inbox.length+' 枚奖章。');
  if(previous)rows.push('上一局　'+oldReport(previous));
  if(s.stage==='done'&&comparison())rows.push(comparison());
  open('首战复盘',...(rows.length?rows:['安置好两位居民后，这里会记录她们的行程。']));
}
$('log').onclick=review;
$('help').onclick=()=>open('首战指南',
  '把两位同号阿橘安置在不同门牌，再看会旗原来的主人是谁。蓝巾来自东港，红巾来自西湾。',
  '每帧 10 ms。队长主攻打 24 点，队员助攻再打 12 点。每次攻击产生一条战报，写战报能把最早的一条同步给玩家。',
  '击败岩羽王后会多出一条结算记录。掉线时，服务器只保留最后三条。连续补报每条一拍，完整快照要五拍。',
  '尾刀得主收一枚奖章。尝试另一份排程，对照两局的尾刀、重连和发奖记录。');
$('hint').onclick=()=>{
  const h=E.hint(s);if(!h)return;
  const a=button('answer','看下一步',()=>{a.replaceWith(el('b',h.answer));$('close').focus()});
  open('阿猫提示',h.clue,a);
};
$('run').onclick=()=>play('run');
$('undo').onclick=()=>{if(history.length>1&&s.stage!=='done'){history.pop();s=history.at(-1);render()}};
$('reset').onclick=()=>begin(false);
begin(false);document.querySelector('main').hidden=false;
})();
