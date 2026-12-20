(function(){
'use strict';
const {cases,items,summary,change,open,select,replay,advice}=globalThis.Repair;
const el=id=>document.getElementById(id);
const draw=globalThis.RepairScene(el('bench'));
const key='amao.repair.v1'+(window.name==='amao-night'?':night':'');
const marks=['一','二','三','四'];
let state=open(0),undo=[],cleared=cases.map(()=>false),result='',clue=0;
function save(){
  try{sessionStorage.setItem(key,JSON.stringify({state,undo,cleared,result}))}catch{}
}
function restore(){
  try{
    const data=JSON.parse(sessionStorage.getItem(key));
    const id=data.state.id,c=cases[id];
    if(!Number.isInteger(id)||!c||!Array.isArray(data.undo)||data.undo.length>64)return;
    function valid(s){
      return s.id===id&&Number.isInteger(s.point)&&s.point>=-1&&s.point<c.points.length&&
        Array.isArray(s.path)&&s.path.length<=c.rows.length&&(s.point>=0||!s.path.length)&&
        new Set(s.path).size===s.path.length&&s.path.every(i=>Number.isInteger(i)&&c.rows[i]);
    }
    if(!valid(data.state)||!data.undo.every(valid))return;
    state=data.state;undo=data.undo;cleared=cases.map((_,i)=>data.cleared?.[i]===true);
    result=data.result?(replay(state).ok?'win':'fail'):'';
  }catch{}
}
function setup(){
  const c=cases[state.id];
  el('title').textContent='第'+marks[state.id]+'单 · '+c.title;
  el('story').textContent=c.guest+'「'+c.story+'」';
  el('record').textContent='② 点流水重放到 '+c.end+' 号';
  for(const [kind,group] of [['point',c.points],['row',c.rows]]){
    const parent=el(kind+'s');parent.replaceChildren();
    group.forEach((_,i)=>{
      const b=document.createElement('button');
      b.id=kind+i;b.addEventListener('click',()=>move(kind,i));
      parent.append(b);
    });
  }
}
function render(){
  const {id,point,path}=state,c=cases[id],p=c.points[point],trial=replay(state);
  const win=result==='win',fail=result==='fail',hint=clue?advice(state):null;
  const suggest=clue===2?(hint.kind==='submit'?'submit':hint.kind+hint.i):'';
  el('cases').textContent='委托 '+cleared.filter(Boolean).length+'/4';
  el('inventory').innerHTML=items.map((name,i)=>{
    const amount=trial.bag?.[i],goal=c.receipt[i],ok=amount===goal;
    const style=ok?'match':amount<0?'error':'';
    return '<div><b class="'+style+'">'+name+' × '+(amount??'—')+(ok?' ✓':'')+'</b><span>失物单 '+goal+'</span></div>';
  }).join('');
  c.points.forEach((d,i)=>{
    const b=el('point'+i),selected=i===point;
    b.disabled=win;b.setAttribute('aria-pressed',String(selected));
    b.classList.toggle('broken',d.broken);b.classList.toggle('recommend',b.id===suggest);
    b.classList.toggle('bad',selected&&fail&&['broken','gap'].includes(trial.fault));
    b.innerHTML='<b>'+(selected?'✓ ':'')+d.seq+' '+d.name+'</b><small>'+(d.broken?'封条破损':'封条完整')+'</small>';
  });
  c.rows.forEach((d,i)=>{
    const b=el('row'+i),pos=path.indexOf(i);
    b.disabled=!p||win;b.setAttribute('aria-pressed',String(pos>=0));
    b.classList.toggle('recommend',b.id===suggest);b.classList.toggle('bad',fail&&pos>=0&&pos===trial.bad);
    b.innerHTML='<b><span class="num">'+(pos<0?'+':pos+1)+'</span>'+d.seq+' '+d.name+'</b><small>'+change(d.delta)+'</small>';
  });
  let title,line;
  if(win){
    title=c.guest+'领回了背包！共重放 '+path.length+' 笔';
    line=c.lesson;
  }else if(fail){
    title='暂未交还，原存档安全';
    line=trial.reason;
  }else if(!p){
    title='先选一张完整的存档';
    line=id===0?'选好后，按编号点两笔流水，把阿橘的鱼和金币找回来。':'看封条和流水号。恢复点之后的记录需要按顺序补齐。';
  }else{
    title='预演　'+[p.seq,...trial.steps.map(r=>r.seq)].join(' → ');
    if(!path.length)line='起始背包有 '+summary(p.bag)+'。'+(p.broken?'封条已破，试试另一张存档。':'点一笔流水，看背包变化。');
    else if(trial.bag.some(n=>n<0))line='背包出现负数，检查这笔支出之前是不是少了一笔收入。';
    else if(trial.bag.every((n,i)=>n===c.receipt[i]))line='物品数与失物单相符。再确认编号没有跳过，也没有重复。';
    else line='再点已选记录可移除。只有背包数量和交易顺序都对上才能交还。';
  }
  el('message').textContent=title;el('line').textContent=line;
  el('note').className=result;el('hint').hidden=win;
  el('hint').textContent=['提示','看建议','收起'][clue];
  el('hint').setAttribute('aria-expanded',String(!!clue));
  el('clue').textContent=clue===1?hint.clue:clue===2?hint.answer:'';
  el('undo').disabled=!undo.length&&!result;
  el('submit').disabled=!p;el('submit').classList.toggle('recommend',suggest==='submit');
  el('submit').textContent=win?(id===cases.length-1?'查看委托':'下一单'):'交还背包';
  draw({id,bag:trial.bag,goal:c.receipt,mood:result||(p?'work':'wait')});
}
function commit(){
  clue=0;save();render()
}
function start(id){
  state=open(id);undo=[];result='';setup();commit();
}
function move(kind,i){
  if(result==='win')return;
  const next=select(state,kind,i);
  if(next===state)return;
  undo.push(state);if(undo.length>64)undo.shift();
  state=next;result='';commit();
}
el('undo').onclick=()=>{
  if(result==='win')result='';
  else {if(undo.length)state=undo.pop();result=''}
  commit();
};
el('reset').onclick=()=>start(state.id);
el('hint').onclick=()=>{clue=(clue+1)%3;render()};
el('submit').onclick=()=>{
  if(result==='win'){
    if(state.id+1===cases.length)choose();else start(state.id+1);
    return;
  }
  const trial=replay(state);
  if(!trial.ok){result='fail';commit();return}
  result='win';cleared[state.id]=true;commit();
  if(state.id===0){
    const count=trial.bag.reduce((a,b)=>a+b,0);
    window.dispatchEvent(new CustomEvent('amao:first-clear',{detail:'回放 '+trial.steps.length+' 笔 · 找回 '+count+' 件'}));
  }
};
function popup(title,html){
  el('caption').textContent=title;el('content').innerHTML=html;
  el('dialog').showModal();el('dialog').scrollTop=0;
}
function choose(){
  popup('钟楼委托簿','<p>换单会从头开始，已完成的委托标记会保留。</p>'+cases.map((c,i)=>
    '<button class="entry" id="case'+i+'" aria-current="'+(state.id===i)+'"><b>第'+marks[i]+'单 · '+c.title+(cleared[i]?'　✓ 已交还':'')+'</b><span>'+c.guest+'「'+c.story+'」</span></button>').join(''));
  cases.forEach((_,i)=>el('case'+i).onclick=()=>{el('dialog').close();start(i)});
}
el('cases').onclick=choose;
el('help').onclick=()=>popup('修复手册',`
  <p><b>看失物单。</b> 客人留下了金币、鱼和星星的数量。桌上三只玻璃筒会显示预演中的背包。</p>
  <p><b>挑恢复点。</b> 存档是某一笔交易结束时的背包快照。选封条完整的那份。若缺少流水，恢复点应当已经包含它。切换恢复点会清空预演，可以撤销。</p>
  <p><b>重放流水。</b> 从恢复点的下一号开始，一笔一笔按编号点到末尾。重复送达的同一编号只算一次。再点已选记录可移除，左侧数字表示重放次序。</p>
  <p><b>交还前复盘。</b> 每一步都不能透支背包。即使两笔交易互相抵消，也不能跳过。交还失败会保留你的预演。</p>
  <p>「提示」先给线索，再点「看建议」标出下一步。键盘用 Tab 移动，空格或回车确认。模拟进度仅保存在当前标签页。</p>`);
el('log').onclick=()=>{
  const trial=replay(state),c=cases[state.id],p=c.points[state.point];
  const line=(head,text,bad)=>'<div class="entry'+(bad?' bad':'')+'"><b>'+head+'</b><span>'+text+'</span></div>';
  let report='<p>失物单　'+summary(c.receipt)+'。末笔 '+c.end+' 号。</p>';
  if(p){
    report+=line('恢复点 '+p.seq+' · '+p.name,summary(p.bag),p.broken);
    trial.steps.forEach((r,i)=>{report+=line('第 '+(i+1)+' 步 · '+r.seq+' '+r.name+'　'+change(r.delta),summary(r.bag),result==='fail'&&trial.bad===i)});
    report+='<p>'+(!result?'这是试算的结果，尚未交还。':trial.ok?c.lesson:trial.reason)+'</p>';
  }else report+='<p>选中恢复点后，这里会逐步记录每笔交易的结果。</p>';
  popup('修复复盘',report);
};
document.addEventListener('keydown',e=>{if(e.repeat&&e.key==='Enter')e.preventDefault()});
restore();setup();el('loading').hidden=true;document.querySelector('main').hidden=false;render();
})();
