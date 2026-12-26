(function exposeFrameObserverEngine(root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.FrameObserverEngine = factory();
}(typeof self !== 'undefined' ? self : this, function createFrameObserverEngine() {
  'use strict';
  const clone = value => JSON.parse(JSON.stringify(value));
  const STRATEGIES = Object.freeze({ snap: '立即校正', blend: '平滑校正', replay: '重放输入' });
  const INPUTS = Object.freeze([
    ['向右', 1], ['向右', 1], ['向上', .55], ['闪避', .25],
    ['向右', 1], ['停留', .05], ['确认', 0], ['向左', -.65],
    ['向上', .55], ['向右', 1]
  ]);
  class FrameObserverEngine {
    constructor() { this.listeners = new Set(); this.reset(); }
    reset() {
      this.state = {
        phase: 'idle', strategy: 'replay', packetLoss: 1, prediction: true,
        cursor: 0, local: 0, server: 0, frames: [], timeline: [],
        metrics: { sent: 0, dropped: 0, corrected: 0, replayed: 0, finalDelta: 0 },
        diagnosis: '等待一轮输入观测。'
      };
      this._record('ready', 'observer.ready', '观测器已待命，可以配置丢包和校正策略。', 'neutral');
      this._notify();
      return this.snapshot();
    }
    snapshot() { return clone(this.state); }
    subscribe(listener) { if (typeof listener !== 'function') return () => {}; this.listeners.add(listener); listener(this.snapshot()); return () => this.listeners.delete(listener); }
    configure({ strategy, packetLoss, prediction } = {}) {
      if (this.state.phase !== 'idle') return this.snapshot();
      if (Object.hasOwn(STRATEGIES, strategy)) this.state.strategy = strategy;
      if (Number.isFinite(packetLoss)) this.state.packetLoss = Math.max(0, Math.min(2, Math.round(packetLoss)));
      if (typeof prediction === 'boolean') this.state.prediction = prediction;
      this._record('ready', 'observer.config', `丢包 ${this.state.packetLoss} 帧 · ${STRATEGIES[this.state.strategy]} · 预测${this.state.prediction ? '开启' : '关闭'}。`, 'option');
      this._notify();
      return this.snapshot();
    }
    setStrategy(strategy) { return this.configure({ strategy }); }
    setPacketLoss(packetLoss) { return this.configure({ packetLoss }); }
    setPrediction(prediction) { return this.configure({ prediction }); }
    start() {
      if (this.state.phase !== 'idle') return this.snapshot();
      const dropFrames = this.state.packetLoss === 2 ? new Set([4, 7]) : this.state.packetLoss === 1 ? new Set([4]) : new Set();
      this.state.frames = INPUTS.map(([input, delta], index) => ({
        frame: index + 1, input, delta, local: 0, server: 0, difference: 0,
        dropped: dropFrames.has(index + 1), status: '等待'
      }));
      this.state.phase = 'playing'; this.state.cursor = 0; this.state.local = 0; this.state.server = 0;
      this.state.metrics = { sent: 0, dropped: 0, corrected: 0, replayed: 0, finalDelta: 0 };
      this.state.diagnosis = `开始观测 ${this.state.frames.length} 帧，等待权威快照。`;
      this._record('playing', 'stream.start', `开始观测，预设丢包 ${this.state.packetLoss} 帧。`, 'sampling');
      this._notify();
      return this.snapshot();
    }
    step() {
      if (this.state.phase !== 'playing') return this.snapshot();
      const row = this.state.frames[this.state.cursor];
      if (!row) return this._finish();
      this.state.metrics.sent += 1;
      if (row.dropped) {
        if (this.state.prediction) this.state.local = Number((this.state.local + row.delta).toFixed(2));
        row.local = this.state.local; row.server = this.state.server;
        row.difference = Number((row.local - row.server).toFixed(2)); row.status = '丢包';
        this.state.metrics.dropped += 1; this.state.phase = 'loss';
        this.state.diagnosis = `第 ${row.frame} 帧丢包，先观察本地预测和服务器基线的分叉。`;
        this._record('loss', `frame.${row.frame}.drop`, `第 ${row.frame} 帧「${row.input}」未到达服务器，偏差 ${row.difference.toFixed(2)}。`, 'warning');
      } else {
        this.state.local = Number((this.state.local + row.delta).toFixed(2));
        this.state.server = Number((this.state.server + row.delta).toFixed(2));
        row.local = this.state.local; row.server = this.state.server; row.difference = 0; row.status = '已确认';
        this.state.cursor += 1;
        this._record('playing', `frame.${row.frame}.confirm`, `第 ${row.frame} 帧「${row.input}」已被权威快照确认。`, 'sampling');
        if (this.state.cursor >= this.state.frames.length) return this._finish();
      }
      this._notify();
      return this.snapshot();
    }
    applyCorrection() {
      if (this.state.phase !== 'loss') return this.snapshot();
      const row = this.state.frames[this.state.cursor];
      if (!row) return this._finish();
      const before = this.state.local;
      if (this.state.strategy === 'snap') {
        this.state.local = this.state.server; row.status = '立即校正';
      } else if (this.state.strategy === 'blend') {
        this.state.local = Number(((this.state.local + this.state.server) / 2).toFixed(2)); row.status = '平滑校正';
      } else {
        this.state.server = Number((this.state.server + row.delta).toFixed(2));
        this.state.local = this.state.server; this.state.metrics.replayed += 1; row.status = '重放完成';
      }
      row.local = this.state.local; row.server = this.state.server; row.difference = Number((row.local - row.server).toFixed(2));
      this.state.metrics.corrected += 1; this.state.cursor += 1; this.state.phase = 'playing';
      this.state.diagnosis = `${STRATEGIES[this.state.strategy]}完成，继续观测后续帧。`;
      this._record('corrected', 'correction.apply', `第 ${row.frame} 帧从 ${before.toFixed(2)} 校正到 ${this.state.local.toFixed(2)}。`, 'correct');
      if (this.state.cursor >= this.state.frames.length) return this._finish();
      this._notify();
      return this.snapshot();
    }
    _finish() {
      this.state.phase = 'converged'; this.state.local = this.state.server;
      this.state.metrics.finalDelta = 0; this.state.diagnosis = '全部帧已观测，客户端和权威状态已经收敛。';
      this._record('converged', 'stream.converged', `观测完成，处理 ${this.state.frames.length} 帧，校正 ${this.state.metrics.corrected} 次。`, 'success');
      this._notify();
      return this.snapshot();
    }
    _notify() { const state = this.snapshot(); this.listeners.forEach(listener => listener(state)); }
    _record(phase, code, detail, tone) {
      const tick = this.state.timeline.length ? this.state.timeline[this.state.timeline.length - 1].tick + 120 : 0;
      this.state.timeline.push({ phase, code, detail, tone, tick });
    }
  }
  FrameObserverEngine.STRATEGIES = STRATEGIES;
  FrameObserverEngine.INPUTS = INPUTS;
  return FrameObserverEngine;
}));
