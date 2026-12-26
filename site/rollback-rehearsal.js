(() => {
  'use strict';
  const E=window.RollbackRehearsalEngine;
  const $=id=>document.getElementById(id);
  let state=E.makeState();
  const statusText=phase=>({idle:'等待开始',diagnosing:'诊断中',anomaly:'发现偏差','rolled-back':'已回滚',success:'已收敛'}[phase]||phase);
  function render() {
    $('app').hidden=false;$('loading').hidden=true;
    $('phase').textContent=statusText(state.phase);$('status').textContent=statusText(state.phase);
    $('status').dataset.tone=state.phase==='anomaly'?'bad':state.phase==='success'?'good':'';
    $('frame').textContent=`${state.cursor} / ${E.FRAMES.length}`;
    const last=state.frames.at(-1), anomaly=state.frames.find(frame=>frame.state==='anomaly');
    $('local').textContent=state.phase==='success'?'24.00':(last?.local??0).toFixed(2);
    $('server').textContent=state.phase==='success'?'24.00':(last?.server??0).toFixed(2);
    $('delta').textContent=state.phase==='success'?'0.00':((last?.local??0)-(last?.server??0)).toFixed(2);
    $('checkpoint').textContent=state.phase==='success'?'cp-04':(state.selectedCheckpoint||'—');
    $('seen').textContent=state.frames.length;$('anomalies').textContent=state.frames.filter(frame=>frame.state==='anomaly').length;
    $('replayed').textContent=state.replayed;$('converged').textContent=state.converged;
    $('rollback').disabled=!state.frames.some(frame=>frame.state==='anomaly')||state.rolled||state.phase==='success';
    $('replay').disabled=!state.rolled||state.phase==='success';$('step').disabled=state.phase==='idle'||state.phase==='success'||state.cursor>=E.FRAMES.length;
    $('start').disabled=state.phase!=='idle';
    $('notice').textContent=state.phase==='anomaly'?'检测到本地预测偏离权威快照。先回滚，再重放剩余输入。':state.phase==='rolled-back'?'恢复点已就绪，点击重放剩余输入验证收敛。':state.phase==='success'?'回滚和重演完成，最终偏差为 0.00。':'逐帧推进，观察偏差何时出现。';
    $('before').textContent=state.before;$('after').textContent=state.after;
    const body=$('frame-table');
    body.replaceChildren(...(state.frames.length?state.frames.map(frame=>{const tr=document.createElement('tr');tr.dataset.state=frame.state;tr.innerHTML=`<td>#${frame.id}</td><td>${frame.input}</td><td>${frame.local.toFixed(2)}</td><td>${frame.server.toFixed(2)}</td><td>${frame.state==='anomaly'?'异常':frame.state==='converged'?'已收敛':'已确认'}</td>`;return tr;}):[Object.assign(document.createElement('tr'),{innerHTML:'<td colspan="5">开始诊断后显示输入帧。</td>'})]));
    $('timeline').replaceChildren(...state.logs.map(log=>{const li=document.createElement('li');li.dataset.tone=log.kind;li.innerHTML=`<time>${log.time}</time><div><b>${log.title}</b><p>${log.copy}</p></div>`;return li;}));
  }
  $('start').addEventListener('click',()=>{state=E.start(E.FRAMES);render();});
  $('step').addEventListener('click',()=>{state=E.step(state,E.FRAMES);render();});
  $('rollback').addEventListener('click',()=>{state=E.rollback(state);render();});
  $('replay').addEventListener('click',()=>{state=E.replay(state);render();});
  $('reset').addEventListener('click',()=>{state=E.reset();render();});
  render();
})();
