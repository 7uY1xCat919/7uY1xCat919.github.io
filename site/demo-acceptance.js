(function () {
  'use strict';
  const engine = window.DemoAcceptanceEngine;
  if (!engine) return;

  const $ = (selector) => document.querySelector(selector);
  const state = { current: engine.makeSession('v054') };
  const els = {
    main: $('#main'), batch: $('#batch'), batchTitle: $('#batch-title'), batchSummary: $('#batch-summary'), batchNotes: $('#batch-notes'),
    run: $('#run'), save: $('#save'), reset: $('#reset'), saveStatus: $('#save-status'), verdict: $('#verdict'), gateList: $('#gate-list'),
    gatePassCount: $('#gate-pass-count'), riskList: $('#risk-list'), rollback: $('#rollback'), nextPlan: $('#next-plan'), historyList: $('#history-list'),
    clearHistory: $('#clear-history'), reportTime: $('#report-time'), heroEvidence: $('#hero-evidence'), heroPrivacy: $('#hero-privacy'),
    coverage: $('#coverage'), recovery: $('#recovery'), publicRisk: $('#public-risk'), mobile: $('#mobile'),
    coverageValue: $('#coverage-value'), recoveryValue: $('#recovery-value'), publicValue: $('#public-value'), mobileValue: $('#mobile-value'),
    metricCoverage: $('#metric-coverage'), metricCoverageNote: $('#metric-coverage-note'), metricRecovery: $('#metric-recovery'), metricRecoveryNote: $('#metric-recovery-note'),
    metricRisk: $('#metric-risk'), metricRiskNote: $('#metric-risk-note'), metricMobile: $('#metric-mobile'), metricMobileNote: $('#metric-mobile-note')
  };

  function esc(value) {
    return String(value).replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' }[char]));
  }

  function setThresholdLabels() {
    els.coverageValue.textContent = `${els.coverage.value}%`;
    els.recoveryValue.textContent = `${els.recovery.value} 秒`;
    els.publicValue.textContent = `${els.publicRisk.value} 项`;
    els.mobileValue.textContent = `${els.mobile.value} px`;
  }

  function renderBatch() {
    const batch = engine.BATCHES[state.current.batchId];
    els.batch.value = state.current.batchId;
    els.batchTitle.textContent = batch.label;
    els.batchSummary.textContent = batch.summary;
    els.batchNotes.innerHTML = batch.notes.map((note) => `<span class="da-note-chip">${esc(note)}</span>`).join('');
    els.heroEvidence.textContent = batch.notes.find((note) => /证据/.test(note))?.replace(/[^0-9]/g, '') || '0';
    els.heroPrivacy.textContent = String(batch.publicRisk);
  }

  function renderGates(report) {
    const entries = report ? report.gates : engine.BATCHES[state.current.batchId].gates.map((gate) => ({ ...gate, pass: false, forced: false }));
    els.gateList.innerHTML = entries.map((gate, index) => {
      const status = report ? (gate.pass ? '通过' : '阻断') : '待运行';
      const action = gate.forced ? '恢复这道质量门' : '模拟阻断';
      return `<article class="da-gate${gate.forced ? ' is-blocked' : ''}" role="listitem"><div class="da-gate-top"><span class="da-gate-index">0${index + 1}</span><span class="da-status">${status}</span></div><h3>${esc(gate.title)}</h3><p>${esc(gate.evidence)}</p><div class="da-gate-score">${gate.score}<small>/ 100 · ${esc(gate.proof)}</small></div><button class="da-gate-action" type="button" data-gate="${esc(gate.id)}">${action}</button></article>`;
    }).join('');
    els.gatePassCount.textContent = report ? String(report.passCount) : '0';
  }

  function renderReport(report) {
    if (!report) {
      els.verdict.className = 'da-verdict da-verdict-idle';
      els.verdict.innerHTML = '<span class="da-verdict-icon" aria-hidden="true">○</span><span>尚未运行验收</span>';
      ['metricCoverage', 'metricRecovery', 'metricRisk', 'metricMobile'].forEach((key) => { els[key].textContent = '—'; });
      ['metricCoverageNote', 'metricRecoveryNote', 'metricRiskNote', 'metricMobileNote'].forEach((key) => { els[key].textContent = '待运行'; });
      els.reportTime.textContent = '等待运行';
      els.riskList.innerHTML = '<p class="da-empty">运行验收后，风险会按优先级出现在这里。</p>';
      els.rollback.innerHTML = '<span aria-hidden="true">↩</span><div><strong>回滚建议</strong><p>运行验收后，会保留一条可执行的回滚动作。</p></div>';
      els.nextPlan.innerHTML = '<span class="da-next-icon" aria-hidden="true">→</span><div><strong>下一批次计划</strong><p>运行本批次后，这里会给出最短的下一步。</p></div>';
      return;
    }
    const pass = report.verdict === 'pass';
    els.verdict.className = `da-verdict ${pass ? 'da-verdict-pass' : 'da-verdict-blocked'}`;
    els.verdict.innerHTML = `<span class="da-verdict-icon" aria-hidden="true">${pass ? '✓' : '!'}</span><span>${pass ? '可以进入公开演示' : '先修复阻断项'}</span>`;
    els.metricCoverage.textContent = `${report.metrics.coverage}%`;
    els.metricCoverageNote.textContent = `门槛 ${report.thresholds.coverage}%`;
    els.metricRecovery.textContent = `${report.metrics.recovery}s`;
    els.metricRecoveryNote.textContent = report.metrics.recovery <= report.thresholds.recovery ? `门槛 ${report.thresholds.recovery}s` : `超出 ${report.metrics.recovery - report.thresholds.recovery}s`;
    els.metricRisk.textContent = `${report.metrics.publicRisk} 项`;
    els.metricRiskNote.textContent = report.metrics.publicRisk <= report.thresholds.publicRisk ? '公开范围安全' : `门槛 ${report.thresholds.publicRisk} 项`;
    els.metricMobile.textContent = `${report.metrics.mobileWidth}px`;
    els.metricMobileNote.textContent = report.metrics.mobileWidth <= report.thresholds.mobile ? `门槛 ${report.thresholds.mobile}px` : `超出 ${report.metrics.mobileWidth - report.thresholds.mobile}px`;
    els.reportTime.textContent = new Date(report.evaluatedAt).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' });
    els.riskList.innerHTML = report.risks.length ? report.risks.map((risk) => `<div class="da-risk"><div><strong>${esc(risk.gate)}</strong>${esc(risk.text)}<br><span>处理：${esc(risk.action)}</span></div></div>`).join('') : '<p class="da-empty">没有阻断项，可以进入下一批次。</p>';
    els.rollback.innerHTML = `<span aria-hidden="true">↩</span><div><strong>回滚建议</strong><p>${esc(report.rollback)}</p></div>`;
    els.nextPlan.innerHTML = `<span class="da-next-icon" aria-hidden="true">→</span><div><strong>下一批次计划</strong><p>${esc(report.nextPlan)}</p></div>`;
  }

  function renderHistory(history) {
    const items = history || engine.readHistory();
    els.historyList.innerHTML = items.length ? items.map((item) => `<li class="da-history-item"><div><strong>${esc(engine.BATCHES[item.batchId]?.label || item.batchId)}</strong><small>${new Date(item.evaluatedAt).toLocaleString('zh-CN')} · 覆盖率 ${item.coverage}% · ${item.passCount}/${item.total} 通过</small></div><span class="da-history-badge${item.verdict === 'blocked' ? ' blocked' : ''}">${item.verdict === 'pass' ? '可公开' : '阻断'}</span></li>`).join('') : '<li class="da-empty">还没有保存记录。</li>';
  }

  function run() {
    state.current = { ...state.current, report: engine.evaluate(state.current) };
    renderReport(state.current.report); renderGates(state.current.report); els.saveStatus.textContent = '验收结果已更新';
  }

  function changeThreshold(key, value) {
    state.current = engine.withThreshold(state.current, key, value); setThresholdLabels(); renderReport(null); renderGates(null); els.saveStatus.textContent = '门槛已调整，等待重新运行';
  }

  function bind() {
    els.run.addEventListener('click', run);
    els.batch.addEventListener('change', () => { state.current = engine.withBatch(state.current, els.batch.value); renderBatch(); renderReport(null); renderGates(null); els.saveStatus.textContent = '已切换验收批次'; });
    [['coverage', els.coverage], ['recovery', els.recovery], ['publicRisk', els.publicRisk], ['mobile', els.mobile]].forEach(([key, input]) => input.addEventListener('input', () => changeThreshold(key, input.value)));
    els.gateList.addEventListener('click', (event) => { const button = event.target.closest('[data-gate]'); if (!button) return; state.current = engine.toggleBlocked(state.current, button.dataset.gate); renderReport(null); renderGates(null); els.saveStatus.textContent = '已切换模拟阻断，运行后查看结果'; });
    els.save.addEventListener('click', () => { const report = state.current.report || engine.evaluate(state.current); state.current = { ...state.current, report }; renderHistory(engine.save(state.current)); els.saveStatus.textContent = '已保存到本机'; });
    els.reset.addEventListener('click', () => { state.current = engine.makeSession(state.current.batchId); els.coverage.value = 85; els.recovery.value = 30; els.publicRisk.value = 0; els.mobile.value = 390; setThresholdLabels(); renderReport(null); renderGates(null); els.saveStatus.textContent = '已重置本批次'; });
    els.clearHistory.addEventListener('click', () => { renderHistory(engine.clearHistory()); els.saveStatus.textContent = '本机记录已清空'; });
  }

  renderBatch(); setThresholdLabels(); renderReport(null); renderGates(null); renderHistory(); bind(); els.main.hidden = false;
})();
