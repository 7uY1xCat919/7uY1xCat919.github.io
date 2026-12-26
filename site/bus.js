// Cross-system event bus console UI. All mutations stay in memory so the page
// remains safe to open locally and can be bundled as one offline artifact.
(() => {
  'use strict';
  const engine = window.BusEngine;
  if (!engine) return;

  const $ = (selector) => document.querySelector(selector);
  const make = (tag, className, text) => {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text !== undefined) element.textContent = text;
    return element;
  };
  const sourceClass = (source) => `source-badge--${source}`;
  const stateClass = (state) => `state-badge--${state}`;
  const stateText = (state) => engine.stateLabels[state] || state;
  const sourceText = (source) => engine.sourceLabels[source] || source;

  let state = engine.create();
  let source = 'all';
  let text = '';

  function renderSummary() {
    const summary = engine.summarize(state);
    $('#summary-cursor').textContent = summary.cursor;
    $('#header-cursor').textContent = summary.cursor;
    $('#summary-total').textContent = summary.total;
    $('#summary-open').textContent = summary.open;
    $('#summary-open-detail').textContent = `${summary.retrying} 重试 · ${summary.failed} 失败 · ${summary.queued} 排队`;
    $('#summary-latency').innerHTML = `${summary.avgLatency}<span>ms</span>`;
  }

  function renderList() {
    const rows = engine.filter(state, { source, text });
    const list = $('#event-list');
    list.replaceChildren();
    rows.forEach((event) => {
      const row = make('button', 'event-row' + (event.id === state.selected ? ' is-selected' : ''));
      row.type = 'button';
      row.dataset.id = event.id;
      row.setAttribute('role', 'listitem');
      row.setAttribute('aria-label', `序号 ${event.seq}，${event.title}，${stateText(event.state)}`);

      const sequence = make('span', 'seq-cell');
      sequence.append(make('b', '', `#${event.seq}`), make('span', '', event.time));
      const main = make('span', 'event-main');
      const titleLine = make('span', 'event-title-line');
      titleLine.append(make('span', `source-badge ${sourceClass(event.source)}`, sourceText(event.source)), make('span', 'event-title', event.title));
      main.append(titleLine, make('span', 'event-type', event.type));
      const targets = make('span', 'target-list');
      event.targets.forEach((target) => targets.append(make('span', 'target-chip', target)));
      main.append(targets);
      const meta = make('span', 'row-meta');
      meta.append(make('span', 'row-time', `${event.latency ? event.latency + 'ms' : '—'}`), make('span', `state-badge ${stateClass(event.state)}`, stateText(event.state)));
      row.append(sequence, main, meta);
      row.addEventListener('click', () => { state.selected = event.id; render(); });
      list.append(row);
    });
    $('#stream-count').textContent = `${rows.length} 条`;
    $('#empty-state').hidden = rows.length > 0;
  }

  function renderInspector() {
    const event = engine.eventById(state, state.selected);
    const empty = $('#inspector-empty');
    const content = $('#inspector-content');
    if (!event) {
      empty.hidden = false;
      content.hidden = true;
      $('#inspector-source').textContent = '—';
      return;
    }
    empty.hidden = true;
    content.hidden = false;
    const sourceBadge = $('#inspector-source');
    sourceBadge.className = `source-badge ${sourceClass(event.source)}`;
    sourceBadge.textContent = sourceText(event.source);
    $('#detail-seq').textContent = `#${event.seq} · ${event.time}`;
    const status = $('#detail-state');
    status.className = `state-badge ${stateClass(event.state)}`;
    status.textContent = stateText(event.state);
    $('#detail-title').textContent = event.title;
    $('#detail-type').textContent = event.type;
    $('#detail-summary').textContent = event.summary;
    $('#detail-source').textContent = sourceText(event.source);
    $('#detail-target').textContent = event.targets.join(' · ');
    $('#detail-attempts').textContent = `${event.attempts} / ${event.maxAttempts}${event.replays ? ` · 回放 ${event.replays} 次` : ''}`;
    $('#detail-latency').textContent = event.latency ? `${event.latency} ms` : '尚无样本';
    $('#detail-payload').textContent = JSON.stringify(event.payload, null, 2);
    $('#detail-action-note').textContent = event.lastAction ? `最近操作：${event.lastAction}` : '原始记录';
    $('#action-retry').disabled = event.state === 'delivered' || event.state === 'recovered' || event.attempts >= event.maxAttempts;
    $('#action-replay').disabled = false;
    $('#action-recover').disabled = event.state === 'recovered';
  }

  function render() {
    renderSummary();
    renderList();
    renderInspector();
  }

  function runAction(action) {
    if (!state.selected) return;
    state = engine[action](state, state.selected);
    render();
  }

  document.querySelectorAll('[data-source]').forEach((button) => {
    button.addEventListener('click', () => {
      source = button.dataset.source;
      document.querySelectorAll('[data-source]').forEach((item) => {
        const active = item === button;
        item.classList.toggle('is-active', active);
        item.setAttribute('aria-pressed', String(active));
      });
      renderList();
    });
  });
  $('#search').addEventListener('input', (event) => { text = event.target.value; renderList(); });
  $('#action-retry').addEventListener('click', () => runAction('retry'));
  $('#action-replay').addEventListener('click', () => runAction('replay'));
  $('#action-recover').addEventListener('click', () => runAction('recover'));
  $('#replay-all').addEventListener('click', () => {
    state = engine.replayAll(state);
    render();
  });

  $('#console').hidden = false;
  $('#loading').hidden = true;
  render();
})();
