(() => {
  'use strict';

  const samples = [
    {
      id: 'keyboard',
      label: '键盘连按',
      summary: '连续移动输入在第 4 帧晚到，观察缓冲如何把动作接回来。',
      input: '键盘',
      checkpoint: 'cp-key-04',
      frames: [
        ['左移', 'received', 0, 0, 0],
        ['左移', 'received', -1, -1, -1],
        ['冲刺', 'received', -2, -2, -2],
        ['右移', 'late', -1, -2, -1],
        ['右移', 'received', 0, -1, 0],
        ['跳跃', 'received', 1, 0, 1],
        ['右移', 'received', 2, 1, 2],
        ['停下', 'received', 2, 2, 2]
      ]
    },
    {
      id: 'touch',
      label: '触屏拖拽',
      summary: '触点在移动端跨过两帧，预测先行后由权威位置修正。',
      input: '触屏',
      checkpoint: 'cp-touch-03',
      frames: [
        ['按下', 'received', 0, 0, 0],
        ['向右拖', 'received', 1, 1, 1],
        ['向右拖', 'duplicate', 2, 1, 2],
        ['向右拖', 'received', 3, 2, 3],
        ['松开', 'received', 3, 3, 3],
        ['回弹', 'received', 2, 3, 2],
        ['停下', 'received', 2, 2, 2],
        ['确认', 'received', 2, 2, 2]
      ]
    },
    {
      id: 'late',
      label: '延迟输入',
      summary: '输入连续丢包后一次补齐，比较重放输入与立即贴合的差异。',
      input: '高延迟',
      checkpoint: 'cp-late-05',
      frames: [
        ['前进', 'received', 0, 0, 0],
        ['前进', 'received', 1, 1, 1],
        ['攻击', 'lost', 2, 1, 2],
        ['攻击', 'lost', 3, 1, 3],
        ['攻击', 'late', 4, 2, 4],
        ['闪避', 'received', 5, 4, 5],
        ['停下', 'received', 5, 5, 5],
        ['确认', 'received', 5, 5, 5]
      ]
    }
  ].map(sample => {
    const {id, label, summary, input, checkpoint, frames} = sample;
    return {id, label, summary, input, checkpoint,
    frames: frames.map(([action, status, receive, authority, render], index) => ({
      index, action, status, receive, authority, render,
      diff: receive !== authority || authority !== render,
      kind: status === 'received' ? '稳定' : status === 'late' ? '晚到' : status === 'lost' ? '丢失' : '重复'
    }))
    };
  });

  const filters = ['all', 'diff', 'stable'];
  const strategies = ['buffer', 'snap', 'replay'];
  const strategyNames = {buffer: '输入缓冲', snap: '立即贴合', replay: '重放校正'};

  function sampleById(id) { return samples.find(item => item.id === id) || samples[0]; }

  function createState() {
    return { sampleId: samples[0].id, filter: 'all', strategy: 'buffer', cursor: 0, playing: false, restored: false, proof: false, log: [] };
  }

  function current(state) { return sampleById(state.sampleId); }

  function visibleFrames(state) {
    const frames = current(state).frames;
    if (state.filter === 'diff') return frames.filter(frame => frame.diff || frame.status !== 'received');
    if (state.filter === 'stable') return frames.filter(frame => frame.status === 'received' && !frame.diff);
    return frames;
  }

  function reduce(state, action) {
    const next = {...state, log: state.log.slice()};
    if (action.type === 'sample') return {...createState(), sampleId: action.id};
    if (action.type === 'filter') return {...next, filter: action.value};
    if (action.type === 'strategy') return {...next, strategy: action.value, proof: false};
    if (action.type === 'step') {
      if (next.cursor < current(next).frames.length - 1) next.cursor += 1;
      next.playing = false;
      next.log.unshift(`帧 ${String(next.cursor + 1).padStart(2, '0')} · ${current(next).frames[next.cursor].action} · ${strategyNames[next.strategy]}`);
      return next;
    }
    if (action.type === 'toggle') return {...next, playing: !next.playing};
    if (action.type === 'restore') {
      next.cursor = current(next).frames.findIndex(frame => frame.index === 0) + 1;
      next.cursor = Math.min(next.cursor, current(next).frames.length - 1);
      next.restored = true; next.playing = false; next.proof = false;
      next.log.unshift(`恢复 ${current(next).checkpoint} · 重新接收输入`);
      return next;
    }
    if (action.type === 'prove') {
      next.cursor = current(next).frames.length - 1; next.playing = false; next.proof = true;
      next.log.unshift(`一致性证明 · ${strategyNames[next.strategy]} · 四轨收敛`);
      return next;
    }
    if (action.type === 'reset') return createState();
    return next;
  }

  function validate() {
    if (samples.length !== 3 || samples.some(sample => sample.frames.length !== 8)) throw new Error('样本数量异常');
    if (!samples.every(sample => sample.frames.every(frame => Number.isFinite(frame.receive)))) throw new Error('轨道数据异常');
    if (!filters.every(value => ['all', 'diff', 'stable'].includes(value))) throw new Error('筛选异常');
    return true;
  }

  window.InputTimelineEngine = {samples, filters, strategies, strategyNames, createState, current, visibleFrames, reduce, validate};
})();
