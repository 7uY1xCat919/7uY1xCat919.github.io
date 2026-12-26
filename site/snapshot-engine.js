(function exposeSnapshotEngine(root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.SnapshotEngine = factory();
}(typeof self !== 'undefined' ? self : this, function createSnapshotEngine() {
  'use strict';
  const clone = value => JSON.parse(JSON.stringify(value));
  const authoritative = Object.freeze({ revision: 24, score: 12, inventory: ['月光石'], flags: ['quest:ready'] });

  class SnapshotEngine {
    constructor() { this.listeners = new Set(); this.reset(); }
    reset() {
      this.state = {
        phase: 'idle', tick: 0,
        client: { revision: 23, score: 12, inventory: ['月光石'], flags: ['quest:ready'], status: '已确认' },
        server: clone(authoritative),
        pending: [{ key: 'quest:ready', value: true, source: 'client' }],
        metrics: { predicted: 0, merged: 0, conflicts: 0, recovered: 0 },
        timeline: []
      };
      this._record('idle', 'snapshot.ready', '基线快照已装载，等待客户端写入新的状态。', 'neutral');
      this._notify(); return this.snapshot();
    }
    snapshot() { return clone(this.state); }
    subscribe(listener) { if (typeof listener !== 'function') return () => {}; this.listeners.add(listener); listener(this.snapshot()); return () => this.listeners.delete(listener); }
    start() {
      if (this.state.phase !== 'idle') return this.snapshot();
      this.state.phase = 'predicted'; this.state.client.revision = 25; this.state.client.score += 4;
      this.state.client.inventory = [...this.state.client.inventory, '星砂 ×2']; this.state.client.status = '本地预测';
      this.state.pending.push({ key: 'reward:star-sand', value: 2, source: 'client' }); this.state.metrics.predicted += 1;
      this._record('predicted', 'client.patch', '本地先写入奖励差分，revision 25 暂时领先权威快照。', 'prediction'); this._notify(); return this.snapshot();
    }
    step() {
      if (this.state.phase === 'predicted') {
        this.state.phase = 'conflict'; this.state.metrics.conflicts += 1; this.state.client.status = '待合并';
        this._record('conflict', 'snapshot.compare', '权威 revision 24 到达，发现奖励差分与任务标记需要合并。', 'warning');
      } else if (this.state.phase === 'conflict') {
        this.state.phase = 'merged'; this.state.metrics.merged += 1; this.state.client.status = '已合并';
        this.state.client.revision = 26; this.state.server.revision = 25;
        this.state.client.flags = [...new Set([...this.state.server.flags, 'reward:pending'])];
        this._record('merged', 'snapshot.merge', '保留权威任务标记，将奖励差分挂到待结算队列。', 'merge');
      } else if (this.state.phase === 'merged') {
        this.state.phase = 'offline'; this.state.client.status = '断线缓存';
        this._record('offline', 'connection.lost', '连接中断，客户端保存 checkpoint 26，等待恢复。', 'offline');
      } else if (this.state.phase === 'offline') {
        this.state.phase = 'recovering'; this.state.client.status = '恢复中';
        this._record('recovering', 'checkpoint.restore', '从 checkpoint 26 继续，先补齐缺失的服务端序号。', 'recover');
      } else if (this.state.phase === 'recovering') {
        this._converge();
      }
      this._notify(); return this.snapshot();
    }
    disconnect() { if (this.state.phase === 'merged') return this.step(); return this.snapshot(); }
    merge() { if (this.state.phase === 'conflict') return this.step(); return this.snapshot(); }
    resolve() { if (this.state.phase === 'conflict' || this.state.phase === 'merged') return this.step(); return this.snapshot(); }
    recover() { if (this.state.phase === 'offline' || this.state.phase === 'recovering') return this.step(); return this.snapshot(); }
    _converge() {
      this.state.phase = 'converged'; this.state.client = { ...clone(this.state.server), score: 16, inventory: ['月光石', '星砂 ×2'], status: '完全收敛' };
      this.state.server = { ...clone(this.state.server), revision: 26, score: 16, inventory: ['月光石', '星砂 ×2'], flags: ['quest:ready', 'reward:claimed'] };
      this.state.pending = []; this.state.metrics.recovered += 1;
      this._record('converged', 'snapshot.commit', 'checkpoint 已确认，客户端与服务端快照完全一致。', 'success');
    }
    _record(phase, code, detail, tone) { this.state.tick += this.state.timeline.length ? 180 : 0; this.state.timeline.push({ tick: `${this.state.tick} ms`, phase, code, detail, tone }); }
    _notify() { const state = this.snapshot(); this.listeners.forEach(listener => listener(state)); }
  }
  return SnapshotEngine;
}));
