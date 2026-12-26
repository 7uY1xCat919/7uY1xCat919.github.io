(() => {
  'use strict';
  document.addEventListener('DOMContentLoaded', () => {
    const E = window.ProgressMigrationEngine;
    if (!E) return;
    const $ = selector => document.querySelector(selector);
    const escape = text => String(text).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
    const format = value => value === undefined ? '—' : typeof value === 'string' ? value : JSON.stringify(value);
    let state = E.createState();

    const timelineItems = [
      { id: 'source', label: '保留 V0.46', note: '原始结果' },
      { id: 'migrated', label: '生成目标草稿', note: 'V0.47 结构' },
      { id: 'completed', label: '补全字段', note: '派生值落位' },
      { id: 'checkpoint', label: '拒绝旧检查点', note: '隔离旧版本' },
      { id: 'rollback', label: '保留回滚口', note: '失败可恢复' }
    ];

    function report() { return E.validate(state); }
    function selectedField() { return E.fieldRows(state).find(field => field.path === state.selectedField) || E.fieldRows(state)[0]; }
    function stageStatus(id) {
      const current = report();
      if (id === 'source') return 'done';
      if (id === 'migrated') return state.target ? 'done' : 'active';
      if (id === 'completed') return state.target && current.missing.length === 0 ? 'done' : state.target ? 'active' : '';
      if (id === 'checkpoint') return current.checkpointRejected ? 'done' : state.target ? 'active' : '';
      if (id === 'rollback') return state.phase === 'rolledBack' ? 'done' : state.backup ? 'active' : '';
      return '';
    }
    function renderTimeline() {
      $('#timeline').innerHTML = timelineItems.map(item => {
        const status = stageStatus(item.id);
        return `<div class="timeline-item ${status ? `is-${status}` : ''}" role="listitem"><b>${escape(item.label)}</b><small>${escape(item.note)}</small></div>`;
      }).join('');
    }
    function renderFields() {
      const fields = E.fieldRows(state);
      $('#field-list').innerHTML = fields.map(field => {
        const selected = field.path === state.selectedField ? ' is-selected' : '';
        const missing = field.status === 'missing' ? ' is-missing' : '';
        const statusLabel = field.status === 'ready' ? '已补全' : field.status === 'missing' ? '待补全' : '等待';
        return `<button class="field-row${selected}${missing}" type="button" data-field="${escape(field.path)}" role="listitem" aria-pressed="${field.path === state.selectedField}"><span class="field-name">${escape(field.label)}<small>${escape(field.path)}</small></span><span class="field-value">${escape(format(field.sourceValue))}</span><span class="field-value field-target${missing}">${escape(format(field.targetValue))}</span><span class="field-status ${field.status === 'missing' ? 'is-missing' : field.status === 'waiting' ? 'is-waiting' : ''}">${statusLabel}</span></button>`;
      }).join('');
    }
    function renderInspector() {
      const field = selectedField();
      if (!field) return;
      const explanation = field.derive ? `由 ${field.derive === 'rank' ? '结算分数' : field.derive === 'waypointsCompleted' ? '检查点序号与点亮星灯' : field.derive === 'waypointTotal' ? 'V0.47 航线定义' : field.derive} 推导。` : `从 V0.46 的 ${field.source} 映射。`;
      const stateText = field.status === 'missing' ? '目标记录尚未有这个字段。执行“补全缺失字段”后再复核。' : field.status === 'waiting' ? '还没有生成目标记录，先建立迁移草稿。' : '目标字段已经存在，可以继续检查其版本约束。';
      $('#field-detail').innerHTML = `<h3>${escape(field.label)} <span class="field-detail-path">${escape(field.path)}</span></h3><p><strong>依据</strong> ${escape(explanation)}</p><p>${escape(stateText)}</p>`;
      $('#source-json').textContent = JSON.stringify(state.source, null, 2);
      $('#target-json').textContent = state.target ? JSON.stringify(state.target, null, 2) : '等待迁移';
    }
    function renderChecks() {
      const current = report();
      $('#check-list').innerHTML = current.checks.map(item => `<div class="check-row ${item.ok ? 'is-pass' : 'is-fail'}"><span class="check-icon" aria-hidden="true">${item.ok ? '✓' : '!'}</span><span><b>${escape(item.label)}</b><small>${escape(item.detail)}</small></span></div>`).join('');
      const stageLabel = state.phase === 'source' ? 'V0.46' : state.phase === 'needsCompletion' ? '补字段' : state.phase === 'checkpointRejected' ? '拒绝旧点' : state.phase === 'ready' ? 'V0.47' : '已回滚';
      $('#metric-phase').textContent = stageLabel;
      $('#metric-missing').textContent = state.target ? current.missing.length : '—';
      $('#metric-passed').textContent = `${current.passed}/${current.checks.length}`;
      $('#metric-checkpoint').textContent = current.checkpointRejected ? '已拒绝' : state.checkpoint.status === 'legacy' ? '旧版' : state.checkpoint.status || '待检';
      $('#migrate').disabled = Boolean(state.target);
      $('#complete-missing').disabled = !state.target || current.missing.length === 0;
      $('#reject-checkpoint').disabled = current.checkpointRejected;
      $('#rollback').disabled = !state.backup;
      $('#notice').textContent = state.notice || (current.ok ? '迁移检查通过。' : '仍有迁移检查未通过。');
    }
    function render() { renderTimeline(); renderFields(); renderInspector(); renderChecks(); }
    function choose(action) { state = E.reduce(state, action); render(); }

    document.addEventListener('click', event => {
      const field = event.target.closest('[data-field]');
      if (field) { choose({ type: 'field', path: field.dataset.field }); return; }
      if (event.target.closest('#migrate')) { choose({ type: 'migrate' }); return; }
      if (event.target.closest('#complete-missing')) { choose({ type: 'complete' }); return; }
      if (event.target.closest('#reject-checkpoint')) { choose({ type: 'reject-checkpoint' }); return; }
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
