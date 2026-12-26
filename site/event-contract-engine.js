(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.EventContractEngine = factory();
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const CONTRACT = 'amao.event/1';
  const SOURCES = ['server', 'client', 'planner'];
  const VISIBILITIES = ['public-ui', 'local-only', 'ops-only'];
  const FORBIDDEN_PUBLIC_KEYS = new Set(['playerId', 'author', 'trace', 'email', 'path', 'input']);
  const labels = Object.freeze({
    valid: '有效事件',
    gap: '序号缺口',
    idempotency: '幂等冲突',
    visibility: '可见性越界'
  });
  const descriptions = Object.freeze({
    valid: '一条可直接交给消费者的连续事件流。',
    gap: '收到后续序号时，先停住并补齐缺口。',
    idempotency: '相同业务键带来了两个不同结果，需要拒绝第二次写入。',
    visibility: '公开投影带出了内部字段，必须先清洗再送到页面。'
  });

  const source = id => ({ system: id === 'planner' ? 'design' : id, id, build: 'candidate-2026-12-26' });
  const event = (overrides = {}) => ({
    schema: CONTRACT,
    kind: 'event',
    type: 'state.updated',
    event_id: 'evt-204',
    stream_id: 'round-07',
    seq: 204,
    source: source('client'),
    correlation_id: 'round-07',
    causation_id: 'cmd-204',
    idempotency_key: 'predict:round-07:input:7',
    occurred_at: '2026-12-26T09:40:26.000Z',
    visibility: 'public-ui',
    data: { phase: 'confirmed', checkpoint: 'cp-204', domain: { action: 'left' } },
    ...overrides
  });

  const SCENARIOS = Object.freeze([
    Object.freeze({
      id: 'valid',
      label: labels.valid,
      description: descriptions.valid,
      events: Object.freeze([
        event(),
        event({
          event_id: 'evt-205', seq: 205, type: 'checkpoint.saved', causation_id: 'cmd-205',
          idempotency_key: 'predict:round-07:input:8',
          data: { phase: 'checkpointed', checkpoint: 'cp-205', domain: { action: 'right' } }
        }),
        event({
          event_id: 'evt-206', seq: 206, type: 'round.settled', causation_id: 'cmd-206',
          idempotency_key: 'predict:round-07:input:9',
          data: { phase: 'settled', checkpoint: 'cp-206', result: 'success' }
        })
      ])
    }),
    Object.freeze({
      id: 'gap',
      label: labels.gap,
      description: descriptions.gap,
      events: Object.freeze([
        event(),
        event({
          event_id: 'evt-206', seq: 206, type: 'state.updated', causation_id: 'cmd-206',
          idempotency_key: 'predict:round-07:input:9',
          data: { phase: 'confirmed', checkpoint: 'cp-206', domain: { action: 'right' } }
        })
      ])
    }),
    Object.freeze({
      id: 'idempotency',
      label: labels.idempotency,
      description: descriptions.idempotency,
      events: Object.freeze([
        event(),
        event({
          event_id: 'evt-205', seq: 205, type: 'state.updated', causation_id: 'cmd-205',
          idempotency_key: 'predict:round-07:input:7',
          data: { phase: 'confirmed', checkpoint: 'cp-205', domain: { action: 'right' } }
        }),
        event({
          event_id: 'evt-206', seq: 206, type: 'round.settled', causation_id: 'cmd-206',
          idempotency_key: 'predict:round-07:input:8',
          data: { phase: 'settled', checkpoint: 'cp-206', result: 'success' }
        })
      ])
    }),
    Object.freeze({
      id: 'visibility',
      label: labels.visibility,
      description: descriptions.visibility,
      events: Object.freeze([
        event({
          event_id: 'evt-204',
          data: { phase: 'confirmed', checkpoint: 'cp-204', playerId: 'demo-player', trace: 'trace-6a1f', domain: { action: 'left' } }
        }),
        event({
          event_id: 'evt-205', seq: 205, type: 'state.updated', causation_id: 'cmd-205',
          idempotency_key: 'predict:round-07:input:8',
          data: { phase: 'confirmed', checkpoint: 'cp-205', author: 'design-team' }
        })
      ])
    })
  ]);

  const clone = value => JSON.parse(JSON.stringify(value));
  const scenarioById = id => SCENARIOS.find(item => item.id === id) || SCENARIOS[0];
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
  const stable = value => JSON.stringify(value);

  function validate(events) {
    const list = Array.isArray(events) ? events : [];
    const checks = [];
    const ids = new Set();
    const keyValues = new Map();
    const sequenceIssues = [];
    const idIssues = [];
    const visibilityIssues = [];
    const envelopeIssues = [];

    list.forEach((item, index) => {
      const missing = ['schema', 'kind', 'type', 'event_id', 'stream_id', 'seq', 'source', 'correlation_id', 'visibility', 'data']
        .filter(key => item?.[key] === undefined || item?.[key] === null || item?.[key] === '');
      if (missing.length) envelopeIssues.push(`${item?.event_id || `第 ${index + 1} 条`} 缺少 ${missing.join('、')}`);
      if (item?.schema !== CONTRACT) envelopeIssues.push(`${item?.event_id || `第 ${index + 1} 条`} schema 不是 ${CONTRACT}`);
      if (item?.kind !== 'event') envelopeIssues.push(`${item?.event_id || `第 ${index + 1} 条`} kind 不是 event`);
      if (!Number.isSafeInteger(item?.seq)) envelopeIssues.push(`${item?.event_id || `第 ${index + 1} 条`} seq 不是整数`);
      if (!item?.source || !SOURCES.includes(item.source.system === 'design' ? 'planner' : item.source.system)) envelopeIssues.push(`${item?.event_id || `第 ${index + 1} 条`} source 不在允许清单`);
      if (!VISIBILITIES.includes(item?.visibility)) envelopeIssues.push(`${item?.event_id || `第 ${index + 1} 条`} visibility 不在允许清单`);
      if (item?.event_id && ids.has(item.event_id)) idIssues.push(`重复 event_id ${item.event_id}`);
      ids.add(item?.event_id);
      if (index > 0 && Number.isSafeInteger(item?.seq) && Number.isSafeInteger(list[index - 1]?.seq)) {
        const expected = list[index - 1].seq + 1;
        if (item.seq !== expected) sequenceIssues.push(`期望 ${expected}，收到 ${item.seq}`);
      }
      if (item?.idempotency_key) {
        const value = stable(item.data);
        const prior = keyValues.get(item.idempotency_key);
        if (prior && prior.value !== value) idIssues.push(`幂等键 ${item.idempotency_key} 对应了两个不同 payload`);
        if (!prior) keyValues.set(item.idempotency_key, { value, event_id: item.event_id });
      }
      if (item?.visibility === 'public-ui') {
        const forbidden = keysOf(item.data);
        if (forbidden.length) visibilityIssues.push(`${item.event_id || `第 ${index + 1} 条`} 带出 ${forbidden.join('、')}`);
      }
    });

    checks.push({ id: 'envelope', label: '信封字段完整', ok: envelopeIssues.length === 0, detail: envelopeIssues.length ? envelopeIssues.join('；') : `所有 ${list.length} 条事件均使用 ${CONTRACT}` });
    checks.push({ id: 'sequence', label: '序号连续', ok: sequenceIssues.length === 0, detail: sequenceIssues.length ? sequenceIssues.join('；') : '每个后续事件都紧跟最后确认序号' });
    checks.push({ id: 'idempotency', label: '幂等键一致', ok: idIssues.length === 0, detail: idIssues.length ? idIssues.join('；') : '相同业务键没有产生冲突 payload' });
    checks.push({ id: 'visibility', label: '可见性白名单', ok: visibilityIssues.length === 0, detail: visibilityIssues.length ? visibilityIssues.join('；') : '公开投影没有带出内部字段' });
    const failed = checks.filter(item => !item.ok);
    return { ok: failed.length === 0, checks, failed: failed.length, passed: checks.length - failed.length, sequenceIssues, idIssues, visibilityIssues, envelopeIssues };
  }

  function createState(id = 'valid') {
    const scenario = scenarioById(id);
    return { scenarioId: scenario.id, events: clone(scenario.events), selected: 0, repaired: false, notice: scenario.description };
  }

  function selectedEvent(state) { return state?.events?.[state.selected] || state?.events?.[0] || null; }
  function scenario(id) { const item = scenarioById(id); return { id: item.id, label: item.label, description: item.description }; }

  function selectScenario(state, id) { return createState(id); }
  function selectEvent(state, index) {
    const next = clone(state);
    next.selected = Math.max(0, Math.min(Number(index) || 0, next.events.length - 1));
    next.notice = `正在检查第 ${next.selected + 1} 条事件。`;
    return next;
  }
  function repairGap(state) {
    const next = clone(state);
    const report = validate(next.events);
    if (!report.sequenceIssues.length) return next;
    for (let index = 1; index < next.events.length; index += 1) {
      const prior = next.events[index - 1];
      const current = next.events[index];
      if (current.seq <= prior.seq + 1) continue;
      const seq = prior.seq + 1;
      next.events.splice(index, 0, event({
        event_id: `evt-recovered-${seq}`,
        seq,
        type: 'snapshot.applied',
        causation_id: `recovery-${seq}`,
        idempotency_key: `recovery:round-07:${seq}`,
        data: { phase: 'recovered', checkpoint: `cp-${prior.seq}`, resume_hint: '先补缺口，再继续输入。' }
      }));
      next.selected = index;
      next.repaired = true;
      next.notice = `已补入第 ${seq} 条恢复事件，等待后续事件继续。`;
      return next;
    }
    return next;
  }
  function repairIdempotency(state) {
    const next = clone(state);
    const seen = new Map();
    for (const item of next.events) {
      if (!item.idempotency_key) continue;
      const prior = seen.get(item.idempotency_key);
      if (prior && stable(prior.data) !== stable(item.data)) {
        item.idempotency_key = `${item.idempotency_key}:retry`;
        next.repaired = true;
        next.notice = `已为第 ${item.seq} 条生成新的幂等键，避免重复结算。`;
        return next;
      }
      seen.set(item.idempotency_key, item);
    }
    return next;
  }
  function sanitizeVisibility(state) {
    const next = clone(state);
    let removed = [];
    function clean(node) {
      if (!node || typeof node !== 'object') return;
      Object.keys(node).forEach(key => {
        if (FORBIDDEN_PUBLIC_KEYS.has(key)) {
          removed.push(key);
          delete node[key];
        } else clean(node[key]);
      });
    }
    next.events.forEach(item => { if (item.visibility === 'public-ui') clean(item.data); });
    if (removed.length) {
      next.repaired = true;
      next.notice = `已清洗公开投影，移除 ${[...new Set(removed)].join('、')}。`;
    }
    return next;
  }
  function reduce(state, action) {
    const current = state || createState();
    if (!action?.type) return current;
    if (action.type === 'scenario') return selectScenario(current, action.id);
    if (action.type === 'event') return selectEvent(current, action.index);
    if (action.type === 'repair-gap') return repairGap(current);
    if (action.type === 'repair-idempotency') return repairIdempotency(current);
    if (action.type === 'sanitize-visibility') return sanitizeVisibility(current);
    if (action.type === 'reset') return createState(current.scenarioId);
    if (action.type === 'validate') return { ...clone(current), notice: validate(current.events).ok ? '校验通过，事件可以交给消费者。' : '发现需要处理的契约问题。' };
    return current;
  }

  return Object.freeze({ CONTRACT, SOURCES, VISIBILITIES, FORBIDDEN_PUBLIC_KEYS: [...FORBIDDEN_PUBLIC_KEYS], scenarios: SCENARIOS.map(item => ({ id: item.id, label: item.label, description: item.description })), labels, createState, scenario, selectedEvent, validate, reduce, repairGap, repairIdempotency, sanitizeVisibility });
}));
