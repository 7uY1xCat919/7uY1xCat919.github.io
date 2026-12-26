(function (root) {
  'use strict';

  // V0.42 的六个候选作品共享一份最小工作流清单。这里是离线演示数据，
  // 不连接游戏页面，也不假定未来事件总线已经存在。
  const works = Object.freeze([
    Object.freeze({
      id: 'circuit', title: '熔断值班台', lane: 'server', zone: '入口与调度区',
      status: '候选原型', goal: '在请求潮里保护关键路径',
      output: 'admission.guard', dependsOn: Object.freeze([]),
      firstStep: '先校验轮次清单，再放行探针', recovery: '回到最近的健康检查点'
    }),
    Object.freeze({
      id: 'queue', title: '消息队列守夜', lane: 'server', zone: '入口与调度区',
      status: '候选原型', goal: '让入场、重试和死信有序流动',
      output: 'queue.admitted', dependsOn: Object.freeze(['circuit']),
      firstStep: '为同一命令复用幂等键', recovery: '保留票据，暂停后继续排队'
    }),
    Object.freeze({
      id: 'predict', title: '输入预测工坊', lane: 'client', zone: '对战同步区',
      status: '候选原型', goal: '让预演和权威状态可解释地对齐',
      output: 'client.predicted', dependsOn: Object.freeze(['queue']),
      firstStep: '发送操作并标记为预演', recovery: '丢弃未确认尾部，回到检查点'
    }),
    Object.freeze({
      id: 'stream', title: '场景流式加载站', lane: 'client', zone: '记录与恢复区',
      status: '候选原型', goal: '在事件缺口出现时保留连续体验',
      output: 'event.reconciled', dependsOn: Object.freeze(['predict']),
      firstStep: '按序缓存事件，记录最后确认序号', recovery: '先补缺口，失败时请求快照'
    }),
    Object.freeze({
      id: 'quest', title: '任务链编排局', lane: 'planner', zone: '委托与验收区',
      status: '候选原型', goal: '把前置、验收和奖励排成一条链',
      output: 'quest.accepted', dependsOn: Object.freeze(['stream']),
      firstStep: '检查依赖图，再开放第一步', recovery: '保留待验收步骤，延后领取'
    }),
    Object.freeze({
      id: 'pacing', title: '节奏预算工坊', lane: 'planner', zone: '入口与调度区',
      status: '候选原型', goal: '让服务端节拍和玩法窗口对齐',
      output: 'window.aligned', dependsOn: Object.freeze(['quest', 'stream']),
      firstStep: '校准服务端时钟，再开始本轮', recovery: '回到上次节拍，重新校时'
    })
  ]);

  const lanes = Object.freeze([
    Object.freeze({
      id: 'server', label: '服务端', eyebrow: '权威状态',
      description: '接收入场和命令，维护顺序、幂等与结算。',
      nodes: Object.freeze(['清单校验', '轮次快照', '命令账本', '事件广播', '结算回执'])
    }),
    Object.freeze({
      id: 'client', label: '客户端', eyebrow: '体验状态',
      description: '采集输入，展示预演，接收确认并保留检查点。',
      nodes: Object.freeze(['进入分区', '输入预演', '顺序对齐', '检查点', '可见摘要'])
    }),
    Object.freeze({
      id: 'planner', label: '策划', eyebrow: '规则状态',
      description: '维护目标、依赖、验收门槛和可回滚清单。',
      nodes: Object.freeze(['目标清单', '依赖图', '验收门槛', '回滚标记', '复盘摘要'])
    })
  ]);

  const events = Object.freeze([
    Object.freeze({
      id: 'round-created', seq: 1, type: 'round.created', title: '轮次清单已生成',
      source: 'planner', work: 'circuit', tone: 'good', time: '09:40:12',
      detail: '六作清单带着版本指纹进入校验。',
      impact: Object.freeze(['策划发布 V0.42 清单', '服务端生成轮次快照', '客户端等待入场确认']),
      recovery: '若清单字段缺失，停在校验门前并指出具体字段。'
    }),
    Object.freeze({
      id: 'queue-admitted', seq: 2, type: 'queue.admitted', title: '入场队列已放行',
      source: 'server', work: 'queue', tone: 'info', time: '09:40:18',
      detail: '同一轮次拿到入场票据，重试沿用命令键。',
      impact: Object.freeze(['队列记录票据', '客户端打开分区入口', '任务链获得开始条件']),
      recovery: '队列暂停时保留票据，恢复后从原位置继续。'
    }),
    Object.freeze({
      id: 'prediction-sent', seq: 3, type: 'client.predicted', title: '预演操作已送出',
      source: 'client', work: 'predict', tone: 'info', time: '09:40:26',
      detail: '本地先绘制一步，等待服务端给出权威事件。',
      impact: Object.freeze(['客户端显示预演标记', '服务端按序接收命令', '策划复盘可看到输入窗口']),
      recovery: '权威事件拒绝预演时，丢弃未确认尾部并回到检查点。'
    }),
    Object.freeze({
      id: 'stream-gap', seq: 4, type: 'stream.gap', title: '事件流出现缺口',
      source: 'client', work: 'stream', tone: 'warn', time: '09:40:31',
      detail: '收到第 05 条，仍在等待第 04 条补发。',
      impact: Object.freeze(['客户端暂存后续事件', '服务端准备缺口补发', '策划保持本轮规则冻结']),
      recovery: '先按最后确认序号补发。补发失败才请求快照。'
    }),
    Object.freeze({
      id: 'quest-opened', seq: 5, type: 'quest.accepted', title: '委托前置已满足',
      source: 'planner', work: 'quest', tone: 'good', time: '09:40:42',
      detail: '事件链恢复连续后，第一项任务开放验收。',
      impact: Object.freeze(['策划开放下一步', '客户端显示可接取', '服务端记录完成依据']),
      recovery: '奖励未结算时保留待验收状态，不重复发放。'
    }),
    Object.freeze({
      id: 'window-aligned', seq: 6, type: 'window.aligned', title: '节拍窗口已对齐',
      source: 'planner', work: 'pacing', tone: 'good', time: '09:40:51',
      detail: '服务端时钟校正完成，当前窗口允许继续推进。',
      impact: Object.freeze(['服务端确认截止窗口', '客户端恢复输入', '策划获得一条可复盘记录']),
      recovery: '掉线期间不擅自延长窗口，重新校时后再决定是否补办。'
    })
  ]);

  const laneById = id => lanes.find(item => item.id === id) || lanes[0];
  const workById = id => works.find(item => item.id === id) || works[0];
  const eventById = id => events.find(item => item.id === id) || events[0];

  function createState() {
    return {
      selectedWork: works[0].id,
      selectedEvent: events[0].id,
      filter: 'all',
      phase: 'observing',
      recovered: false,
      notice: '先选一项作品，或从事件卡开始观察影响链。'
    };
  }

  function visibleEvents(state) {
    if (!state || state.filter === 'all') return events.slice();
    if (state.filter === 'attention') return events.filter(event => event.tone === 'warn');
    if (state.filter === 'confirmed') return events.filter(event => event.tone === 'good');
    return events.filter(event => event.source === state.filter);
  }

  function nextEventId(state) {
    const list = visibleEvents(state);
    const index = Math.max(0, list.findIndex(event => event.id === state.selectedEvent));
    return list[(index + 1) % list.length]?.id || events[0].id;
  }

  function reduce(state, action) {
    const current = state || createState();
    if (!action || !action.type) return current;
    if (action.type === 'select-work' && works.some(item => item.id === action.id)) {
      const item = workById(action.id);
      return { ...current, selectedWork: item.id, notice: `已聚焦「${item.title}」：${item.goal}。` };
    }
    if (action.type === 'select-event' && events.some(item => item.id === action.id)) {
      const event = eventById(action.id);
      return { ...current, selectedEvent: event.id, selectedWork: event.work, notice: `正在查看第 ${event.seq} 条事件的影响链。` };
    }
    if (action.type === 'filter') {
      const valid = ['all', 'attention', 'confirmed', 'server', 'client', 'planner'];
      if (valid.includes(action.value)) return { ...current, filter: action.value };
    }
    if (action.type === 'advance') {
      const id = nextEventId(current);
      const event = eventById(id);
      return { ...current, selectedEvent: id, selectedWork: event.work, notice: `事件游标前进到 ${event.type}。` };
    }
    if (action.type === 'recover') {
      const event = eventById(current.selectedEvent);
      return {
        ...current,
        recovered: true,
        phase: 'recovered',
        notice: `已从第 ${Math.max(1, event.seq - 1)} 条确认点恢复，等待后续事件补齐。`
      };
    }
    if (action.type === 'reset') return createState();
    return current;
  }

  function recoverySummary(state) {
    const event = eventById(state?.selectedEvent);
    if (state?.recovered) {
      return {
        label: '已恢复到检查点',
        checkpoint: `event_seq ${Math.max(1, event.seq - 1).toString().padStart(2, '0')}`,
        detail: '客户端保留已确认状态，后续事件等待补发。',
        next: '先补缺口，再继续输入。',
        tone: 'good'
      };
    }
    return {
      label: '等待一次恢复演练',
      checkpoint: `event_seq ${Math.max(1, event.seq - 1).toString().padStart(2, '0')}`,
      detail: '触发演练后，会回到最近确认序号并保留影响链。',
      next: '可先选「事件流出现缺口」查看恢复理由。',
      tone: 'warn'
    };
  }

  const api = Object.freeze({ works, lanes, events, laneById, workById, eventById, createState, visibleEvents, reduce, recoverySummary });
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.DispatchEngine = api;
})(globalThis);
