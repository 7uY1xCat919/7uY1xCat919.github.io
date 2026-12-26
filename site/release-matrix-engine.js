(function (global) {
  'use strict';
  const STORAGE_KEY = 'amao:release-matrix:v1';
  const VERSIONS = Object.freeze({
    v056: { label: 'V0.56 迁移与预测', summary: '把跨服迁移、预测回滚和小镇班次季报放进同一张发布矩阵。', compatibility: 93, recovery: 24, publicRisk: 0, mobileWidth: 390, budget: 2 },
    v055: { label: 'V0.55 仲裁与观测', summary: '事件冲突、输入时间轴和小镇路线观测已经形成可回放证据。', compatibility: 96, recovery: 22, publicRisk: 0, mobileWidth: 390, budget: 2 },
    v054: { label: 'V0.54 会话闭环', summary: '会话恢复、双轨回放和小镇路线闭环构成上一轮基线。', compatibility: 94, recovery: 18, publicRisk: 0, mobileWidth: 390, budget: 2 }
  });
  const WORKFLOWS = Object.freeze([
    { id: 'server', owner: '服务端', title: '跨服迁移恢复', href: './migrationdrill.html', scores: { v056: 94, v055: 88, v054: 81 }, evidence: '源服、目标服和检查点映射可逐步核对。' },
    { id: 'client', owner: '客户端', title: '预测回滚实验', href: './predictionlab.html', scores: { v056: 91, v055: 87, v054: 83 }, evidence: '输入、预测、权威和渲染轨可逐帧收敛。' },
    { id: 'town', owner: '小镇', title: '班次季报', href: './town-season-report.html', scores: { v056: 89, v055: 86, v054: 80 }, evidence: '路线健康度、告警和证据覆盖可汇总归档。' }
  ]);
  const clone = v => JSON.parse(JSON.stringify(v));
  const thresholds = session => ({ compatibility: 88, recovery: 30, publicRisk: 0, mobile: 390, budget: 3, ...(session && session.thresholds) });
  const makeSession = versionId => ({ versionId: VERSIONS[versionId] ? versionId : 'v056', thresholds: thresholds(), blocked: [], report: null });
  function readHistory() { try { const raw = global.localStorage?.getItem(STORAGE_KEY); const data = raw ? JSON.parse(raw) : []; return Array.isArray(data) ? data.slice(0, 8) : []; } catch (_) { return []; } }
  function evaluate(session) {
    const state = session || makeSession('v056'); const version = VERSIONS[state.versionId] || VERSIONS.v056; const limit = thresholds(state); const blocked = new Set(state.blocked || []);
    const matrix = WORKFLOWS.map(w => ({ ...clone(w), score: w.scores[state.versionId] || 0, forced: blocked.has(w.id), pass: !blocked.has(w.id) && (w.scores[state.versionId] || 0) >= 80 }));
    const gates = [
      { id: 'compatibility', title: '版本兼容覆盖', pass: !blocked.has('compatibility') && version.compatibility >= limit.compatibility, value: `${version.compatibility}%`, evidence: `当前覆盖 ${version.compatibility}%，门槛 ${limit.compatibility}%。`, forced: blocked.has('compatibility') },
      { id: 'recovery', title: '恢复窗口', pass: !blocked.has('recovery') && version.recovery <= limit.recovery, value: `${version.recovery}s`, evidence: `恢复耗时 ${version.recovery}s，门槛 ${limit.recovery}s。`, forced: blocked.has('recovery') },
      { id: 'public', title: '公开字段边界', pass: !blocked.has('public') && version.publicRisk <= limit.publicRisk, value: `${version.publicRisk} 项`, evidence: '公开页面只使用合成字段，不连接生产服务。', forced: blocked.has('public') },
      { id: 'mobile', title: '移动端质量', pass: !blocked.has('mobile') && version.mobileWidth <= limit.mobile, value: `${version.mobileWidth}px`, evidence: `最窄测试 ${version.mobileWidth}px，门槛 ${limit.mobile}px。`, forced: blocked.has('mobile') },
      { id: 'budget', title: '回滚预算', pass: !blocked.has('budget') && version.budget <= limit.budget, value: `${version.budget} 次`, evidence: `预计回滚 ${version.budget} 次，可用预算 ${limit.budget} 次。`, forced: blocked.has('budget') }
    ];
    const failed = [...matrix.filter(x => !x.pass), ...gates.filter(x => !x.pass)];
    const verdict = failed.length ? 'blocked' : 'pass';
    const risks = failed.map((x, index) => ({ rank: index + 1, title: x.title, text: x.forced ? '本轮模拟阻断了这条线。' : x.evidence, action: x.id === 'server' ? '完成迁移预检并保留源服检查点。' : x.id === 'client' ? '补做丢包样本并生成回滚证明。' : x.id === 'town' ? '补齐班次快照和下一站证据。' : '调低门槛前先复核公开范围。' }));
    return { versionId: state.versionId, versionLabel: version.label, matrix, gates, verdict, passCount: [...matrix, ...gates].filter(x => x.pass).length, total: matrix.length + gates.length, metrics: { compatibility: version.compatibility, recovery: version.recovery, publicRisk: version.publicRisk, mobileWidth: version.mobileWidth, budget: version.budget }, risks, rollback: verdict === 'pass' ? `保留 ${version.label}，先小范围放流并观察迁移与季报证据。` : `回退到上一版已验证入口，优先处理“${risks[0]?.title || '矩阵阻断'}”后再放行。`, nextPlan: verdict === 'pass' ? '下一轮加入真实交互验收记录，保持三条工作流的检查点一致。' : `先修复“${risks[0]?.title || '阻断项'}”，再重新运行整张发布矩阵。`, evaluatedAt: new Date().toISOString() };
  }
  function withVersion(state, id) { return { ...state, versionId: VERSIONS[id] ? id : 'v056', blocked: [], report: null }; }
  function withThreshold(state, key, value) { const base = thresholds(state); const n = Number(value); return { ...state, thresholds: { ...base, [key]: Number.isFinite(n) ? n : base[key] }, report: null }; }
  function toggleBlocked(state, id) { const set = new Set(state.blocked || []); set.has(id) ? set.delete(id) : set.add(id); return { ...state, blocked: [...set], report: null }; }
  function save(state) { const report = state.report || evaluate(state); const rows = [{ versionId: report.versionId, verdict: report.verdict, passCount: report.passCount, total: report.total, compatibility: report.metrics.compatibility, evaluatedAt: report.evaluatedAt }, ...readHistory()].slice(0, 8); try { global.localStorage?.setItem(STORAGE_KEY, JSON.stringify(rows)); } catch (_) {} return rows; }
  function clearHistory() { try { global.localStorage?.removeItem(STORAGE_KEY); } catch (_) {} return []; }
  global.ReleaseMatrixEngine = Object.freeze({ VERSIONS, WORKFLOWS, makeSession, evaluate, withVersion, withThreshold, toggleBlocked, save, clearHistory, readHistory });
})(window);
