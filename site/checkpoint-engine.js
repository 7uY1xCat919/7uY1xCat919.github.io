(() => {
  'use strict';

  const DEFAULT_EVENTS = Object.freeze([
    {seq: 1042, type: 'round.opened', source: 'server', work: 'bus', summary: '事件总线打开本轮游标', target: 'all', state: 'accepted'},
    {seq: 1043, type: 'client.predicted', source: 'client', work: 'bridge', summary: '客户端先提交预测状态', target: 'bridge', state: 'accepted'},
    {seq: 1044, type: 'ruleset.locked', source: 'design', work: 'ruleset', summary: '策划锁定本轮规则集', target: 'release', state: 'accepted'},
    {seq: 1045, type: 'release.gated', source: 'server', work: 'release', summary: '发布门槛完成一次检查', target: 'dispatch', state: 'accepted'},
    {seq: 1046, type: 'snapshot.saved', source: 'client', work: 'snapshot', summary: '客户端保存最近确认快照', target: 'bridge', state: 'accepted'},
    {seq: 1048, type: 'recovery.requested', source: 'server', work: 'handoff', summary: '迁移回执等待缺失序号', target: 'dispatch', state: 'pending'},
    {seq: 1049, type: 'town.arrived', source: 'design', work: 'town', summary: '小镇公告亭收到下一站提示', target: 'town', state: 'pending'},
    {seq: 1050, type: 'round.paused', source: 'server', work: 'checkpoint', summary: '轮次停在最后确认点', target: 'all', state: 'pending'}
  ]);

  const clone = value => JSON.parse(JSON.stringify(value));

  function expectedGap(events) {
    if (!events.length) return [];
    const seqs = new Set(events.map(event => event.seq));
    const first = Math.min(...seqs);
    const last = Math.max(...seqs);
    const missing = [];
    for (let seq = first; seq <= last; seq += 1) if (!seqs.has(seq)) missing.push(seq);
    return missing;
  }

  function validateEvent(event, state) {
    if (!event || !Number.isInteger(event.seq) || event.seq < 0) throw new Error('事件序号无效');
    if (!event.type || !event.source || !event.work) throw new Error('事件缺少来源或工作编号');
    if (state.events.some(item => item.seq === event.seq)) throw new Error('事件序号重复');
    if (state.events.length && event.seq <= state.events[state.events.length - 1].seq) throw new Error('事件必须按序追加');
    return true;
  }

  function summarize(state) {
    const gap = expectedGap(state.events);
    const highest = state.events.length ? state.events[state.events.length - 1].seq : state.startSeq - 1;
    const checkpoint = state.checkpoint?.seq ?? state.startSeq - 1;
    const pending = state.events.filter(event => event.state === 'pending').length;
    return {
      round: state.round,
      status: gap.length ? 'gap' : (state.recovered ? 'recovered' : 'ready'),
      highest,
      total: state.events.length,
      pending,
      gap,
      checkpoint,
      replayable: Math.max(0, highest - checkpoint),
      recovery: state.recovered ? '已恢复' : (gap.length ? '等待补齐' : '可创建检查点')
    };
  }

  function createRound(input = {}) {
    const events = clone(input.events || DEFAULT_EVENTS).sort((a, b) => a.seq - b.seq);
    const state = {
      round: input.round || 'R043-12',
      startSeq: Number.isInteger(input.startSeq) ? input.startSeq : 1042,
      events,
      checkpoint: input.checkpoint ? clone(input.checkpoint) : {seq: 1046, label: '客户端快照已确认', at: 'T+240ms'},
      recovered: Boolean(input.recovered),
      history: input.history ? clone(input.history) : []
    };
    if (new Set(events.map(event => event.seq)).size !== events.length) throw new Error('初始事件有重复序号');
    return state;
  }

  function appendEvent(state, event) {
    const next = clone(state);
    validateEvent(event, next);
    next.events.push({...clone(event), state: event.state || 'accepted'});
    next.history.push({kind: 'append', seq: event.seq, label: event.summary || event.type});
    return next;
  }

  function fillGap(state) {
    const next = clone(state);
    const gap = expectedGap(next.events);
    if (!gap.length) return next;
    const seq = gap[0];
    next.events.push({seq, type: 'recovery.filled', source: 'server', work: 'checkpoint', summary: `补齐缺口 ${seq}`, target: 'all', state: 'recovered'});
    next.events.sort((a, b) => a.seq - b.seq);
    next.history.push({kind: 'fill-gap', seq, label: `补齐缺口 ${seq}`});
    return next;
  }

  function makeCheckpoint(state, label = '轮次检查点') {
    const next = clone(state);
    const summary = summarize(next);
    next.checkpoint = {seq: summary.highest, label, at: `T+${summary.highest - next.startSeq + 1}00ms`};
    next.recovered = !summary.gap.length;
    next.history.push({kind: 'checkpoint', seq: summary.highest, label});
    return next;
  }

  function recover(state) {
    let next = clone(state);
    while (expectedGap(next.events).length) next = fillGap(next);
    next = makeCheckpoint(next, '恢复后检查点');
    next.events = next.events.map(event => ({...event, state: event.state === 'pending' ? 'recovered' : event.state}));
    next.recovered = true;
    next.history.push({kind: 'recover', seq: summarize(next).highest, label: '轮次恢复完成'});
    return next;
  }

  function replay(state, fromSeq = state.checkpoint?.seq ?? state.startSeq) {
    return state.events.filter(event => event.seq >= fromSeq).map(event => ({...clone(event), replay: true}));
  }

  function assertInvariants(state) {
    const seqs = state.events.map(event => event.seq);
    if (new Set(seqs).size !== seqs.length) throw new Error('检查点模型包含重复序号');
    if (seqs.some((seq, index) => index && seq < seqs[index - 1])) throw new Error('检查点模型未按序排列');
    if (!Number.isInteger(state.checkpoint.seq) || state.checkpoint.seq > (seqs.at(-1) ?? state.startSeq - 1)) throw new Error('检查点越过事件游标');
    return true;
  }

  window.CheckpointEngine = Object.freeze({
    DEFAULT_EVENTS,
    createRound,
    appendEvent,
    expectedGap,
    summarize,
    fillGap,
    makeCheckpoint,
    recover,
    replay,
    assertInvariants
  });
})();
