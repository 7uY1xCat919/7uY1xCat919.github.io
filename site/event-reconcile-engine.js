(() => {
  'use strict';
  const samples = [
    {
      id: 'duplicate', label: '重复事件', tag: 'IDEMPOTENCY', summary: '同一条奖励事件抵达两次，先判断幂等键再决定是否保留。',
      revision: 12, cursor: 48, checkpoint: 'CP-12-48', events: 48,
      conflict: {kind: '重复', detail: 'reward.claim / idem-7F2A 在游标 48 重复抵达', left: '已发放 1 条鱼', right: '再次发放 1 条鱼'},
      fields: [['sessionId','DEMO-0728'],['route','星灯码头'],['reward','fish × 1'],['privateField','<已隐藏>']]
    },
    {
      id: 'drift', label: '版本漂移', tag: 'SCHEMA DRIFT', summary: '旧版客户端带来过时字段，服务端需要把可公开状态迁到新契约。',
      revision: 19, cursor: 73, checkpoint: 'CP-19-73', events: 73,
      conflict: {kind: '漂移', detail: 'payload.v2 缺少 checkpoint，payload.v3 新增公开 route', left: '旧契约 v2', right: '当前契约 v3'},
      fields: [['sessionId','DEMO-0814'],['route','雾灯坡'],['contract','v3'],['privateField','<已隐藏>']]
    },
    {
      id: 'parallel', label: '跨服并发', tag: 'CROSS-SHARD', summary: '两个分片同时写入同一检查点，仲裁顺序决定下一次恢复从哪里开始。',
      revision: 27, cursor: 106, checkpoint: 'CP-27-106', events: 106,
      conflict: {kind: '并发', detail: 'shard-a 与 shard-b 同时提交 checkpoint CP-27-106', left: '分片 A · +2 事件', right: '分片 B · +3 事件'},
      fields: [['sessionId','DEMO-0902'],['route','月影塔'],['checkpoint','CP-27-106'],['privateField','<已隐藏>']]
    }
  ];
  const strategies = [
    {id:'authority', label:'保留权威', note:'以服务端 revision 为准，隔离冲突输入。'},
    {id:'merge', label:'合并字段', note:'只合并白名单字段，再生成新的检查点。'},
    {id:'rollback', label:'回退检查点', note:'放弃未确认变更，回到上一份可验证快照。'}
  ];
  const getSample = id => samples.find(x => x.id === id) || samples[0];
  function createState(sampleId='duplicate') {
    return {sampleId, strategy:'authority', phase:'待命', step:0, resolved:false, log:[], result:null};
  }
  function select(state, sampleId) { return {...createState(sampleId), strategy:state.strategy}; }
  function chooseStrategy(state, strategy) { return {...state, strategy, phase:'已选仲裁策略', step:0, resolved:false, result:null, log:[]}; }
  function advance(state) {
    if (state.resolved) return state;
    const next = {...state, step: Math.min(3, state.step + 1)};
    const phases = ['待命','已选仲裁策略','校验冲突字段','写入仲裁结果'];
    next.phase = phases[next.step] || phases[3];
    next.log = [...state.log, [`${String(next.step).padStart(2,'0')}:00`, next.step === 1 ? '锁定合成样本与公开字段白名单' : next.step === 2 ? '校验 revision、游标、幂等键和检查点' : '等待最终策略执行']];
    return next;
  }
  function resolve(state) {
    const sample = getSample(state.sampleId);
    const labels = {authority:'权威快照保留，冲突输入已隔离', merge:'白名单字段合并完成，新检查点已生成', rollback:'未确认变更已丢弃，已回退到原检查点'};
    const after = state.strategy === 'merge' ? {revision:sample.revision+1,cursor:sample.cursor+2,checkpoint:`${sample.checkpoint}-M`} : state.strategy === 'rollback' ? {revision:sample.revision,cursor:sample.cursor,checkpoint:sample.checkpoint} : {revision:sample.revision+1,cursor:sample.cursor+1,checkpoint:`${sample.checkpoint}-A`};
    return {...state, step:3, phase:'已完成仲裁', resolved:true, result:{message:labels[state.strategy], after, publicAudit: sample.fields.map(([key,value])=>({key,value,ok: key !== 'privateField'}))}, log:[...state.log,['03:00',labels[state.strategy]],['04:00','公开字段审计通过，恢复证明已生成']]};
  }
  function reset(state) { return createState(state.sampleId); }
  function validate() {
    if (new Set(samples.map(x=>x.id)).size !== samples.length) throw Error('sample id duplicate');
    if (new Set(strategies.map(x=>x.id)).size !== strategies.length) throw Error('strategy id duplicate');
    samples.forEach(x => { if (!x.fields.some(([k]) => k === 'privateField')) throw Error('private audit missing'); });
    return true;
  }
  window.EventReconcileEngine = {samples, strategies, getSample, createState, select, chooseStrategy, advance, resolve, reset, validate};
})();
