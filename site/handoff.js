(() => {
  'use strict';
  const E = window.AmaoHandoffEngine;
  const $ = id => document.getElementById(id);
  let state = E.reset('duplicate');
  const scenarioSelect = $('scenario');
  function scenarioMeta() { return E.SCENARIOS[state.scenario]; }
  function renderCommands() {
    $('commands').replaceChildren(...state.order.map((id, index) => {
      const command = E.COMMANDS.find(item => item.id === id);
      const card = document.createElement('article');
      card.className = 'command-card' + (index < state.checkpoint ? ' done' : '') + (index === state.checkpoint && state.phase !== 'success' ? ' current' : '');
      card.dataset.command = id;
      card.innerHTML = `<div class="command-no">0${index + 1}</div><div class="command-copy"><strong>${command.label}</strong><span>${command.note}</span></div><div class="move"><button type="button" data-move="left" aria-label="${command.label}前移" ${index === 0 || state.checkpoint > index ? 'disabled' : ''}>←</button><button type="button" data-move="right" aria-label="${command.label}后移" ${index === state.order.length - 1 || state.checkpoint > index ? 'disabled' : ''}>→</button></div>`;
      return card;
    }));
  }
  function renderEvents() {
    const list = $('events');
    list.replaceChildren(...state.events.slice().reverse().map(event => {
      const li = document.createElement('li'); li.className = `event event-${event.kind}`;
      li.innerHTML = `<span class="event-seq">#${String(event.seq).padStart(2, '0')}</span><div><strong>${event.title}</strong><p>${event.detail}</p></div>`; return li;
    }));
    $('event-empty').hidden = state.events.length > 0;
  }
  function renderDecision() {
    const box = $('decision'); box.hidden = !state.decision;
    if (!state.decision) return;
    $('decision-title').textContent = state.decision.title;
    $('decision-detail').textContent = state.decision.detail;
    $('decision-options').replaceChildren(...state.decision.options.map(option => {
      const button = document.createElement('button'); button.type = 'button'; button.dataset.choice = option.id;
      button.innerHTML = `<strong>${option.label}</strong><span>${option.note}</span>`; return button;
    }));
  }
  function render() {
    const meta = scenarioMeta();
    $('scenario-detail').textContent = meta.detail;
    $('phase').textContent = state.phase === 'success' ? '完成' : state.phase === 'failed' ? '已拦截' : state.phase === 'decision' ? '等你选择' : state.phase === 'running' ? '执行中' : '待命';
    $('phase').dataset.phase = state.phase;
    $('status').textContent = state.status;
    $('owner').textContent = state.owner;
    $('epoch').textContent = `v${state.epoch}`;
    $('write-state').textContent = state.sourceWrite ? '一区可写' : '一区已停写';
    $('write-state').dataset.tone = state.sourceWrite ? 'warn' : 'safe';
    $('target-state').textContent = state.targetOnline ? '二区在线' : '二区离线';
    $('target-state').dataset.tone = state.targetOnline ? 'safe' : 'danger';
    $('ticket').textContent = state.ticket || '—';
    $('snapshot').textContent = state.snapshot ? `v${state.snapshot.revision} · ${state.snapshot.fish} 条鱼` : '未生成';
    $('checkpoint').textContent = `${state.checkpoint} / ${E.COMMANDS.length}`;
    $('run').disabled = state.completed || state.phase === 'failed' || state.phase === 'decision';
    $('step').disabled = state.completed || state.phase === 'failed' || state.phase === 'decision';
    $('reset').disabled = false;
    $('run').textContent = state.phase === 'success' ? '已完成' : state.phase === 'failed' ? '已拦截' : '执行下一步';
    renderCommands(); renderEvents(); renderDecision();
  }
  function apply(action) { state = E.apply(state, action); render(); }
  $('scenario').addEventListener('change', event => { state = E.reset(event.target.value); render(); });
  $('run').addEventListener('click', () => apply());
  $('step').addEventListener('click', () => apply());
  $('reset').addEventListener('click', () => { state = E.reset(state.scenario); render(); });
  $('commands').addEventListener('click', event => {
    const button = event.target.closest('button[data-move]'); if (!button) return;
    const card = button.closest('[data-command]'); const index = state.order.indexOf(card.dataset.command);
    const next = index + (button.dataset.move === 'left' ? -1 : 1); if (next < 0 || next >= state.order.length || next < state.checkpoint) return;
    [state.order[index], state.order[next]] = [state.order[next], state.order[index]]; render();
  });
  $('decision-options').addEventListener('click', event => { const button = event.target.closest('button[data-choice]'); if (button) { state = E.decide(state, button.dataset.choice); render(); } });
  $('hint').addEventListener('click', () => { $('hint-text').hidden = !$('hint-text').hidden; });
  window.addEventListener('keydown', event => { if (event.key === 'Enter' && document.activeElement?.matches('#run,#step')) apply(); if (/^[1-5]$/.test(event.key)) { const index = Number(event.key) - 1; if (index >= state.checkpoint && state.order[index]) apply(state.order[index]); } });
  $('app').hidden = false; $('loading').hidden = true; render();
})();
