/*
 * 跨系统发布编排的纯函数引擎。
 * 浏览器页和本地检查脚本共用这份规则，避免演示页与复核结果分叉。
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.ReleaseEngine = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const VERSION = '0.1.0';
  const DEFAULT_INPUTS = {
    server: {
      health: 96,
      errorRate: 0.6,
      latency: 280,
      backlog: 18,
      migrationReady: true,
    },
    client: {
      crashFree: 99.4,
      stateSync: 98.2,
      activeSessions: 1800,
      offlineRecovery: true,
    },
    budget: {
      riskTolerance: 4.5,
      observation: 20,
      rollbackWindow: 8,
      maxGray: 25,
    },
    policy: {
      healthFloor: 90,
      errorCeiling: 1.5,
      latencyCeiling: 500,
      syncFloor: 96,
      crashFloor: 98.5,
      grayStep: 10,
      minObservation: 10,
      rollbackMode: 'automatic',
      rollbackTrigger: 'combined',
    },
  };

  const ROLLBACK_TRIGGERS = {
    'error-rate': '服务端错误率连续两次越过门槛',
    'client-sync': '客户端状态同步跌破门槛',
    combined: '服务端错误率或客户端同步任一越过门槛',
  };

  const ROLLBACK_MODES = {
    automatic: '自动回退到上一稳定版本',
    assisted: '值班人确认后回退到上一稳定版本',
    manual: '人工执行回退脚本并复核状态',
  };

  function numberOr(value, fallback) {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : fallback;
  }

  function boolOr(value, fallback) {
    if (typeof value === 'boolean') return value;
    if (value === 'false' || value === '0' || value === 0) return false;
    if (value === 'true' || value === '1' || value === 1) return true;
    return fallback;
  }

  function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
  }

  function round(value, digits) {
    const factor = 10 ** (digits || 0);
    return Math.round(value * factor) / factor;
  }

  function normalizeInputs(raw) {
    const source = raw || {};
    const s = source.server || {};
    const c = source.client || {};
    const b = source.budget || {};
    const p = source.policy || {};

    return {
      server: {
        health: round(clamp(numberOr(s.health, DEFAULT_INPUTS.server.health), 0, 100), 1),
        errorRate: round(clamp(numberOr(s.errorRate, DEFAULT_INPUTS.server.errorRate), 0, 20), 2),
        latency: Math.round(clamp(numberOr(s.latency, DEFAULT_INPUTS.server.latency), 50, 5000)),
        backlog: round(clamp(numberOr(s.backlog, DEFAULT_INPUTS.server.backlog), 0, 100), 1),
        migrationReady: boolOr(s.migrationReady, DEFAULT_INPUTS.server.migrationReady),
      },
      client: {
        crashFree: round(clamp(numberOr(c.crashFree, DEFAULT_INPUTS.client.crashFree), 80, 100), 2),
        stateSync: round(clamp(numberOr(c.stateSync, DEFAULT_INPUTS.client.stateSync), 70, 100), 2),
        activeSessions: Math.round(clamp(numberOr(c.activeSessions, DEFAULT_INPUTS.client.activeSessions), 0, 1000000)),
        offlineRecovery: boolOr(c.offlineRecovery, DEFAULT_INPUTS.client.offlineRecovery),
      },
      budget: {
        riskTolerance: round(clamp(numberOr(b.riskTolerance, DEFAULT_INPUTS.budget.riskTolerance), 0.5, 12), 1),
        observation: round(clamp(numberOr(b.observation, DEFAULT_INPUTS.budget.observation), 1, 180), 0),
        rollbackWindow: round(clamp(numberOr(b.rollbackWindow, DEFAULT_INPUTS.budget.rollbackWindow), 1, 60), 0),
        maxGray: round(clamp(numberOr(b.maxGray, DEFAULT_INPUTS.budget.maxGray), 1, 100), 0),
      },
      policy: {
        healthFloor: round(clamp(numberOr(p.healthFloor, DEFAULT_INPUTS.policy.healthFloor), 70, 99), 1),
        errorCeiling: round(clamp(numberOr(p.errorCeiling, DEFAULT_INPUTS.policy.errorCeiling), 0.1, 10), 2),
        latencyCeiling: Math.round(clamp(numberOr(p.latencyCeiling, DEFAULT_INPUTS.policy.latencyCeiling), 100, 3000)),
        syncFloor: round(clamp(numberOr(p.syncFloor, DEFAULT_INPUTS.policy.syncFloor), 80, 100), 1),
        crashFloor: round(clamp(numberOr(p.crashFloor, DEFAULT_INPUTS.policy.crashFloor), 90, 100), 2),
        grayStep: round(clamp(numberOr(p.grayStep, DEFAULT_INPUTS.policy.grayStep), 5, 50), 0),
        minObservation: round(clamp(numberOr(p.minObservation, DEFAULT_INPUTS.policy.minObservation), 5, 60), 0),
        rollbackMode: Object.prototype.hasOwnProperty.call(ROLLBACK_MODES, p.rollbackMode) ? p.rollbackMode : DEFAULT_INPUTS.policy.rollbackMode,
        rollbackTrigger: Object.prototype.hasOwnProperty.call(ROLLBACK_TRIGGERS, p.rollbackTrigger) ? p.rollbackTrigger : DEFAULT_INPUTS.policy.rollbackTrigger,
      },
    };
  }

  function calculateRisk(inputs) {
    const { server, client, budget } = inputs;
    const serverRisk = clamp(
      (100 - server.health) * 0.1 +
        server.errorRate * 1.8 +
        Math.max(0, server.latency - 250) / 100 * 0.7 +
        server.backlog * 0.03 +
        (server.migrationReady ? 0 : 3),
      0,
      8,
    );
    const clientRisk = clamp(
      Math.max(0, 99.5 - client.crashFree) * 3 +
        Math.max(0, 97 - client.stateSync) * 0.2 +
        (client.offlineRecovery ? 0 : 1.6) +
        Math.min(client.activeSessions / 10000, 2) * 0.2,
      0,
      6,
    );
    const budgetRisk = clamp(
      Math.max(0, 10 - budget.riskTolerance) * 0.18 +
        Math.max(0, 10 - budget.observation) * 0.08 +
        Math.max(0, 5 - budget.rollbackWindow) * 0.3,
      0,
      4,
    );
    const score = round(serverRisk + clientRisk + budgetRisk, 2);
    return {
      score,
      components: {
        server: round(serverRisk, 2),
        client: round(clientRisk, 2),
        budget: round(budgetRisk, 2),
      },
      band: score <= 2.5 ? 'low' : score <= 5 ? 'medium' : 'high',
    };
  }

  function makeCheck(id, label, pass, detail, severity) {
    return {
      id,
      label,
      pass: Boolean(pass),
      status: pass ? 'pass' : severity || 'hold',
      detail,
    };
  }

  function evaluateGates(inputs, risk) {
    const { server, client, budget, policy } = inputs;
    const checks = [
      makeCheck('server-health', '服务端健康度', server.health >= policy.healthFloor, `${server.health}% / 门槛 ${policy.healthFloor}%`),
      makeCheck('server-errors', '服务端错误率', server.errorRate <= policy.errorCeiling, `${server.errorRate}% / 上限 ${policy.errorCeiling}%`),
      makeCheck('server-latency', '服务端 p95 延迟', server.latency <= policy.latencyCeiling, `${server.latency}ms / 上限 ${policy.latencyCeiling}ms`),
      makeCheck('server-backlog', '事件积压', server.backlog <= 35, `${server.backlog}% / 上限 35%`),
      makeCheck('migration', '迁移可回退', server.migrationReady, server.migrationReady ? '已准备回退脚本' : '缺少可验证的回退脚本'),
      makeCheck('client-crash', '客户端无崩溃率', client.crashFree >= policy.crashFloor, `${client.crashFree}% / 门槛 ${policy.crashFloor}%`),
      makeCheck('client-sync', '客户端状态同步', client.stateSync >= policy.syncFloor, `${client.stateSync}% / 门槛 ${policy.syncFloor}%`),
      makeCheck('client-recovery', '离线恢复', client.offlineRecovery || client.activeSessions <= 500, client.offlineRecovery ? '已开启续接' : '高活跃量下需要续接能力'),
      makeCheck('risk-budget', '风险预算', risk.score <= budget.riskTolerance, `${risk.score} 分 / 预算 ${budget.riskTolerance} 分`),
      makeCheck('gray-budget', '灰度预算', budget.maxGray >= 5, `${budget.maxGray}% / 最少 5%`),
      makeCheck('observation-budget', '观测时长', budget.observation >= policy.minObservation, `${budget.observation} 分钟 / 最少 ${policy.minObservation} 分钟`),
      makeCheck('rollback-window', '回滚窗口', budget.rollbackWindow >= 5, `${budget.rollbackWindow} 分钟 / 最少 5 分钟`),
    ];
    const groups = {
      server: checks.slice(0, 5),
      client: checks.slice(5, 8),
      budget: checks.slice(8),
    };
    return {
      checks,
      groups,
      pass: checks.every((check) => check.pass),
      failed: checks.filter((check) => !check.pass),
    };
  }

  function uniqueNumbers(values) {
    return Array.from(new Set(values.map((value) => Math.round(value)).filter((value) => value > 0)));
  }

  function buildTargets(inputs) {
    const max = inputs.budget.maxGray;
    const step = Math.min(inputs.policy.grayStep, max);
    const targets = uniqueNumbers([step, Math.min(step * 2, max), max]);
    return targets.length ? targets : [1];
  }

  function stageStatus(pass, margin, ratio, maxGray) {
    if (!pass) return 'hold';
    if (margin < 0.75 || ratio >= maxGray) return 'watch';
    return 'ready';
  }

  function buildPath(inputs, risk, gates) {
    const margin = round(inputs.budget.riskTolerance - risk.score, 2);
    const targets = buildTargets(inputs);
    const path = [];
    path.push({
      id: 'baseline',
      number: 1,
      title: '冻结基线并核对输入',
      kind: 'gate',
      ratio: 0,
      duration: 5,
      status: gates.pass ? 'ready' : 'hold',
      evidence: gates.pass ? '三类输入均通过门槛，允许进入灰度' : `仍有 ${gates.failed.length} 项门槛未通过`,
      decision: gates.pass ? 'continue' : 'repair',
    });

    targets.forEach((ratio, index) => {
      const extraRisk = round((ratio / Math.max(inputs.budget.maxGray, 1)) * 0.35, 2);
      const status = stageStatus(gates.pass, margin - extraRisk, ratio, inputs.budget.maxGray);
      path.push({
        id: `gray-${ratio}`,
        number: index + 2,
        title: `${ratio}% 灰度观察`,
        kind: 'gray',
        ratio,
        duration: inputs.budget.observation,
        status,
        evidence: status === 'hold' ? '先修复基线门槛，再重新计算' : `观察 ${inputs.budget.observation} 分钟，记录事件与客户端续接`,
        decision: status === 'hold' ? 'repair' : 'continue',
      });
    });

    const fullStatus = stageStatus(gates.pass, margin - 0.6, 100, inputs.budget.maxGray);
    path.push({
      id: 'full',
      number: path.length + 1,
      title: '全量发布与守护',
      kind: 'full',
      ratio: 100,
      duration: inputs.budget.observation,
      status: fullStatus,
      evidence: fullStatus === 'hold' ? '全量前仍需满足三类输入门槛' : `全量后继续守护 ${inputs.budget.observation} 分钟`,
      decision: fullStatus === 'hold' ? 'repair' : 'observe',
    });
    return { path, margin };
  }

  function buildRollback(inputs) {
    const { policy, budget } = inputs;
    return {
      mode: policy.rollbackMode,
      modeLabel: ROLLBACK_MODES[policy.rollbackMode],
      trigger: policy.rollbackTrigger,
      triggerLabel: ROLLBACK_TRIGGERS[policy.rollbackTrigger],
      window: budget.rollbackWindow,
      steps: [
        `冻结下一阶段放大，保留 ${budget.rollbackWindow} 分钟回退窗口`,
        '记录最后一个通过观测的版本与事件游标',
        ROLLBACK_MODES[policy.rollbackMode],
        '复核客户端续接、状态同步和事件积压，再决定是否重试',
      ],
    };
  }

  function stableValue(value) {
    if (Array.isArray(value)) return `[${value.map(stableValue).join(',')}]`;
    if (value && typeof value === 'object') {
      return `{${Object.keys(value).sort().map((key) => `${JSON.stringify(key)}:${stableValue(value[key])}`).join(',')}}`;
    }
    return JSON.stringify(value);
  }

  function fingerprint(value) {
    const text = stableValue(value);
    let hash = 2166136261;
    for (let index = 0; index < text.length; index += 1) {
      hash ^= text.charCodeAt(index);
      hash = Math.imul(hash, 16777619);
    }
    return `RP-${(hash >>> 0).toString(16).toUpperCase().padStart(8, '0')}`;
  }

  function buildReleasePath(raw) {
    const inputs = normalizeInputs(raw);
    const risk = calculateRisk(inputs);
    const gates = evaluateGates(inputs, risk);
    const pathState = buildPath(inputs, risk, gates);
    const rollback = buildRollback(inputs);
    const ready = gates.pass && pathState.path.every((step) => step.status !== 'hold');
    return {
      version: VERSION,
      inputs,
      risk,
      gates,
      path: pathState.path,
      rollback,
      margin: pathState.margin,
      ready,
      fingerprint: fingerprint({ inputs, risk, gates: gates.checks, path: pathState.path, rollback }),
      summary: ready
        ? '门槛已通过，可以按路径逐段灰度并保留回滚窗口。'
        : `当前路径暂停放大，先处理 ${gates.failed.length} 项门槛并重新复核。`,
    };
  }

  return {
    VERSION,
    DEFAULT_INPUTS,
    ROLLBACK_TRIGGERS,
    ROLLBACK_MODES,
    normalizeInputs,
    calculateRisk,
    evaluateGates,
    buildReleasePath,
    fingerprint,
  };
});
