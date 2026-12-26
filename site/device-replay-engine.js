(function exposeDeviceReplayEngine(root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.DeviceReplayEngine = factory();
}(typeof self !== 'undefined' ? self : this, function createDeviceReplayEngine() {
  'use strict';
  const clone = value => JSON.parse(JSON.stringify(value));
  const LATENCY = Object.freeze({ low: 40, medium: 120, high: 260 });
  const DEVICES = Object.freeze({ keyboard: '键盘', touch: '触屏' });
  const INPUTS = Object.freeze(['右移', '右移', '上移', '右移', '闪避', '右移', '上移', '确认']);
  class DeviceReplayEngine {
    constructor() { this.listeners = new Set(); this.reset(); }
    reset() {
      this.state = { phase: 'idle', device: 'keyboard', latency: 'medium', delay: LATENCY.medium, cursor: 0, local: 0, server: 0, metrics: { frames: 0, rollbacks: 0, converged: 0 }, frames: [], timeline: [] };
      this._record('idle', 'replay.ready', '回放台已待命，选择输入设备和延迟档位。', 'neutral'); this._notify(); return this.snapshot();
    }
    snapshot() { return clone(this.state); }
    subscribe(listener) { if (typeof listener !== 'function') return () => {}; this.listeners.add(listener); listener(this.snapshot()); return () => this.listeners.delete(listener); }
    setDevice(device) { if (this.state.phase !== 'idle' || !Object.hasOwn(DEVICES, device)) return this.snapshot(); this.state.device = device; this._record('idle', 'device.select', `已选择${DEVICES[device]}输入，回放会保留同一段夜航指令。`, 'device'); this._notify(); return this.snapshot(); }
    setLatency(latency) { if (this.state.phase !== 'idle' || !Object.hasOwn(LATENCY, latency)) return this.snapshot(); this.state.latency = latency; this.state.delay = LATENCY[latency]; this._record('idle', 'latency.select', `延迟档位切换为 ${LATENCY[latency]} ms。`, 'network'); this._notify(); return this.snapshot(); }
    start() {
      if (this.state.phase !== 'idle') return this.snapshot();
      this.state.phase = 'replaying'; this.state.frames = INPUTS.map((input, index) => ({ frame: index + 1, input, device: this.state.device, local: 0, server: 0, status: '等待' }));
      this.state.cursor = 0; this.state.local = 0; this.state.server = 0; this._record('replaying', 'replay.start', `从第 1 帧开始重放，输入来自${DEVICES[this.state.device]}。`, 'device'); this._notify(); return this.snapshot();
    }
    step() {
      if (this.state.phase === 'replaying') {
        const frame = this.state.frames[this.state.cursor]; if (!frame) { this.state.phase = 'rollback'; this._record('rollback', 'replay.rollback', '发现预测帧与服务器序列有一格偏差，开始回滚。', 'rollback'); this._notify(); return this.snapshot(); }
        const delta = frame.input === '上移' ? 0.6 : frame.input === '闪避' ? 0.2 : frame.input === '确认' ? 0 : 1;
        this.state.local = Number((this.state.local + delta).toFixed(2)); const drift = this.state.latency === 'high' && frame.frame % 3 === 0 ? 0.35 : this.state.latency === 'low' ? 0.05 : 0.15;
        this.state.server = Number((this.state.server + delta - drift).toFixed(2)); frame.local = this.state.local; frame.server = this.state.server; frame.status = Math.abs(frame.local - frame.server) > 0.2 ? '待校正' : '已确认'; this.state.cursor += 1; this.state.metrics.frames += 1;
        this._record('replaying', `frame.${frame.frame}`, `第 ${frame.frame} 帧 ${frame.input}，本地 ${frame.local.toFixed(2)} / 服务器 ${frame.server.toFixed(2)}。`, frame.status === '待校正' ? 'warning' : 'frame');
        if (this.state.cursor >= this.state.frames.length) { this.state.phase = 'rollback'; this._record('rollback', 'replay.rollback', '帧序列播放完毕，正在修正延迟造成的预测偏差。', 'rollback'); }
      } else if (this.state.phase === 'rollback') {
        this.state.metrics.rollbacks += 1; this.state.local = this.state.server; this.state.frames.forEach(frame => { if (frame.status === '待校正') frame.status = '已回滚'; }); this.state.phase = 'converged'; this.state.metrics.converged += 1; this._record('converged', 'replay.converged', '回滚完成，键盘或触屏输入最终收敛到同一份服务器序列。', 'success');
      }
      this._notify(); return this.snapshot();
    }
    _record(phase, code, detail, tone) { const tick = this.state.timeline.length ? this.state.timeline[this.state.timeline.length - 1].tick + this.state.delay : 0; this.state.timeline.push({ phase, code, detail, tone, tick }); }
    _notify() { const snapshot = this.snapshot(); this.listeners.forEach(listener => listener(snapshot)); }
  }
  return DeviceReplayEngine;
}));
