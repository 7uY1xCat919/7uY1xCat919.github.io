(() => {
  'use strict';
  const engine = window.PredictionLabEngine;
  const $ = id => document.getElementById(id);
  let state = engine.createState(); let timer = null;
  const statusLabel = {stable: '稳定', late: '晚到', lost: '丢包', duplicate: '重复'};
  const esc = value => String(value).replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  function setState(action) { state = engine.reduce(state, action); render(); }
  function render() {
    const sample = engine.currentSample(state), frames = engine.visibleFrames(state), current = sample.frames[state.cursor];
    $('sample-name').textContent = sample.name; $('sample-copy').textContent = sample.summary;
    $('prediction').textContent = state.prediction ? '开启' : '关闭'; $('cursor').textContent = `${state.cursor + 1} / ${sample.frames.length}`;
    $('diff-count').textContent = String(sample.frames.filter(frame => frame.diff).length); $('checkpoint').textContent = sample.checkpoint;
    $('strategy-name').textContent = engine.STRATEGIES[state.strategy]; $('buffer-name').textContent = `输入缓冲 ${state.buffer} 帧`;
    $('phase').textContent = state.proof ? '已收敛' : state.restored ? '已恢复' : state.playing ? '回放中' : state.phase === 'review' ? '待校正' : '观察中';
    $('phase').dataset.tone = state.proof ? 'good' : state.restored ? 'warn' : 'idle'; $('prediction-toggle').textContent = state.prediction ? '预测开启' : '预测关闭';
    $('prediction-toggle').classList.toggle('is-selected', state.prediction); document.querySelectorAll('[data-sample]').forEach(el => el.classList.toggle('is-selected', el.dataset.sample === state.sampleId));
    document.querySelectorAll('[data-filter]').forEach(el => el.classList.toggle('is-selected', el.dataset.filter === state.filter)); document.querySelectorAll('[data-strategy]').forEach(el => el.classList.toggle('is-selected', el.dataset.strategy === state.strategy));
    document.querySelectorAll('[data-buffer]').forEach(el => el.classList.toggle('is-selected', Number(el.dataset.buffer) === state.buffer));
    $('sample-list').replaceChildren(...engine.SAMPLES.map(item => { const button=document.createElement('button');button.type='button';button.dataset.sample=item.id;button.textContent=item.name;button.className=item.id===state.sampleId?'is-selected':'';return button; }));
    $('timeline').replaceChildren(...frames.map(frame => { const tr=document.createElement('tr');tr.dataset.frame=frame.frame;tr.className=`${frame.diff?'diff-row ':'stable-row '}${frame.frame-1===state.cursor?'current-row':''}`;tr.innerHTML=`<td>${String(frame.frame).padStart(2,'0')}</td><td>${esc(frame.input)}</td><td class="value-received">${frame.received.toFixed(2)}</td><td class="value-predicted">${frame.predicted.toFixed(2)}</td><td class="value-authority">${frame.authority.toFixed(2)}</td><td class="value-render">${frame.render.toFixed(2)}</td><td class="status-${frame.status}">${statusLabel[frame.status]}</td>`;return tr; }));
    $('frame-detail').innerHTML=`<b>第 ${String(current.frame).padStart(2,'0')} 帧 · ${esc(current.input)}</b><p>${statusLabel[current.status]}，延迟 ${current.latency}ms。接收 ${current.received.toFixed(2)}，预测 ${current.predicted.toFixed(2)}，权威 ${current.authority.toFixed(2)}。</p>`;
    $('track-received').textContent=current.received.toFixed(2);$('track-predicted').textContent=(state.prediction?current.predicted:current.received).toFixed(2);$('track-authority').textContent=current.authority.toFixed(2);$('track-render').textContent=current.render.toFixed(2);
    $('proof-badge').textContent=state.proof?'已收敛':'待验证';$('proof-badge').classList.toggle('good',state.proof);$('notice').textContent=state.proof?'四轨已收敛，可以换样本继续比较。':state.injected?'异常已注入，恢复检查点后再生成证明。':'先选择样本，观察四条轨道的差异。';
    $('log').replaceChildren(...(state.log.length?state.log.slice(0,7).map(text=>{const li=document.createElement('li');li.textContent=text;return li;}):[Object.assign(document.createElement('li'),{textContent:'选择样本后，操作记录会出现在这里。'})]));
    $('proof-list').innerHTML=`<li><span>预测 → 权威</span><b>${state.proof?'通过':'等待'}</b></li><li><span>权威 → 渲染</span><b>${state.proof?'通过':'等待'}</b></li><li><span>检查点 → 末帧</span><b>${state.proof&&state.restored?'通过':'等待'}</b></li><li><span>公开边界</span><b>${state.proof?'通过':'等待'}</b></li>`;
    $('restore').disabled=!state.injected||state.restored; $('prove').disabled=!state.injected; $('step').disabled=state.cursor>=sample.frames.length-1;
  }
  function togglePlay(){setState({type:'toggle'});clearInterval(timer);timer=null;if(state.playing)timer=setInterval(()=>{if(state.cursor>=engine.currentSample(state).frames.length-1){clearInterval(timer);timer=null;state={...state,playing:false};render();return;}setState({type:'step'});},600);}
  document.addEventListener('click',event=>{const sample=event.target.closest('[data-sample]');if(sample){clearInterval(timer);timer=null;setState({type:'sample',id:sample.dataset.sample});return;}const filter=event.target.closest('[data-filter]');if(filter){setState({type:'filter',value:filter.dataset.filter});return;}const strategy=event.target.closest('[data-strategy]');if(strategy){setState({type:'strategy',value:strategy.dataset.strategy});return;}const buffer=event.target.closest('[data-buffer]');if(buffer){setState({type:'buffer',value:buffer.dataset.buffer});return;}if(event.target.closest('#prediction-toggle')){setState({type:'prediction'});return;}if(event.target.closest('#inject')){setState({type:'inject'});return;}if(event.target.closest('#play')){togglePlay();return;}if(event.target.closest('#step')){setState({type:'step'});return;}if(event.target.closest('#restore')){setState({type:'restore'});return;}if(event.target.closest('#prove')){setState({type:'prove'});return;}if(event.target.closest('#reset')){clearInterval(timer);timer=null;setState({type:'reset'});return;}});
  try { engine.validate(); $('loading').hidden=true; $('app').hidden=false; render(); } catch(error) { $('loading').textContent=`实验台暂时离线：${error.message}`; }
})();
