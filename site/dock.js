(function(){
'use strict';
const D=window.Dock,$=id=>document.getElementById(id),scene=window.harborScene($('sea'));
const key='amao:dock:v1'+(window.name==='amao-night'?':night':''),modal=$('modal'),reduced=matchMedia('(prefers-reduced-motion: reduce)');
let level=0,path=[],cleared=0,hintLevel=0,moveTimer=0;
const current=()=>D.levels[level];
function node(tag,txt,cn=''){
  const el=document.createElement(tag);
  el.className=cn;el.textContent=txt;return el;
}
function save(){
  try{sessionStorage.setItem(key,JSON.stringify({level,path,cleared}))}catch{}
}
function restore(){
  try{
    const data=JSON.parse(sessionStorage.getItem(key));
    if(!data||!D.valid(data.level,data.path))return;
    level=data.level;path=data.path;
    if(Number.isInteger(data.cleared)&&data.cleared>=0&&data.cleared<16)cleared=data.cleared;
  }catch{}
}
function message(name,reason,warn=false){
  $('status').textContent=name;$('reason').textContent=reason;
  $('report').classList.toggle('warn',warn);
}
function clearHint(){
  hintLevel=0;$('hint').textContent='提示';$('advice').textContent='';
  $('hint').setAttribute('aria-expanded','false');
  for(const el of document.querySelectorAll('.suggest'))el.classList.remove('suggest');
}
function showHint(){
  if(hintLevel===2){clearHint();return}
  const suggestion=D.hint(level,path);
  if(!suggestion)return;
  hintLevel++;
  $('hint').textContent=hintLevel===1?'看答案':'收起';
  $('hint').setAttribute('aria-expanded','true');
  $('advice').textContent=hintLevel===1?suggestion.clue:suggestion.answer;
  if(hintLevel===2)$(suggestion.back?'undo':'pier'+suggestion.h).classList.add('suggest');
}
function drawPier(h,b){
  const el=$('pier'+h),rooms=b.rooms[h],free=b.free[h],cap=current().caps[h];
  const title=node('span','','pier-title'),label=node('b',D.hosts[h]);
  label.prepend(node('i',String(h+1)));
  title.append(label,node('span','空 '+free+' / '+cap));
  const bar=node('span','','slots');bar.setAttribute('aria-hidden','true');
  for(const p of rooms)for(let i=0;i<p.size;i++)bar.append(node('span','',p.exit===b.i+1?'soon':'used'));
  for(let i=0;i<free;i++)bar.append(node('span',''));
  const due=Math.min(...rooms.map(p=>p.exit)),release=rooms.reduce((n,p)=>n+(p.exit===due?p.size:0),0);
  const next=rooms.length?'第 '+(due+1)+' 潮还 '+release+' 位':'暂无占用';
  el.replaceChildren(title,bar,node('small',next));
  el.setAttribute('aria-disabled',String(!b.choices.includes(h)));
  el.disabled=b.state==='won';
  el.title=rooms.length?rooms.map(p=>'第 '+(p.i+1)+' 潮的 '+p.size+' 人队于第 '+(p.exit+1)+' 潮离港').join('，'):'空闲';
}
function render(h=null){
  clearTimeout(moveTimer);moveTimer=0;clearHint();
  const b=D.board(level,path),{parties,title}=current(),won=b.state==='won',stuck=b.state==='stuck';
  if(won)cleared|=1<<level;
  $('level').textContent='第 '+(level+1)+' 关 · '+title;
  $('count').textContent='已接 '+b.i+' / '+parties.length+' 队';
  $('levels').textContent='选关 '+cleared.toString(2).replace(/0/g,'').length+'/4';
  $('arrival').replaceChildren(
    node('b',won?'本班全部进港':'第 '+(b.i+1)+' 潮 · '+b.now.size+' 人队'),
    node('small',won?'本关已通过':'占 '+b.now.duration+' 潮，第 '+(b.now.exit+1)+' 潮离港'));
  $('queue').replaceChildren();
  for(const p of parties.slice(b.i+1,b.i+4)){
    const el=node('div','');el.append(node('span','第 '+(p.i+1)+' 潮'),p.size+'人·'+p.duration+'潮');$('queue').append(el);
  }
  if(!won&&b.i===parties.length-1)$('queue').textContent='最后一船';
  for(let i=0;i<3;i++)drawPier(i,b);
  $('undo').disabled=!path.length;$('hint').hidden=won;
  $('action').textContent=won?(cleared===15?'查看关卡':'下一关'):stuck?'退回可解处':'调度记录';
  $('action').classList.toggle('gold',won||stuck);
  if(won){
    message('全员准时开本 · '+parties.reduce((n,p)=>n+p.size,0)+' 人', '点击船期表回顾每队的安排，也可以撤销试试别的路线。');
  }else if(stuck){
    message('空位分散了，整队无法靠岸', '共剩 '+b.total+' 位，单台最多 '+Math.max(...b.free)+' 位，接不下 '+b.now.size+' 人队。可退回上次还有解的那一潮。',true);
  }else{
    const left=parties.slice(0,b.i).filter(p=>p.exit===b.i).reduce((n,p)=>n+p.size,0);
    const lead=path.length?D.hosts[path.at(-1)]+'已接船'+(left?' · 本潮腾出 '+left+' 位':''):'点选码头，接下整支队伍';
    message(lead, path.length?'给这支 '+b.now.size+' 人队选一个码头。共空 '+b.total+' 位，单台最多 '+Math.max(...b.free)+' 位。':'每个码头是一台服务器。整队开本不能拆，离港后才归还空位。');
  }
  save();scene.render(level,b,h);
  $('piers').dataset.moving='false';
  if(h!==null&&!reduced.matches){
    $('piers').dataset.moving='true';
    moveTimer=setTimeout(()=>{moveTimer=0;$('piers').dataset.moving='false'},450);
  }
}
function moor(h){
  if(moveTimer||modal.open)return;
  const b=D.board(level,path);
  if(b.state!=='ready')return;
  const next=D.place(level,path,h);
  if(next===path){
    message(D.hosts[h]+'还差 '+(b.now.size-b.free[h])+' 个空位','本船有 '+b.now.size+' 人，这里只剩 '+b.free[h]+' 位。请选择另一台能容纳整队的机器。',true);
    return;
  }
  path=next;render(h);
  if(path.length===current().parties.length){
    $('action').focus({preventScroll:true});
    if(level===0){
      const n=current().parties.reduce((num,p)=>num+p.size,0);
      const detail=path.length+' 队 '+n+' 人 · '+D.hosts[h]+' 收船';
      window.dispatchEvent(new CustomEvent('amao:first-clear',{detail}));
    }
  }
}
function dialog(title){
  $('caption').textContent=title;$('detail').replaceChildren();
  if(!modal.open)modal.showModal();
  modal.scrollTop=0;
}
function note(name,txt){
  const p=node('p','');p.append(node('b',name),txt);$('detail').append(p);
}
function help(){
  dialog('港口手册');
  note('每潮接一船','队伍按船期依次抵达。选一个能容纳整队的码头，房间开好后自动进入下一潮。接完本班的所有队伍就过关。');
  note('离港就归还','第 1 潮来的队伍占 2 潮，到第 3 潮接船之前就离港。亮格是空位，金格下一潮空出，暗格还会占用。');
  note('为什么总数够还会失败','每个码头代表一台服务器，多队可以共享一台。副本不能跨机拆分。三台各空 2 位也接不了一支 5 人队。');
  note('看船期，再调度','船期表列出所有预约和离港时间。点「提示」先看线索，再点「看答案」看可行的一步。卡住可撤销，或回到最近仍能通关的节点。');
  note('键盘与存档','数字键 1、2、3 对应从左到右的码头。可用 Tab 和回车操作。进度仅保留在当前标签页。本地模拟只计算人数和占用时长。');
}
function load(i){
  modal.close();level=i;path=[];render();
}
function levels(){
  dialog('选择航班');
  D.levels.forEach(({title,parties,caps},i)=>{
    const el=node('button',(cleared&(1<<i)?'✓ ':'')+'第 '+(i+1)+' 关 · '+title);
    el.id='level'+i;el.onclick=()=>load(i);el.setAttribute('aria-current',String(i===level));
    el.append(node('small',parties.length+' 支队伍　码头容量 '+caps.join(' / ')));$('detail').append(el);
  });
  note('换班','选择航班将重开该关。已经通关的记录会保留。');
}
function book(history){
  dialog(history?'调度记录':'船期表');
  const {parties,caps}=current(),table=node('table','');
  function row(cells,header,now){
    const tr=node('tr','');if(now)tr.setAttribute('aria-current','true');
    for(const text of cells)tr.append(node(header?'th':'td',text));
    table.append(tr);
  }
  if(history){
    note('每次进港前的空位','先归还到期的房间，再接新船。最后一列是这次调度的去向。');
    row(['潮次',...D.hosts,'进港'],true);
    for(const p of parties.slice(0,path.length+1)){
      const b=D.board(level,path.slice(0,p.i));
      row([p.i+1,...b.free,p.size+'人 · '+(D.hosts[path[p.i]]||'待定')],false,p.i===path.length);
    }
  }else{
    note('当潮先离港，再接船',D.hosts.map((n,i)=>n+' '+caps[i]+' 位').join('　'));
    row(['到港','人数','占用','离港','码头'],true);
    for(const p of parties)row([p.i+1,p.size,p.duration+' 潮',p.exit+1,D.hosts[path[p.i]]||(p.i===path.length?'本船':'—')],false,p.i===path.length);
  }
  $('detail').append(table);
}
function action(){
  const b=D.board(level,path);
  if(b.state==='won'){
    const i=[1,2,3,4].map(n=>(level+n)%4).find(n=>!(cleared&(1<<n)));
    if(i===undefined)levels();else load(i);
  }else if(b.state==='stuck'){
    const {back}=D.hint(level,path);path=path.slice(0,-back);render();
    message('已退回第 '+(path.length+1)+' 潮','保留前面可通关的安排。这次试试别的码头，或点提示看看。');
  }else book(true);
}
D.hosts.forEach((name,h)=>{
  const el=node('button','','pier');el.id='pier'+h;
  el.onclick=()=>moor(h);
  el.onpointerenter=()=>scene.focus(h);el.onpointerleave=()=>scene.focus(-1);
  el.onfocus=()=>scene.focus(h);el.onblur=()=>scene.focus(-1);
  $('piers').append(el);
});
document.addEventListener('keydown',e=>{
  if(e.altKey||e.ctrlKey||e.metaKey||e.isComposing)return;
  if(e.repeat&&['Enter',' ','1','2','3'].includes(e.key)){e.preventDefault();return}
  if(!modal.open&&/^[123]$/.test(e.key))moor(Number(e.key)-1);
});
$('levels').onclick=levels;$('help').onclick=help;$('hint').onclick=showHint;
$('undo').onclick=()=>{path=D.undo(path);render()};
$('book').onclick=()=>book(false);$('reset').onclick=()=>load(level);$('action').onclick=action;
restore();document.querySelector('main').hidden=false;render();
})();
