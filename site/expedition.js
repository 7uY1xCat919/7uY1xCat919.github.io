(function(){
'use strict';
const E=window.Expedition,M=window.ExpeditionMap,$=id=>document.getElementById(id);
const map=M.create($('terrain')),dialog=$('modal');
const key='amao:expedition:v1'+(window.name==='amao-night'?':night':'');
let level=0,s=E.initial(),past=[],cleared=0,tips=0;
const current=()=>E.levels[level],board=()=>E.read(level,s.time,s.site,s.relay);
function node(tag,text,cn=''){
  const el=document.createElement(tag);el.textContent=text;el.className=cn;return el;
}
function save(){
  try{sessionStorage.setItem(key,JSON.stringify({level,s,past,cleared}))}catch{}
}
function restore(){
  try{
    const data=JSON.parse(sessionStorage.getItem(key));
    if(!data||!E.valid(data.level,data.s))return;
    level=data.level;s=data.s;
    if(Array.isArray(data.past)&&data.past.every(x=>E.valid(level,x)))past=data.past.slice(-60);
    if(Number.isInteger(data.cleared)&&data.cleared>=0&&data.cleared<16)cleared=data.cleared;
  }catch{}
}
function message(title,detail,bad=false){
  $('status').textContent=title;$('reason').textContent=detail;$('report').classList.toggle('warn',bad);
}
function report(b){
  const l=current(),host=E.sites[s.site],cat=E.cats[b.worst];
  if(!s.sent){
    const label=l.via?(s.relay<0?'点队友启用中继 · 另需 5 秒':E.cats[s.relay]+'正在用中继 · 再点取消'):'点地图上的城堡，预览全队延迟';
    const info=s.relay<0?l.lesson:'到中继 '+l.via[s.relay]+' ms ＋ 到'+host+' '+l.uplink[s.site]+' ms。接通后仍要满足入场时限。';
    message(label,info);return;
  }
  if(b.reason==='full')message('队伍没能一起进场',host+'只有 '+b.seats+' 个空位，4 人必须同时进场。回退换机房，或看预报再等一波。',true);
  else if(b.reason==='late')message('错过集结时间','已等 '+s.time*10+' 秒，中继还要 5 秒，超过了 '+l.deadline+' 秒的入场时限。试试早一波出发。',true);
  else if(b.reason==='slow')message(cat+'跟不上队伍了','平均 '+b.average+' ms，但'+cat+'达到 '+b.max+' ms，超出上限 '+(b.max-l.limit)+' ms。'+(l.via?'试试换机房或替队友改道。':'换个能照顾最慢队友的机房。'),true);
  else message('全队已抵达'+host+'！','用时 '+b.seconds+' 秒，最慢 '+b.max+' ms。'+(s.relay<0?'四人直连。':E.cats[s.relay]+'借道中继。')+'点「复盘」比较本关可行路线。');
}
function render(moving=false){
  const l=current(),b=board(),won=s.sent&&b.reason==='clear',next=l.waves[s.time+1];
  $('chapter').textContent=(level+1)+' · '+l.title;
  $('objective').textContent='4 人　最慢 ≤ '+l.limit+' ms　限时 '+l.deadline+' 秒';
  $('levels').textContent='选关 '+cleared.toString(2).replace(/0/g,'').length+'/4';
  E.sites.forEach((name,i)=>{
    const btn=$('site'+i),n=l.waves[s.time].seats[i];
    btn.replaceChildren(name,node('small',n+' 空位'+(next?' → '+next.seats[i]:'')));
    btn.title=name+' · 现在 '+n+' 个空位，'+(next?'下波 '+next.seats[i]+' 个':'最后一波');
    btn.setAttribute('aria-pressed',String(i===s.site));btn.disabled=s.sent;
  });
  $('summary').textContent='用时 '+b.seconds+' 秒　平均 '+b.average+' ms　最慢 '+b.max+' ms';
  $('schedule').textContent=s.sent?'复盘':'预报';
  E.cats.forEach((cat,i)=>{
    const el=$('cat'+i),slow=b.rtt[i]>l.limit,linked=s.relay===i;
    el.replaceChildren(node('span',cat),node('strong',b.rtt[i]+' ms',slow?'slow':''));
    if(l.via){
      el.disabled=s.sent;el.setAttribute('aria-pressed',String(linked));
      el.append(node('small',linked?'中继已开':'中继 '+b.via[i]+' ms'));
    }
  });
  tips=0;$('tip').textContent='';$('hint').textContent='提示';$('hint').hidden=won;
  $('hint').setAttribute('aria-expanded','false');
  $('undo').disabled=!past.length;$('wait').disabled=s.sent||!next;
  $('wait').textContent=next?'等 10 秒':'末班';
  $('launch').textContent=won?(cleared===15?'查看关卡':'下一关'):s.sent?'调整路线':'全队出发';
  report(b);save();map(b,won,moving);
}
function change(type,id){
  const next=E.apply(level,s,type,id);
  if(next===s)return;
  if(type!=='retry'){
    past.push(s);if(past.length>60)past.shift();
  }else if(past.length)past.pop();
  s=next;
  const b=board(),won=type==='send'&&b.reason==='clear';
  if(won)cleared|=1<<level;
  render(won);
  if(won&&level===0){
    window.dispatchEvent(new CustomEvent('amao:first-clear',{detail:E.sites[b.site]+' · 最慢 '+b.max+' ms'}));
  }
}
function members(){
  $('players').replaceChildren();
  E.cats.forEach((cat,j)=>{
    const el=node(current().via?'button':'div','','member');el.id='cat'+j;
    if(current().via)el.onclick=()=>change('link',j);
    $('players').append(el);
  });
}
function reset(i){
  if(dialog.open)dialog.close();
  level=i;s=E.initial();past=[];members();render();
}
function launch(){
  if(!s.sent){change('send');return}
  if(board().reason!=='clear'){change('retry');return}
  const n=[1,2,3,4].map(i=>(level+i)%4).find(i=>!(cleared&(1<<i)));
  if(n===undefined)choose();else reset(n);
}
function hint(){
  tips=(tips+1)%3;const a=E.advice(board());
  $('hint').textContent=['提示','看答案','收起'][tips];$('hint').setAttribute('aria-expanded',String(tips>0));
  $('tip').textContent=tips?(s.sent?'先点「调整路线」。':'')+(tips===1?a.clue:a.answer):'';
}
function open(title){
  $('caption').textContent=title;$('detail').replaceChildren();dialog.showModal();dialog.scrollTop=0;
}
function note(title,body){
  const p=node('p','');p.append(node('b',title),body);$('detail').append(p);
}
function help(){
  open('远征手册');
  note('4 人一起抵达','每座城堡代表一个机房。点选城堡预览延迟，最慢的一位也要达标，机房还得有 4 个空位。条件满足时点「全队出发」。');
  note('什么时候出发','箭头前后是现在和 10 秒后的空位数。点「预报」查看所有波次。游戏只在你选择等待时推进时间，可以慢慢想。');
  note('为什么要绕路','第三关起，点击一位队员使用中继。延迟按两段往返耗时相加，未必比直连快。接通需要 5 秒，和等待时间一起计入时限。再次点击取消。');
  note('失败可以调整','点「回退」撤销上一步。看提示不会改变路线。数字 1、2、3 切换机房，其他按钮可用 Tab 和回车操作。');
  note('模拟范围','空位和往返延迟来自固定的模拟样本，每 10 秒刷新一波。等待不会保留名额。本地进度仅保留在当前标签页。');
}
function choose(){
  open('选择远征');
  E.levels.forEach((l,i)=>{
    const el=node('button',(cleared&(1<<i)?'✓ ':'')+(i+1)+' · '+l.title);
    el.id='level'+i;el.onclick=()=>reset(i);el.setAttribute('aria-current',String(i===level));
    el.append(node('small',l.lesson));$('detail').append(el);
  });
  note('选择后重开本关','已获得的通关记录仍会保留。');
}
function schedule(){
  const b=board(),l=current();
  open(s.sent?'远征复盘':'机房预报');
  if(s.sent)note('本次路线',E.sites[b.site]+' · '+b.seats+' 空位 · '+b.seconds+' 秒 · 最慢 '+b.max+' ms。'+
    (b.reason==='clear'?(s.relay<0?'四位队员全部直连。':E.cats[s.relay]+'借道中继，延迟从 '+b.direct[s.relay]+' ms 降至 '+b.rtt[s.relay]+' ms。'):$('reason').textContent));
  note('空位 / 最慢直连延迟','每行是出发前已经等待的秒数。每次等待 10 秒，空位和线路情况会一起变化。');
  const table=node('table','');
  const head=node('tr','');for(const label of ['等待',...E.sites])head.append(node('th',label));table.append(head);
  l.waves.forEach((w,t)=>{
    const tr=node('tr','');tr.append(node('th',t*10+' 秒'));
    w.seats.forEach((n,i)=>{
      const td=node('td',n+' / '+Math.max(...w.rtt[i]));
      if(b.site===i&&s.time===t)td.setAttribute('aria-current','true');
      tr.append(td);
    });
    table.append(tr);
  });
  $('detail').append(table);
  if(l.via)note('中继耗时','每人到中继分别为 '+l.via.join('、')+' ms，中继到三座城依次为 '+l.uplink.join('、')+' ms。接通还需 5 秒。');
  if(s.sent&&b.reason==='clear'){
    note('可行路线','时间越短越早进场，最慢延迟越低，全队越流畅。');
    for(const p of E.routes(level))$('detail').append(node('p',p.seconds+' 秒 · '+E.sites[p.site]+' · '+(p.relay<0?'直连':E.cats[p.relay]+'借道')+' · 最慢 '+p.max+' ms'));
  }
}
M.ports.forEach(([x,y],i)=>{
  const btn=node('button','','site');btn.id='site'+i;btn.onclick=()=>change('move',i);
  btn.style.left=x/432*100+'%';btn.style.top=(y+5)/188*100+'%';$('map').append(btn);
});
$('levels').onclick=choose;$('help').onclick=help;$('schedule').onclick=schedule;
$('undo').onclick=()=>{if(past.length){s=past.pop();render()}};
$('hint').onclick=hint;$('wait').onclick=()=>change('wait');$('reset').onclick=()=>reset(level);
$('launch').onclick=launch;
document.addEventListener('keydown',e=>{
  if(e.altKey||e.ctrlKey||e.metaKey||e.isComposing||dialog.open)return;
  if(e.repeat&&['Enter',' ','1','2','3'].includes(e.key)){e.preventDefault();return}
  if(/^[123]$/.test(e.key))change('move',Number(e.key)-1);
});
restore();members();
document.querySelector('main').hidden=false;render();
})();
