/* 规则集发布台的确定性规则引擎。 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.RulesetEngine = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const VERSION = '0.1.0';
  const DEFAULT_RULESETS = {
    steady: {
      id: 'steady', name: '稳态规则', version: 'ruleset-12', reward: 100,
      successRate: 0.68, risk: 0.12, pity: 3, stamina: 10,
      description: '奖励稳定，失败保护较早介入。'
    },
    bold: {
      id: 'bold', name: '冒险规则', version: 'ruleset-13', reward: 132,
      successRate: 0.58, risk: 0.22, pity: 5, stamina: 12,
      description: '奖励更高，失败波动和资源消耗也更大。'
    },
  };

  function clamp(value, min, max) { return Math.min(max, Math.max(min, value)); }
  function numberOr(value, fallback) { const n = Number(value); return Number.isFinite(n) ? n : fallback; }
  function round(value, digits = 0) { const f = 10 ** digits; return Math.round(value * f) / f; }
  function normalizeRule(raw, fallback) {
    const source = raw || {};
    const base = fallback || DEFAULT_RULESETS.steady;
    return {
      id: String(source.id || base.id), name: String(source.name || base.name),
      version: String(source.version || base.version), reward: Math.round(clamp(numberOr(source.reward, base.reward), 20, 500)),
      successRate: round(clamp(numberOr(source.successRate, base.successRate), 0.2, 0.95), 2),
      risk: round(clamp(numberOr(source.risk, base.risk), 0.01, 0.8), 2),
      pity: Math.round(clamp(numberOr(source.pity, base.pity), 1, 8)),
      stamina: Math.round(clamp(numberOr(source.stamina, base.stamina), 4, 20)),
      description: String(source.description || base.description),
    };
  }
  function ruleset(id = 'steady') { return normalizeRule(DEFAULT_RULESETS[id] || DEFAULT_RULESETS.steady, DEFAULT_RULESETS.steady); }
  function compareRules(left, right) {
    const a = normalizeRule(left, DEFAULT_RULESETS.steady);
    const b = normalizeRule(right, DEFAULT_RULESETS.bold);
    return {
      reward: b.reward - a.reward,
      successRate: round(b.successRate - a.successRate, 2),
      risk: round(b.risk - a.risk, 2),
      pity: b.pity - a.pity,
      stamina: b.stamina - a.stamina,
      labels: {
        reward: b.reward >= a.reward ? '奖励上升' : '奖励下降',
        successRate: b.successRate >= a.successRate ? '成功率上升' : '成功率下降',
        risk: b.risk <= a.risk ? '风险下降' : '风险上升',
        pity: b.pity <= a.pity ? '保护更早' : '保护更晚',
      },
    };
  }
  function roll(seed, index) { return ((Math.imul(seed + 17, 1103515245) + Math.imul(index + 1, 12345)) >>> 0) % 1000 / 1000; }
  function simulate(ruleInput, seed = 37, rounds = 8) {
    const rule = normalizeRule(ruleInput, DEFAULT_RULESETS.steady);
    const rows = [];
    let wins = 0; let reward = 0; let fails = 0; let streak = 0;
    for (let index = 0; index < rounds; index += 1) {
      const r = roll(seed, index);
      const pity = streak >= rule.pity - 1;
      const success = r < rule.successRate || pity;
      const earned = success ? rule.reward + (pity ? 12 : 0) : 0;
      if (success) { wins += 1; streak = 0; reward += earned; } else { fails += 1; streak += 1; }
      rows.push({ round: index + 1, roll: round(r, 3), success, pity, reward: earned, risk: round(success ? rule.risk * 0.6 : rule.risk, 2) });
    }
    return { rule, rows, wins, fails, reward, winRate: round(wins / rounds, 2), avgReward: round(reward / rounds, 1), risk: round(rows.reduce((sum, row) => sum + row.risk, 0) / rounds, 2) };
  }
  function runComparison(left, right, seed = 37, rounds = 8) {
    const baseline = simulate(left, seed, rounds); const candidate = simulate(right, seed, rounds);
    return { baseline, candidate, delta: { wins: candidate.wins - baseline.wins, reward: candidate.reward - baseline.reward, winRate: round(candidate.winRate - baseline.winRate, 2), risk: round(candidate.risk - baseline.risk, 2) }, seed, rounds };
  }
  function createSession() {
    let state = { phase: 'draft', active: 'bold', locked: 'steady', sample: null, history: [] };
    const snapshot = () => JSON.parse(JSON.stringify(state));
    const record = (type, detail) => { state.history.push({ type, detail, index: state.history.length + 1 }); };
    return {
      get state() { return snapshot(); },
      compare(left = ruleset('steady'), right = ruleset(state.active)) { return compareRules(left, right); },
      run(seed = 37, rounds = 8) { state.sample = runComparison(ruleset('steady'), ruleset(state.active), seed, rounds); state.phase = 'running'; record('run', `${state.active}:${seed}:${rounds}`); return snapshot(); },
      pause() { if (state.phase === 'running') { state.phase = 'paused'; record('pause', state.active); } return snapshot(); },
      rollback() { state.active = state.locked; state.phase = 'rolled-back'; record('rollback', state.locked); return snapshot(); },
      lock() { state.locked = state.active; state.phase = 'locked'; record('lock', state.active); return snapshot(); },
      select(id) { if (DEFAULT_RULESETS[id]) { state.active = id; state.phase = 'draft'; record('select', id); } return snapshot(); },
      reset() { state = { phase: 'draft', active: 'bold', locked: 'steady', sample: null, history: [] }; return snapshot(); },
    };
  }
  return { VERSION, DEFAULT_RULESETS, normalizeRule, ruleset, compareRules, simulate, runComparison, createSession };
});
