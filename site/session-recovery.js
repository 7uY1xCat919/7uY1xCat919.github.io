(() => {'use strict';
const E=window.SessionRecoveryEngine;
const $=id=>document.getElementById(id);
let state=E.makeState();
const phase={idle:'待命',loaded:'已载入',gap:'待恢复',merged:'已合并','rolled-back':'已回退',verified:'已验证',blocked:'需处理'};
function render(){
  const active=!!state.snapshot;
  $('app').hidden=false;
  $('loading').hidden=true;
  $('phase').textContent=phase[state.phase]||state.phase;
  $('revision').textContent=active?state.snapshot.revision:'—';
  $('cursor').textContent=active?state.snapshot.cursor:'—';
  $('checkpoint').textContent=active?state.snapshot.checkpoint:'—';
  $('missing').textContent=state.missing;
  $('verify').disabled=!active;
  $('inject').disabled=!active||state.missing>0;
  $('merge').disabled=!active||!state.missing;
  $('rollback').disabled=!active;
  $('notice').textContent=active?`${state.snapshot.label} · ${state.missing?'先处理缺失事件':'可以选择下一步恢复动作'}。`:'选择一个快照开始恢复演练。';
  $('snapshot-list').replaceChildren(...E.SNAPSHOTS.map(s=>{
    const b=document.createElement('button');
    b.type='button';
    b.dataset.snapshot=s.id;
    b.className=`sr-snapshot ${s.id===state.selected?'selected':''}`;
    b.innerHTML=`<b>${s.label}</b><small>${s.source} · ${s.status}</small><span>r${s.revision} · cursor ${s.cursor} · ${s.checkpoint}</span>`;
    return b;
  }));
  const baseline=state.baseline||state.snapshot;
  const compareValue=k=>baseline&&active&&baseline[k]!==state.snapshot[k]?`${baseline[k]} → ${state.snapshot[k]}`:active?String(state.snapshot[k]):'未选择';
  $('compare').replaceChildren(...(active?['revision','cursor','checkpoint','events','public'].map(k=>{
    const li=document.createElement('li');
    li.innerHTML=`<span>${k}</span><b>${k==='public'?'sessionId / route':compareValue(k)}</b>`;
    return li;
  }):[Object.assign(document.createElement('li'),{innerHTML:'<span>快照</span><b>未选择</b>'})]));
  const card=$('recovery-card');
  card.dataset.tone=state.phase==='gap'?'bad':state.phase==='verified'?'good':state.phase==='rolled-back'?'warn':'';
  card.innerHTML=state.missing?'<b>检测到事件缺口</b><p>请合并缺失事件，或回退到原检查点。验证前不会放行公开字段。</p>':state.phase==='verified'?'<b>恢复后公开字段已验证</b><p>当前快照可以交给下一张桌面继续演练。</p>':state.phase==='rolled-back'?'<b>已回退到安全检查点</b><p>未确认变化被隔离，可以重新载入并比较。</p>':'<b>没有待处理缺口</b><p>可以注入一组缺失事件来演练恢复路径。</p>';
  $('rollback-reason').textContent=state.rollbackReason;
  $('public-fields').replaceChildren(...['sessionId','revision','checkpoint','route'].map(k=>{
    const li=document.createElement('li');
    li.innerHTML=`<span>${k}</span><b>${active?(k==='sessionId'?'DEMO-0517':k==='route'?'星灯夜航':state.snapshot[k]||state.snapshot.checkpoint):'—'}</b>`;
    return li;
  }));
  $('log').replaceChildren(...(state.history.length?state.history.map(x=>{
    const li=document.createElement('li');
    li.dataset.tone=x.kind;
    li.innerHTML=`<b>${x.title}</b><small>${x.copy}</small>`;
    return li;
  }):[Object.assign(document.createElement('li'),{innerHTML:'<b>暂无恢复记录</b><small>选择快照后显示恢复顺序。</small>'})]));
}
$('snapshot-list').addEventListener('click',e=>{const b=e.target.closest('[data-snapshot]');if(b){state=E.choose(state,b.dataset.snapshot);render();}});
$('inject').addEventListener('click',()=>{state=E.inject(state);render();});
$('merge').addEventListener('click',()=>{state=E.merge(state);render();});
$('rollback').addEventListener('click',()=>{state=E.rollback(state);render();});
$('verify').addEventListener('click',()=>{state=E.verify(state);render();});
$('reset').addEventListener('click',()=>{state=E.makeState();render();});
render();
})();
