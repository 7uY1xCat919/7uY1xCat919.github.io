(() => {
  'use strict';
  const Engine = window.DeviceReplayEngine; const $ = id => document.getElementById(id); const engine = new Engine();
  const labels = { idle: '待命', replaying: '帧序列回放', rollback: '回滚校正', converged: '已收敛' };
  function render(state) {
    $('phase-label').textContent = labels[state.phase] || state.phase; $('phase-label').dataset.tone = state.phase;
    $('device-readout').textContent = state.device === 'keyboard' ? '键盘' : '触屏'; $('latency-readout').textContent = `${state.delay} ms`; $('cursor-readout').textContent = `${state.cursor} / ${state.frames.length || 8}`;
    $('local-position').textContent = state.local.toFixed(2); $('server-position').textContent = state.server.toFixed(2); $('metric-frames').textContent = state.metrics.frames; $('metric-rollbacks').textContent = state.metrics.rollbacks; $('metric-converged').textContent = state.metrics.converged;
    $('frame-table').innerHTML = state.frames.length ? state.frames.map(frame => `<tr data-status="${frame.status}"><td>${frame.frame}</td><td>${frame.input}</td><td>${frame.local.toFixed(2)}</td><td>${frame.server.toFixed(2)}</td><td>${frame.status}</td></tr>`).join('') : '<tr><td colspan="5">开始回放后显示帧序列</td></tr>';
    $('timeline').innerHTML = state.timeline.map(item => `<li data-tone="${item.tone}"><time>${item.tick} ms</time><div><b>${item.code}</b><p>${item.detail}</p></div></li>`).join('');
    $('replay-note').textContent = state.phase === 'converged' ? '同一段夜航输入已经在当前设备和延迟档位下完成收敛。' : '只改变当前页面里的合成回放状态。';
    $('start-replay').disabled = state.phase !== 'idle'; $('step-replay').disabled = !['replaying','rollback'].includes(state.phase); $('reset-replay').disabled = state.phase === 'idle';
    document.querySelectorAll('[data-device]').forEach(button => { button.classList.toggle('selected', button.dataset.device === state.device); button.setAttribute('aria-pressed', String(button.dataset.device === state.device)); });
    document.querySelectorAll('[data-latency]').forEach(button => { button.classList.toggle('selected', button.dataset.latency === state.latency); button.setAttribute('aria-pressed', String(button.dataset.latency === state.latency)); });
  }
  engine.subscribe(render); $('start-replay').addEventListener('click', () => engine.start()); $('step-replay').addEventListener('click', () => engine.step()); $('reset-replay').addEventListener('click', () => engine.reset());
  document.querySelectorAll('[data-device]').forEach(button => button.addEventListener('click', () => engine.setDevice(button.dataset.device))); document.querySelectorAll('[data-latency]').forEach(button => button.addEventListener('click', () => engine.setLatency(button.dataset.latency)));
  window.DeviceReplayDemo = Object.freeze({ engine });
})();
