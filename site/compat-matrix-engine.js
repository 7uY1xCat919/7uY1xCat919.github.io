(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.CompatMatrixEngine = factory();
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const V1 = 'amao.event/1';
  const V2 = 'amao.event/2';
  const FORBIDDEN_PUBLIC_KEYS = new Set(['playerId', 'author', 'trace', 'email', 'path', 'input']);
  const CONSUMERS = Object.freeze([
    Object.freeze({ id: 'legacy-047', label: 'V0.47 旧消费者', accepts: [V1], shape: 'flat', sequence: 'strict', idempotency: 'key-only', visibility: 'basic', rollback: '保留生产快照，按旧 offset 恢复', owner: '旧版大厅' }),
    Object.freeze({ id: 'standard-048', label: 'V0.48 标准消费者', accepts: [V1, V2], shape: 'adapter', sequence: 'strict', idempotency: 'scoped', visibility: 'basic', rollback: '记录消费位点，回放迁移前快照', owner: '事件契约台' }),
    Object.freeze({ id: 'canary-049', label: 'V0.49 试运行消费者', accepts: [V2], shape: 'nested', sequence: 'strict', idempotency: 'scoped', visibility: 'strict', rollback: '切换回 V0.48 适配器，再补发事件', owner: '兼容性矩阵' })
  ]);
  const DIFFS = Object.freeze([
    { from: 'schema', to: 'schema', label: '契约版本', impact: 'hard', detail: '/1 与 /2 不能靠字段猜测互换' },
    { from: 'stream_id + seq', to: 'stream.id + stream.sequence.number', label: '序号路径', impact: 'hard', detail: '消费者必须读取嵌套 sequence' },
    { from: 'idempotency_key', to: 'idempotency.key + scope', label: '幂等声明', impact: 'hard', detail: 'key 之外新增 stream 作用域' },
    { from: 'data.checkpoint', to: 'data.checkpoint_id', label: '检查点字段', impact: 'soft', detail: '旧字段需要适配器翻译' },
    { from: 'visibility', to: 'visibility', label: '公开边界', impact: 'stable', detail: '公开投影仍遵守字段白名单' }
  ]);

  const event = (overrides = {}) => ({
    schema: V2, kind: 'event', type: 'state.updated', event_id: 'evt-204',
    stream: { id: 'night-round-07', sequence: { number: 204 } },
    source: { system: 'client', id: 'client', build: 'candidate-2026-12-26' },
    correlation_id: 'night-round-07', causation_id: 'cmd-204',
    idempotency: { key: 'predict:night-round-07:input:7', scope: 'stream' },
    occurred_at: '2026-12-26T09:40:26.000Z', visibility: 'public-ui',
    data: { phase: 'confirmed', checkpoint_id: 'cp-204', domain: { action: 'left' } },
    ...overrides
  });
  const legacyEvent = (overrides = {}) => ({
    schema: V1, kind: 'event', type: 'state.updated', event_id: 'evt-204', stream_id: 'night-round-07', seq: 204,
    source: { system: 'client', id: 'client', build: 'candidate-2026-12-26' }, correlation_id: 'night-round-07', causation_id: 'cmd-204',
    idempotency_key: 'predict:night-round-07:input:7', occurred_at: '2026-12-26T09:40:26.000Z', visibility: 'public-ui',
    data: { phase: 'confirmed', checkpoint: 'cp-204', domain: { action: 'left' } }, ...overrides
  });
  const SCENARIOS = Object.freeze([
    Object.freeze({ id: 'clean', label: '连续事件流', description: 'V0.48 结构完整，三条事件连续。', schema: V2, events: Object.freeze([
      event(),
      event({ event_id: 'evt-205', type: 'checkpoint.saved', causation_id: 'cmd-205', stream: { id: 'night-round-07', sequence: { number: 205 } }, idempotency: { key: 'predict:night-round-07:input:8', scope: 'stream' }, occurred_at: '2026-12-26T09:40:31.000Z', data: { phase: 'checkpointed', checkpoint_id: 'cp-205', domain: { action: 'right' } } }),
      event({ event_id: 'evt-206', type: 'round.settled', causation_id: 'cmd-206', stream: { id: 'night-round-07', sequence: { number: 206 } }, idempotency: { key: 'predict:night-round-07:input:9', scope: 'stream' }, occurred_at: '2026-12-26T09:40:38.000Z', data: { phase: 'settled', result: 'success' } })
    ]) }),
    Object.freeze({ id: 'gap', label: '序号缺口', description: '收到 206，却没有收到 205。', schema: V2, events: Object.freeze([
      event(),
      event({ event_id: 'evt-206', type: 'round.settled', causation_id: 'cmd-206', stream: { id: 'night-round-07', sequence: { number: 206 } }, idempotency: { key: 'predict:night-round-07:input:9', scope: 'stream' }, occurred_at: '2026-12-26T09:40:38.000Z', data: { phase: 'settled', result: 'success' } })
    ]) }),
    Object.freeze({ id: 'duplicate', label: '幂等冲突', description: '同一业务键指向两个不同 payload。', schema: V2, events: Object.freeze([
      event(),
      event({ event_id: 'evt-205', type: 'checkpoint.saved', causation_id: 'cmd-205', stream: { id: 'night-round-07', sequence: { number: 205 } }, idempotency: { key: 'predict:night-round-07:input:8', scope: 'stream' }, data: { phase: 'checkpointed', checkpoint_id: 'cp-205', domain: { action: 'right' } } }),
      event({ event_id: 'evt-206', type: 'round.settled', causation_id: 'cmd-206', stream: { id: 'night-round-07', sequence: { number: 206 } }, idempotency: { key: 'predict:night-round-07:input:8', scope: 'stream' }, data: { phase: 'settled', result: 'success' } })
    ]) }),
    Object.freeze({ id: 'legacy', label: '旧版 envelope', description: '仍是 V0.47 的扁平路径，交给适配器或旧消费者。', schema: V1, events: Object.freeze([
      legacyEvent(),
      legacyEvent({ event_id: 'evt-205', type: 'checkpoint.saved', seq: 205, idempotency_key: 'predict:night-round-07:input:8', data: { phase: 'checkpointed', checkpoint: 'cp-205', domain: { action: 'right' } } }),
      legacyEvent({ event_id: 'evt-206', type: 'round.settled', seq: 206, idempotency_key: 'predict:night-round-07:input:9', data: { phase: 'settled', result: 'success' } })
    ]) })
  ]);

  const clone = value => JSON.parse(JSON.stringify(value));
  const stable = value => JSON.stringify(value);
  const scenarioById = id => SCENARIOS.find(item => item.id === id) || SCENARIOS[0];
  const consumerById = id => CONSUMERS.find(item => item.id === id) || CONSUMERS[1];
  const schemaOf = events => events[0]?.schema || V2;
  const sequenceOf = item => item?.stream?.sequence?.number ?? item?.seq;
  const keyOf = item => item?.idempotency?.key ?? item?.idempotency_key;
  const keysOf = value => {
    const found = [];
    function walk(node, path) {
      if (!node || typeof node !== 'object') return;
      Object.entries(node).forEach(([key, child]) => {
        const next = path ? `${path}.${key}` : key;
        if (FORBIDDEN_PUBLIC_KEYS.has(key)) found.push(next);
        walk(child, next);
      });
    }
    walk(value, 'data');
    return found;
  };

  function validateEvents(events) {
    const list = Array.isArray(events) ? events : [];
    const sequence = [];
    const idempotency = [];
    const visibility = [];
    const envelope = [];
    const seen = new Map();
    list.forEach((item, index) => {
      if (index > 0 && Number.isSafeInteger(sequenceOf(item)) && Number.isSafeInteger(sequenceOf(list[index - 1])) && sequenceOf(item) !== sequenceOf(list[index - 1]) + 1) sequence.push(`期望 ${sequenceOf(list[index - 1]) + 1}，收到 ${sequenceOf(item)}`);
      const key = keyOf(item);
      if (!key) idempotency.push(`${item.event_id || '未知事件'} 缺少幂等键`);
      else {
        const value = stable(item.data);
        const prior = seen.get(key);
        if (prior && prior.value !== value) idempotency.push(`幂等键 ${key} 对应两个不同 payload`);
        if (!prior) seen.set(key, { value, event_id: item.event_id });
      }
      const required = item.schema === V2 ? ['schema', 'kind', 'type', 'event_id', 'stream', 'source', 'correlation_id', 'causation_id', 'idempotency', 'occurred_at', 'visibility', 'data'] : ['schema', 'kind', 'type', 'event_id', 'stream_id', 'seq', 'source', 'correlation_id', 'causation_id', 'idempotency_key', 'occurred_at', 'visibility', 'data'];
      const missing = required.filter(keyName => item?.[keyName] === undefined || item?.[keyName] === null || item?.[keyName] === '');
      if (missing.length) envelope.push(`${item?.event_id || `第 ${index + 1} 条`} 缺少 ${missing.join('、')}`);
      if (item.visibility === 'public-ui') {
        const forbidden = keysOf(item.data);
        if (forbidden.length) visibility.push(`${item.event_id} 带出 ${forbidden.join('、')}`);
      }
    });
    return { sequence, idempotency, visibility, envelope };
  }

  function evaluateConsumer(consumer, state) {
    const events = state.events;
    const schema = schemaOf(events);
    const issues = validateEvents(events);
    const reasons = [];
    const acceptedSchema = consumer.accepts.includes(schema);
    if (!acceptedSchema) reasons.push(`不接受 ${schema}`);
    if (schema === V2 && consumer.shape === 'flat') reasons.push('只理解扁平 stream_id / seq');
    if (schema === V1 && consumer.shape === 'nested') reasons.push('要求嵌套 stream / idempotency 结构');
    if (issues.sequence.length && consumer.sequence === 'strict') reasons.push('序号缺口：' + issues.sequence.join('、'));
    if (issues.idempotency.length && consumer.idempotency !== 'none') reasons.push('幂等风险：' + issues.idempotency.join('、'));
    if (issues.visibility.length && consumer.visibility === 'strict') reasons.push('公开字段越界：' + issues.visibility.join('、'));
    const hardReject = !acceptedSchema || (schema === V2 && consumer.shape === 'flat') || (schema === V1 && consumer.shape === 'nested');
    const status = hardReject ? 'reject' : reasons.length ? 'risk' : 'compatible';
    return { ...consumer, status, reasons, acceptedSchema, issues };
  }
  function evaluateMatrix(state) { return CONSUMERS.map(consumer => evaluateConsumer(consumer, state)); }

  function initial() {
    const scenario = scenarioById('gap');
    return { scenarioId: scenario.id, events: clone(scenario.events), selectedConsumer: 'standard-048', selectedEvent: 0, backup: null, phase: 'matrix', rejection: null, notice: scenario.description };
  }
  function setScenario(state, id) {
    const scenario = scenarioById(id);
    return { ...initial(), scenarioId: scenario.id, events: clone(scenario.events), notice: scenario.description };
  }
  function selectConsumer(state, id) { const next = clone(state); if (CONSUMERS.some(item => item.id === id)) next.selectedConsumer = id; next.notice = `${consumerById(next.selectedConsumer).label} 已选中，查看它的拒绝原因和回滚路径。`; return next; }
  function selectEvent(state, index) { const next = clone(state); next.selectedEvent = Math.max(0, Math.min(Number(index) || 0, next.events.length - 1)); return next; }
  function repairSequence(state) {
    const next = clone(state);
    const issues = validateEvents(next.events).sequence;
    if (!issues.length) return next;
    if (!next.backup) next.backup = clone(next.events);
    for (let index = 1; index < next.events.length; index += 1) {
      const expected = sequenceOf(next.events[index - 1]) + 1;
      if (sequenceOf(next.events[index]) <= expected) continue;
      const inserted = {
        ...clone(next.events[index - 1]),
        event_id: `evt-recovered-${expected}`,
        type: 'snapshot.applied',
        stream: { id: next.events[index - 1].stream.id, sequence: { number: expected } },
        idempotency: { key: `recovery:night-round-07:${expected}`, scope: 'stream' },
        data: { phase: 'recovered', checkpoint_id: `cp-${sequenceOf(next.events[index - 1])}`, domain: { action: 'resume' } }
      };
      next.events.splice(index, 0, inserted);
      next.selectedEvent = index;
      next.notice = `已补入序号 ${expected} 的恢复事件。`;
      return next;
    }
    return next;
  }
  function repairIdempotency(state) {
    const next = clone(state);
    const seen = new Map();
    for (const item of next.events) {
      const key = keyOf(item);
      const value = stable(item.data);
      const prior = seen.get(key);
      if (prior && prior.value !== value) {
        if (!next.backup) next.backup = clone(state.events);
        if (item.idempotency) item.idempotency.key = `${key}:retry`;
        if (item.idempotency_key) item.idempotency_key = `${key}:retry`;
        next.notice = `已隔离 ${item.event_id} 的冲突幂等键。`;
        return next;
      }
      if (key) seen.set(key, { value, event_id: item.event_id });
    }
    return next;
  }
  function reject(state) {
    const next = clone(state);
    const selected = evaluateConsumer(consumerById(next.selectedConsumer), next);
    if (!next.backup) next.backup = clone(next.events);
    next.phase = 'rejected';
    next.rejection = selected.reasons.join('、') || '消费者拒绝当前事件流';
    next.notice = `已拒绝 ${selected.label}。${next.rejection}`;
    return next;
  }
  function rollback(state) {
    const next = clone(state);
    if (!next.backup) return next;
    next.events = clone(next.backup);
    next.backup = null;
    next.phase = 'rolledBack';
    next.rejection = null;
    next.notice = '已恢复迁移前事件流，所有修复动作均已撤销。';
    return next;
  }
  function reduce(state, action) {
    const current = state || initial();
    if (!action?.type) return current;
    if (action.type === 'scenario') return setScenario(current, action.id);
    if (action.type === 'consumer') return selectConsumer(current, action.id);
    if (action.type === 'event') return selectEvent(current, action.index);
    if (action.type === 'repair-sequence') return repairSequence(current);
    if (action.type === 'repair-idempotency') return repairIdempotency(current);
    if (action.type === 'reject') return reject(current);
    if (action.type === 'rollback') return rollback(current);
    if (action.type === 'validate') { const next = clone(current); next.notice = evaluateMatrix(next).every(item => item.status === 'compatible') ? '所有消费者均可接收当前事件流。' : '矩阵仍有风险或拒绝原因。'; return next; }
    if (action.type === 'reset') return initial();
    return current;
  }

  return Object.freeze({ V1, V2, CONSUMERS, DIFFS, SCENARIOS, FORBIDDEN_PUBLIC_KEYS: [...FORBIDDEN_PUBLIC_KEYS], createState: initial, validateEvents, evaluateConsumer, evaluateMatrix, reduce, sequenceOf, keyOf });
}));
