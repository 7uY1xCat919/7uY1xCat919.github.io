(() => {
  'use strict';

  const tasks = [
    { id: 'camp', title: '搭起营火', short: '营火', role: '全队', days: 1, deps: [], text: '先把队伍和物资集中起来。' },
    { id: 'scout', title: '侦察断桥', short: '侦察', role: '斥候', days: 2, deps: ['camp'], text: '确认河谷里最安全的渡口。' },
    { id: 'herbs', title: '采集药草', short: '药草', role: '采集', days: 2, deps: ['camp'], text: '为长途护送准备恢复药剂。' },
    { id: 'bridge', title: '修复木桥', short: '木桥', role: '工匠', days: 2, deps: ['scout'], text: '侦察完成后才能选择木料落点。' },
    { id: 'potion', title: '熬制药剂', short: '药剂', role: '炼金', days: 1, deps: ['herbs'], text: '药草到齐才不会白等火候。' },
    { id: 'escort', title: '护送补给', short: '护送', role: '护卫', days: 2, deps: ['bridge', 'potion'], text: '桥和药剂都准备好才能出发。' },
    { id: 'gate', title: '击破守门者', short: '守门', role: '全队', days: 1, deps: ['escort'], text: '把补给送到门口，再集中火力。' },
    { id: 'tower', title: '点亮古塔', short: '古塔', role: '法师', days: 1, deps: ['gate'], text: '古塔亮起，远征队才算按时抵达。' }
  ];
  const byId = new Map(tasks.map(task => [task.id, task]));
  const laneNames = { main: '主线', side: '支线' };
  const initial = { main: ['camp', 'scout', 'bridge', 'gate', 'tower'], side: ['herbs', 'potion', 'escort'] };
  const deadline = 10;

  function copyPlan(plan) {
    return { main: [...(plan?.main || [])], side: [...(plan?.side || [])] };
  }

  function allIds(plan) {
    return [...plan.main, ...plan.side];
  }

  function isComplete(plan) {
    const ids = allIds(plan);
    return ids.length === tasks.length && new Set(ids).size === tasks.length && tasks.every(task => ids.includes(task.id));
  }

  function laneOf(plan, id) {
    if (plan.main.includes(id)) return 'main';
    if (plan.side.includes(id)) return 'side';
    return null;
  }

  function move(plan, id, lane, index = plan[lane].length) {
    const next = copyPlan(plan);
    for (const name of Object.keys(laneNames)) {
      const at = next[name].indexOf(id);
      if (at >= 0) next[name].splice(at, 1);
    }
    const target = next[lane] || next.main;
    target.splice(Math.max(0, Math.min(index, target.length)), 0, id);
    return next;
  }

  function reorder(plan, lane, index, delta) {
    const next = copyPlan(plan);
    const list = next[lane];
    const target = index + delta;
    if (!list || index < 0 || target < 0 || target >= list.length) return next;
    [list[index], list[target]] = [list[target], list[index]];
    return next;
  }

  function remove(plan, id) {
    const next = copyPlan(plan);
    for (const lane of Object.keys(laneNames)) {
      const at = next[lane].indexOf(id);
      if (at >= 0) next[lane].splice(at, 1);
    }
    return next;
  }

  function graph(plan) {
    const edges = new Map(tasks.map(task => [task.id, []]));
    const indegree = new Map(tasks.map(task => [task.id, 0]));
    const addEdge = (from, to, kind) => {
      if (!edges.has(from) || !edges.has(to)) return;
      edges.get(from).push({ to, kind });
      indegree.set(to, indegree.get(to) + 1);
    };
    for (const task of tasks) for (const dep of task.deps) addEdge(dep, task.id, 'dependency');
    for (const lane of Object.keys(laneNames)) {
      const list = plan[lane] || [];
      for (let i = 1; i < list.length; i++) addEdge(list[i - 1], list[i], 'lane');
    }
    return { edges, indegree };
  }

  function describeEdge(from, to, kind) {
    const source = byId.get(from)?.title || from;
    const target = byId.get(to)?.title || to;
    return kind === 'lane'
      ? `${target} 排在 ${source} 后面，会继续等待这条车道。`
      : `${target} 依赖 ${source}，必须等它完成。`;
  }

  function validate(plan) {
    const normalized = copyPlan(plan);
    const diagnostics = [];
    if (!isComplete(normalized)) {
      const ids = allIds(normalized);
      const missing = tasks.filter(task => !ids.includes(task.id)).map(task => task.title);
      const duplicate = ids.filter((id, i) => ids.indexOf(id) !== i).map(id => byId.get(id)?.title || id);
      if (missing.length) diagnostics.push({ tone: 'bad', title: '还有任务未排入车道', detail: `请安置 ${missing.join('、')}。` });
      if (duplicate.length) diagnostics.push({ tone: 'bad', title: '同一任务被安排了两次', detail: `${[...new Set(duplicate)].join('、')} 只能出现一次。` });
      return result(normalized, diagnostics, null, [], false);
    }

    const { edges, indegree } = graph(normalized);
    const queue = tasks.filter(task => indegree.get(task.id) === 0).map(task => task.id);
    const order = [];
    while (queue.length) {
      const id = queue.shift();
      order.push(id);
      for (const edge of edges.get(id)) {
        indegree.set(edge.to, indegree.get(edge.to) - 1);
        if (indegree.get(edge.to) === 0) queue.push(edge.to);
      }
    }
    if (order.length !== tasks.length) {
      const stuck = tasks.filter(task => !order.includes(task.id));
      for (const task of stuck) {
        const dep = task.deps.find(id => stuck.some(other => other.id === id));
        const lane = laneOf(normalized, task.id);
        const prior = normalized[lane].slice(0, normalized[lane].indexOf(task.id)).find(id => stuck.some(other => other.id === id));
        if (dep) diagnostics.push({ tone: 'bad', title: `${task.title} 的依赖冲突`, detail: describeEdge(dep, task.id, 'dependency') });
        else if (prior) diagnostics.push({ tone: 'bad', title: `${task.title} 被车道顺序卡住`, detail: describeEdge(prior, task.id, 'lane') });
      }
      if (!diagnostics.length) diagnostics.push({ tone: 'bad', title: '任务链形成循环', detail: '把其中一个节点移到另一条车道，或调整车道内顺序。' });
      return result(normalized, diagnostics, null, [], false);
    }

    const finish = new Map();
    const laneFinish = { main: 0, side: 0 };
    const timeline = [];
    for (const id of order) {
      const task = byId.get(id);
      const lane = laneOf(normalized, id);
      const depsFinish = task.deps.reduce((max, dep) => Math.max(max, finish.get(dep) || 0), 0);
      const start = Math.max(laneFinish[lane], depsFinish);
      const end = start + task.days;
      laneFinish[lane] = end;
      finish.set(id, end);
      timeline.push({ id, lane, start, end, task });
    }
    const total = Math.max(...timeline.map(item => item.end));
    const idle = timeline.reduce((sum, item) => sum + Math.max(0, item.start - (item.lane === 'main' ? 0 : 0)), 0);
    if (total > deadline) diagnostics.push({ tone: 'bad', title: `超过远征期限 ${total - deadline} 天`, detail: `最晚在第 ${deadline} 天点亮古塔，目前预计第 ${total} 天。压缩等待或改排支线。` });
    else diagnostics.push({ tone: 'good', title: `节奏可行 · 第 ${total} 天完成`, detail: total <= 8 ? '两条车道衔接紧凑，队伍还有余裕。' : '按时抵达，仍有少量等待，可以继续优化。' });
    return result(normalized, diagnostics, total, timeline, total <= deadline);
  }

  function result(plan, diagnostics, total, timeline, success) {
    return { plan: copyPlan(plan), diagnostics, total, timeline, success, deadline, tasks };
  }

  function hint(plan) {
    const report = validate(plan);
    if (report.success) return '这套排法已经能按时完成。试着把药草支线提到前面，比较并行节奏。';
    const first = report.diagnostics.find(item => item.tone === 'bad');
    if (first?.title.includes('未排')) return '先把任务池里的节点放进主线或支线，再运行。';
    if (first?.title.includes('冲突') || first?.title.includes('卡住') || first?.title.includes('循环')) return '先处理红色诊断指向的那条边，把前置任务移到更早的位置。';
    return '让药草和侦察分到两条车道，它们都只依赖营火，可以并行。';
  }

  const api = { tasks, byId, laneNames, initial, deadline, copyPlan, move, remove, reorder, laneOf, validate, hint };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else globalThis.QuestEngine = api;
})();
