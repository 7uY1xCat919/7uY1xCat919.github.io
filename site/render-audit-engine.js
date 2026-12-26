(function exposeRenderAudit(root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.RenderAuditEngine = factory();
}(typeof self !== 'undefined' ? self : this, function createRenderAuditEngine() {
  'use strict';
  const clone = value => JSON.parse(JSON.stringify(value));
  const STRATEGIES = Object.freeze({snap: '立即贴合', blend: '平滑过渡', replay: '重绘补帧'});
  const FILTERS = Object.freeze({all: '全部帧', diff: '只看差异', stable: '只看稳定'});
  const SAMPLES = Object.freeze([
    {id: 'steady', name: '正常帧', summary: '帧预算稳定，输入、权威和渲染三处保持同一条节奏。', checkpoint: '正常帧 · 检查点 A', frames: [
      ['向右', 0.2, 0.2, 0.2, 16, 'stable'], ['加速', 0.6, 0.6, 0.6, 16, 'stable'], ['转向', 1.0, 1.0, 1.0, 17, 'stable'], ['靠近', 1.4, 1.4, 1.4, 16, 'stable'], ['确认', 1.8, 1.8, 1.8, 16, 'stable'], ['收束', 1.8, 1.8, 1.8, 15, 'stable'], ['停下', 1.8, 1.8, 1.8, 16, 'stable'], ['完成', 1.8, 1.8, 1.8, 16, 'stable']
    ]},
    {id: 'interpolation', name: '延迟插值', summary: '权威帧晚到时，渲染轨用插值保持连续，再在预算内贴回权威位置。', checkpoint: '延迟插值 · 检查点 B', frames: [
      ['锁定', 0.3, 0.3, 0.3, 16, 'stable'], ['预读', 0.7, 0.8, 0.7, 18, 'stable'], ['等待', 1.1, 1.3, 1.0, 32, 'late'], ['补帧', 1.5, 1.8, 1.4, 40, 'dropped'], ['贴回', 1.8, 2.0, 1.8, 23, 'redraw'], ['确认', 2.1, 2.1, 2.1, 17, 'stable'], ['收束', 2.3, 2.3, 2.3, 16, 'stable'], ['完成', 2.3, 2.3, 2.3, 16, 'stable']
    ]},
    {id: 'redraw', name: '回滚重绘', summary: '回滚后重新绘制被丢弃的帧，观察重绘次数和最终视觉一致性。', checkpoint: '回滚重绘 · 检查点 C', frames: [
      ['进入', 0.2, 0.2, 0.2, 16, 'stable'], ['按下', 0.6, 0.6, 0.6, 16, 'stable'], ['错误', 1.2, 1.5, 1.4, 19, 'late'], ['回滚', 0.9, 1.5, 1.0, 28, 'redraw'], ['重绘', 1.1, 1.2, 1.1, 34, 'dropped'], ['补上', 1.5, 1.5, 1.5, 20, 'redraw'], ['确认', 1.5, 1.5, 1.5, 16, 'stable'], ['完成', 1.5, 1.5, 1.5, 16, 'stable']
    ]}
  ].map(sample => ({...sample, frames: sample.frames.map((row, index) => ({frame: index + 1, input: row[0], authority: row[1], render: row[2], visual: row[3], budget: row[4], status: row[5], checkpoint: index === 0 || index === 5, diff: row[5] !== 'stable'}))})));
  const stateFor = sample => ({sampleId: sample.id, interpolation: true, fps: 60, strategy: 'blend', filter: 'all', cursor: 0, injected: false, restored: false, proof: false, playing: false, log: [`${sample.name}样本已载入`]});
  const currentSample = state => SAMPLES.find(sample => sample.id === state.sampleId) || SAMPLES[0];
  const visibleFrames = state => currentSample(state).frames.filter(frame => state.filter === 'all' || (state.filter === 'diff' ? frame.diff : !frame.diff));
  function createState() { return stateFor(SAMPLES[0]); }
  function reduce(state, action) {
    const next = clone(state); const sample = currentSample(next);
    if (!action || !action.type) return next;
    if (action.type === 'sample') return stateFor(SAMPLES.find(item => item.id === action.id) || SAMPLES[0]);
    if (action.type === 'interpolation') next.interpolation = !next.interpolation;
    if (action.type === 'fps') next.fps = [30, 60, 120].includes(Number(action.value)) ? Number(action.value) : 60;
    if (action.type === 'strategy' && STRATEGIES[action.value]) next.strategy = action.value;
    if (action.type === 'filter' && FILTERS[action.value]) next.filter = action.value;
    if (action.type === 'inject') { next.injected = true; next.cursor = Math.max(next.cursor, 2); next.log.unshift('已注入丢帧与重绘，等待审计处理'); }
    if (action.type === 'step') { next.cursor = Math.min(sample.frames.length - 1, next.cursor + 1); next.log.unshift(`推进第 ${next.cursor + 1} 帧 · ${sample.frames[next.cursor].input}`); }
    if (action.type === 'restore') { next.restored = true; next.cursor = sample.frames.length - 1; next.log.unshift(`恢复到${sample.checkpoint}，重绘轨已重新对齐`); }
    if (action.type === 'prove') { next.proof = Boolean(next.injected && next.restored && next.cursor >= sample.frames.length - 1); next.log.unshift(next.proof ? '视觉一致性审计证明已生成' : '证明需要先注入异常、恢复检查点并走到末帧'); }
    if (action.type === 'toggle') { next.playing = !next.playing; }
    if (action.type === 'reset') return stateFor(sample);
    return next;
  }
  function validate() {
    if (SAMPLES.length !== 3 || SAMPLES.some(sample => sample.frames.length !== 8)) throw new Error('样本帧数异常');
    if (!Object.keys(STRATEGIES).every(key => STRATEGIES[key])) throw new Error('校正策略缺失');
    return true;
  }
  return {SAMPLES, STRATEGIES, FILTERS, createState, currentSample, visibleFrames, reduce, validate};
}));
