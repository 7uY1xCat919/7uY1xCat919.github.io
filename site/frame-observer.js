(() => {
  'use strict';
  const Engine = window.FrameObserverEngine; const $ = id => document.getElementById(id); const engine = new Engine();
  const labels = { idle: '待命', playing: '观测中', loss: '发现丢包', corrected: '已校正', converged: '已收敛' };
  function render(state) {
    $('phase').textContent = labels[state.phase] || state.phase; $('phase').dataset.tone = state.phase;
    $('cursor').textContent = `${state.cursor} / ${state.frames.length || 10}`; $('dropped').textContent = state.metrics.dropped;
    $('corrected').textContent = state.metrics.corrected; $('delta').textContent = state.metrics.finalDelta.toFixed(2);
    $('diagnosis').textContent = state.diagnosis; $('metric-sent').textContent = state.metrics.sent; $('metric-dropped').textContent = state.metrics.dropped;
    $('metric-corrected').textContent = state.metrics.corrected; $('metric-replayed').textContent = state.metrics.replayed; $('metric-converged').textContent = state.phase === 'converged' ? '通过' : '—';
    $('frame-table').innerHTML = state.frames.length ? state.frames.map(row => `<tr data-status="${row.status}"><td>${row.frame}</td><td>${row.input}</td><td>${row.local.toFixed(2)}</td><td>${row.server.toFixed(2)}</td><td>${row.difference.toFixed(2)}</td><td>${row.status}</td></tr>`).join('') : '<tr><td colspan="6">开始观测后显示时间轴</td></tr>';
    $('timeline').innerHTML = state.timeline.map(item => `<li data-tone="${item.tone}"><time>${item.tick} ms</time><div><b>${item.code}</b><p>${item.detail}</p></div></li>`).join('');
    $('start').disabled = state.phase !== 'idle'; $('step').disabled = !['playing'].includes(state.phase); $('correct').disabled = state.phase !== 'loss'; $('reset').disabled = state.phase === 'idle';
    $('packet-loss').disabled = state.phase !== 'idle'; $('prediction-toggle').disabled = state.phase !== 'idle'; $('prediction-toggle').checked = state.prediction;
    document.querySelectorAll('[data-strategy]').forEach(button => { button.classList.toggle('selected', button.dataset.strategy === state.strategy); button.setAttribute('aria-pressed', String(button.dataset.strategy === state.strategy)); button.disabled = state.phase !== 'idle'; });
  }
  engine.subscribe(render); $('start').addEventListener('click', () => engine.start()); $('step').addEventListener('click', () => engine.step()); $('correct').addEventListener('click', () => engine.applyCorrection()); $('reset').addEventListener('click', () => engine.reset());
  $('packet-loss').addEventListener('change', event => engine.setPacketLoss(+event.target.value)); $('prediction-toggle').addEventListener('change', event => engine.setPrediction(event.target.checked)); document.querySelectorAll('[data-strategy]').forEach(button => button.addEventListener('click', () => engine.setStrategy(button.dataset.strategy)));
  window.FrameObserverDemo = Object.freeze({ engine });
})();
