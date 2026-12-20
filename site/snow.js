(function(){
'use strict';
const S=window.Snow,$=id=>document.getElementById(id),sheet=$('sheet'),modal=$('modal');
const labels={expand:'扩一圈',shrink:'缩一圈',leave:'通知离开',send:'发送本帧'};
const saveKey='amao-snow-1';
let g=S.start(0),actions=[],best=[null,null,null],guided=false,blocked=false,focus=0;
function node(tag,parent,s=''){
 const el=document.createElement(tag);el.textContent=s;parent.append(el);return el;
}
function store(){
 try{sessionStorage.setItem(saveKey,JSON.stringify({level:g.level,actions,best}))}catch{}
}
function replay(level,moves){return moves.reduce(S.move,S.start(level))}
function restore(){
 try{
  const data=JSON.parse(sessionStorage.getItem(saveKey));
  if(!data||!Array.isArray(data.actions)||data.actions.length>2000)return;
  const restored=replay(data.level,data.actions);
  if(data.best.length===3&&data.best.every(n=>n===null||Number.isInteger(n)&&n>=0))best=data.best;
  actions=data.actions;g=restored;
 }catch{}
}
function setFocus(i){
 cells[focus].tabIndex=-1;focus=i;cells[focus].tabIndex=0;
}
const cells=Array.from({length:21},(_,i)=>{
 const b=node('button',$('grid'));b.id='tile'+i;b.tabIndex=i===0?0:-1;
 node('span',b,S.cellName(i));
 b.onclick=()=>perform(i);
 b.onfocus=()=>setFocus(i);
 b.onkeydown=e=>{
   const shift={ArrowUp:-7,ArrowDown:7,ArrowLeft:-1,ArrowRight:1}[e.key];
   if(!shift)return;
   e.preventDefault();const next=i+shift;
   if(Math.abs(shift)===1&&Math.floor(next/7)!==Math.floor(i/7))return;
   cells[next]?.focus();
 };
 return b;
});
function callout(v,r){
 if(g.won){
   const packets=g.history.reduce((sum,h)=>sum+h.packets,0);
   return [g.changes<=r.goal?'★ 节流勋章 · 巡线完成':'巡线完成 · 同步无遗漏','共发 '+packets+' 条，额外发送 0 条。调度 '+g.changes+' 次，'+r.goal+' 次内通关可得勋章。'];
 }
 if(guided){
   const {act,reason}=S.hint(g),tile=Number.isInteger(act);
   $(tile?'tile'+act:act).classList.add('marked');
   return [tile?'提示 · 点标出的 '+S.cellName(act)+' 格':'提示 · 点「'+labels[act]+'」',reason];
 }
 const prefix=blocked?'还不能发 · ':'';
 if(v.ghosts.length)return [prefix+'紫色残影还在','这些伙伴已离开黄圈。点「通知离开」清掉旧位置，再检查本帧。'];
 if(v.missing.length){
   if(!blocked&&!g.index&&!g.changes)return ['让黄圈内的伙伴都收到同步','点格子订阅，蓝格会发送。红色 ! 是漏发，先试试「扩一圈」。'];
   return [prefix+'还有 '+v.missing.length+' 个伙伴漏发','点红色 ! 所在的格子。黄圈按伙伴中心判定，格子会沿用到下一帧。'];
 }
 if(v.wasted.length){
   const mixed=v.wasted.some(a=>v.tiles[a.tile].mixed);
   return [prefix+'多发了 '+v.wasted.length+' 个远处伙伴',mixed?'同格有近有远。再点一次带 × 的混合格，变绿后只发圈内伙伴。':'点带 × 的蓝格取消订阅，省下带宽。'];
 }
 return ['同步预览 · 已全部对齐','进入 '+v.entering+'　更新 '+v.updates+'　离开 '+v.leaving+'。点击「发送本帧」'+(g.index+1<r.trail.length?'跟上阿猫。':'完成巡线。')];
}
function render(){
 const v=S.view(g),r=S.routes[g.level];
 $('route').textContent=r.name;
 $('routes').textContent='巡线 '+best.filter(n=>n!==null).length+'/3';
 $('frame').textContent='第 '+(g.index+1)+' / '+r.trail.length+' 帧';
 $('score').textContent='调度 '+g.changes+' 次';
 $('need').textContent='圈内 '+(v.required.length-v.missing.length)+' / '+v.required.length;
 $('extra').textContent='多发 '+v.wasted.length;
 $('ghosts').textContent='残影 '+v.ghosts.length;
 $('bytes').textContent='消息 '+v.packets+' / '+v.budget;
 for(const [key,val] of [['need',v.missing],['extra',v.wasted],['ghosts',v.ghosts]])$(key).classList.toggle('alert',!!val.length);
 for(const t of v.tiles){
  const b=cells[t.i];
  b.setAttribute('aria-pressed',String(!!t.mode));
  const things=t.group.map(a=>S.names[a.id]+(a.near?t.mode?'已覆盖':'漏发':t.mode===1?'多发':'在圈外'));
  if(v.player.tile===t.i)things.unshift('阿猫');
  b.setAttribute('aria-label',S.cellName(t.i)+'，'+['未订阅','整格发送','只发圈内'][t.mode]+'，'+(things.join('，')||'空格'));
  b.disabled=g.won;
 }
 $('actions').hidden=g.won;$('result').hidden=!g.won;
 $('hint').hidden=g.won;$('undo').disabled=!actions.length;
 $('shrink').disabled=g.zoom===0;$('expand').disabled=g.zoom===2;
 $('leave').disabled=!v.ghosts.length;
 $('leave').textContent=v.ghosts.length?'通知离开 ×'+v.ghosts.length:v.leaving?'已通知离开':'通知离开';
 $('send').classList.toggle('ready',v.ready);
 $('next').textContent=g.level===2?'查看巡线成绩':'下一条巡线';
 for(const el of document.querySelectorAll('.marked'))el.classList.remove('marked');
 const [status,detail]=callout(v,r);
 $('status').textContent=status;$('detail').textContent=detail;
 window.snowScene(g,v);store();
}
function perform(act){
 const next=S.move(g,act);
 blocked=act==='send'&&next===g;guided=false;
 if(next!==g){
   g=next;actions.push(act);
   if(g.won)best[g.level]=Math.min(best[g.level]??Infinity,g.changes);
 }
 render();
 if(g.won)$('next').focus({preventScroll:true});
}
function begin(level){
 if(modal.open)modal.close();g=S.start(level);actions=[];blocked=false;guided=false;
 setFocus(S.view(g).player.tile);render();cells[focus].focus({preventScroll:true});
}
for(const a of Object.keys(labels))$(a).onclick=()=>perform(a);
$('hint').onclick=()=>{guided=!guided;blocked=false;render()};
$('undo').onclick=()=>{
 actions.pop();g=replay(g.level,actions);guided=false;blocked=false;render();
};
$('again').onclick=()=>begin(g.level);
$('next').onclick=()=>g.level===2?journeys():begin(g.level+1);
function dialog(title){
 $('heading').textContent=title;sheet.replaceChildren();modal.showModal();modal.scrollTop=0;
}
function p(s){node('p',sheet,s)}
function journeys(){
 dialog('选择巡线');p('点击线路重新开始。★ 表示已在目标调度次数内通关。');
 S.routes.forEach((r,i)=>{
  const text=best[i]===null?'未通关':(best[i]<=r.goal?'★ ':'')+'最佳 '+best[i]+' 次';
  const b=node('button',sheet,r.name+'　'+r.trail.length+' 帧　'+text);
  b.id='route'+i;b.onclick=()=>begin(i);
 });
 p('松林学订阅，冰河处理离开通知，极光下练习同格筛选。');
}
$('routes').onclick=journeys;
$('help').onclick=()=>{
 dialog('观测站手册');
 p('阿猫戴着黄帽子。地图展示服务器上的所有伙伴，玩家只需要黄圈里的伙伴。这片关注区域叫 AOI。');
 p('点雪格变蓝，整格都会发送。! 是漏发，✓ 是已覆盖，× 是多发。混合格里有近有远，再点一次会变绿，只发送圈内伙伴。');
 p('扩圈和缩圈会围绕阿猫当前所在格重新选区，覆盖手动选择。发完一帧后，旧选区留在原地。紫色残影需要单独通知离开。');
 p('每个圈内伙伴占一条进入或更新消息，离开的伙伴也要一条。收件箱可预览本帧并查看已发送的记录。');
 p('切换格子、收放选区或通知离开都计一次调度。按方向键选格，回车切换订阅。需要指路时点「提示」。');
};
$('reset').onclick=()=>{
 dialog('重新巡线');p('本轮操作将清空，已取得的成绩会保留。');
 const yes=node('button',sheet,'重新出发');yes.id='confirm';yes.className='gold';yes.onclick=()=>begin(g.level);
};
$('ledger').onclick=()=>{
 dialog('阿猫的收件箱');
 const v=S.view(g),client=v.sent.concat(v.ghosts);
 p((g.won?'最终视野':'本帧预览')+' · '+(client.map(a=>S.names[a.id]+(v.ghosts.includes(a)?'（残影）':'')).join('、')||'没有伙伴'));
 const table=node('table',sheet),head=node('tr',table);
 for(const s of ['帧','进入','更新','离开','消息'])node('th',head,s);
 const rows=g.won?g.history:g.history.concat({enter:v.entering,update:v.updates,exit:v.leaving,packets:v.packets});
 rows.forEach((r,i)=>{
  const tr=node('tr',table);
  for(const s of [i===g.history.length?'预览':i+1,r.enter,r.update,r.exit,r.packets])node('td',tr,s);
 });
 p('每帧只发圈内伙伴和离开通知。当前消息预算为 '+v.budget+' 条。');
};
document.addEventListener('keydown',e=>{if(e.repeat&&(e.key==='Enter'||e.key===' '))e.preventDefault()});
restore();setFocus(S.view(g).player.tile);
document.querySelector('main').hidden=false;render();
})();
