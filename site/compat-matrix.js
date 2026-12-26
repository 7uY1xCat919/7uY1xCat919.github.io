(() => {
  'use strict';
  document.addEventListener('DOMContentLoaded', () => {
    const E = window.CompatMatrixEngine;
    if (!E) return;
    const $ = selector => document.querySelector(selector);
    const escape = text => String(text).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
    let state = E.createState();

    function matrix() { return E.evaluateMatrix(state); }
    function selectedEvaluation() { return matrix().find(item => item.id === state.selectedConsumer) || matrix()[0]; }
    function sequenceOf(item) { return E.sequenceOf(item); }
    function renderScenarios() {
      $('#scenario-list').innerHTML = E.SCENARIOS.map(item => `<button class="scenario-card${item.id === state.scenarioId ? ' is-selected' : ''}" type="button" data-scenario="${item.id}" role="listitem" aria-pressed="${item.id === state.scenarioId}"><b>${escape(item.label)}</b><small>${escape(item.description)}</small><em>${escape(item.schema.replace('amao.event/', 'contract / '))}</em></button>`).join('');
    }
    function renderMatrix() {
      $('#matrix-list').innerHTML = matrix().map(item => {
        const selected = item.id === state.selectedConsumer;
        const sequence = item.issues.sequence.length ? '缺口' : '连续';
        const idempotency = item.issues.idempotency.length ? '冲突' : '一致';
        const statusLabel = item.status === 'compatible' ? '可接收' : item.status === 'risk' ? '需处理' : '拒绝';
        return `<button class="matrix-row is-${item.status}${selected ? ' is-selected' : ''}" type="button" data-consumer="${item.id}" role="listitem" aria-pressed="${selected}"><span class="consumer-name"><b>${escape(item.label)}</b><small>${escape(item.owner)}</small></span><span class="matrix-cell">${escape(item.accepts.join(' · '))}</span><span class="matrix-cell ${item.acceptedSchema ? 'is-pass' : 'is-reject'}">${escape(item.shape)}</span><span class="matrix-cell ${item.issues.sequence.length || item.issues.idempotency.length ? 'is-risk' : 'is-pass'}">${sequence} / ${idempotency}</span><span class="result-badge is-${item.status}">${statusLabel}</span></button>`;
      }).join('');
    }
    function renderDiffs() {
      $('#diff-list').innerHTML = E.DIFFS.map(diff => `<div class="diff-row" role="listitem"><span class="diff-label">${escape(diff.label)}</span><span class="diff-path">${escape(diff.from)}</span><span class="diff-path is-to">${escape(diff.to)}</span><span class="diff-impact is-${escape(diff.impact)}">${escape(diff.impact)}</span><span class="diff-detail">${escape(diff.detail)}</span></div>`).join('');
    }
    function renderInspector() {
      const selected = selectedEvaluation();
      const item = state.events[state.selectedEvent] || state.events[0];
      const statusLabel = selected.status === 'compatible' ? '可接收' : selected.status === 'risk' ? '需处理' : '拒绝';
      const reasons = selected.reasons.length ? selected.reasons.map(reason => `<li>${escape(reason)}</li>`).join('') : '<li>当前事件流满足它声明的能力边界。</li>';
      const picker = state.events.map((event, index) => `<button type="button" class="event-chip${index === state.selectedEvent ? ' is-selected' : ''}" data-event-index="${index}">#${escape(sequenceOf(event))} ${escape(event.type)}</button>`).join('');
      $('#inspector').innerHTML = `<h3>${escape(selected.label)} <span class="inspector-badge is-${selected.status}">${statusLabel}</span></h3><p><strong>接受</strong> ${escape(selected.accepts.join(' · '))}</p><p><strong>字段形状</strong> ${escape(selected.shape)} · <strong>幂等</strong> ${escape(selected.idempotency)}</p><p><strong>拒绝原因</strong></p><ul>${reasons}</ul><p><strong>回滚路径</strong> ${escape(selected.rollback)}</p><div class="event-picker">${picker}</div>`;
      $('#event-json').textContent = JSON.stringify(item || {}, null, 2);
    }
    function renderRisks() {
      const selected = selectedEvaluation();
      const rows = [
        { label: '版本与字段能力', ok: selected.acceptedSchema && !selected.reasons.some(reason => reason.includes('结构') || reason.includes('版本')), detail: selected.acceptedSchema ? '消费者声明覆盖当前契约版本。' : `当前事件是 ${E.schemaOf ? E.schemaOf(state.events) : state.events[0]?.schema}，消费者没有接收声明。` },
        { label: '序号连续性', ok: selected.issues.sequence.length === 0, detail: selected.issues.sequence.length ? selected.issues.sequence.join('；') : '没有发现序号缺口。' },
        { label: '幂等键一致性', ok: selected.issues.idempotency.length === 0, detail: selected.issues.idempotency.length ? selected.issues.idempotency.join('；') : '没有发现冲突 payload。' },
        { label: '回滚路径', ok: Boolean(selected.rollback), detail: selected.rollback }
      ];
      $('#risk-list').innerHTML = rows.map(row => `<div class="risk-row ${row.ok ? 'is-good' : 'is-bad'}"><span class="risk-icon" aria-hidden="true">${row.ok ? '✓' : '!'}</span><span><b>${escape(row.label)}</b><small>${escape(row.detail)}</small></span></div>`).join('');
    }
    function renderMetrics() {
      const current = matrix();
      const schema = state.events[0]?.schema || E.V2;
      const compatible = current.filter(item => item.status === 'compatible').length;
      $('#metric-scenario').textContent = E.SCENARIOS.find(item => item.id === state.scenarioId)?.label || '事件流';
      $('#metric-compatible').textContent = `${compatible}/${current.length}`;
      $('#metric-risk').textContent = current.filter(item => item.status !== 'compatible').length;
      $('#metric-schema').textContent = schema.replace('amao.event/', '/');
      $('#repair-sequence').disabled = !E.validateEvents(state.events).sequence.length;
      $('#repair-idempotency').disabled = !E.validateEvents(state.events).idempotency.length;
      $('#reject').disabled = selectedEvaluation().status === 'compatible';
      $('#rollback').disabled = !state.backup;
      $('#notice').textContent = state.notice || '选择消费者查看兼容性。';
    }
    function render() { renderScenarios(); renderMatrix(); renderDiffs(); renderInspector(); renderRisks(); renderMetrics(); }
    function choose(action) { state = E.reduce(state, action); render(); }

    document.addEventListener('click', event => {
      const scenario = event.target.closest('[data-scenario]');
      if (scenario) { choose({ type: 'scenario', id: scenario.dataset.scenario }); return; }
      const consumer = event.target.closest('[data-consumer]');
      if (consumer) { choose({ type: 'consumer', id: consumer.dataset.consumer }); return; }
      const eventChip = event.target.closest('[data-event-index]');
      if (eventChip) { choose({ type: 'event', index: Number(eventChip.dataset.eventIndex) }); return; }
      if (event.target.closest('#repair-sequence')) { choose({ type: 'repair-sequence' }); return; }
      if (event.target.closest('#repair-idempotency')) { choose({ type: 'repair-idempotency' }); return; }
      if (event.target.closest('#reject')) { choose({ type: 'reject' }); return; }
      if (event.target.closest('#rollback')) { choose({ type: 'rollback' }); return; }
      if (event.target.closest('#reset')) { choose({ type: 'reset' }); return; }
      if (event.target.closest('#validate')) { choose({ type: 'validate' }); }
    });
    document.addEventListener('keydown', event => {
      if (event.ctrlKey || event.metaKey || event.altKey || event.isComposing) return;
      if (event.key.toLowerCase() === 'r') { event.preventDefault(); choose({ type: 'reset' }); }
    });
    $('#app').hidden = false;
    $('#loading').hidden = true;
    render();
  });
})();
