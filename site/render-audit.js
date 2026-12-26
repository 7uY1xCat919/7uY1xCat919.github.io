(() => {
  'use strict';
  const engine = window.RenderAuditEngine;
  const $ = id => document.getElementById(id);
  let state = engine.createState();
  let timer = null;
  const esc = value => String(value).replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  const statusLabel = {stable:'稳定',late:'晚到',dropped:'丢帧',redraw:'重绘'};
  function setState(action) { state = engine.reduce(state, action); render(); }
  function render() {
    const sample = engine.currentSample(state); const frames = engine.visibleFrames(state); const current = sample.frames[state.cursor];
    $('sample-name').textContent = sample.name; $('sample-copy').textContent = sample.summary; $('checkpoint').textContent = sample.checkpoint;
    $('cursor').textContent = `${state.cursor + 1} / ${sample.frames.length}`; $('phase').textContent = state.proof ? '已证明' : state.restored ? '已恢复' : state.injected ? '待审计' : '观察中';
    $('interpolation').textContent = state.interpolation ? '开启' : '关闭'; $('fps').textContent = `${state.fps} FPS`; $('strategy-name').textContent = engine.STRATEGIES[state.strategy];
    $('diff-count').textContent = String(sample.frames.filter(frame => frame.diff).length); $('budget').textContent = `${current.budget}ms`;
    $('proof-badge').textContent = state.proof ? '已证明' : '待验证'; $('proof-badge').classList.toggle('good', state.proof);
    document.querySelectorAll('[data-sample]').forEach(button => button.classList.toggle('is-selected', button.dataset.sample === state.sampleId));
    document.querySelectorAll('[data-filter]').forEach(button => button.classList.toggle('is-selected', button.dataset.filter === state.filter));
    document.querySelectorAll('[data-strategy]').forEach(button => button.classList.toggle('is-selected', button.dataset.strategy === state.strategy));
    document.querySelectorAll('[data-fps]').forEach(button => button.classList.toggle('is-selected', Number(button.dataset.fps) === state.fps));
    $('interpolation-toggle').textContent = state.interpolation ? '插值开启' : '插值关闭';
    $('timeline').replaceChildren(...frames.map(frame => { const row=document.createElement('button'); row.type='button'; row.className=`ra-row ${frame.frame-1===state.cursor?'current ':''}${frame.diff?'diff':''}`; row.dataset.frame=frame.frame; row.innerHTML=`<span>${String(frame.frame).padStart(2,'0')}</span><b>${esc(frame.input)}</b><span>${frame.authority.toFixed(1)}</span><span>${frame.render.toFixed(1)}</span><span>${frame.visual.toFixed(1)}</span><em class="status-${frame.status}">${statusLabel[frame.status]}</em>`; return row; }));
    $('frame-detail').innerHTML=`<b>第 ${String(current.frame).padStart(2,'0')} 帧 · ${esc(current.input)}</b><p>权威 ${current.authority.toFixed(1)}，渲染 ${current.render.toFixed(1)}，视觉 ${current.visual.toFixed(1)}，帧预算 ${current.budget}ms。</p>`;
    $('track-authority').textContent=current.authority.toFixed(1); $('track-render').textContent=current.render.toFixed(1); $('track-visual').textContent=current.visual.toFixed(1); $('track-budget').textContent=`${current.budget}ms`;
    $('log').replaceChildren(...(state.log.length ? state.log.slice(0,6).map(text=>{const li=document.createElement('li');li.textContent=text;return li;}) : [Object.assign(document.createElement('li'),{textContent:'选择样本后，审计记录会出现在这里。'})]));
    $('proof-list').innerHTML=`<li><span>权威 → 渲染</span><b>${state.proof?'通过':'等待'}</b></li><li><span>帧预算</span><b>${state.proof?'通过':'等待'}</b></li><li><span>检查点 → 末帧</span><b>${state.proof&&state.restored?'通过':'等待'}</b></li><li><span>公开边界</span><b>${state.proof?'通过':'等待'}</b></li>`;
    $('step').disabled=state.cursor>=sample.frames.length-1; $('restore').disabled=state.restored; $('prove').disabled=!state.injected;
  }
  function togglePlay(){ setState({type:'toggle'}); clearInterval(timer); timer=null; if(state.playing) timer=setInterval(()=>{if(state.cursor>=engine.currentSample(state).frames.length-1){clearInterval(timer);timer=null;state={...state,playing:false};render();return;} setState({type:'step'});},650); }
  document.addEventListener('click', event=>{const sample=event.target.closest('[data-sample]');if(sample){clearInterval(timer);timer=null;setState({type:'sample',id:sample.dataset.sample});return;}const filter=event.target.closest('[data-filter]');if(filter){setState({type:'filter',value:filter.dataset.filter});return;}const strategy=event.target.closest('[data-strategy]');if(strategy){setState({type:'strategy',value:strategy.dataset.strategy});return;}const fps=event.target.closest('[data-fps]');if(fps){setState({type:'fps',value:fps.dataset.fps});return;}if(event.target.closest('#interpolation-toggle')){setState({type:'interpolation'});return;}if(event.target.closest('#inject')){setState({type:'inject'});return;}if(event.target.closest('#play')){togglePlay();return;}if(event.target.closest('#step')){setState({type:'step'});return;}if(event.target.closest('#restore')){setState({type:'restore'});return;}if(event.target.closest('#prove')){setState({type:'prove'});return;}if(event.target.closest('#reset')){clearInterval(timer);timer=null;setState({type:'reset'});return;}const row=event.target.closest('[data-frame]');if(row){setState({type:'step'});}});
  try {engine.validate();$('loading').hidden=true;$('app').hidden=false;render();} catch(error) {$('loading').textContent=`审计台暂时离线：${error.message}`;}
})();
