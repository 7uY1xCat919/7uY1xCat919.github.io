(() => {
  'use strict';
  const engine = window.ReleaseCockpitEngine;
  if (!engine) return;
  const $ = id => document.getElementById(id);
  let state = engine.makeState();
  const controls = ['coverage', 'recovery', 'risk', 'mobile', 'budget'];
  const esc = value => String(value).replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  function renderLimits() {
    const l = state.limits;
    $('coverage').value = l.coverage;
    $('recovery').value = l.recovery;
    $('risk').value = l.risk;
    $('mobile').value = l.mobile;
    $('budget').value = l.budget;
    $('coverage-out').textContent = `${l.coverage}%`;
    $('recovery-out').textContent = `${l.recovery}s`;
    $('risk-out').textContent = `${l.risk} 项`;
    $('mobile-out').textContent = `${l.mobile}px`;
    $('budget-out').textContent = `${l.budget} 次`;
  }
  function renderWorkflows(report) {
    $('workflows').innerHTML = engine.WORKFLOWS.map(workflow => {
      const item = report?.workflows.find(row => row.id === workflow.id);
      const pass = item?.pass;
      return `<article class="rc-workflow ${item && !pass ? 'is-blocked' : ''}">
        <div class="rc-workflow-head"><span>${esc(workflow.owner)}</span><b>${!report ? '待运行' : pass ? '通过' : '阻断'}</b></div>
        <h3>${esc(workflow.title)}</h3><strong>${item?.value ?? workflow.score[state.versionId]}/100</strong>
        <p>${esc(workflow.evidence)}</p><button type="button" data-workflow="${workflow.id}">${item?.forced ? '恢复这条线' : '模拟阻断'}</button>
      </article>`;
    }).join('');
  }
  function renderGates(report) {
    const base = [
      ['coverage', '证据覆盖', '运行后检查覆盖率。'], ['recovery', '恢复窗口', '运行后检查恢复耗时。'],
      ['risk', '公开风险', '只允许合成字段。'], ['mobile', '移动端门槛', '检查 390px 和 320px。'], ['budget', '回滚预算', '运行后检查预算。']
    ];
    const map = new Map((report?.gates || []).map(row => [row.id, row]));
    $('gates').innerHTML = base.map(([id, title, fallback], index) => {
      const item = map.get(id);
      const blocked = item?.forced;
      return `<div class="rc-gate ${blocked ? 'is-blocked' : ''}"><div><small>0${index + 1}</small><b>${title}</b><span>${!report ? '待运行' : item.pass ? '通过' : '阻断'}</span></div><p>${esc(item?.evidence || fallback)}</p><button type="button" data-gate="${id}">${blocked ? '恢复这道门' : '模拟阻断'}</button></div>`;
    }).join('');
  }
  function renderReport(report) {
    if (!report) {
      $('verdict').className = 'rc-verdict idle';
      $('verdict').textContent = '尚未运行驾驶舱验收';
      $('pass').textContent = '0'; $('total').textContent = '8';
      $('risks').innerHTML = '<li class="empty">运行后，风险会按优先级出现。</li>';
      $('rollback-copy').textContent = '运行后会给出可执行建议。'; $('next-copy').textContent = '运行后会给出下一批次计划。';
      for (const key of controls) $(key + '-metric').textContent = '—';
      return;
    }
    const good = report.verdict === 'pass';
    $('verdict').className = `rc-verdict ${report.verdict}`;
    $('verdict').textContent = good ? '驾驶舱通过，可以推进' : '驾驶舱阻断，先处理风险';
    $('pass').textContent = report.passCount; $('total').textContent = report.total;
    $('coverage-metric').textContent = `${report.metrics.coverage}%`; $('recovery-metric').textContent = `${report.metrics.recovery}s`;
    $('risk-metric').textContent = `${report.metrics.risk} 项`; $('mobile-metric').textContent = `${report.metrics.mobile}px`; $('budget-metric').textContent = `${report.metrics.budget} 次`;
    $('risks').innerHTML = report.risks.length ? report.risks.map(risk => `<li><b>#${risk.rank} ${esc(risk.title)}</b><span>${esc(risk.text)}</span><small>${esc(risk.action)}</small></li>`).join('') : '<li class="empty">没有阻断项，可以推进。</li>';
    $('rollback-copy').textContent = report.rollback; $('next-copy').textContent = report.nextPlan;
  }
  function renderHistory(rows = engine.readHistory()) {
    $('history').innerHTML = rows.length ? rows.map(row => `<li><b>${esc(engine.VERSIONS[row.versionId]?.label || row.versionId)}</b><span>${row.passCount}/${row.total} 通过</span><em>${row.verdict === 'pass' ? '可放行' : '阻断'}</em></li>`).join('') : '<li class="empty">还没有保存记录。</li>';
  }
  function render() {
    const version = engine.VERSIONS[state.versionId];
    renderLimits(); $('version').value = state.versionId; $('version-label').textContent = version.label;
    $('stage').textContent = ['准备', '预检', '放流', '完成'][state.stage];
    $('cockpit-state').textContent = state.report ? (state.report.verdict === 'pass' ? '可放行' : '有阻断') : '待命';
    $('workflow-count').textContent = state.report ? `${state.report.workflows.filter(x => x.pass).length} / 3` : '0 / 3';
    $('gate-count').textContent = state.report ? `${state.report.gates.filter(x => x.pass).length} / 5` : '0 / 5';
    renderWorkflows(state.report); renderGates(state.report); renderReport(state.report); renderHistory(); $('main').hidden = false;
  }
  controls.forEach(key => $(key).addEventListener('input', () => { state = engine.withLimit(state, key, $(key).value); render(); }));
  $('version').addEventListener('change', () => { state = engine.withVersion(state, $('version').value); render(); $('notice').textContent = '已切换版本'; });
  $('workflows').addEventListener('click', event => { const button = event.target.closest('[data-workflow]'); if (!button) return; state = engine.toggleBlocked(state, button.dataset.workflow); render(); $('notice').textContent = '已切换工作流阻断'; });
  $('gates').addEventListener('click', event => { const button = event.target.closest('[data-gate]'); if (!button) return; state = engine.toggleBlocked(state, button.dataset.gate); render(); $('notice').textContent = '已切换质量门阻断'; });
  $('run').addEventListener('click', () => { state = {...state, report: engine.evaluate(state)}; render(); $('notice').textContent = '驾驶舱验收已完成'; });
  $('advance').addEventListener('click', () => { state = engine.shiftStage(state, 1); render(); $('notice').textContent = '已推进阶段'; });
  $('rollback').addEventListener('click', () => { state = engine.shiftStage(state, -1); render(); $('notice').textContent = '已回滚阶段'; });
  $('save').addEventListener('click', () => { state = {...state, report: state.report || engine.evaluate(state)}; render(); engine.save(state); $('notice').textContent = '已保存驾驶记录'; });
  $('reset').addEventListener('click', () => { state = engine.makeState(state.versionId); render(); $('notice').textContent = '已重置本轮'; });
  $('clear').addEventListener('click', () => { engine.clearHistory(); render(); $('notice').textContent = '记录已清空'; });
  render();
})();
