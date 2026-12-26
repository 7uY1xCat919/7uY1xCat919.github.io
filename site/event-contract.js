(() => {
  'use strict';
  document.addEventListener('DOMContentLoaded', () => {
  const E = window.EventContractEngine;
  if (!E) return;
  const $ = selector => document.querySelector(selector);
  const $$ = selector => [...document.querySelectorAll(selector)];
  const escape = text => String(text).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
  let state = E.createState('valid');

  function report() { return E.validate(state.events); }
  function selected() { return E.selectedEvent(state); }
  function selectedProjection(item) {
    if (!item) return '等待选择事件。';
    if (item.visibility !== 'public-ui') return `visibility=${item.visibility}，完整字段只留在受限流中。`;
    const keys = E.FORBIDDEN_PUBLIC_KEYS.filter(key => JSON.stringify(item.data).includes(`"${key}"`));
    return keys.length ? `公开投影仍包含待清洗字段：${keys.join('、')}。` : '公开投影只保留状态摘要、检查点和领域结果。';
  }
  function renderScenarios() {
    $('#scenario-list').innerHTML = E.scenarios.map(item => `<button class="scenario-card${item.id === state.scenarioId ? ' is-selected' : ''}" type="button" role="listitem" data-scenario="${item.id}" aria-pressed="${item.id === state.scenarioId}"><b>${escape(item.label)}</b><small>${escape(item.description)}</small></button>`).join('');
    $('#scenario-note').textContent = E.scenario(state.scenarioId).description;
  }
  function renderEvents() {
    const reportNow = report();
    $('#event-list').innerHTML = state.events.map((item, index) => {
      const sequenceBad = reportNow.sequenceIssues.some(issue => issue.includes(`收到 ${item.seq}`));
      const visibilityBad = reportNow.visibilityIssues.some(issue => issue.includes(item.event_id));
      const idBad = reportNow.idIssues.some(issue => issue.includes(item.idempotency_key));
      const classes = [item.seq === selected()?.seq ? 'is-selected' : '', sequenceBad ? 'is-gap' : '', visibilityBad ? 'is-visibility' : '', idBad ? 'is-idempotency' : ''].filter(Boolean).join(' ');
      return `<button class="event-row ${classes}" type="button" role="listitem" data-event-index="${index}" aria-pressed="${index === state.selected}"><span class="event-seq">#${item.seq}</span><span class="event-copy"><b>${escape(item.type)}</b><small>${escape(item.idempotency_key || '无幂等键')}</small></span></button>`;
    }).join('');
    const item = selected();
    $('#inspector-meta').textContent = item ? `seq ${item.seq} · ${item.visibility}` : '—';
    $('#inspector-title').textContent = item ? item.type : '等待事件';
    $('#envelope-json').textContent = item ? JSON.stringify(item, null, 2) : '{}';
    $('#projection').innerHTML = `<strong>公开投影</strong>　${escape(selectedProjection(item))}`;
  }
  function renderChecks() {
    const current = report();
    $('#check-list').innerHTML = current.checks.map(item => `<div class="check-row ${item.ok ? 'is-pass' : 'is-fail'}"><span class="check-icon" aria-hidden="true">${item.ok ? '✓' : '!'}</span><span><b>${escape(item.label)}</b><small>${escape(item.detail)}</small></span></div>`).join('');
    $('#metric-events').textContent = state.events.length;
    $('#metric-passed').textContent = current.passed;
    $('#metric-failed').textContent = current.failed;
    $('#metric-seq').textContent = state.events.at(-1)?.seq ?? '—';
    $('#repair-gap').disabled = !current.sequenceIssues.length;
    $('#repair-idempotency').disabled = !current.idIssues.some(issue => issue.includes('幂等键'));
    $('#sanitize-visibility').disabled = !current.visibilityIssues.length;
    $('#notice').textContent = state.notice || (current.ok ? '校验通过，事件可以交给消费者。' : '发现需要处理的契约问题。');
  }
  function render() { renderScenarios(); renderEvents(); renderChecks(); }
  function choose(action) { state = E.reduce(state, action); render(); }

  document.addEventListener('click', event => {
    const scenario = event.target.closest('[data-scenario]');
    if (scenario) { choose({ type: 'scenario', id: scenario.dataset.scenario }); return; }
    const row = event.target.closest('[data-event-index]');
    if (row) { choose({ type: 'event', index: Number(row.dataset.eventIndex) }); return; }
    if (event.target.closest('#repair-gap')) { choose({ type: 'repair-gap' }); return; }
    if (event.target.closest('#repair-idempotency')) { choose({ type: 'repair-idempotency' }); return; }
    if (event.target.closest('#sanitize-visibility')) { choose({ type: 'sanitize-visibility' }); return; }
    if (event.target.closest('#reset')) { choose({ type: 'reset' }); return; }
    if (event.target.closest('#validate')) { choose({ type: 'validate' }); }
  });
  document.addEventListener('keydown', event => {
    if (event.ctrlKey || event.metaKey || event.altKey || event.isComposing) return;
    if (event.target.matches('input, textarea, select')) return;
    const number = Number(event.key);
    if (number >= 1 && number <= E.scenarios.length) { event.preventDefault(); choose({ type: 'scenario', id: E.scenarios[number - 1].id }); }
    if (event.key.toLowerCase() === 'r') { event.preventDefault(); choose({ type: 'reset' }); }
  });
  $('#app').hidden = false;
  $('#loading').hidden = true;
  render();
  });
})();
