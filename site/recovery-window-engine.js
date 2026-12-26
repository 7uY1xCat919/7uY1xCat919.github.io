(() => {
  'use strict';
  const samples = Object.freeze([
    { id: 'cold-restart', name: '冷启动恢复', summary: '主服重启后，分片必须在恢复窗口内重新接客。', owner: '值班 · 阿灰', target: 2400, base: 1860, steps: [
      ['冻结写入', 'pending', 0], ['排空连接', 'pending', 0], ['恢复检查点', 'pending', 0], ['分批放流', 'pending', 0], ['复核积压', 'pending', 0]
    ] },
    { id: 'shard-drain', name: '分片排空', summary: '滚动维护时，旧分片要把玩家和任务安全交给邻片。', owner: '迁移 · 阿铃', target: 1800, base: 1520, steps: [
      ['标记排空', 'pending', 0], ['迁移会话', 'pending', 0], ['承接任务', 'pending', 0], ['释放分片', 'pending', 0], ['核对回执', 'pending', 0]
    ] },
    { id: 'retry-storm', name: '重试风暴', summary: '恢复后客户端同时重试，必须压住峰值，避免二次雪崩。', owner: '容量 · 阿青', target: 3200, base: 2140, steps: [
      ['限住重试', 'pending', 0], ['分离死信', 'pending', 0], ['补发回执', 'pending', 0], ['观察峰值', 'pending', 0], ['确认稳定', 'pending', 0]
    ] }
  ]);
  const strategies = Object.freeze([
    { id: 'burst', label: '快速放流', copy: '窗口短，吞吐高，适合恢复后快速接客。' },
    { id: 'canary', label: '金丝雀放流', copy: '先放一小批，确认积压下降后再扩大。' },
    { id: 'drain', label: '稳态排空', copy: '优先清空旧队列，完成率高但恢复较慢。' }
  ]);
  const clamp = (n,min,max) => Math.max(min,Math.min(max,n));
  const sample = id => samples.find(x => x.id === id) || samples[0];
  function createState() {
    return { sampleId: samples[0].id, strategy: strategies[1].id, concurrency: 120, window: 45, retries: 3, timeout: 12, cursor: -1, injected: false, restored: false, running: false, proof: false, log: [], notice: '选择样本与放流策略，开始压测恢复窗口。' };
  }
  function derive(state) {
    const s = sample(state.sampleId);
    const strategy = strategies.find(x => x.id === state.strategy) || strategies[1];
    const penalty = state.strategy === 'burst' ? 1.13 : state.strategy === 'drain' ? .86 : 1;
    const pressure = state.concurrency * (1 + state.retries * .08) * penalty;
    const capacity = Math.round(s.base * (state.timeout / 12) * (state.window / 45));
    const completed = Math.min(s.target, Math.round(capacity / Math.max(1, pressure / 120)));
    const ready = state.cursor >= 4 && state.restored && !state.injected;
    const score = clamp(Math.round((completed / s.target) * 100 - (state.injected ? 18 : 0)), 0, 100);
    return { s, strategy, pressure: Math.round(pressure), capacity, completed, score, ready };
  }
  function validate() {
    if (samples.length !== 3 || strategies.length !== 3) throw new Error('sample inventory mismatch');
    for (const s of samples) if (s.steps.length !== 5 || s.target <= 0) throw new Error('recovery sample invalid');
    return true;
  }
  function reduce(state, action) {
    let next = { ...state, log: [...state.log] };
    const log = msg => { next.log.unshift(msg); next.log = next.log.slice(0, 8); next.notice = msg; };
    if (action.type === 'sample') { next.sampleId = action.id; next.cursor = -1; next.injected = false; next.restored = false; next.proof = false; log('已切换恢复样本，窗口重新计时。'); }
    else if (action.type === 'strategy') { next.strategy = action.id; next.proof = false; log('已切换放流策略：' + (strategies.find(x => x.id === action.id)?.label || action.id)); }
    else if (action.type === 'set') { next[action.key] = clamp(Number(action.value), action.key === 'concurrency' ? 40 : action.key === 'window' ? 15 : action.key === 'retries' ? 0 : 6, action.key === 'concurrency' ? 240 : action.key === 'window' ? 90 : action.key === 'retries' ? 8 : 24); next.proof = false; }
    else if (action.type === 'inject') { next.injected = true; next.restored = false; next.proof = false; log('注入恢复峰值，观察窗口是否被二次重试挤满。'); }
    else if (action.type === 'step') { next.cursor = Math.min(4, next.cursor + 1); if (next.cursor === 4) log('五个恢复阶段已走完，准备核对检查点。'); else log('推进阶段：' + sample(next.sampleId).steps[next.cursor][0]); }
    else if (action.type === 'restore') { next.restored = true; next.injected = false; log('恢复检查点已确认，积压重新进入可控区间。'); }
    else if (action.type === 'run') { next.running = true; next.proof = false; log('压测运行完成，先看完成率与窗口余量。'); }
    else if (action.type === 'prove') { const d = derive(next); next.proof = d.ready && d.score >= 70; log(next.proof ? '恢复窗口证明已生成：完成率、检查点和公开边界均通过。' : '证明未生成：需要走完阶段、恢复检查点并保持窗口余量。'); }
    else if (action.type === 'reset') { next = createState(); log('已重置恢复窗口压测。'); }
    return next;
  }
  window.RecoveryWindowEngine = Object.freeze({ samples, strategies, sample, createState, derive, reduce, validate });
})();
