(() => {
  'use strict';
  const Engine = window.InterpolationEngine; const $ = id => document.getElementById(id); const engine = new Engine();
  const labels = { idle:'待命', sampling:'输入采样', interpolating:'客户端插值', authoritative:'服务器快照', rollback:'预测回滚', converged:'已收敛' };
  const tones = { idle:'neutral', sampling:'sampling', interpolating:'interpolate', authoritative:'network', rollback:'rollback', converged:'success' };
  function render(state) {
    $('phase-label').textContent = labels[state.phase] || state.phase; $('phase-label').dataset.tone = tones[state.phase] || 'neutral';
    $('delay-readout').textContent = `${state.delay} ms`; $('latency-readout').textContent = state.latency;
    $('input-count').textContent = state.input.sampled; $('input-last').textContent = state.input.last; $('input-buffer').textContent = state.input.queue.join(' ') || '—';
    $('client-x').textContent = state.client.displayX.toFixed(2); $('client-revision').textContent = state.client.revision; $('client-marker').textContent = state.client.marker;
    $('server-x').textContent = state.server.x.toFixed(2); $('server-revision').textContent = state.server.revision; $('server-marker').textContent = state.server.marker;
    $('metric-samples').textContent = state.metrics.samples; $('metric-frames').textContent = state.metrics.frames; $('metric-rollbacks').textContent = state.metrics.rollbacks;
    $('timeline').innerHTML = state.timeline.map(item => `<li data-tone="${item.tone}"><time>${item.tick}</time><div><b>${item.code}</b><p>${item.detail}</p></div></li>`).join('');
    $('snapshot-note').textContent = state.phase === 'converged' ? '客户端显示位置与服务器快照已对齐。' : '所有读数只保留在当前页面内。';
    $('start-observe').disabled = state.phase !== 'idle'; $('step-observe').disabled = !['sampling','interpolating','authoritative','rollback'].includes(state.phase); $('reset-observe').disabled = state.phase === 'idle';
    document.querySelectorAll('[data-latency]').forEach(button => { button.setAttribute('aria-pressed', String(button.dataset.latency === state.latency)); button.classList.toggle('selected', button.dataset.latency === state.latency); });
  }
  engine.subscribe(render); $('start-observe').addEventListener('click', () => engine.start()); $('step-observe').addEventListener('click', () => engine.step()); $('reset-observe').addEventListener('click', () => engine.reset());
  document.querySelectorAll('[data-latency]').forEach(button => button.addEventListener('click', () => engine.setLatency(button.dataset.latency)));
  window.InterpolationDemo = Object.freeze({ engine });
})();
