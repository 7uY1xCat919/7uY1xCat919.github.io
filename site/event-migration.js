(() => {
  'use strict';
  document.addEventListener('DOMContentLoaded', () => {
    const E = window.EventMigrationEngine;
    if (!E) return;
    const $ = selector => document.querySelector(selector);
    const escape = text => String(text).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
    let state = E.createState();

    function report() { return E.validate(state); }
    function eventList() { return state.target || state.source; }
    function sequenceOf(item) { return item?.stream?.sequence?.number ?? item?.seq; }
    function keyOf(item) { return item?.idempotency?.key ?? item?.idempotency_key; }
    function selected() { return eventList()[state.selected] || eventList()[0]; }
    function sequenceBad(index) {
      if (index < 1) return false;
      const list = eventList();
      return sequenceOf(list[index]) !== sequenceOf(list[index - 1]) + 1;
    }
    function keyBad(item) {
      const key = keyOf(item);
      return key && report().idempotency.some(issue => issue.includes(key));
    }
    function renderConsumers() {
      $('#consumer-list').innerHTML = E.CLIENTS.map(client => {
        const isSelected = client.id === state.consumer;
        const negotiated = state.negotiation === 'accepted' && state.negotiated === E.TO && client.id === state.consumer;
        return `<button class="consumer-card${isSelected ? ' is-selected' : ''}" type="button" data-client="${client.id}" role="listitem" aria-pressed="${isSelected}"><b>${escape(client.label)}</b><small>${escape(client.detail)}</small><em>${negotiated ? '已协商 /2' : `accepts ${client.accepts.join(' · ')}`}</em></button>`;
      }).join('');
    }
    function renderDiffs() {
      $('#diff-list').innerHTML = E.DIFFS.map(diff => `<div class="diff-row" role="listitem"><span class="diff-label">${escape(diff.label)}</span><span class="diff-path">${escape(diff.from)}</span><span class="diff-path is-to">${escape(diff.to)}</span><span class="diff-kind is-${escape(diff.kind)}">${escape(diff.kind)}</span><span class="diff-detail">${escape(diff.detail)}</span></div>`).join('');
    }
    function renderEvents() {
      const list = eventList();
      $('#event-list').innerHTML = list.map((item, index) => {
        const seqIssue = sequenceBad(index);
        const idIssue = keyBad(item);
        const selected = index === state.selected;
        const status = seqIssue ? '序号缺口' : idIssue ? '幂等冲突' : state.target ? 'V0.48' : 'V0.47';
        const bad = seqIssue || idIssue;
        const key = keyOf(item) || '无幂等键';
        return `<button class="event-row${selected ? ' is-selected' : ''}${seqIssue ? ' is-gap' : ''}${idIssue ? ' is-idempotency' : ''}" type="button" data-event-index="${index}" role="listitem" aria-pressed="${selected}"><span class="event-seq">#${escape(sequenceOf(item))}</span><span class="event-copy"><b>${escape(item.type)}</b><small>${escape(key)}</small></span><span class="event-status${bad ? ' is-bad' : ''}">${status}</span></button>`;
      }).join('');
    }
    function renderInspector() {
      const item = selected();
      if (!item) return;
      const index = state.selected;
      const badSequence = sequenceBad(index);
      const badKey = keyBad(item);
      const note = badSequence ? '当前事件打断了连续序号，迁移必须先补入恢复事件。' : badKey ? '当前幂等键和另一条事件的 payload 不同，必须隔离后再交付。' : state.target ? '目标 envelope 已生成，可以继续检查其他规则。' : '这是迁移前的 V0.47 envelope。';
      $('#inspector-detail').innerHTML = `<h3>${escape(item.type)} <span class="inspector-meta">seq ${escape(sequenceOf(item))}</span></h3><p><strong>检查提示</strong> ${escape(note)}</p>`;
      $('#source-json').textContent = JSON.stringify(state.source[index] || state.source[0] || {}, null, 2);
      $('#target-json').textContent = state.target ? JSON.stringify(state.target[index] || state.target[0] || {}, null, 2) : '等待协商与迁移';
    }
    function renderChecks() {
      const current = report();
      $('#check-list').innerHTML = current.checks.map(item => `<div class="check-row ${item.ok ? 'is-pass' : 'is-fail'}"><span class="check-icon" aria-hidden="true">${item.ok ? '✓' : '!'}</span><span><b>${escape(item.label)}</b><small>${escape(item.detail)}</small></span></div>`).join('');
      const phase = state.phase === 'source' ? 'V0.47' : state.phase === 'negotiated' ? '已协商' : state.phase === 'migrated' ? 'V0.48' : state.phase === 'rejected' ? '已拒绝' : '已回滚';
      const negotiated = state.negotiation === 'accepted' ? '/2 已接受' : state.negotiation === 'rejected' ? '已拒绝' : '待协商';
      $('#metric-phase').textContent = phase;
      $('#metric-negotiated').textContent = negotiated;
      $('#metric-failed').textContent = current.failed;
      $('#metric-events').textContent = eventList().length;
      $('#migrate').disabled = state.negotiated !== E.TO || state.negotiation !== 'accepted' || Boolean(state.target);
      $('#repair-sequence').disabled = !state.target || !current.sequence.length;
      $('#repair-idempotency').disabled = !state.target || !current.idempotency.length;
      $('#reject').disabled = !state.target || state.phase === 'rejected';
      $('#rollback').disabled = !state.backup;
      $('#notice').textContent = state.notice || (current.ok ? '迁移检查通过。' : '仍有规则未通过。');
    }
    function render() { renderConsumers(); renderDiffs(); renderEvents(); renderInspector(); renderChecks(); }
    function choose(action) { state = E.reduce(state, action); render(); }

    document.addEventListener('click', event => {
      const client = event.target.closest('[data-client]');
      if (client) { choose({ type: 'consumer', id: client.dataset.client }); return; }
      const row = event.target.closest('[data-event-index]');
      if (row) { choose({ type: 'event', index: Number(row.dataset.eventIndex) }); return; }
      if (event.target.closest('#negotiate')) { choose({ type: 'negotiate' }); return; }
      if (event.target.closest('#migrate')) { choose({ type: 'migrate' }); return; }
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
