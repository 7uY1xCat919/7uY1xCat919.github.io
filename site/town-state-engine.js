// Deterministic round and station state model for the town prototype.
(() => {
  'use strict';

  const STATIONS = Object.freeze([
    { id: 'core', lane: 'town', title: '小镇中枢', short: '中枢', description: '保存当前轮次和恢复检查点。', readyAt: 0 },
    { id: 'bus', lane: 'server', title: '事件总线', short: '总线', description: '接收跨系统事实，检查序号和目标。', readyAt: 1 },
    { id: 'handoff', lane: 'server', title: '跨服交接台', short: '交接', description: '处理迁移回执、代次和归属。', readyAt: 2 },
    { id: 'snapshot', lane: 'client', title: '状态快照', short: '快照', description: '合并预测状态和权威差分。', readyAt: 3 },
    { id: 'ruleset', lane: 'planner', title: '规则集发布台', short: '规则', description: '锁定版本，比较奖励和风险。', readyAt: 4 },
    { id: 'dispatch', lane: 'town', title: '调度台', short: '调度', description: '把各站的影响链编成下一步。', readyAt: 0 }
  ]);

  const ROUNDS = Object.freeze([
    { id: 'R01', title: '开门检查', summary: '小镇中枢建立轮次，等待第一条事实。', event: 'town.round.open', station: 'core', checkpoint: 'CP-01' },
    { id: 'R02', title: '事件入流', summary: '事件总线接住第一条跨系统事实。', event: 'bus.event.accepted', station: 'bus', checkpoint: 'CP-02' },
    { id: 'R03', title: '跨服交接', summary: '交接台核对旧回执，阻止迟到写入。', event: 'handoff.receipt.checked', station: 'handoff', checkpoint: 'CP-03' },
    { id: 'R04', title: '快照收敛', summary: '客户端把预测和权威差分合并为新快照。', event: 'client.snapshot.converged', station: 'snapshot', checkpoint: 'CP-04' },
    { id: 'R05', title: '规则锁定', summary: '策划规则集通过门槛，准备进入发布窗口。', event: 'ruleset.version.locked', station: 'ruleset', checkpoint: 'CP-05' },
    { id: 'R06', title: '小镇结算', summary: '调度台发布恢复摘要，轮次可以交接。', event: 'town.round.settled', station: 'dispatch', checkpoint: 'CP-06' }
  ]);

  function createState() {
    return {
      round: 0,
      checkpoint: 0,
      selected: 'core',
      fault: null,
      history: [{ type: 'ready', round: 'R01', text: '轮次已建立，所有站点等待检查。' }]
    };
  }

  function clone(state) {
    return {
      round: state.round,
      checkpoint: state.checkpoint,
      selected: state.selected,
      fault: state.fault ? { ...state.fault } : null,
      history: state.history.map(item => ({ ...item }))
    };
  }

  function currentRound(state) {
    return ROUNDS[state.round] || ROUNDS[0];
  }

  function stationById(id) {
    return STATIONS.find(station => station.id === id) || STATIONS[0];
  }

  function stationStatus(station, state) {
    if (state.fault && state.fault.station === station.id) return 'failed';
    if (station.readyAt > state.round) return 'locked';
    if (station.readyAt === state.round) return 'active';
    return 'done';
  }

  function view(state) {
    const round = currentRound(state);
    const selected = stationById(state.selected);
    const stations = STATIONS.map(station => ({ ...station, status: stationStatus(station, state) }));
    return {
      round,
      index: state.round,
      total: ROUNDS.length,
      checkpoint: ROUNDS[state.checkpoint]?.checkpoint || ROUNDS[0].checkpoint,
      selected: { ...selected, status: stationStatus(selected, state) },
      stations,
      fault: state.fault ? { ...state.fault } : null,
      history: state.history.map(item => ({ ...item }))
    };
  }

  function select(state, stationId) {
    const next = clone(state);
    if (STATIONS.some(station => station.id === stationId)) next.selected = stationId;
    return next;
  }

  function advance(state) {
    const next = clone(state);
    if (next.fault) return next;
    if (next.round < ROUNDS.length - 1) {
      next.round += 1;
      next.checkpoint = next.round;
      const round = currentRound(next);
      next.history.unshift({ type: 'advance', round: round.id, text: `${round.title}已确认，写入检查点 ${round.checkpoint}。` });
    } else {
      next.history.unshift({ type: 'settled', round: currentRound(next).id, text: '本轮已经结算，可以从检查点重新演练。' });
    }
    return next;
  }

  function injectFault(state) {
    const next = clone(state);
    if (next.fault) return next;
    const station = stationById(currentRound(next).station);
    next.fault = { station: station.id, round: currentRound(next).id, reason: `${station.title}出现迟到回执，等待恢复。` };
    next.history.unshift({ type: 'fault', round: currentRound(next).id, text: next.fault.reason });
    return next;
  }

  function recover(state) {
    const next = clone(state);
    if (!next.fault) {
      next.history.unshift({ type: 'noop', round: currentRound(next).id, text: '当前没有需要恢复的故障。' });
      return next;
    }
    const failedRound = next.fault.round;
    const checkpoint = Math.max(0, next.checkpoint - 1);
    next.round = checkpoint;
    next.checkpoint = checkpoint;
    next.fault = null;
    next.history.unshift({ type: 'recover', round: failedRound, text: `已退回 ${ROUNDS[checkpoint].checkpoint}，保留故障摘要并重新等待事件。` });
    return next;
  }

  function reset() {
    return createState();
  }

  function validate(state) {
    if (!state || !Number.isInteger(state.round) || state.round < 0 || state.round >= ROUNDS.length) return false;
    if (!Number.isInteger(state.checkpoint) || state.checkpoint < 0 || state.checkpoint > state.round) return false;
    if (!STATIONS.some(station => station.id === state.selected)) return false;
    if (state.fault && !STATIONS.some(station => station.id === state.fault.station)) return false;
    return Array.isArray(state.history) && state.history.length > 0;
  }

  window.TownStateEngine = Object.freeze({ STATIONS, ROUNDS, createState, currentRound, stationById, stationStatus, view, select, advance, injectFault, recover, reset, validate });
})();
