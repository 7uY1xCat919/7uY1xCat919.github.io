// Cross-system event bus model. Pure state transitions keep the console
// deterministic and make the offline page easy to exercise without a server.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.BusEngine = factory();
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  var SOURCE_LABELS = { server: '服务端', client: '客户端', design: '策划' };
  var STATE_LABELS = {
    delivered: '已送达',
    queued: '待处理',
    retrying: '重试中',
    recovered: '已恢复',
    failed: '失败'
  };
  var EVENTS = [
    {
      id: 'evt-1042', seq: 1042, time: '09:14:06', source: 'design', type: 'festival.rule.updated',
      title: '灯会奖励规则已发布', targets: ['world-config', 'reward-table'], state: 'delivered',
      attempts: 1, maxAttempts: 3, latency: 42, summary: '策划调整灯会奖励倍率，等待服务端和客户端消费。',
      payload: { festival: 'lantern-night', multiplier: 1.25, effectiveAt: 'spring-12 18:00' }
    },
    {
      id: 'evt-1043', seq: 1043, time: '09:14:12', source: 'server', type: 'world.snapshot.created',
      title: '世界快照生成', targets: ['save-slot-03', 'client-cache'], state: 'delivered',
      attempts: 1, maxAttempts: 3, latency: 86, summary: '服务端把规则版本写入存档并广播给在线客户端。',
      payload: { snapshot: 'world-spring-12-r18', ruleVersion: 18, checksum: '7F2A-19C4' }
    },
    {
      id: 'evt-1044', seq: 1044, time: '09:14:15', source: 'client', type: 'ui.rules.received',
      title: '客户端收到新规则', targets: ['festival-panel'], state: 'delivered',
      attempts: 1, maxAttempts: 3, latency: 118, summary: '客户端完成规则校验，准备刷新灯会面板。',
      payload: { client: 'web-41', schema: 'rules.v3', uiVersion: '1.8.2' }
    },
    {
      id: 'evt-1045', seq: 1045, time: '09:14:19', source: 'client', type: 'ui.panel.refresh',
      title: '灯会面板刷新', targets: ['festival-panel', 'player-hud'], state: 'retrying',
      attempts: 2, maxAttempts: 3, latency: 904, summary: '面板刷新遇到旧缓存，已进入第 2 次尝试。',
      payload: { reason: 'stale-cache', cacheVersion: 17, expectedVersion: 18 }
    },
    {
      id: 'evt-1046', seq: 1046, time: '09:14:23', source: 'server', type: 'reward.preview.requested',
      title: '奖励预览请求', targets: ['reward-service', 'client-cache'], state: 'queued',
      attempts: 0, maxAttempts: 3, latency: 0, summary: '服务端等待奖励服务确认新的倍率和库存。',
      payload: { playerId: 'demo-player', rewardId: 'lantern-token', quantity: 8 }
    },
    {
      id: 'evt-1047', seq: 1047, time: '09:14:31', source: 'server', type: 'reward.preview.failed',
      title: '奖励预览失败', targets: ['reward-service'], state: 'failed',
      attempts: 3, maxAttempts: 3, latency: 2310, summary: '奖励服务连续超时，事件需要人工恢复或回放。',
      payload: { code: 'UPSTREAM_TIMEOUT', retryAfterMs: 1200, trace: 'trace-6a1f' }
    },
    {
      id: 'evt-1048', seq: 1048, time: '09:14:42', source: 'design', type: 'balance.note.added',
      title: '策划补充平衡备注', targets: ['reward-table', 'review-log'], state: 'delivered',
      attempts: 1, maxAttempts: 3, latency: 27, summary: '策划留下可追溯备注，提醒回放时保留旧倍率。',
      payload: { note: '回放只修复链路，不改写原始倍率', author: 'design-team' }
    },
    {
      id: 'evt-1049', seq: 1049, time: '09:14:51', source: 'client', type: 'session.reconnected',
      title: '客户端会话恢复', targets: ['web-41', 'event-cursor'], state: 'recovered',
      attempts: 1, maxAttempts: 3, latency: 640, summary: '客户端断线后从游标 1045 继续消费，未丢失事件。',
      payload: { cursorFrom: 1045, cursorTo: 1049, missed: 0 }
    },
    {
      id: 'evt-1050', seq: 1050, time: '09:15:04', source: 'server', type: 'bus.health.sampled',
      title: '总线健康采样', targets: ['ops-dashboard', 'audit-log'], state: 'delivered',
      attempts: 1, maxAttempts: 3, latency: 39, summary: '端到端延迟回到目标线内，保留失败事件供复盘。',
      payload: { p95: 228, consumerLag: 0, openIncidents: 1 }
    }
  ];

  function clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  function validateEvents(events) {
    if (!Array.isArray(events) || !events.length) throw new Error('事件流不能为空');
    var ids = new Set();
    for (var i = 0; i < events.length; i += 1) {
      var event = events[i];
      if (!event || !Number.isSafeInteger(event.seq)) throw new Error('事件序号无效');
      if (ids.has(event.id)) throw new Error('事件 id 重复');
      ids.add(event.id);
      if (i && event.seq <= events[i - 1].seq) throw new Error('事件序号乱序');
      if (i && event.seq !== events[i - 1].seq + 1) throw new Error('事件序号不连续');
      if (!Array.isArray(event.targets) || !event.targets.length) throw new Error('事件影响目标缺失');
      if (!SOURCE_LABELS[event.source] || !STATE_LABELS[event.state]) throw new Error('事件来源或状态无效');
    }
    return true;
  }

  function create(seed) {
    var source = Array.isArray(seed) && seed.length ? seed : EVENTS;
    validateEvents(source);
    return { cursor: source[source.length - 1].seq, selected: source[0].id, events: clone(source), replayedAt: null };
  }

  function append(state, event) {
    var next = clone(state);
    if (next.events.some(function (item) { return item.id === event.id; })) throw new Error('事件 id 重复');
    if (!Number.isSafeInteger(event.seq) || event.seq <= next.cursor) throw new Error('事件序号已过期');
    if (event.seq !== next.cursor + 1) throw new Error('事件序号乱序');
    validateEvents([event]);
    next.events.push(clone(event));
    next.cursor = event.seq;
    return next;
  }

  function indexOf(state, id) {
    return state.events.findIndex(function (event) { return event.id === id; });
  }

  function update(state, id, mutate) {
    var next = clone(state);
    var index = indexOf(next, id);
    if (index < 0) return next;
    mutate(next.events[index]);
    return next;
  }

  function retry(state, id) {
    return update(state, id, function (event) {
      if (event.state === 'delivered' || event.state === 'recovered' || event.attempts >= event.maxAttempts) return;
      event.attempts = Math.min(event.maxAttempts, event.attempts + 1);
      event.state = event.attempts >= event.maxAttempts ? 'failed' : 'retrying';
      event.lastAction = 'retry';
      event.summary = event.state === 'failed' ? '重试次数已达上限，等待回放或恢复。' : '已重新投递，等待下游回执。';
    });
  }

  function replay(state, id) {
    return update(state, id, function (event) {
      if (event.state === 'delivered' && event.lastAction === 'replay') return;
      event.replays = (event.replays || 0) + 1;
      event.attempts = Math.max(1, event.attempts);
      event.state = 'delivered';
      event.lastAction = 'replay';
      event.summary = '已从原始序号回放，新的消费结果已送达。';
    });
  }

  function recover(state, id) {
    return update(state, id, function (event) {
      if (event.state === 'recovered') return;
      event.state = 'recovered';
      event.lastAction = 'recover';
      event.recoveredAt = 'now';
      event.summary = '已标记恢复，后续消费者可从该序号继续。';
    });
  }

  function replayAll(state) {
    var next = clone(state);
    next.events = next.events.map(function (event) {
      if (event.state === 'failed' || event.state === 'retrying' || event.state === 'queued') {
        event.state = 'delivered';
        event.attempts = Math.max(1, event.attempts);
        event.replays = (event.replays || 0) + 1;
        event.lastAction = 'replay-all';
        event.summary = '批量回放完成，事件已重新进入已送达链路。';
      }
      return event;
    });
    next.replayedAt = 'now';
    return next;
  }

  function summarize(state) {
    var counts = { total: state.events.length, delivered: 0, queued: 0, retrying: 0, recovered: 0, failed: 0 };
    state.events.forEach(function (event) { counts[event.state] = (counts[event.state] || 0) + 1; });
    var attempts = state.events.reduce(function (sum, event) { return sum + event.attempts; }, 0);
    var latency = state.events.filter(function (event) { return event.latency > 0; }).map(function (event) { return event.latency; });
    var avgLatency = latency.length ? Math.round(latency.reduce(function (a, b) { return a + b; }, 0) / latency.length) : 0;
    return Object.assign(counts, { cursor: state.cursor, attempts: attempts, avgLatency: avgLatency, open: counts.failed + counts.retrying + counts.queued });
  }

  function filter(state, query) {
    query = query || {};
    var text = String(query.text || '').trim().toLowerCase();
    return state.events.filter(function (event) {
      if (query.source && query.source !== 'all' && event.source !== query.source) return false;
      if (query.status && query.status !== 'all' && event.state !== query.status) return false;
      if (!text) return true;
      return [event.id, event.type, event.title, event.summary].concat(event.targets).join(' ').toLowerCase().includes(text);
    });
  }

  function eventById(state, id) { return state.events.find(function (event) { return event.id === id; }) || null; }

  return {
    events: clone(EVENTS),
    sourceLabels: SOURCE_LABELS,
    stateLabels: STATE_LABELS,
    create: create,
    retry: retry,
    replay: replay,
    recover: recover,
    replayAll: replayAll,
    summarize: summarize,
    filter: filter,
    eventById: eventById,
    append: append,
    validateEvents: validateEvents
  };
}));
