(function(){
'use strict';
const F=window.RadioEngine,$=id=>document.getElementById(id);
const draw=window.RadioScene.build($('city'));
const motion=matchMedia('(prefers-reduced-motion: reduce)');
const interval=3000;
let game,focus,action,running,deadline,checks=[],history=[],animation,lastDraw=0,lastSent=0;
try{
  const saved=JSON.parse(sessionStorage.getItem('amao.radio.wins'));
  checks=F.stages.map((_,i)=>saved?.[i]===true);
}catch{}
const create=(tag,txt='',cls='')=>{
  const node=document.createElement(tag);
  node.className=cls;node.textContent=txt;return node;
};
const lanes=F.names.map((name,i)=>{
  const lane=create('button','','lane');
  lane.style.setProperty('--tone',['var(--gold)','var(--mint)','var(--rose)'][i]);
  lane.id='lane'+i;
  const label=create('b',name),mode=create('small');
  const line=create('span'),count=create('strong'),traffic=create('em');
  const summary=create('span'),quota=create('span'),after=create('em');
  label.append(mode);line.append(count,traffic);summary.append(quota,after);
  lane.append(label,line,create('i'),summary);
  lane.onclick=()=>choose(i);
  $('radio').append(lane);
  return {lane,mode,count,traffic,quota,after};
});
function init(level){
  game=F.start(level);focus=-1;action=false;history=[];running=false;lastSent=0;
  render();
}
function choose(i){
  if(game.result)return;
  focus=i;render();
}
function pause(){running=false;render()}
function begin(){
  if(game.result){
    init(game.result==='win'?(game.level+1)%F.stages.length:game.level);
    return;
  }
  if(running){pause();return}
  running=true;deadline=performance.now()+interval;render();
}
function next(){
  if(game.result)return;
  const preview=F.preview(game,focus,action);
  history.push({game,focus,action,preview});
  game=F.advance(game,focus,action);
  action=false;lastSent=performance.now();
  if(game.result||F.preview(game).need)running=false;
  if(game.result==='win'){
    checks[game.level]=true;
    try{sessionStorage.setItem('amao.radio.wins',JSON.stringify(checks))}catch{}
  }
  deadline=lastSent+interval;render();
}
function rewind(){
  if(!history.length)return;
  const previous=history.pop();
  game=previous.game;focus=previous.focus;action=previous.action;
  running=false;lastSent=0;render();
}
function guidance(p){
  const {result,queued,overflow,step,level}=game;
  const stage=F.stages[level];
  if(result==='win')return ['全线送达！','共发出 '+F.sum(game.acked)+' 份，三路均已清空。最大积压 '+game.peak+' 份（含离线）。'];
  if(result==='overflow'){
    const i=overflow,last=history.at(-1).preview;
    return [F.names[i]+'积压超过 10 份','待发 '+last.waiting[i]+' 份，只送出 '+last.sent[i]+' 份。回退后'+(last.need&&!history.at(-1).action?'先点「'+last.need+'」。':'试着给'+F.names[i]+'更多额度，或点提示。')];
  }
  if(result==='late')return ['直播结束，还有 '+F.sum(queued)+' 份待发','回退一拍再分配。点提示可以查到最晚能挽回的那一拍。'];
  if(p.need&&!action){
    if(p.need==='隔离慢线')return ['公会慢线拖住了全台','三路各只能发 2 份。隔离后，世界和私聊恢复正常。'];
    return ['私聊已重连，等待续传','已送到第 '+game.acked[2]+' 份。点断点续传，再优先处理私聊。'];
  }
  const danger=p.left.findIndex((n,i)=>n>F.limit&&!(i===2&&p.offline));
  if(danger>=0)return [F.names[danger]+'将积压 '+p.left[danger]+' 份',step===0?stage.brief:'本拍结束就会超限。优先处理'+F.names[danger]+'，或暂停查看提示。'];
  if(p.offline)return ['私聊离线，暂存 '+p.left[2]+' 份','离线期间私聊不计上限。第 '+(stage.off[1]+1)+' 拍重连，记得断点续传。'];
  if(p.need==='断点续传'&&action)return ['已安排补发','从私聊第 '+(game.acked[2]+1)+' 份开始，旧消息排在新消息前面。'];
  if(p.slowNow)return ['慢线已隔离','公会每拍只能接收 2 份，第 '+(stage.slow[1]+1)+' 拍恢复。把余量留给其他频道。'];
  if(!step&&level)return ['本场任务',stage.brief];
  const next=stage.waves[step+1];
  if(!next)return ['最后一拍','必须清空三路。当前预计还剩 '+F.sum(p.left)+' 份。'];
  const expected=next.map((v,i)=>v*F.recipients[i]);
  return [step?'下拍新增 · '+expected.map((num,i)=>F.names[i]+' '+num).join(' / '):'点频道分配 8 份，其余各 2 份',
    !step?'待发量含新增。直播每 3 秒一拍，结束前送完，也能用单步慢慢试。':
    '待发量含新增。每拍 12 份额度，未用完的不会转给其他频道。'];
}
function render(){
  const stage=F.stages[game.level],end=!!game.result,win=game.result==='win';
  const p=F.preview(game,focus,action);
  $('title').textContent='0'+(game.level+1)+' · '+stage.title;
  $('beat').textContent='第 '+(game.step+(end?0:1))+'/'+stage.waves.length+' 拍';
  $('delivered').textContent='已送 '+F.sum(game.acked)+' 份';
  lanes.forEach(({lane,mode,count,traffic,quota,after},i)=>{
    const offline=i===2&&p.offline,over=p.left[i]>F.limit&&!offline;
    mode.textContent=end?'结算':offline?'离线':i===2&&p.blocked?'待补':i===1&&p.slowNow?'慢线':focus===i?'优先':'';
    count.textContent='待发 '+p.waiting[i];
    traffic.textContent=end?'':'新'+p.incoming[i];
    quota.textContent=end?'已送 '+game.acked[i]:'额度 '+p.cap[i];
    after.textContent=end?'':(offline?'存 ':over?'! 余 ':'余 ')+p.left[i];
    lane.style.setProperty('--fill',Math.min(100,p.left[i]*10)+'%');
    lane.classList.toggle('warn',over);
    lane.setAttribute('aria-pressed',String(!end&&focus===i));
    lane.disabled=end;
    lane.title=F.names[i]+'，积压 '+game.queued[i]+' 份，本拍 '+p.raw[i]+' 条 × '+F.recipients[i]+' 人，新增 '+p.incoming[i]+' 份。';
  });
  $('go').textContent=win?(game.level===F.stages.length-1?'回到首场':'下一场'):end?'重试本场':running?'暂停直播':game.step?'继续直播':'开始直播';
  $('step').disabled=end;$('back').disabled=!history.length;$('equal').disabled=end;
  $('equal').setAttribute('aria-pressed',String(!end&&focus===-1));
  $('special').hidden=!p.need||action||end;
  $('special').textContent=p.need;
  if(win)$('hint').textContent='复盘';else $('hint').textContent='提示';
  const [heading,text]=guidance(p);
  $('head').textContent=heading;
  $('message').textContent=text;
  cancelAnimationFrame(animation);animation=0;lastDraw=0;frame(performance.now());
}
function frame(now){
  if(running&&now>=deadline){next();return}
  const motionOn=!motion.matches&&(!$('dialog').open);
  const phase=lastSent?Math.min(1,(now-lastSent)/700):1;
  if(!lastDraw||now-lastDraw>=38){
    draw({preview:F.preview(game,focus,action),focus,result:game.result,motion:motionOn,
      sent:history.at(-1)?.preview.sent||[0,0,0],phase},now);
    lastDraw=now;
    $('meter').firstElementChild.style.transform='scaleX('+(running?(motionOn?(deadline-now)/interval:0.5):game.result?0:1)+')';
  }
  if(running||(motionOn&&(phase<1||(!game.step&&!game.result)||game.result==='win')))animation=requestAnimationFrame(frame);
}
function modal(title){
  running=false;
  const box=$('content');box.replaceChildren();$('caption').textContent=title;
  $('dialog').showModal();render();
  return box;
}
function hints(){
  const box=modal(game.result==='win'?'本场复盘':'调度提示');
  if(game.result==='win'){
    F.names.forEach((name,i)=>{
      const raw=F.stages[game.level].waves.reduce((a,q)=>a+q[i],0);
      box.append(create('p',name+' · '+raw+' 条消息 × '+F.recipients[i]+' 人，已送达 '+game.acked[i]+' 份。'));
    });return;
  }
  let cursor=game,solution=F.solve(cursor),back=0;
  while(!solution&&back<history.length){
    cursor=history[history.length-(++back)].game;solution=F.solve(cursor);
  }
  const move=solution[0],p=F.preview(cursor,move.focus,move.action);
  const decision=move.focus<0?'均分':F.names[move.focus];
  if(back)box.append(create('b','当前已无法清空。回退 '+back+' 拍，还能补救。'));
  box.append(create('p','第 '+(cursor.step+1)+' 拍 · '+F.names.map((name,i)=>name+'待发 '+p.waiting[i]).join(' / ')));
  box.append(create('p',p.need?'先处理「'+p.need+'」，再调整优先频道。':p.offline?'私聊暂时离线，先清世界或公会。':'先看「余」是否超过 10。余量越少，下一拍越有空间。收尾时别忘了均分。'));
  const detail=create('details'),btn=create('button','按建议调整','primary');
  detail.append(create('summary','看这一拍的建议'),create('p','点「'+decision+'」，预计还剩 '+p.left.join(' / ')+' 份。这个选择可以通关。'),btn);
  btn.onclick=()=>{
    while(back-->0)rewind();
    focus=move.focus;action=move.action;$('dialog').close();render();
  };
  box.append(detail);
}
function shows(){
  const box=modal('节目单 · '+checks.filter(Boolean).length+' / '+F.stages.length);
  F.stages.forEach(({title,waves},i)=>{
    const btn=create('button','0'+(i+1)+'　'+title+' · '+waves.length+' 拍'+(checks[i]?'　✓':''));
    if(i===game.level)btn.classList.add('accent');
    btn.onclick=()=>{$('dialog').close();init(i)};box.append(btn);
  });
  box.append(create('p','选择任意一场会从头开始。通关记录保留在当前标签页。'));
}
function help(){
  const box=modal('接管猫猫广播塔');
  for(const text of [
    '点一个频道优先发 8 份，其余各发 2 份。点均分则各发 4 份。每拍只发一次，空额度会浪费。',
    '一条世界消息要发给 8 人，公会 4 人，私聊 1 人。待发量已包含标「新」的这部分。彩条和「余」显示发完还剩多少。',
    '每拍结束时，在线频道各自最多积压 10 份。离线暂存不受这个限制。最后一拍必须全送完。',
    '公会卡顿时点隔离慢线，保护其他频道。私聊重连时点断点续传，按顺序补发还没送达的消息。',
    '开始直播后每 3 秒推进一拍，也可以随时暂停、回退或单步。点提示能查看建议。数字 1、2、3 选频道，0 均分，P 暂停或继续，N 单步。'
  ])box.append(create('p',text));
}
function ledger(){
  const box=modal('投递流水');
  const p=F.preview(game,focus,action);
  if(!game.result)box.append(create('p','本拍新增（原消息 × 收件人）'));
  F.names.forEach((name,i)=>{
    if(!game.result)box.append(create('b',name+'　'+p.raw[i]+' × '+F.recipients[i]+' = '+p.incoming[i]+' 份'));
  });
  if(!history.length)return;
  box.append(create('p','各拍实际送达 / 剩余积压。编号沿每条队伍单独递增，私聊已送至第 '+game.acked[2]+' 份。'));
  const table=create('table');
  const header=table.insertRow();
  ['拍',...F.names].forEach(name=>header.append(create('th',name)));
  for(const {game:s,preview:v} of history){
    const row=table.insertRow();
    row.insertCell().textContent=s.step+1;
    v.sent.forEach((n,i)=>row.insertCell().textContent=n+' / '+v.left[i]);
  }
  box.append(table);
}
$('go').onclick=begin;$('step').onclick=()=>{running=false;next()};
$('back').onclick=rewind;$('equal').onclick=()=>choose(-1);
$('special').onclick=()=>{action=true;render();$('go').focus()};
$('hint').onclick=hints;$('help').onclick=help;$('shows').onclick=shows;$('history').onclick=ledger;
$('dialog').onclose=render;
document.addEventListener('keydown',e=>{
  if(e.repeat||e.altKey||e.ctrlKey||e.metaKey||$('dialog').open)return;
  if(/^[0-3]$/.test(e.key))choose(Number(e.key)-1);
  if(e.key.toLowerCase()==='p'&&!game.result)begin();
  if(e.key.toLowerCase()==='n')$('step').click();
});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&running)pause()});
motion.addEventListener('change',render);
$('go').closest('main').hidden=false;init(0);
})();
