(() => {
  'use strict';
  const samples = [
    {id:'shard',name:'分片隔离',copy:'一片战斗分片出现超时，影响开始向大厅和匹配服务扩散。',owner:'阿灰',target:'保住 80% 玩家会话',base:3,latency:12,phases:['告警采样','定位分片','隔离流量','恢复检查点','验证放流']},
    {id:'queue',name:'队列污染',copy:'重复回执混入消息队列，消费者落后，重试正在放大积压。',owner:'阿灰',target:'清空 4 个死信桶',base:4,latency:18,phases:['发现重复','冻结消费者','排空积压','恢复检查点','验证幂等']},
    {id:'save',name:'存档校验',copy:'一次版本升级留下损坏字段，读档服务需要在公开边界内完成回滚。',owner:'阿铃',target:'恢复 3 个安全快照',base:2,latency:9,phases:['校验字段','隔离坏档','选择快照','恢复检查点','验证公开']}
  ];
  const strategies = [
    {id:'isolate',name:'先隔离',copy:'切断影响面，保留健康分片继续服务。',score:3},
    {id:'drain',name:'稳态排空',copy:'冻结新请求，按优先级清空积压。',score:2},
    {id:'rollback',name:'回滚快照',copy:'退回最近安全点，再逐步放流。',score:1}
  ];
  const injections = ['超时峰值','重复回执','字段缺口'];
  const phases = ['选择样本','注入故障','执行策略','恢复检查点','生成证明'];
  const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
  const sample=id=>samples.find(s=>s.id===id)||samples[0];
  const strategy=id=>strategies.find(s=>s.id===id)||strategies[0];
  function createState(){return {sampleId:'shard',strategy:'isolate',blast:3,latency:12,budget:2,cursor:0,injected:false,restored:false,ran:false,proof:false,injection:'超时峰值',notice:'选择故障样本与策略，开始演练。',log:[]};}
  function metrics(state){const s=sample(state.sampleId),st=strategy(state.strategy);const pressure=state.injected?s.base+state.blast+2:s.base+state.blast;const safe=state.ran?clamp(100-pressure*4+st.score*8+(state.restored?16:0)+(state.proof?8:0),18,100):null;return {s,st,pressure,safe,latency:state.latency+pressure,blast:state.blast+s.base};}
  function reduce(state,action){const n={...state,log:[...state.log]};switch(action.type){case'sample':n.sampleId=action.id;n.cursor=0;n.injected=false;n.restored=false;n.ran=false;n.proof=false;n.log.unshift('切换样本 · '+sample(n.sampleId).name);n.notice='样本已载入，先选择处理策略。';break;case'strategy':n.strategy=action.id;n.log.unshift('选择策略 · '+strategy(n.strategy).name);n.notice='策略已选择，可以注入故障。';break;case'set':n[action.key]=clamp(Number(action.value),action.key==='blast'?1:action.key==='latency'?6:0,action.key==='blast'?6:action.key==='latency'?30:5);break;case'inject':n.injected=true;n.cursor=Math.max(n.cursor,1);n.injection=injections[(sample(n.sampleId).base+n.blast)%injections.length];n.log.unshift('注入故障 · '+n.injection+' · 影响 '+n.blast+' 个站点');n.notice='故障已进入演练，可以推进阶段或改变策略。';break;case'step':n.cursor=clamp(n.cursor+1,0,4);n.log.unshift('推进阶段 · '+phases[n.cursor]);n.notice=n.cursor>=4?'处理链已走完，可以生成证明。':'阶段 '+(n.cursor+1)+' / 5 已完成。';break;case'restore':n.restored=true;n.cursor=Math.max(n.cursor,3);n.log.unshift('恢复检查点 · '+sample(n.sampleId).target);n.notice='检查点已恢复，继续完成最后验证。';break;case'run':n.ran=true;n.cursor=Math.max(n.cursor,2);n.log.unshift('执行演练 · '+strategy(n.strategy).name);n.notice='演练完成，查看影响余量并生成证明。';break;case'prove':n.proof=Boolean(n.ran&&n.injected&&n.restored&&n.cursor>=3);n.cursor=n.proof?4:n.cursor;n.log.unshift(n.proof?'生成安全证明 · 影响已收敛':'证明失败 · 仍需注入、运行和恢复检查点');n.notice=n.proof?'安全证明已生成，可以把结果交给下一班。':'先完成故障注入、策略执行和检查点恢复。';break;case'reset':return createState();}return n;}
  function validate(){if(samples.length!==3||strategies.length!==3||phases.length!==5)throw Error('故障演练样本不完整');return true;}
  window.FaultInjectionEngine={samples,strategies,phases,createState,reduce,metrics,validate};
})();

