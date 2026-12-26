(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.EventMigrationEngine = factory();
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const FROM = 'amao.event/1';
  const TO = 'amao.event/2';
  const FORBIDDEN_PUBLIC_KEYS = new Set(['playerId', 'author', 'trace', 'email', 'path', 'input']);
  const SOURCE_EVENTS = Object.freeze([
    Object.freeze({
      schema: FROM, kind: 'event', type: 'state.updated', event_id: 'evt-204', stream_id: 'night-round-07', seq: 204,
      source: { system: 'client', id: 'client', build: 'candidate-2026-12-26' }, correlation_id: 'night-round-07', causation_id: 'cmd-204',
      idempotency_key: 'predict:night-round-07:input:7', occurred_at: '2026-12-26T09:40:26.000Z', visibility: 'public-ui',
      data: { phase: 'confirmed', checkpoint: 'cp-204', domain: { action: 'left' } }
    }),
    Object.freeze({
      schema: FROM, kind: 'event', type: 'checkpoint.saved', event_id: 'evt-205', stream_id: 'night-round-07', seq: 205,
      source: { system: 'client', id: 'client', build: 'candidate-2026-12-26' }, correlation_id: 'night-round-07', causation_id: 'cmd-205',
      idempotency_key: 'predict:night-round-07:input:8', occurred_at: '2026-12-26T09:40:31.000Z', visibility: 'public-ui',
      data: { phase: 'checkpointed', checkpoint: 'cp-205', domain: { action: 'right' } }
    }),
    Object.freeze({
      schema: FROM, kind: 'event', type: 'round.settled', event_id: 'evt-207', stream_id: 'night-round-07', seq: 207,
      source: { system: 'client', id: 'client', build: 'candidate-2026-12-26' }, correlation_id: 'night-round-07', causation_id: 'cmd-207',
      idempotency_key: 'predict:night-round-07:input:8', occurred_at: '2026-12-26T09:40:38.000Z', visibility: 'public-ui',
      data: { phase: 'settled', checkpoint: 'cp-207', result: 'success' }
    })
  ]);
  const DIFFS = Object.freeze([
    { from: 'schema', to: 'schema', label: '契约标识', kind: 'version', detail: 'amao.event/1 → amao.event/2' },
    { from: 'stream_id + seq', to: 'stream.id + stream.sequence.number', label: '流与序号', kind: 'shape', detail: '把序号放入可扩展的 sequence 对象' },
    { from: 'idempotency_key', to: 'idempotency.key + scope', label: '幂等声明', kind: 'required', detail: '新增 scope，明确业务键的去重范围' },
    { from: 'data.checkpoint', to: 'data.checkpoint_id', label: '检查点字段', kind: 'rename', detail: '值保持不变，字段名统一为 *_id' },
    { from: 'source / visibility', to: 'source / visibility', label: '公开边界', kind: 'stable', detail: '保持原白名单，旧消费者仍可安全投影' }
  ]);
  const CLIENTS = Object.freeze([
    { id: 'modern', label: 'V0.48 消费者', accepts: [FROM, TO], max: 2, detail: '支持协商后接收 amao.event/2' },
    { id: 'legacy', label: '旧版消费者', accepts: [FROM], max: 1, detail: '只能接收 amao.event/1' }
  ]);

  const clone = value => JSON.parse(JSON.stringify(value));
  const stable = value => JSON.stringify(value);
  const sourceEvent = item => clone(item);
  const getSequence = item => item?.stream?.sequence?.number;
  const getKey = item => item?.idempotency?.key;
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

  function migrateEvent(item) {
    const data = clone(item.data || {});
    if (Object.prototype.hasOwnProperty.call(data, 'checkpoint')) {
      data.checkpoint_id = data.checkpoint;
      delete data.checkpoint;
    }
    return {
      schema: TO,
      kind: item.kind,
      type: item.type,
      event_id: item.event_id,
      stream: { id: item.stream_id, sequence: { number: item.seq } },
      source: clone(item.source),
      correlation_id: item.correlation_id,
      causation_id: item.causation_id,
      idempotency: { key: item.idempotency_key, scope: 'stream' },
      occurred_at: item.occurred_at,
      visibility: item.visibility,
      data
    };
  }

  function initial() {
    return {
      phase: 'source',
      source: SOURCE_EVENTS.map(sourceEvent),
      target: null,
      backup: null,
      consumer: 'modern',
      negotiated: null,
      negotiation: 'pending',
      selected: 0,
      rejection: null,
      history: [{ id: 'source', label: '读取 V0.47 envelope', status: 'done', time: '09:40' }],
      notice: '先选择消费者能力，再协商目标契约。'
    };
  }

  function activeClient(state) { return CLIENTS.find(client => client.id === state.consumer) || CLIENTS[0]; }
  function appendHistory(state, id, label, status, time) { state.history.push({ id, label, status, time: time || '09:44' }); }
  function sequenceIssues(events) {
    const issues = [];
    for (let index = 1; index < events.length; index += 1) {
      const prior = getSequence(events[index - 1]);
      const current = getSequence(events[index]);
      if (!Number.isSafeInteger(prior) || !Number.isSafeInteger(current)) issues.push(`第 ${index + 1} 条序号不是整数`);
      else if (current !== prior + 1) issues.push(`期望 ${prior + 1}，收到 ${current}`);
    }
    return issues;
  }
  function idempotencyIssues(events) {
    const seen = new Map();
    const issues = [];
    events.forEach(item => {
      const key = getKey(item);
      if (!key) { issues.push(`${item.event_id || '未知事件'} 缺少幂等键`); return; }
      const value = stable(item.data);
      const prior = seen.get(key);
      if (prior && prior.value !== value) issues.push(`幂等键 ${key} 对应两个不同 payload`);
      if (!prior) seen.set(key, { value, event_id: item.event_id });
    });
    return issues;
  }
  function envelopeIssues(events) {
    const issues = [];
    events.forEach(item => {
      const required = ['schema', 'kind', 'type', 'event_id', 'stream', 'source', 'correlation_id', 'causation_id', 'idempotency', 'occurred_at', 'visibility', 'data'];
      const missing = required.filter(key => item?.[key] === undefined || item?.[key] === null || item?.[key] === '');
      if (missing.length) issues.push(`${item?.event_id || '未知事件'} 缺少 ${missing.join('、')}`);
      if (item?.schema !== TO) issues.push(`${item?.event_id || '未知事件'} 不是 ${TO}`);
      if (!item?.stream?.id || !Number.isSafeInteger(getSequence(item))) issues.push(`${item?.event_id || '未知事件'} stream.sequence 无效`);
      if (!item?.idempotency?.key || !item?.idempotency?.scope) issues.push(`${item?.event_id || '未知事件'} 幂等声明不完整`);
    });
    return issues;
  }
  function visibilityIssues(events) {
    const issues = [];
    events.forEach(item => {
      if (item.visibility === 'public-ui') {
        const forbidden = keysOf(item.data);
        if (forbidden.length) issues.push(`${item.event_id} 带出 ${forbidden.join('、')}`);
      }
    });
    return issues;
  }

  function validate(state) {
    const current = state || initial();
    const events = current.target || [];
    const negotiated = current.negotiation === 'accepted' && current.negotiated === TO;
    const envelope = envelopeIssues(events);
    const sequence = sequenceIssues(events);
    const idempotency = idempotencyIssues(events);
    const visibility = visibilityIssues(events);
    const checks = [
      { id: 'negotiation', label: '版本协商通过', ok: negotiated, detail: negotiated ? `${activeClient(current).label} 接受 ${TO}` : current.negotiation === 'rejected' ? '当前消费者拒绝目标契约' : '尚未选择可接收 amao.event/2 的消费者' },
      { id: 'envelope', label: 'V0.48 envelope 完整', ok: Boolean(events.length && envelope.length === 0), detail: !events.length ? '等待生成迁移后的事件流' : envelope.length ? envelope.join('；') : `全部 ${events.length} 条事件符合 ${TO}` },
      { id: 'sequence', label: '序号连续', ok: Boolean(events.length && sequence.length === 0), detail: sequence.length ? sequence.join('；') : events.length ? 'stream.sequence.number 连续' : '等待事件流' },
      { id: 'idempotency', label: '幂等键一致', ok: Boolean(events.length && idempotency.length === 0), detail: idempotency.length ? idempotency.join('；') : events.length ? '每个业务键只对应一个 payload' : '等待事件流' },
      { id: 'visibility', label: '公开字段安全', ok: Boolean(events.length && visibility.length === 0), detail: visibility.length ? visibility.join('；') : events.length ? 'public-ui 投影没有内部字段' : '等待事件流' }
    ];
    const passed = checks.filter(item => item.ok).length;
    return { ok: passed === checks.length, checks, passed, failed: checks.length - passed, envelope, sequence, idempotency, visibility };
  }

  function selectConsumer(state, id) {
    const next = clone(state || initial());
    if (CLIENTS.some(client => client.id === id)) next.consumer = id;
    next.negotiated = null;
    next.negotiation = 'pending';
    next.phase = next.target ? next.phase : 'source';
    next.notice = `${activeClient(next).label} 已选中，点击协商确认能力。`;
    return next;
  }
  function negotiate(state) {
    const next = clone(state || initial());
    const client = activeClient(next);
    if (client.max >= 2) {
      next.negotiated = TO;
      next.negotiation = 'accepted';
      next.phase = next.target ? next.phase : 'negotiated';
      next.notice = `协商通过。${client.label} 可以接收 ${TO}。`;
      appendHistory(next, 'negotiated', '协商 amao.event/2', 'active');
    } else {
      next.negotiated = null;
      next.negotiation = 'rejected';
      next.phase = 'rejected';
      next.rejection = `${client.label} 只声明支持 ${FROM}`;
      next.notice = `协商被拒绝。${client.label} 只声明支持 ${FROM}，不会强行下发 ${TO}。`;
      appendHistory(next, 'negotiation-rejected', '拒绝不兼容消费者', 'rejected');
    }
    return next;
  }
  function migrate(state) {
    const next = clone(state || initial());
    if (next.negotiated !== TO || next.negotiation !== 'accepted') return next;
    if (next.target) return next;
    next.backup = clone(next.source);
    next.target = next.source.map(migrateEvent);
    next.phase = 'migrated';
    next.notice = 'V0.47 envelope 已迁为 V0.48。序号缺口和幂等冲突会先被拒绝。';
    appendHistory(next, 'migrated', '转换事件 envelope', 'active');
    return next;
  }
  function repairSequence(state) {
    const next = clone(state || initial());
    if (!next.target) return next;
    const issues = sequenceIssues(next.target);
    if (!issues.length) return next;
    for (let index = 1; index < next.target.length; index += 1) {
      const prior = next.target[index - 1];
      const current = next.target[index];
      const expected = getSequence(prior) + 1;
      if (getSequence(current) <= expected) continue;
      const inserted = migrateEvent({
        ...SOURCE_EVENTS[1], event_id: `evt-recovered-${expected}`, seq: expected, type: 'snapshot.applied',
        idempotency_key: `recovery:night-round-07:${expected}`,
        data: { phase: 'recovered', checkpoint: `cp-${getSequence(prior)}`, domain: { action: 'resume' } }
      });
      next.target.splice(index, 0, inserted);
      next.selected = index;
      next.notice = `已补入序号 ${expected} 的恢复事件，等待继续检查。`;
      appendHistory(next, 'sequence-repaired', `补齐序号 ${expected}`, 'active');
      return next;
    }
    return next;
  }
  function repairIdempotency(state) {
    const next = clone(state || initial());
    if (!next.target) return next;
    const seen = new Map();
    for (const item of next.target) {
      const key = getKey(item);
      const value = stable(item.data);
      const prior = seen.get(key);
      if (prior && prior.value !== value) {
        item.idempotency.key = `${key}:retry`;
        next.notice = `已为 ${item.event_id} 生成新的幂等键，避免重复结算。`;
        appendHistory(next, 'idempotency-repaired', '隔离冲突幂等键', 'active');
        return next;
      }
      if (key) seen.set(key, { value, event_id: item.event_id });
    }
    return next;
  }
  function reject(state) {
    const next = clone(state || initial());
    const report = validate(next);
    next.phase = 'rejected';
    next.rejection = report.checks.filter(item => !item.ok).map(item => item.label).join('、') || '消费者拒绝';
    next.notice = `事件流被拒绝。${next.rejection}，可以回滚到迁移前快照。`;
    appendHistory(next, 'rejected', '拒绝当前事件流', 'rejected');
    return next;
  }
  function rollback(state) {
    const next = clone(state || initial());
    if (!next.backup) return next;
    next.source = clone(next.backup);
    next.target = null;
    next.backup = null;
    next.negotiated = null;
    next.negotiation = 'pending';
    next.phase = 'rolledBack';
    next.rejection = null;
    next.notice = '已恢复 V0.47 原始事件流，V0.48 目标记录和协商结果均已撤销。';
    appendHistory(next, 'rollback', '恢复 V0.47 事件流', 'done');
    return next;
  }
  function selectEvent(state, index) {
    const next = clone(state || initial());
    const count = (next.target || next.source || []).length;
    next.selected = Math.max(0, Math.min(Number(index) || 0, count - 1));
    return next;
  }
  function reduce(state, action) {
    const current = state || initial();
    if (!action || !action.type) return current;
    if (action.type === 'consumer') return selectConsumer(current, action.id);
    if (action.type === 'negotiate') return negotiate(current);
    if (action.type === 'migrate') return migrate(current);
    if (action.type === 'repair-sequence') return repairSequence(current);
    if (action.type === 'repair-idempotency') return repairIdempotency(current);
    if (action.type === 'reject') return reject(current);
    if (action.type === 'rollback') return rollback(current);
    if (action.type === 'event') return selectEvent(current, action.index);
    if (action.type === 'validate') {
      const next = clone(current);
      next.notice = validate(next).ok ? '迁移检查通过，可以交给 V0.48 消费者。' : '仍有规则未通过，继续修复或拒绝后回滚。';
      return next;
    }
    if (action.type === 'reset') return initial();
    return current;
  }

  return Object.freeze({ FROM, TO, SOURCE_EVENTS, DIFFS, CLIENTS, FORBIDDEN_PUBLIC_KEYS: [...FORBIDDEN_PUBLIC_KEYS], createState: initial, validate, migrateEvent, reduce, sequenceIssues, idempotencyIssues });
}));
