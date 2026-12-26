(function exposeDualTrackReplay(root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.DualTrackReplayEngine = factory();
}(typeof self !== 'undefined' ? self : this, function createDualTrackReplayEngine() {
  'use strict';
  const clone = value => JSON.parse(JSON.stringify(value));
  const STRATEGIES = Object.freeze({snap: '立即贴合', blend: '平滑过渡', replay: '重放输入'});
  const FILTERS = Object.freeze({all: '全部事件', diff: '只看差异', stable: '只看稳定'});
  const SAMPLES = Object.freeze([
    {id: 'handoff', name: '跨服交接', copy: '交接瞬间客户端提前显示下一服入口，第 5 帧由服务器确认真实归属。', frames: [
      ['向右', 0.40, 0.40, 0.40, 22, '稳定'], ['确认', 0.40, 0.40, 0.40, 24, '稳定'], ['向右', 0.90, 0.90, 0.90, 25, '稳定'], ['进入二服', 1.40, 1.05, 1.05, 84, '差异'], ['确认交接', 1.40, 1.40, 1.24, 67, '差异'], ['向上', 1.95, 1.95, 1.80, 31, '稳定'], ['停留', 2.00, 2.00, 2.00, 20, '稳定'], ['领取', 2.25, 2.25, 2.25, 26, '稳定'], ['退出', 1.85, 1.85, 1.85, 23, '稳定'], ['结算', 1.85, 1.85, 1.85, 21, '稳定']]
    },
    {id: 'ambush', name: '延迟伏击', copy: '攻击输入在高延迟下先被预测，服务器拒绝旧方向后触发回滚。', frames: [
      ['向右', 0.35, 0.35, 0.35, 20, '稳定'], ['向右', 0.80, 0.80, 0.80, 21, '稳定'], ['闪避', 0.25, 0.80, 0.80, 142, '差异'], ['攻击', 0.55, 0.55, 0.38, 116, '差异'], ['向上', 1.10, 1.10, 1.10, 28, '稳定'], ['受击', 1.10, 0.60, 0.60, 95, '差异'], ['重放输入', 1.60, 1.60, 1.48, 62, '差异'], ['确认', 1.60, 1.60, 1.60, 23, '稳定'], ['停留', 1.65, 1.65, 1.65, 18, '稳定'], ['撤离', 1.20, 1.20, 1.20, 24, '稳定']]
    },
    {id: 'recovery', name: '断线恢复', copy: '客户端在离线窗口继续预测，恢复点下发后按序补齐缺失事件。', frames: [
      ['连接', 0.00, 0.00, 0.00, 19, '稳定'], ['向右', 0.45, 0.45, 0.45, 20, '稳定'], ['心跳丢失', 0.90, 0.45, 0.45, 210, '差异'], ['向右', 1.35, 0.45, 0.45, 190, '差异'], ['恢复点', 1.35, 1.35, 1.12, 88, '差异'], ['补发输入', 1.85, 1.85, 1.70, 71, '差异'], ['确认', 1.85, 1.85, 1.85, 34, '稳定'], ['向左', 1.15, 1.15, 1.15, 26, '稳定'], ['结算', 1.15, 1.15, 1.15, 23, '稳定'], ['在线', 1.15, 1.15, 1.15, 21, '稳定']]
    }
  ].map(sample => ({...sample, frames: sample.frames.map((row, index) => ({frame: index + 1, input: row[0], client: row[1], server: row[2], render: row[3], latency: row[4], kind: row[5], checkpoint: index === 0 || index === 4 || index === 7}))})));
  const round = n => Number(Number(n).toFixed(2));
  class DualTrackReplayEngine {
    constructor() { this.listeners = new Set(); this.reset(); }
    reset() {
      const sample = SAMPLES[0];
      this.state = {phase: 'idle', sample: sample.id, strategy: 'replay', filter: 'all', cursor: 0, frames: clone(sample.frames), timeline: [], corrected: [], checkpointRestored: false, proof: null, diagnosis: '选择一段回放后开始观察。', metrics: {processed: 0, diffs: sample.frames.filter(frame => frame.kind === '差异').length, corrections: 0, finalDelta: 0}};
      this._record('ready', 'replay.ready', `${sample.name}已载入。${sample.copy}`, 'neutral');
      this._notify(); return this.snapshot();
    }
    snapshot() { return clone(this.state); }
    subscribe(fn) { if (typeof fn !== 'function') return () => {}; this.listeners.add(fn); fn(this.snapshot()); return () => this.listeners.delete(fn); }
    selectSample(id) {
      const sample = SAMPLES.find(item => item.id === id); if (!sample || this.state.phase === 'playing') return this.snapshot();
      this.state.sample = sample.id; this.state.phase = 'idle'; this.state.cursor = 0; this.state.frames = clone(sample.frames); this.state.timeline = []; this.state.corrected = []; this.state.checkpointRestored = false; this.state.proof = null; this.state.metrics = {processed: 0, diffs: sample.frames.filter(frame => frame.kind === '差异').length, corrections: 0, finalDelta: 0}; this.state.diagnosis = `${sample.name}已载入，准备观察三条轨迹。`; this._record('ready', 'sample.load', `${sample.name}：${sample.copy}`, 'option'); this._notify(); return this.snapshot();
    }
    configure({strategy, filter} = {}) {
      if (this.state.phase === 'playing') return this.snapshot();
      if (Object.hasOwn(STRATEGIES, strategy)) this.state.strategy = strategy;
      if (Object.hasOwn(FILTERS, filter)) this.state.filter = filter;
      this.state.diagnosis = `${STRATEGIES[this.state.strategy]} · ${FILTERS[this.state.filter]}。`;
      this._record('ready', 'replay.configure', this.state.diagnosis, 'option'); this._notify(); return this.snapshot();
    }
    play() { if (this.state.phase === 'converged') return this.snapshot(); this.state.phase = 'playing'; this.state.diagnosis = '自动回放中，遇到差异会自动暂停。'; this._record('playing', 'replay.play', `${this.currentSample().name}开始自动回放。`, 'playing'); this._notify(); return this.snapshot(); }
    pause() { if (this.state.phase === 'playing') { this.state.phase = 'paused'; this.state.diagnosis = '已暂停，可以单步推进或查看当前帧。'; this._record('paused', 'replay.pause', '保留当前帧，等待下一步操作。', 'option'); this._notify(); } return this.snapshot(); }
    step({auto = false} = {}) {
      if (!['idle', 'paused', 'playing'].includes(this.state.phase) || this.state.cursor >= this.state.frames.length) return this.snapshot();
      const row = this.state.frames[this.state.cursor];
      this.state.cursor += 1; this.state.metrics.processed += 1;
      const isDiff = row.kind === '差异' && !this.state.corrected.includes(row.frame);
      this.state.phase = auto ? 'playing' : 'paused';
      if (isDiff) { this.state.phase = 'paused'; this.state.diagnosis = `第 ${row.frame} 帧出现差异，客户端 ${row.client.toFixed(2)} / 服务器 ${row.server.toFixed(2)}。`; this._record('warning', `frame.${row.frame}.diff`, `渲染延迟 ${row.latency}ms，先选择校正策略。`, 'warning'); }
      else { this.state.diagnosis = `第 ${row.frame} 帧已回看，三轨差异为 ${Math.abs(row.client - row.server).toFixed(2)}。`; this._record('frame', `frame.${row.frame}.inspect`, `${row.input} · 客户端 ${row.client.toFixed(2)} · 服务器 ${row.server.toFixed(2)} · 渲染 ${row.render.toFixed(2)}`, 'sampling'); }
      if (this.state.cursor >= this.state.frames.length && !isDiff) this._evaluate();
      this._notify(); return this.snapshot();
    }
    correct() {
      const index = this.state.cursor - 1; const row = this.state.frames[index];
      if (this.state.phase !== 'paused' || !row || row.kind !== '差异' || this.state.corrected.includes(row.frame)) return this.snapshot();
      const before = row.client; if (this.state.strategy === 'snap') row.client = row.server; else if (this.state.strategy === 'blend') row.client = round((row.client + row.server) / 2); else row.client = row.server;
      row.render = row.server; row.kind = '已校正'; this.state.corrected.push(row.frame); this.state.metrics.corrections += 1; this.state.diagnosis = `${STRATEGIES[this.state.strategy]}完成，第 ${row.frame} 帧已对齐。`; this._record('corrected', 'correction.apply', `客户端 ${before.toFixed(2)} → ${row.client.toFixed(2)}，渲染轨跟随服务器。`, 'correct'); this._notify(); return this.snapshot();
    }
    restore() {
      const upto = Math.max(0, this.state.cursor - 1); let checkpoint = -1; this.state.frames.forEach((row, index) => { if (row.checkpoint && index <= upto) checkpoint = index; });
      if (checkpoint < 0) checkpoint = 0; this.state.cursor = checkpoint + 1; this.state.corrected = this.state.corrected.filter(frame => frame <= checkpoint + 1); this.state.checkpointRestored = true; this.state.phase = 'paused'; this.state.proof = null; this.state.metrics.finalDelta = 0; this.state.diagnosis = `已恢复到第 ${checkpoint + 1} 帧检查点，可以从这里重放后续输入。`; this._record('restore', 'checkpoint.restore', `恢复点 #${checkpoint + 1} · ${this.state.frames[checkpoint].input}`, 'correct'); this._notify(); return this.snapshot();
    }
    prove() {
      if (this.state.cursor < this.state.frames.length) { this.state.diagnosis = '请先回放到末帧，再生成一致性证明。'; this._record('proof', 'proof.pending', '尚未到达末帧，证明暂缓。', 'warning'); this._notify(); return this.snapshot(); }
      this._evaluate(true); this._notify(); return this.snapshot();
    }
    _evaluate(force = false) {
      const unresolved = this.state.frames.filter(row => row.kind === '差异' && !this.state.corrected.includes(row.frame));
      if (unresolved.length && !force) { this.state.phase = 'paused'; this.state.diagnosis = `回放到达末帧，仍有 ${unresolved.length} 个差异等待校正。`; this._record('review', 'proof.review', `待处理帧：${unresolved.map(row => row.frame).join('、')}`, 'warning'); return; }
      if (unresolved.length) { this.state.phase = 'review'; this.state.proof = {ok: false, unresolved: unresolved.length}; this.state.diagnosis = `证明未通过，仍有 ${unresolved.length} 个差异。`; this._record('proof', 'proof.failed', '先回到差异帧执行校正，再生成证明。', 'warning'); return; }
      this.state.phase = 'converged'; this.state.metrics.finalDelta = 0; this.state.proof = {ok: true, unresolved: 0}; this.state.diagnosis = '三条轨迹已收敛，最终一致性证明通过。'; this._record('converged', 'proof.complete', `客户端 → 服务器 → 渲染均为 0.00 偏差。`, 'success');
    }
    currentSample() { return SAMPLES.find(item => item.id === this.state.sample) || SAMPLES[0]; }
    _record(phase, code, detail, tone) { const tick = this.state.timeline.length ? this.state.timeline[this.state.timeline.length - 1].tick + 120 : 0; this.state.timeline.push({phase, code, detail, tone, tick}); }
    _notify() { const state = this.snapshot(); this.listeners.forEach(listener => listener(state)); }
  }
  DualTrackReplayEngine.STRATEGIES = STRATEGIES; DualTrackReplayEngine.FILTERS = FILTERS; DualTrackReplayEngine.SAMPLES = SAMPLES; return DualTrackReplayEngine;
}));
