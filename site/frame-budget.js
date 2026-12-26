(() => {
  'use strict';
  const engine = window.FrameBudgetEngine;
  const $ = id => document.getElementById(id);
  let state = engine.createState();
  let timer = null;
  const statusLabel = { stable: '稳定', late: '晚到', over: '超时', redraw: '重绘' };
  const esc = value => String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));

  function stopTimer() {
    if (timer) clearInterval(timer);
    timer = null;
  }

  function setState(action) {
    state = engine.reduce(state, action);
    render();
  }

  function render() {
    const sample = engine.currentSample(state);
    const frames = engine.visibleFrames(state);
    const current = sample.frames[state.cursor];
    const overCount = sample.frames.filter(frame => frame.diff).length;
    $('sample-name').textContent = sample.name;
    $('sample-copy').textContent = sample.summary;
    $('checkpoint').textContent = sample.checkpoint;
    $('cursor').textContent = `${String(current.frame).padStart(2, '0')} / ${sample.frames.length}`;
    $('phase').textContent = state.proof ? '已证明' : state.restored ? '已恢复' : state.injected ? '待审计' : '观察中';
    $('fps').textContent = `${state.fps} FPS`;
    $('over-count').textContent = `${overCount} 帧`;
    $('effects-name').textContent = engine.EFFECTS[state.effects];
    $('prediction-name').textContent = state.prediction ? '开启' : '关闭';
    $('interpolation-name').textContent = state.interpolation ? '开启' : '关闭';
    $('prediction-toggle').textContent = state.prediction ? '预测开启' : '预测关闭';
    $('interpolation-toggle').textContent = state.interpolation ? '插值开启' : '插值关闭';
    $('proof-badge').textContent = state.proof ? '已证明' : '待验证';
    $('proof-badge').classList.toggle('good', state.proof);
    document.querySelectorAll('[data-sample]').forEach(button => button.classList.toggle('is-selected', button.dataset.sample === state.sampleId));
    document.querySelectorAll('[data-filter]').forEach(button => button.classList.toggle('is-selected', button.dataset.filter === state.filter));
    document.querySelectorAll('[data-fps]').forEach(button => button.classList.toggle('is-selected', Number(button.dataset.fps) === state.fps));
    document.querySelectorAll('[data-effects]').forEach(button => button.classList.toggle('is-selected', button.dataset.effects === state.effects));
    $('timeline').replaceChildren(...frames.map(frame => {
      const row = document.createElement('button');
      row.type = 'button';
      row.className = `fb-row ${frame.frame - 1 === state.cursor ? 'current ' : ''}${frame.diff ? 'diff' : ''}`;
      row.dataset.frame = frame.frame;
      row.innerHTML = `<span>${String(frame.frame).padStart(2, '0')}</span><b>${esc(frame.input)}</b><span>${frame.sim.toFixed(1)}</span><span>${frame.render.toFixed(1)}</span><span>${frame.composite.toFixed(1)}</span><em class="status-${frame.status}">${statusLabel[frame.status]}</em>`;
      return row;
    }));
    $('frame-detail').innerHTML = `<b>第 ${String(current.frame).padStart(2, '0')} 帧 · ${esc(current.input)}</b><p>输入 ${current.input}，模拟 ${current.sim.toFixed(1)}ms，渲染 ${current.render.toFixed(1)}ms，合成 ${current.composite.toFixed(1)}ms，网络 ${current.network}ms。</p>`;
    $('track-input').textContent = `${current.input}`;
    $('track-sim').textContent = `${current.sim.toFixed(1)}ms`;
    $('track-render').textContent = `${current.render.toFixed(1)}ms`;
    $('track-composite').textContent = `${current.composite.toFixed(1)}ms`;
    $('track-cpu').textContent = `${current.cpu.toFixed(1)}ms`;
    $('track-gpu').textContent = `${current.gpu.toFixed(1)}ms`;
    $('notice').textContent = state.proof ? '证明已生成：异常注入、检查点恢复与末帧预算均有记录。' : state.injected ? '预算异常已注入。可以单步或自动诊断，完成恢复后生成证明。' : `${sample.name}已载入。先观察预算，再决定是否注入异常。`;
    $('log').replaceChildren(...(state.log.length ? state.log.slice(0, 6).map(text => { const li = document.createElement('li'); li.textContent = text; return li; }) : [Object.assign(document.createElement('li'), { textContent: '选择场景后，诊断记录会出现在这里。' })]));
    $('proof-list').innerHTML = `<li><span>四轨一致</span><b>${state.proof ? '通过' : '等待'}</b></li><li><span>CPU / GPU 预算</span><b>${state.proof ? '通过' : '等待'}</b></li><li><span>检查点 → 末帧</span><b>${state.proof && state.restored ? '通过' : '等待'}</b></li><li><span>公开边界</span><b>${state.proof ? '通过' : '等待'}</b></li>`;
    $('step').disabled = state.cursor >= sample.frames.length - 1;
    $('restore').disabled = state.restored;
    $('prove').disabled = !state.injected;
    $('play').textContent = state.playing ? '暂停诊断' : '自动诊断';
  }

  function togglePlay() {
    setState({ type: 'toggle' });
    stopTimer();
    if (!state.playing) return;
    timer = setInterval(() => {
      const sample = engine.currentSample(state);
      if (state.cursor >= sample.frames.length - 1) {
        state = { ...state, playing: false };
        stopTimer();
        render();
        return;
      }
      setState({ type: 'step' });
    }, 650);
  }

  document.addEventListener('click', event => {
    const sample = event.target.closest('[data-sample]');
    if (sample) { stopTimer(); setState({ type: 'sample', id: sample.dataset.sample }); return; }
    const filter = event.target.closest('[data-filter]');
    if (filter) { setState({ type: 'filter', value: filter.dataset.filter }); return; }
    const fps = event.target.closest('[data-fps]');
    if (fps) { setState({ type: 'fps', value: fps.dataset.fps }); return; }
    const effects = event.target.closest('[data-effects]');
    if (effects) { setState({ type: 'effects', value: effects.dataset.effects }); return; }
    if (event.target.closest('#prediction-toggle')) { setState({ type: 'prediction' }); return; }
    if (event.target.closest('#interpolation-toggle')) { setState({ type: 'interpolation' }); return; }
    if (event.target.closest('#inject')) { setState({ type: 'inject' }); return; }
    if (event.target.closest('#play')) { togglePlay(); return; }
    if (event.target.closest('#step')) { setState({ type: 'step' }); return; }
    if (event.target.closest('#restore')) { setState({ type: 'restore' }); return; }
    if (event.target.closest('#prove')) { setState({ type: 'prove' }); return; }
    if (event.target.closest('#reset')) { stopTimer(); setState({ type: 'reset' }); return; }
    if (event.target.closest('[data-frame]')) { setState({ type: 'step' }); }
  });

  try {
    engine.validate();
    $('loading').hidden = true;
    $('app').hidden = false;
    render();
  } catch (error) {
    $('loading').textContent = `帧预算诊断台暂时离线：${error.message}`;
  }
})();
