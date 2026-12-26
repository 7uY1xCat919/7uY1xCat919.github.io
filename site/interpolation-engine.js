(function exposeInterpolationEngine(root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.InterpolationEngine = factory();
}(typeof self !== 'undefined' ? self : this, function createInterpolationEngine() {
  'use strict';
  const clone = value => JSON.parse(JSON.stringify(value));
  const PRESETS = Object.freeze({ low: 40, medium: 120, high: 260 });
  class InterpolationEngine {
    constructor() { this.listeners = new Set(); this.reset(); }
    reset() {
      this.state = {
        phase: 'idle', latency: 'medium', delay: PRESETS.medium, tick: 0,
        input: { sampled: 0, last: '—', queue: [] },
        client: { x: 0, displayX: 0, revision: 18, marker: '待命' },
        server: { x: 0, revision: 18, marker: '权威' },
        metrics: { samples: 0, frames: 0, rollbacks: 0 }, timeline: []
      };
      this._record('idle', 'observer.ready', '观测台已待命，先选择延迟再开始采样。', 'neutral'); this._notify(); return this.snapshot();
    }
    snapshot() { return clone(this.state); }
    subscribe(listener) { if (typeof listener !== 'function') return () => {}; this.listeners.add(listener); listener(this.snapshot()); return () => this.listeners.delete(listener); }
    setLatency(preset) {
      if (!Object.hasOwn(PRESETS, preset)) return this.snapshot();
      this.state.latency = preset; this.state.delay = PRESETS[preset];
      this._record(this.state.phase, 'network.latency', `延迟切换为 ${PRESETS[preset]} ms，下一份快照按新节奏抵达。`, 'network'); this._notify(); return this.snapshot();
    }
    start() {
      if (this.state.phase !== 'idle') return this.snapshot();
      this.state.phase = 'sampling'; this.state.input.queue = ['→','→','↑','→','↓']; this.state.input.sampled = 0; this.state.client.marker = '采样中';
      this._record('sampling', 'input.sample', '输入采样开始，保留每一帧的时间戳和顺序。', 'sampling'); this._notify(); return this.snapshot();
    }
    step() {
      if (this.state.phase === 'sampling') {
        const input = this.state.input.queue[this.state.input.sampled] || '→'; this.state.input.sampled += 1; this.state.input.last = input; this.state.metrics.samples += 1;
        this.state.client.x += input === '↑' ? 0.4 : input === '↓' ? -0.2 : 1; this.state.client.displayX = this.state.client.x; this.state.client.revision += 1;
        if (this.state.input.sampled >= this.state.input.queue.length) { this.state.phase = 'interpolating'; this.state.client.marker = '插值中'; this._record('interpolating', 'client.interpolate', '采样帧进入缓冲区，画面在两份快照之间平滑移动。', 'interpolate'); }
        else this._record('sampling', 'input.sample', `采到第 ${this.state.input.sampled} 个输入 ${input}，等待服务器快照。`, 'sampling');
      } else if (this.state.phase === 'interpolating') {
        this.state.metrics.frames += 1; this.state.client.displayX = Number((this.state.client.x - 0.25).toFixed(2)); this.state.phase = 'authoritative'; this.state.server = { x: Number((this.state.client.x - 0.55).toFixed(2)), revision: this.state.client.revision - 2, marker: '快照到达' };
        this._record('authoritative', 'server.snapshot', `服务器快照 r${this.state.server.revision} 到达，位置 ${this.state.server.x.toFixed(2)}。`, 'network');
      } else if (this.state.phase === 'authoritative') {
        this.state.phase = 'rollback'; this.state.metrics.rollbacks += 1; this.state.client.marker = '回滚校正'; this.state.client.displayX = this.state.server.x; this.state.client.revision = this.state.server.revision;
        this._record('rollback', 'client.reconcile', '预测位置超过权威位置，客户端回滚并重放仍在队列里的输入。', 'rollback');
      } else if (this.state.phase === 'rollback') {
        this.state.phase = 'converged'; this.state.client.marker = '已收敛'; this.state.client.x = this.state.server.x; this.state.client.displayX = this.state.server.x; this.state.client.revision = this.state.server.revision + 1;
        this._record('converged', 'observer.converged', '插值、预测和权威快照重新对齐，观测轮次结束。', 'success');
      }
      this._notify(); return this.snapshot();
    }
    _record(phase, code, detail, tone) { this.state.tick += this.state.timeline.length ? this.state.delay : 0; this.state.timeline.push({ tick: `${this.state.tick} ms`, phase, code, detail, tone }); }
    _notify() { const state = this.snapshot(); this.listeners.forEach(listener => listener(state)); }
  }
  return InterpolationEngine;
}));
