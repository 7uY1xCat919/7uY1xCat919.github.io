/* 实验指标台的确定性引擎。 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.MetricsEngine = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  const DEFAULT = { target: 100, eventRate: 62, completion: 74, difficulty: 50, reward: 50 };
  const REASONS = ['资源缺口', '前置条件', '网络波动', '奖励不足'];
  const clamp = (n, min, max) => Math.min(max, Math.max(min, n));
  const num = (value, fallback) => Number.isFinite(Number(value)) ? Number(value) : fallback;
  const normalize = raw => {
    const source = raw || {};
    return { target: Math.round(clamp(num(source.target, DEFAULT.target), 20, 500)), eventRate: Math.round(clamp(num(source.eventRate, DEFAULT.eventRate), 10, 100)), completion: Math.round(clamp(num(source.completion, DEFAULT.completion), 10, 100)), difficulty: Math.round(clamp(num(source.difficulty, DEFAULT.difficulty), 0, 100)), reward: Math.round(clamp(num(source.reward, DEFAULT.reward), 0, 100)) };
  };
  function sample(seed, index) { return (((seed * 2654435761 + (index + 1) * 2246822519) >>> 0) % 1000) / 1000; }
  function calculate(input, seed = 19, rounds = 10) {
    const config = normalize(input); const rows = []; let completed = 0; let events = 0; const reasons = Object.fromEntries(REASONS.map(reason => [reason, 0]));
    for (let i = 0; i < rounds; i += 1) {
      const roll = sample(seed, i); const volatility = (roll - .5) * 16; const rate = clamp(config.completion - config.difficulty * .22 + config.reward * .1 + volatility, 8, 98); const done = roll * 100 < rate; const volume = Math.round(config.target / rounds + (i % 3) * 2); events += volume; if (done) completed += volume; else reasons[REASONS[(i + Math.floor(roll * 10)) % REASONS.length]] += 1; rows.push({ round: i + 1, events: volume, completion: done, rate: Math.round(rate), reason: done ? '—' : REASONS[(i + Math.floor(roll * 10)) % REASONS.length] });
    }
    const completionRate = Math.round((completed / Math.max(events, 1)) * 100); const topReason = REASONS.reduce((best, reason) => reasons[reason] > reasons[best] ? reason : best, REASONS[0]);
    return { config, rows, events, completed, completionRate, reasons, topReason, targetGap: config.target - completed };
  }
  function compare(left, right, seed = 19, rounds = 10) { const a = calculate(left, seed, rounds); const b = calculate(right, seed, rounds); return { baseline: a, candidate: b, delta: { events: b.events - a.events, completed: b.completed - a.completed, completionRate: b.completionRate - a.completionRate, targetGap: b.targetGap - a.targetGap }, seed, rounds }; }
  function createSession() { let config = {...DEFAULT}; let state = { phase: 'draft', sample: null, history: [] }; const snap = () => JSON.parse(JSON.stringify({config, ...state})); const log = (type, detail) => state.history.push({type, detail, index: state.history.length + 1}); return { get state() { return snap(); }, setKnob(key, value) { if (Object.hasOwn(config, key)) { config = normalize({...config, [key]: value}); state.phase = 'draft'; log('调整', `${key}=${config[key]}`); } return snap(); }, run(seed = 19, rounds = 10) { const baseline = calculate(DEFAULT, seed, rounds); const candidate = calculate(config, seed, rounds); state.sample = {baseline, candidate, delta: {events: candidate.events - baseline.events, completed: candidate.completed - baseline.completed, completionRate: candidate.completionRate - baseline.completionRate, targetGap: candidate.targetGap - baseline.targetGap}, seed, rounds}; state.phase = 'running'; log('运行', `${seed}:${rounds}`); return snap(); }, pause() { if (state.phase === 'running') { state.phase = 'paused'; log('暂停', '保留当前指标快照'); } return snap(); }, reset() { config = {...DEFAULT}; state = {phase:'draft', sample:null, history:[]}; return snap(); } }; }
  return { DEFAULT, REASONS, normalize, calculate, compare, createSession };
});
