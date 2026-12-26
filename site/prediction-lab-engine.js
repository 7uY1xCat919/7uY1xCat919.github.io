(function exposePredictionLab(root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.PredictionLabEngine = factory();
}(typeof self !== 'undefined' ? self : this, function createPredictionLabEngine() {
  'use strict';
  const clone = value => JSON.parse(JSON.stringify(value));
  const STRATEGIES = Object.freeze({snap: '立即贴合', blend: '平滑过渡', replay: '重放输入'});
  const FILTERS = Object.freeze({all: '全部帧', diff: '只看差异', stable: '只看稳定'});
  const SAMPLES = Object.freeze([
    {id: 'chase', name: '追击', summary: '预测提前转向，服务器在第 4 帧确认目标位置，回滚后重新接上输入。', checkpoint: '追击·检查点 A', frames: [
      ['向右', 0.2, 0.2, 0.2, 'stable'], ['加速', 0.8, 0.8, 0.8, 'stable'], ['转向', 1.4, 1.1, 1.1, 'late'], ['追上', 2.0, 1.6, 1.6, 'lost'], ['刹停', 1.7, 1.7, 1.5, 'duplicate'], ['确认', 1.5, 1.5, 1.5, 'stable'], ['回看', 1.4, 1.4, 1.4, 'stable'], ['收束', 1.4, 1.4, 1.4, 'stable']
    ]},
    {id: 'dodge', name: '闪避', summary: '晚到的闪避输入先让客户端做预测，权威帧回来后选择平滑校正。', checkpoint: '闪避·检查点 B', frames: [
      ['锁定', 0.3, 0.3, 0.3, 'stable'], ['向左', 0.7, 0.7, 0.7, 'stable'], ['闪避', 0.1, 0.8, 0.8, 'late'], ['受击', 0.1, 0.3, 0.3, 'lost'], ['翻滚', 0.9, 0.5, 0.5, 'duplicate'], ['落地', 1.2, 1.2, 1.1, 'stable'], ['确认', 1.1, 1.1, 1.1, 'stable'], ['撤离', 0.8, 0.8, 0.8, 'stable']
    ]},
    {id: 'interact', name: '交互', summary: '交互按钮被重复点击，客户端先显示反馈，服务器按幂等键保留一次。', checkpoint: '交互·检查点 C', frames: [
      ['靠近', 0.2, 0.2, 0.2, 'stable'], ['按下', 0.6, 0.6, 0.6, 'stable'], ['打开', 1.0, 0.7, 0.7, 'duplicate'], ['领取', 1.4, 1.0, 1.0, 'late'], ['确认', 1.4, 1.4, 1.2, 'lost'], ['展示', 1.4, 1.4, 1.4, 'stable'], ['关闭', 0.9, 0.9, 0.9, 'stable'], ['完成', 0.9, 0.9, 0.9, 'stable']
    ]}
  ].map(sample => ({...sample, frames: sample.frames.map((row, index) => ({frame: index + 1, input: row[0], received: row[1], predicted: row[2], authority: row[3], render: row[3], status: row[4], latency: [22, 24, 88, 164, 116, 42, 28, 20][index], checkpoint: index === 0 || index === 5, diff: row[4] !== 'stable'}))})));
  const stateFor = sample => ({sampleId: sample.id, prediction: true, buffer: 2, strategy: 'replay', filter: 'all', cursor: 0, injected: false, restored: false, playing: false, proof: false, phase: 'idle', log: [`${sample.name}样本已载入`]});
  const currentSample = state => SAMPLES.find(sample => sample.id === state.sampleId) || SAMPLES[0];
  const visibleFrames = state => currentSample(state).frames.filter(frame => state.filter === 'all' || (state.filter === 'diff' ? frame.diff : !frame.diff));
  function createState() { return stateFor(SAMPLES[0]); }
  function reduce(state, action) {
    const next = clone(state); const sample = currentSample(next);
    if (!action || !action.type) return next;
    if (action.type === 'sample') return stateFor(SAMPLES.find(item => item.id === action.id) || SAMPLES[0]);
    if (action.type === 'prediction') next.prediction = !next.prediction;
    if (action.type === 'buffer') next.buffer = Math.max(0, Math.min(4, Number(action.value)));
    if (action.type === 'strategy' && STRATEGIES[action.value]) next.strategy = action.value;
    if (action.type === 'filter' && FILTERS[action.value]) next.filter = action.value;
    if (action.type === 'inject') { next.injected = true; next.phase = 'review'; next.log.unshift('已注入丢包与晚到帧，等待逐帧处理'); }
    if (action.type === 'step') { next.cursor = Math.min(sample.frames.length - 1, next.cursor + 1); next.phase = next.cursor >= sample.frames.length - 1 ? 'review' : 'playing'; next.log.unshift(`推进第 ${next.cursor + 1} 帧 · ${sample.frames[next.cursor].input}`); }
    if (action.type === 'restore') { next.restored = true; next.cursor = Math.max(next.cursor, 5); next.phase = 'restored'; next.log.unshift(`恢复到${sample.checkpoint}，重新接入权威帧`); }
    if (action.type === 'prove') { next.proof = Boolean(next.restored && next.injected && next.cursor >= sample.frames.length - 1); next.phase = next.proof ? 'converged' : 'review'; next.log.unshift(next.proof ? '四轨最终收敛证明已生成' : '证明需要先注入异常、恢复检查点并走到末帧'); }
    if (action.type === 'toggle') { next.playing = !next.playing; next.phase = next.playing ? 'playing' : 'paused'; }
    if (action.type === 'reset') return stateFor(sample);
    if (next.prediction && next.strategy === 'replay' && next.injected && next.restored && next.cursor >= sample.frames.length - 1) next.phase = next.proof ? 'converged' : 'review';
    return next;
  }
  function validate() {
    if (SAMPLES.length !== 3 || SAMPLES.some(sample => sample.frames.length !== 8)) throw new Error('样本帧数异常');
    if (!Object.keys(STRATEGIES).every(key => STRATEGIES[key])) throw new Error('校正策略缺失');
    return true;
  }
  return {SAMPLES, STRATEGIES, FILTERS, createState, currentSample, visibleFrames, reduce, validate};
}));
