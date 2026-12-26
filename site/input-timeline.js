(() => {
  'use strict';
  const engine = window.InputTimelineEngine;
  const $ = id => document.getElementById(id);
  let state = engine.createState();
  let timer = null;

  const esc = value => String(value).replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  const statusLabel = {received: '已接收', late: '晚到', lost: '丢失', duplicate: '重复'};

  function setState(action) {
    state = engine.reduce(state, action);
    render();
  }

  function render() {
    const sample = engine.current(state);
    const frames = engine.visibleFrames(state);
    const currentFrame = sample.frames[state.cursor];
    $('sample-name').textContent = sample.label;
    $('sample-copy').textContent = sample.summary;
    $('sample-input').textContent = sample.input;
    $('checkpoint').textContent = sample.checkpoint;
    $('cursor').textContent = `${state.cursor + 1} / ${sample.frames.length}`;
    $('phase').textContent = state.proof ? '已证明' : state.restored ? '已恢复' : state.playing ? '回放中' : '观察中';
    $('phase').dataset.tone = state.proof ? 'good' : state.restored ? 'warn' : 'idle';
    $('strategy-name').textContent = engine.strategyNames[state.strategy];
    $('diff-count').textContent = String(sample.frames.filter(frame => frame.diff || frame.status !== 'received').length);
    $('proof-badge').textContent = state.proof ? '已收敛' : '待验证';
    $('proof-badge').dataset.tone = state.proof ? 'good' : 'idle';
    $('play').textContent = state.playing ? '暂停回放' : '自动回放';
    $('play').classList.toggle('is-playing', state.playing);

    document.querySelectorAll('[data-sample]').forEach(button => button.classList.toggle('is-selected', button.dataset.sample === state.sampleId));
    document.querySelectorAll('[data-filter]').forEach(button => button.classList.toggle('is-selected', button.dataset.filter === state.filter));
    document.querySelectorAll('[data-strategy]').forEach(button => button.classList.toggle('is-selected', button.dataset.strategy === state.strategy));

    $('timeline').replaceChildren(...frames.map(frame => {
      const row = document.createElement('button');
      row.type = 'button'; row.className = `it-row ${frame.index === state.cursor ? 'is-current ' : ''}${frame.diff || frame.status !== 'received' ? 'is-diff' : ''}`;
      row.dataset.frame = frame.index;
      row.innerHTML = `<span class="it-frame">${String(frame.index + 1).padStart(2, '0')}</span><span class="it-action">${esc(frame.action)}</span><span class="it-status status-${frame.status}">${statusLabel[frame.status]}</span><span class="it-track">${frame.receive} → ${frame.authority} → ${frame.render}</span>`;
      return row;
    }));
    $('frame-detail').innerHTML = `<b>第 ${String(currentFrame.index + 1).padStart(2, '0')} 帧 · ${esc(currentFrame.action)}</b><p>输入${statusLabel[currentFrame.status]}，接收 ${currentFrame.receive}，权威 ${currentFrame.authority}，渲染 ${currentFrame.render}。</p>`;
    $('track-receive').textContent = currentFrame.receive;
    $('track-predict').textContent = currentFrame.receive + (state.strategy === 'buffer' ? 0 : 1);
    $('track-authority').textContent = currentFrame.authority;
    $('track-render').textContent = currentFrame.render;
    $('log').replaceChildren(...(state.log.length ? state.log.slice(0, 6).map(text => { const li = document.createElement('li'); li.textContent = text; return li; }) : [Object.assign(document.createElement('li'), {textContent: '选择样本后，操作记录会出现在这里。'})]));
    $('proof-list').innerHTML = `<li>输入 → 预测 <b>${state.proof ? '通过' : '等待'}</b></li><li>预测 → 权威 <b>${state.proof ? '通过' : '等待'}</b></li><li>权威 → 渲染 <b>${state.proof ? '通过' : '等待'}</b></li><li>检查点 → 末帧 <b>${state.proof && state.restored ? '通过' : '等待'}</b></li>`;
    $('restore').disabled = state.restored && !state.proof;
    $('step').disabled = state.cursor >= sample.frames.length - 1;
  }

  function togglePlay() {
    setState({type: 'toggle'});
    clearInterval(timer);
    timer = null;
    if (state.playing) timer = setInterval(() => { if (state.cursor >= engine.current(state).frames.length - 1) { clearInterval(timer); timer = null; state = {...state, playing: false}; render(); return; } setState({type: 'step'}); }, 650);
  }

  document.addEventListener('click', event => {
    const sample = event.target.closest('[data-sample]'); if (sample) { clearInterval(timer); timer = null; setState({type:'sample', id: sample.dataset.sample}); return; }
    const filter = event.target.closest('[data-filter]'); if (filter) { setState({type:'filter', value: filter.dataset.filter}); return; }
    const strategy = event.target.closest('[data-strategy]'); if (strategy) { setState({type:'strategy', value: strategy.dataset.strategy}); return; }
    if (event.target.closest('#play')) { togglePlay(); return; }
    if (event.target.closest('#step')) { setState({type:'step'}); return; }
    if (event.target.closest('#restore')) { setState({type:'restore'}); return; }
    if (event.target.closest('#prove')) { setState({type:'prove'}); return; }
    if (event.target.closest('#reset')) { clearInterval(timer); timer = null; setState({type:'reset'}); return; }
    const row = event.target.closest('[data-frame]'); if (row) { clearInterval(timer); timer = null; setState({type:'step'}); }
  });

  try { engine.validate(); $('loading').hidden = true; $('app').hidden = false; render(); } catch (error) { $('loading').textContent = `实验台暂时离线：${error.message}`; }
})();
