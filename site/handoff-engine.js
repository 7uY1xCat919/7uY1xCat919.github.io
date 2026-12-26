(() => {
  'use strict';
  const COMMANDS = Object.freeze([
    { id: 'freeze', label: '一区停写', note: '结清最后一笔流水，关闭旧服写入口。' },
    { id: 'send', label: '运送快照', note: '把最新存档送入二区暂存区，并保留迁移单号。' },
    { id: 'verify', label: '核对回执', note: '核对单号、版本和代次，拒绝迟到的旧请求。' },
    { id: 'commit', label: '切换归属', note: '登记二区为唯一新归属，签发下一代写入许可。' },
    { id: 'open', label: '二区上线', note: '只让新归属打开写会话，完成最终交接。' },
  ]);
  const SCENARIOS = Object.freeze({
    clean: { label: '正常交接', detail: '没有丢回执，也没有迟到请求。', fault: null },
    duplicate: { label: '回执丢失', detail: 'M7 可能已落地，重发会造成重复导入。', fault: 'receipt' },
    stale: { label: '旧请求迟到', detail: '一区有一份旧写请求正在路上。', fault: 'stale' },
    outage: { label: '二区交接后停机', detail: '归属已提交，二区在上线前暂时离线。', fault: 'outage' },
  });
  const initial = ['freeze', 'send', 'verify', 'commit', 'open'];
  const clone = value => JSON.parse(JSON.stringify(value));
  const makeState = scenario => ({
    scenario, cursor: 0, order: initial.slice(), phase: 'ready', status: '待命', owner: '一区', epoch: 7,
    sourceWrite: true, targetOnline: true, snapshot: null, ticket: null, ack: false, opened: false,
    decision: null, decisions: [], events: [], errors: [], checkpoint: 0, completed: false,
  });
  function log(state, kind, title, detail) {
    state.cursor += 1;
    state.events.push({ seq: state.cursor, kind, title, detail, checkpoint: state.checkpoint });
  }
  function fail(state, title, detail) {
    state.phase = 'failed'; state.status = title; state.errors.push(title); log(state, 'fail', title, detail); return state;
  }
  function ask(state, decision, title, detail, options) {
    state.phase = 'decision'; state.status = title; state.decision = { id: decision, title, detail, options }; log(state, 'ask', title, detail); return state;
  }
  function apply(state, action) {
    if (state.completed || state.phase === 'failed') return clone(state);
    if (state.phase === 'decision') return clone(state);
    const id = action || state.order[state.checkpoint];
    if (!COMMANDS.some(command => command.id === id)) return fail(state, '未知指令', '这张指令卡不在本次交接协议中。');
    if (id === 'freeze') {
      if (!state.sourceWrite) return fail(state, '重复停写', '旧服已经停止写入，幂等处理应保留原结果。');
      state.sourceWrite = false; state.epoch += 1; state.checkpoint += 1;
      state.status = '一区已停写'; log(state, 'safe', '一区停写完成', `存档进入 v${state.epoch}，旧写入口已关闭。`);
    } else if (id === 'send') {
      if (state.sourceWrite) return fail(state, '快照不完整', '运送前仍有写入，交接单可能漏掉最后的流水。');
      state.snapshot = { revision: state.epoch, fish: 13 }; state.ticket = 'M7'; state.checkpoint += 1;
      if (state.scenario === 'duplicate') return ask(state, 'receipt', 'M7 没有回执', '快照可能已经在二区。重发新单会让同一份行李拥有两个接收记录。', [{ id: 'reuse', label: '沿用 M7 查询', note: '使用原单号恢复幂等结果。' }, { id: 'resend', label: '换 M8 重发', note: '新单号会增加重复导入风险。' }]);
      state.ack = true; state.status = '快照已暂存'; log(state, 'safe', 'M7 已送达二区', '二区只保存暂存快照，尚未拥有写入权。');
    } else if (id === 'verify') {
      if (!state.snapshot || !state.ack) return fail(state, '没有可核对的回执', '先解决回执和暂存状态，再核对版本。');
      state.checkpoint += 1;
      if (state.scenario === 'stale') return ask(state, 'stale', '发现迟到旧请求', '旧代次写请求带着 v7 回来。直接接受会覆盖当前 v8 快照。', [{ id: 'epoch', label: '按代次拒绝', note: '旧请求失效，继续使用当前迁移单。' }, { id: 'accept', label: '直接接受', note: '旧请求可能回写过期状态。' }]);
      state.status = '回执与代次一致'; log(state, 'safe', 'M7 通过核对', `目标快照 v${state.snapshot.revision}，当前代次 ${state.epoch}。`);
    } else if (id === 'commit') {
      if (!state.snapshot || !state.ack) return fail(state, '不能切换归属', '二区没有可验证的快照，归属不能提前提交。');
      if (state.sourceWrite) return fail(state, '旧服仍可写', '必须先停写，才能保证二区拿到唯一最新状态。');
      state.owner = '二区'; state.epoch += 1; state.checkpoint += 1; state.status = '归属已提交'; log(state, 'safe', '二区成为新归属', `签发 v${state.epoch} 写入许可，一区许可已失效。`);
      if (state.scenario === 'outage') return ask(state, 'outage', '二区在上线前停机', '归属已经提交，快照仍在二区磁盘。应从检查点恢复，不要把一区重新开放成第二个写点。', [{ id: 'recover', label: '从检查点恢复', note: '保留二区归属，等待它重新上线。' }, { id: 'rollback', label: '强行回一区', note: '容易造成两个服同时可写。' }]);
    } else if (id === 'open') {
      if (state.owner !== '二区') return fail(state, '上线早于归属', '角色只能在新归属获得写许可后上线。');
      if (!state.targetOnline) return fail(state, '二区仍离线', '先完成故障恢复，再执行上线。');
      state.opened = true; state.completed = true; state.phase = 'success'; state.status = '交接完成'; state.checkpoint += 1; log(state, 'win', '阿橘已在二区上线', `唯一写点为二区，归属代次 v${state.epoch}。`);
    }
    return clone(state);
  }
  function decide(state, choice) {
    if (state.phase !== 'decision' || !state.decision) return clone(state);
    const decision = state.decision.id; state.decisions.push({ id: decision, choice }); state.decision = null; state.phase = 'running';
    if (decision === 'receipt') {
      if (choice === 'reuse') { state.ack = true; state.status = '原单已确认'; log(state, 'recover', '沿用 M7 恢复回执', '二区返回原接收结果，没有导入第二份行李。'); }
      else return fail(state, '重复导入风险', 'M8 没有继承 M7 的幂等键，交接被阻止。');
    } else if (decision === 'stale') {
      if (choice === 'epoch') { state.status = '旧请求已拒绝'; log(state, 'recover', '按代次拒绝旧请求', 'v7 写请求失效，当前 v8 迁移继续。'); }
      else return fail(state, '旧状态回写', '迟到请求覆盖了当前快照，恢复点不再可信。');
    } else if (decision === 'outage') {
      if (choice === 'recover') { state.targetOnline = true; state.status = '二区已恢复'; log(state, 'recover', '从检查点恢复二区', '保留二区归属，从已提交的快照继续上线。'); }
      else return fail(state, '双写风险', '强行回一区会让旧服和新服同时接收写入。');
    }
    return clone(state);
  }
  function reset(scenario = 'duplicate') { return makeState(scenario); }
  function validate(state) {
    return Boolean(state && Array.isArray(state.order) && state.order.length === COMMANDS.length && new Set(state.order).size === COMMANDS.length && state.cursor === state.events.length);
  }
  window.AmaoHandoffEngine = Object.freeze({ COMMANDS, SCENARIOS, makeState, apply, decide, reset, validate, clone });
})();
