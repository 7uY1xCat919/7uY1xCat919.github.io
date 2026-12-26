(() => {
  'use strict';
  const DEFAULT_EVENTS = Object.freeze([
    {seq: 201, source: 'server', target: 'client', type: 'snapshot.issued', label: '服务端发布第 18 版快照', revision: 18},
    {seq: 202, source: 'client', target: 'server', type: 'input.confirmed', label: '客户端确认本地输入', revision: 18},
    {seq: 204, source: 'design', target: 'town', type: 'ruleset.visible', label: '策划把规则集推到小镇公告板', revision: 19},
    {seq: 205, source: 'town', target: 'all', type: 'round.paused', label: '小镇广播暂停并等待补发', revision: 19}
  ]);
  const clone = value => JSON.parse(JSON.stringify(value));
  const domains = ['server', 'client', 'design', 'town'];
  const labels = {server: '服务端', client: '客户端', design: '策划', town: '小镇'};
  function gaps(events) {
    if (!events.length) return [];
    const set = new Set(events.map(event => event.seq));
    const missing = [];
    for (let seq = Math.min(...set); seq <= Math.max(...set); seq += 1) if (!set.has(seq)) missing.push(seq);
    return missing;
  }
  function createBridge(input = {}) {
    return {
      round: input.round || 'R045-D',
      events: clone(input.events || DEFAULT_EVENTS).sort((a, b) => a.seq - b.seq),
      checkpoint: input.checkpoint || 202,
      domains: clone(input.domains || {
        server: {revision: 18, checksum: 'srv-18', state: 'ready'},
        client: {revision: 18, checksum: 'cli-18', state: 'ready'},
        design: {revision: 19, checksum: 'des-19', state: 'waiting'},
        town: {revision: 18, checksum: 'town-18', state: 'waiting'}
      }),
      history: clone(input.history || []),
      recovered: Boolean(input.recovered)
    };
  }
  function summary(state) {
    const missing = gaps(state.events);
    const revisions = domains.map(key => state.domains[key].revision);
    const consistent = new Set(revisions).size === 1 && state.recovered;
    return {round: state.round, total: state.events.length, cursor: state.events.at(-1)?.seq || 0, missing, checkpoint: state.checkpoint, consistent, recovered: state.recovered, maxRevision: Math.max(...revisions)};
  }
  function fillGap(state) {
    const next = clone(state); const missing = gaps(next.events); if (!missing.length) return next;
    const seq = missing[0];
    next.events.push({seq, source: 'server', target: 'town', type: 'bridge.replayed', label: `桥接补发缺口 ${seq}`, revision: 19, recovered: true});
    next.events.sort((a, b) => a.seq - b.seq); next.history.push({kind: 'replay', seq, label: `补发序号 ${seq}`});
    return next;
  }
  function advance(state) {
    const next = clone(state); const cursor = summary(next).cursor;
    next.domains.client.revision = Math.max(next.domains.client.revision, 19);
    next.domains.town.revision = Math.max(next.domains.town.revision, 19);
    next.domains.client.state = 'synced'; next.domains.town.state = 'synced';
    next.history.push({kind: 'advance', seq: cursor, label: '四端收到最新桥接状态'}); return next;
  }
  function recover(state) {
    let next = clone(state); while (gaps(next.events).length) next = fillGap(next);
    next = advance(next); next.recovered = true; next.checkpoint = summary(next).cursor;
    domains.forEach(key => { next.domains[key].revision = 19; next.domains[key].checksum = `${key}-19`; next.domains[key].state = 'consistent'; });
    next.history.push({kind: 'recover', seq: next.checkpoint, label: '四端一致性恢复完成'}); return next;
  }
  function checkConsistency(state) {
    const values = domains.map(key => state.domains[key].revision);
    return {ok: new Set(values).size === 1 && state.recovered, revisions: Object.fromEntries(domains.map(key => [key, state.domains[key].revision]))};
  }
  function assertInvariants(state) {
    const seqs = state.events.map(event => event.seq); if (new Set(seqs).size !== seqs.length) throw new Error('桥接事件重复');
    if (seqs.some((seq, index) => index && seq <= seqs[index - 1])) throw new Error('桥接事件未按序');
    if (!domains.every(key => state.domains[key])) throw new Error('缺少状态域'); return true;
  }
  window.StateBridgeEngine = Object.freeze({DEFAULT_EVENTS, labels, domains, createBridge, gaps, summary, fillGap, advance, recover, checkConsistency, assertInvariants});
})();
