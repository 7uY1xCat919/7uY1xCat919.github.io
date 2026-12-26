(function (global) {
  'use strict';

  const STORAGE_KEY = 'amao:demo-acceptance:v1';
  const GATE_IDS = ['session', 'replay', 'town', 'privacy', 'mobile'];
  const BATCHES = Object.freeze({
    v054: {
      label: 'V0.54 会话闭环',
      summary: '会话恢复、双轨回放与小镇路线已经串成一条可公开演示的路径。',
      notes: ['5 个质量门', '恢复窗口 18 秒', '移动端 390 px', '合成证据 24 条'],
      coverage: 96,
      recovery: 18,
      publicRisk: 0,
      mobileWidth: 390,
      gates: [
        { id: 'session', title: '会话恢复', short: '恢复', score: 96, evidence: '断线后保留游玩位置与当前批次。', proof: '恢复演练 4/4 通过' },
        { id: 'replay', title: '双轨回放', short: '回放', score: 93, evidence: '客户端与服务端视角可并排复盘。', proof: '事件序列 8/8 对齐' },
        { id: 'town', title: '小镇路线闭环', short: '小镇', score: 91, evidence: '从入口到实验室再回到小镇的路线可走通。', proof: '路线节点 6/6 连通' },
        { id: 'privacy', title: '隐私与公开字段', short: '隐私', score: 100, evidence: '公开页只展示合成字段和作品说明。', proof: '公开字段 0 项风险' },
        { id: 'mobile', title: '移动端质量', short: '移动', score: 92, evidence: '390 px 与 320 px 均无横向溢出。', proof: '设备复测 2/2 通过' }
      ]
    },
    v053: {
      label: 'V0.53 联动路线',
      summary: '服务端场景已经互相连通，客户端入口仍需要一次恢复演练。',
      notes: ['4 个质量门', '恢复窗口 24 秒', '移动端 390 px', '合成证据 18 条'],
      coverage: 90,
      recovery: 24,
      publicRisk: 0,
      mobileWidth: 390,
      gates: [
        { id: 'session', title: '会话恢复', short: '恢复', score: 76, evidence: '恢复记录存在，但客户端入口需要重放。', proof: '恢复演练 3/4 通过' },
        { id: 'replay', title: '双轨回放', short: '回放', score: 89, evidence: '服务端事件可回放，客户端视角仍是简化版。', proof: '事件序列 7/8 对齐' },
        { id: 'town', title: '小镇路线闭环', short: '小镇', score: 93, evidence: '路线节点和回城动作已经连通。', proof: '路线节点 6/6 连通' },
        { id: 'privacy', title: '隐私与公开字段', short: '隐私', score: 100, evidence: '页面只使用占位身份和合成记录。', proof: '公开字段 0 项风险' },
        { id: 'mobile', title: '移动端质量', short: '移动', score: 88, evidence: '主路径已复测，窄屏提示仍需人工确认。', proof: '设备复测 2/2 通过' }
      ]
    },
    v052: {
      label: 'V0.52 状态桥接',
      summary: '状态桥接可演示，公开范围和恢复路径还处于候选状态。',
      notes: ['3 个质量门', '恢复窗口 42 秒', '移动端 414 px', '合成证据 12 条'],
      coverage: 78,
      recovery: 42,
      publicRisk: 1,
      mobileWidth: 414,
      gates: [
        { id: 'session', title: '会话恢复', short: '恢复', score: 68, evidence: '状态快照可以找到，回到原路线仍需人工操作。', proof: '恢复演练 2/4 通过' },
        { id: 'replay', title: '双轨回放', short: '回放', score: 74, evidence: '有服务端记录，客户端轨迹尚不完整。', proof: '事件序列 5/8 对齐' },
        { id: 'town', title: '小镇路线闭环', short: '小镇', score: 82, evidence: '小镇入口已接通，返回路径尚未固定。', proof: '路线节点 5/6 连通' },
        { id: 'privacy', title: '隐私与公开字段', short: '隐私', score: 86, evidence: '公开字段已经脱敏，仍留有一处待确认文案。', proof: '公开字段 1 项待复查' },
        { id: 'mobile', title: '移动端质量', short: '移动', score: 78, evidence: '窄屏内容可以浏览，门槛和交互尚未锁定。', proof: '设备复测 1/2 通过' }
      ]
    }
  });

  function clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  function readHistory() {
    try {
      const raw = global.localStorage && global.localStorage.getItem(STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed.slice(0, 8) : [];
    } catch (_) {
      return [];
    }
  }

  function thresholdsFor(batch) {
    return { coverage: 85, recovery: 30, publicRisk: 0, mobile: 390, ...batch.thresholds };
  }

  function makeSession(batchId) {
    const id = BATCHES[batchId] ? batchId : 'v054';
    return { batchId: id, thresholds: thresholdsFor({}), blocked: [], report: null, history: readHistory() };
  }

  function evaluate(session) {
    const input = session || makeSession('v054');
    const batch = BATCHES[input.batchId] || BATCHES.v054;
    const thresholds = thresholdsFor(input);
    const blocked = Array.isArray(input.blocked) ? input.blocked : [];
    const gates = batch.gates.map((gate) => {
      const forced = blocked.includes(gate.id);
      const checks = gate.id === 'session' ? batch.recovery <= thresholds.recovery
        : gate.id === 'privacy' ? batch.publicRisk <= thresholds.publicRisk
          : gate.id === 'mobile' ? batch.mobileWidth <= thresholds.mobile
            : gate.id === 'town' ? batch.coverage >= thresholds.coverage
              : gate.score >= 80;
      return { ...clone(gate), forced, pass: !forced && checks && gate.score >= 80 };
    });
    const passCount = gates.filter((gate) => gate.pass).length;
    const failed = gates.filter((gate) => !gate.pass);
    const coveragePass = batch.coverage >= thresholds.coverage;
    const recoveryPass = batch.recovery <= thresholds.recovery;
    const riskPass = batch.publicRisk <= thresholds.publicRisk;
    const mobilePass = batch.mobileWidth <= thresholds.mobile;
    const verdict = failed.length === 0 && coveragePass && recoveryPass && riskPass && mobilePass ? 'pass' : 'blocked';
    const risks = failed.map((gate) => ({ gate: gate.title, text: gate.forced ? '本次演练被手动阻断，需要恢复门槛后再公开。' : gate.evidence, action: gate.id === 'session' ? '补做断线恢复并记录恢复窗口。' : gate.id === 'privacy' ? '移除待确认字段，再运行公开范围扫描。' : gate.id === 'mobile' ? '复测 320 px，并处理溢出或触控间距。' : '补齐路径证据，再安排下一批次复测。' }));
    const nextPlan = verdict === 'pass' ? '进入下一批次，增加一次真实浏览器复测并保留本次记录。' : `先处理“${risks[0] ? risks[0].gate : '质量门'}”，完成后再运行同一批次。`;
    const rollback = verdict === 'pass' ? '保留当前候选，发布前只允许变更文案和合成数据。' : `回滚到上一批次“${batch.label}”的公开入口，修复后再恢复本轮。`;
    return {
      verdict, batchId: input.batchId, thresholds, gates, passCount, total: gates.length,
      metrics: { coverage: batch.coverage, recovery: batch.recovery, publicRisk: batch.publicRisk, mobileWidth: batch.mobileWidth },
      risks, nextPlan, rollback, evaluatedAt: new Date().toISOString()
    };
  }

  function save(session) {
    const report = session.report || evaluate(session);
    const item = { batchId: report.batchId, verdict: report.verdict, passCount: report.passCount, total: report.total, evaluatedAt: report.evaluatedAt, coverage: report.metrics.coverage };
    const history = [item, ...readHistory()].slice(0, 8);
    try { if (global.localStorage) global.localStorage.setItem(STORAGE_KEY, JSON.stringify(history)); } catch (_) { /* private mode can disable storage */ }
    return history;
  }

  function withBatch(session, batchId) {
    return { ...session, batchId: BATCHES[batchId] ? batchId : 'v054', blocked: [], report: null };
  }

  function withThreshold(session, key, value) {
    const next = Number(value);
    return { ...session, thresholds: { ...thresholdsFor(session), [key]: Number.isFinite(next) ? next : thresholdsFor(session)[key] }, report: null };
  }

  function toggleBlocked(session, gateId) {
    const blocked = new Set(session.blocked || []);
    if (blocked.has(gateId)) blocked.delete(gateId); else blocked.add(gateId);
    return { ...session, blocked: Array.from(blocked), report: null };
  }

  function clearHistory() {
    try { if (global.localStorage) global.localStorage.removeItem(STORAGE_KEY); } catch (_) { /* ignore */ }
    return [];
  }

  global.DemoAcceptanceEngine = Object.freeze({ BATCHES, GATE_IDS, makeSession, evaluate, save, withBatch, withThreshold, toggleBlocked, clearHistory, readHistory });
})(window);
