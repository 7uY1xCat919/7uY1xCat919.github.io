(function (global) {
  'use strict';

  const STORAGE_KEY = 'amao:next-release:v1';
  const GATE_IDS = ['server', 'client', 'town', 'privacy', 'mobile'];
  const RELEASES = Object.freeze({
    v055: {
      label: 'V0.55 仲裁与观测',
      summary: '把事件冲突、输入时间轴和小镇路线观测组成一条可回滚的下一版本路径。',
      candidates: [
        { id: 'server', title: '事件冲突仲裁', owner: '服务端', score: 92, evidence: '重复事件、版本漂移和跨服并发都有明确仲裁策略。', proof: '冲突样本 3/3 可回放' },
        { id: 'client', title: '输入时间轴', owner: '客户端', score: 89, evidence: '接收、预测、权威和渲染四轨可以逐帧核对。', proof: '时间轴轨道 4/4 对齐' },
        { id: 'town', title: '小镇路线观测', owner: '小镇', score: 91, evidence: '三条班次路线有告警、检查点和归档证据。', proof: '观测路线 3/3 连通' }
      ],
      coverage: 94, recovery: 22, publicRisk: 0, mobileWidth: 390, budget: 2
    },
    v054: {
      label: 'V0.54 会话闭环',
      summary: '会话恢复、双轨回放、小镇路线和公开验收都已进入可复核状态。',
      candidates: [
        { id: 'server', title: '公开会话恢复', owner: '服务端', score: 94, evidence: '合并与回退都留下检查点对照。', proof: '恢复动作 4/4 通过' },
        { id: 'client', title: '客户端服务端双轨回放', owner: '客户端', score: 93, evidence: '三轨回放和一致性证明已经存在。', proof: '双轨样本 3/3 对齐' },
        { id: 'town', title: '小镇路线闭环', owner: '小镇', score: 91, evidence: '从数据桥出发并回到下一站入口。', proof: '路线节点 6/6 连通' }
      ],
      coverage: 96, recovery: 18, publicRisk: 0, mobileWidth: 390, budget: 2
    },
    v053: {
      label: 'V0.53 联动路线',
      summary: '联动基础完整，下一版本仍要补齐冲突处理和移动端复测。',
      candidates: [
        { id: 'server', title: '跨作品会话联动', owner: '服务端', score: 86, evidence: 'revision 和游标可以跨页传递。', proof: '会话字段 4/4 通过' },
        { id: 'client', title: '权威对照', owner: '客户端', score: 84, evidence: '客户端预测与服务器权威可以并排观察。', proof: '对照样本 2/3 通过' },
        { id: 'town', title: '路线归档馆', owner: '小镇', score: 88, evidence: '站点筛选和归档已可复核。', proof: '路线节点 5/6 连通' }
      ],
      coverage: 87, recovery: 28, publicRisk: 0, mobileWidth: 390, budget: 3
    }
  });

  const clone = (value) => JSON.parse(JSON.stringify(value));
  function readHistory() {
    try {
      const raw = global.localStorage && global.localStorage.getItem(STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed.slice(0, 8) : [];
    } catch (_) { return []; }
  }
  const thresholdsFor = (session) => ({ coverage: 85, recovery: 30, publicRisk: 0, mobile: 390, budget: 3, ...(session && session.thresholds) });
  function makeSession(releaseId) { return { releaseId: RELEASES[releaseId] ? releaseId : 'v055', thresholds: thresholdsFor(), blocked: [], report: null }; }
  function evaluate(session) {
    const input = session || makeSession('v055');
    const release = RELEASES[input.releaseId] || RELEASES.v055;
    const thresholds = thresholdsFor(input);
    const blocked = new Set(input.blocked || []);
    const gates = release.candidates.map((candidate) => {
      const forced = blocked.has(candidate.id);
      return { ...clone(candidate), forced, pass: !forced && candidate.score >= 80 };
    });
    gates.push({ id: 'privacy', title: '公开字段边界', owner: '质量', score: 100, evidence: '只使用合成字段，页面没有私库正文或真实凭证。', proof: '公开风险 0 项', forced: blocked.has('privacy'), pass: !blocked.has('privacy') && release.publicRisk <= thresholds.publicRisk });
    gates.push({ id: 'mobile', title: '移动端质量', owner: '质量', score: 95, evidence: '390 px 和 320 px 都应保持内容可读和无横向溢出。', proof: `最窄宽度 ${release.mobileWidth} px`, forced: blocked.has('mobile'), pass: !blocked.has('mobile') && release.mobileWidth <= thresholds.mobile });
    const failed = gates.filter((gate) => !gate.pass);
    const basePass = release.coverage >= thresholds.coverage && release.recovery <= thresholds.recovery && release.publicRisk <= thresholds.publicRisk && release.budget <= thresholds.budget;
    const verdict = failed.length === 0 && basePass ? 'pass' : 'blocked';
    const risks = failed.map((gate) => ({ gate: gate.title, text: gate.forced ? '本次演练手动阻断了这道门。' : gate.evidence, action: gate.id === 'server' ? '运行冲突仲裁并留下检查点。' : gate.id === 'client' ? '补做逐帧输入复测。' : gate.id === 'town' ? '完成一条路线观测快照。' : gate.id === 'privacy' ? '重新扫描公开字段。' : '复测 320 px 并处理布局问题。' }));
    return {
      releaseId: input.releaseId, verdict, thresholds, gates, passCount: gates.filter((gate) => gate.pass).length, total: gates.length,
      metrics: { coverage: release.coverage, recovery: release.recovery, publicRisk: release.publicRisk, mobileWidth: release.mobileWidth, budget: release.budget },
      risks,
      rollback: verdict === 'pass' ? '保留 V0.55 候选，只允许修正文案和合成样例。' : `回退到 ${release.label} 上一份已验证入口，修复阻断项后再放行。`,
      nextPlan: verdict === 'pass' ? '下一批次加入一次公开跨页回放，并保留本轮验收记录。' : `先处理“${risks[0] ? risks[0].gate : '质量门'}”，再重新运行这份验收。`,
      evaluatedAt: new Date().toISOString()
    };
  }
  function withRelease(session, releaseId) { return { ...session, releaseId: RELEASES[releaseId] ? releaseId : 'v055', blocked: [], report: null }; }
  function withThreshold(session, key, value) { const limits = thresholdsFor(session); const next = Number(value); return { ...session, thresholds: { ...limits, [key]: Number.isFinite(next) ? next : limits[key] }, report: null }; }
  function toggleBlocked(session, id) { const set = new Set(session.blocked || []); set.has(id) ? set.delete(id) : set.add(id); return { ...session, blocked: [...set], report: null }; }
  function save(session) { const report = session.report || evaluate(session); const history = [{ releaseId: report.releaseId, verdict: report.verdict, passCount: report.passCount, total: report.total, coverage: report.metrics.coverage, evaluatedAt: report.evaluatedAt }, ...readHistory()].slice(0, 8); try { global.localStorage && global.localStorage.setItem(STORAGE_KEY, JSON.stringify(history)); } catch (_) {} return history; }
  function clearHistory() { try { global.localStorage && global.localStorage.removeItem(STORAGE_KEY); } catch (_) {} return []; }
  global.NextReleaseEngine = Object.freeze({ RELEASES, GATE_IDS, makeSession, evaluate, withRelease, withThreshold, toggleBlocked, save, clearHistory, readHistory });
})(window);
