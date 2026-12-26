(function () {
  'use strict';
  const engine = window.NextReleaseEngine;
  if (!engine) return;
  const $ = (id) => document.getElementById(id);
  const state = { current: engine.makeSession('v055') };
  const els = {
    main: $('main'), release: $('release'), title: $('release-title'), summary: $('release-summary'), notes: $('release-notes'),
    run: $('run'), save: $('save'), reset: $('reset'), clear: $('clear'), status: $('status'), verdict: $('verdict'),
    candidateList: $('candidate-list'), gateList: $('gate-list'), pass: $('pass'), total: $('total'), risks: $('risks'), rollback: $('rollback'), next: $('next'), history: $('history'),
    coverage: $('coverage'), recovery: $('recovery'), risk: $('risk'), mobile: $('mobile'), budget: $('budget'),
    coverageOut: $('coverage-out'), recoveryOut: $('recovery-out'), riskOut: $('risk-out'), mobileOut: $('mobile-out'), budgetOut: $('budget-out'),
    metricCoverage: $('metric-coverage'), metricRecovery: $('metric-recovery'), metricRisk: $('metric-risk'), metricMobile: $('metric-mobile'), metricBudget: $('metric-budget')
  };
  const esc = (v) => String(v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' }[c]));
  function labels() { els.coverageOut.textContent = `${els.coverage.value}%`; els.recoveryOut.textContent = `${els.recovery.value}s`; els.riskOut.textContent = `${els.risk.value} 项`; els.mobileOut.textContent = `${els.mobile.value}px`; els.budgetOut.textContent = `${els.budget.value} 次`; }
  function renderRelease() { const r = engine.RELEASES[state.current.releaseId]; els.release.value = state.current.releaseId; els.title.textContent = r.label; els.summary.textContent = r.summary; els.notes.innerHTML = [`${r.candidates.length} 个候选`, `覆盖率 ${r.coverage}%`, `恢复 ${r.recovery}s`, `预算 ${r.budget} 次`].map((x) => `<span>${esc(x)}</span>`).join(''); els.candidateList.innerHTML = r.candidates.map((c) => `<article class="candidate"><span class="candidate-owner">${esc(c.owner)}</span><h3>${esc(c.title)}</h3><strong>${c.score}<small>/100</small></strong><p>${esc(c.evidence)}</p></article>`).join(''); }
  function renderReport(report) {
    if (!report) { els.verdict.className = 'verdict idle'; els.verdict.textContent = '尚未运行验收'; els.pass.textContent = '0'; els.total.textContent = '5'; els.risks.innerHTML = '<p class="empty">运行验收后，风险会按优先级显示。</p>'; els.rollback.textContent = '先运行本批次，系统会给出可执行的回滚建议。'; els.next.textContent = '运行本批次后，这里会给出下一批次计划。'; ['metricCoverage','metricRecovery','metricRisk','metricMobile','metricBudget'].forEach((k) => { els[k].textContent = '—'; }); return; }
    const good = report.verdict === 'pass'; els.verdict.className = `verdict ${good ? 'pass' : 'blocked'}`; els.verdict.textContent = good ? '可以进入公开演示' : '先修复阻断项'; els.pass.textContent = String(report.passCount); els.total.textContent = String(report.total); els.metricCoverage.textContent = `${report.metrics.coverage}%`; els.metricRecovery.textContent = `${report.metrics.recovery}s`; els.metricRisk.textContent = `${report.metrics.publicRisk} 项`; els.metricMobile.textContent = `${report.metrics.mobileWidth}px`; els.metricBudget.textContent = `${report.metrics.budget} 次`; els.risks.innerHTML = report.risks.length ? report.risks.map((r) => `<li><b>${esc(r.gate)}</b><span>${esc(r.text)}</span><small>${esc(r.action)}</small></li>`).join('') : '<p class="empty">没有阻断项，可以进入下一批次。</p>'; els.rollback.textContent = report.rollback; els.next.textContent = report.nextPlan;
  }
  function renderGates(report) { const r = engine.RELEASES[state.current.releaseId]; const rows = [...r.candidates, { id: 'privacy', title: '公开字段边界', owner: '质量', score: 100, evidence: '公开页只使用合成数据。' }, { id: 'mobile', title: '移动端质量', owner: '质量', score: 95, evidence: '390 px 和 320 px 都要无横向溢出。' }]; const lookup = new Map((report?.gates || []).map((g) => [g.id, g])); els.gateList.innerHTML = rows.map((g, i) => { const item = lookup.get(g.id); const blocked = item?.forced; const status = !report ? '待运行' : item.pass ? '通过' : '阻断'; return `<article class="gate ${blocked ? 'forced' : ''}"><div><small>0${i + 1}</small><b>${esc(g.title)}</b><span>${status}</span></div><p>${esc(item?.evidence || g.evidence)}</p><button type="button" data-gate="${g.id}">${blocked ? '恢复这道质量门' : '模拟阻断'}</button></article>`; }).join(''); }
  function renderHistory(list) { const rows = list || engine.readHistory(); els.history.innerHTML = rows.length ? rows.map((r) => `<li><b>${esc(engine.RELEASES[r.releaseId]?.label || r.releaseId)}</b><span>${r.passCount}/${r.total} 通过 · 覆盖率 ${r.coverage}%</span><em>${r.verdict === 'pass' ? '可公开' : '阻断'}</em></li>`).join('') : '<li class="empty">还没有本机记录。</li>'; }
  function run() { state.current = { ...state.current, report: engine.evaluate(state.current) }; renderReport(state.current.report); renderGates(state.current.report); els.status.textContent = '验收结果已更新'; }
  function resetReport() { state.current = engine.makeSession(state.current.releaseId); els.coverage.value = 85; els.recovery.value = 30; els.risk.value = 0; els.mobile.value = 390; els.budget.value = 3; labels(); renderReport(null); renderGates(null); els.status.textContent = '已重置本批次'; }
  els.release.addEventListener('change', () => { state.current = engine.withRelease(state.current, els.release.value); renderRelease(); renderReport(null); renderGates(null); els.status.textContent = '已切换版本'; });
  els.run.addEventListener('click', run); els.reset.addEventListener('click', resetReport);
  [['coverage', els.coverage], ['recovery', els.recovery], ['publicRisk', els.risk], ['mobile', els.mobile], ['budget', els.budget]].forEach(([key, input]) => input.addEventListener('input', () => { state.current = engine.withThreshold(state.current, key, input.value); labels(); renderReport(null); renderGates(null); }));
  els.gateList.addEventListener('click', (e) => { const button = e.target.closest('[data-gate]'); if (!button) return; state.current = engine.toggleBlocked(state.current, button.dataset.gate); renderReport(null); renderGates(null); els.status.textContent = '已切换模拟阻断'; });
  els.save.addEventListener('click', () => { state.current = { ...state.current, report: state.current.report || engine.evaluate(state.current) }; renderReport(state.current.report); renderHistory(engine.save(state.current)); els.status.textContent = '已保存到本机'; });
  els.clear.addEventListener('click', () => { renderHistory(engine.clearHistory()); els.status.textContent = '本机记录已清空'; });
  labels(); renderRelease(); renderReport(null); renderGates(null); renderHistory(); els.main.hidden = false;
})();
