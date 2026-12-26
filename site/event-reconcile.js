(() => {
  'use strict';
  const E = window.EventReconcileEngine;
  const $ = id => document.getElementById(id);
  let state = E.createState();
  const esc = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const sample = () => E.getSample(state.sampleId);
  function render() {
    const item = sample();
    $('phase').textContent = state.phase;
    $('revision').textContent = state.result ? `${item.revision} → ${state.result.after.revision}` : item.revision;
    $('cursor').textContent = state.result ? `${item.cursor} → ${state.result.after.cursor}` : item.cursor;
    $('checkpoint').textContent = state.result ? state.result.after.checkpoint : item.checkpoint;
    $('conflict-kind').textContent = item.conflict.kind;
    $('sample-list').replaceChildren(...E.samples.map(x => { const b = document.createElement('button'); b.type='button'; b.className='er-sample '+(x.id===state.sampleId?'selected':''); b.dataset.sample=x.id; b.innerHTML=`<span>${esc(x.tag)}</span><strong>${esc(x.label)}</strong><small>${esc(x.summary)}</small>`; return b; }));
    $('strategy-list').replaceChildren(...E.strategies.map(x => { const b=document.createElement('button'); b.type='button'; b.className='er-strategy '+(x.id===state.strategy?'selected':''); b.dataset.strategy=x.id; b.innerHTML=`<strong>${esc(x.label)}</strong><small>${esc(x.note)}</small>`; return b; }));
    $('conflict-left').textContent=item.conflict.left; $('conflict-right').textContent=item.conflict.right; $('conflict-detail').textContent=item.conflict.detail;
    $('run').disabled = state.resolved; $('step').disabled = state.resolved; $('reset').disabled = !state.resolved && state.step===0;
    $('notice').textContent = state.result ? state.result.message : state.step ? '校验已推进，继续执行仲裁即可生成证明。' : '选择样本和策略后，逐步执行仲裁。';
    $('log').replaceChildren(...(state.log.length ? state.log.slice().reverse().map(([time,text]) => { const li=document.createElement('li'); li.innerHTML=`<b>${esc(time)}</b><span>${esc(text)}</span>`; return li; }) : [Object.assign(document.createElement('li'),{className:'empty',textContent:'暂无仲裁日志'})]));
    $('audit').replaceChildren(...(state.result ? state.result.publicAudit : item.fields.map(([key,value])=>({key,value,ok:key!=='privateField'}))).map(row=>{const li=document.createElement('li');li.className=row.ok?'ok':'hidden';li.innerHTML=`<span>${esc(row.key)}</span><b>${esc(row.value)}</b><em>${row.ok?'公开':'已隐藏'}</em>`;return li;}));
    $('proof').innerHTML = state.result ? `<li><span>revision</span><b>${item.revision} → ${state.result.after.revision}</b></li><li><span>checkpoint</span><b>${esc(state.result.after.checkpoint)}</b></li><li><span>公开边界</span><b>通过</b></li>` : '<li><span>revision</span><b>等待</b></li><li><span>checkpoint</span><b>等待</b></li><li><span>公开边界</span><b>等待</b></li>';
  }
  document.addEventListener('click', event => {
    const s=event.target.closest('[data-sample]'); if(s){state=E.select(state,s.dataset.sample);render();return;}
    const t=event.target.closest('[data-strategy]'); if(t){state=E.chooseStrategy(state,t.dataset.strategy);render();return;}
    if(event.target.closest('#step')){state=E.advance(state);render();return;}
    if(event.target.closest('#run')){while(state.step<2)state=E.advance(state);state=E.resolve(state);render();return;}
    if(event.target.closest('#reset')){state=E.reset(state);render();return;}
  });
  try { E.validate(); $('loading').hidden=true; $('app').hidden=false; render(); } catch (error) { $('loading').textContent='仲裁台暂时离线：'+error.message; }
})();
