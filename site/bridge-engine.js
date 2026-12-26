(function exposeBridgeEngine(root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.SyncBridgeEngine = factory();
  }
}(typeof self !== 'undefined' ? self : this, function createBridgeEngineModule() {
  'use strict';

  const INITIAL_SERVER = Object.freeze({
    revision: 14,
    score: 0,
    inventory: []
  });

  function clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  class SyncBridgeEngine {
    constructor(options = {}) {
      this.failFirstResource = options.failFirstResource !== false;
      this.listeners = new Set();
      this.reset();
    }

    reset() {
      this.state = {
        phase: 'idle',
        tick: 0,
        event: {
          id: 'bus-042',
          type: 'quest.reward',
          label: '领取「星砂」奖励',
          amount: 3,
          status: 'queued'
        },
        client: {
          revision: 12,
          score: 0,
          inventory: [],
          marker: '已确认'
        },
        server: clone(INITIAL_SERVER),
        resource: {
          key: 'icon-star-sand',
          label: '星砂图标',
          status: 'missing',
          attempts: 0
        },
        stats: {
          predictions: 0,
          rollbacks: 0,
          retries: 0
        },
        timeline: []
      };
      this._record('idle', 'bridge.ready', '桥接器已待命，等待 bus 事件进入。', 'neutral');
      this._notify();
      return this.snapshot();
    }

    snapshot() {
      return clone(this.state);
    }

    subscribe(listener) {
      if (typeof listener !== 'function') return () => {};
      this.listeners.add(listener);
      listener(this.snapshot());
      return () => this.listeners.delete(listener);
    }

    setFailFirstResource(enabled) {
      if (this.state.phase !== 'idle') return false;
      this.failFirstResource = Boolean(enabled);
      this._notify();
      return true;
    }

    startReplay() {
      if (this.state.phase !== 'idle') return this.snapshot();
      this.state.phase = 'predicted';
      this.state.event.status = 'predicted';
      this.state.client = {
        revision: 13,
        score: 3,
        inventory: ['星砂 ×3'],
        marker: '本地预测'
      };
      this.state.stats.predictions += 1;
      this._record('predicted', 'client.predict', '客户端先展示奖励，等权威版本确认。', 'prediction');
      this._notify();
      return this.snapshot();
    }

    advance() {
      switch (this.state.phase) {
        case 'predicted':
          this.state.phase = 'rollback';
          this.state.event.status = 'rejected';
          this.state.server = clone(INITIAL_SERVER);
          this.state.client = {
            revision: 14,
            score: 0,
            inventory: [],
            marker: '回滚中'
          };
          this.state.stats.rollbacks += 1;
          this._record('rollback', 'server.authoritative', '服务端版本领先，预测奖励被撤回并以权威快照覆盖。', 'rollback');
          break;
        case 'rollback':
          this.state.phase = 'loading';
          this.state.resource.status = 'loading';
          this.state.resource.attempts += 1;
          this._record('loading', 'asset.request', `请求 ${this.state.resource.label}，准备重绘收敛后的状态。`, 'loading');
          break;
        case 'loading':
          if (this.failFirstResource && this.state.resource.attempts === 1) {
            this.state.phase = 'failed';
            this.state.resource.status = 'failed';
            this._record('failed', 'asset.timeout', '资源请求超时，状态停在可重试的失败点。', 'failure');
          } else {
            this._converge();
          }
          break;
        case 'failed':
          break;
        case 'converged':
          break;
        case 'idle':
        default:
          break;
      }
      this._notify();
      return this.snapshot();
    }

    retryResource() {
      if (this.state.phase !== 'failed') return this.snapshot();
      this.state.phase = 'loading';
      this.state.resource.status = 'loading';
      this.state.resource.attempts += 1;
      this.state.stats.retries += 1;
      this._record('loading', 'asset.retry', `第 ${this.state.resource.attempts} 次尝试，沿用回滚后的权威快照。`, 'retry');
      this._notify();
      return this.snapshot();
    }

    _converge() {
      this.state.phase = 'converged';
      this.state.event.status = 'synced';
      this.state.resource.status = 'ready';
      this.state.client = {
        ...clone(this.state.server),
        marker: '已收敛'
      };
      this._record('converged', 'client.commit', '资源就绪，客户端与权威快照完全一致。', 'success');
    }

    _record(phase, code, detail, tone) {
      this.state.tick += this.state.timeline.length === 0 ? 0 : 140;
      this.state.timeline.push({
        tick: `${this.state.tick} ms`,
        phase,
        code,
        detail,
        tone
      });
    }

    _notify() {
      const snapshot = this.snapshot();
      this.listeners.forEach((listener) => listener(snapshot));
    }
  }

  return SyncBridgeEngine;
}));
