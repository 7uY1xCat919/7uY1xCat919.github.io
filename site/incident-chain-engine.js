(() => {
  'use strict';
  const samples = [
    {
      id:'single', label:'单点故障', tag:'SINGLE FAULT', summary:'一座值班节点先失去心跳，上游重试把一个故障放大成一条可追踪的事故链。',
      nodes:[
        {id:'s-root', parent:null, kind:'root', title:'心跳超时', detail:'值班节点在 12 秒窗口内没有提交健康信号。', revision:31, cursor:118, checkpoint:'CP-31-118', owner:'值班节点 A', status:'故障'},
        {id:'s-retry', parent:'s-root', kind:'child', title:'重试堆积', detail:'入口重试达到阈值，仍保留在公开事件流。', revision:31, cursor:121, checkpoint:'CP-31-118', owner:'入口网关', status:'放大'},
        {id:'s-recover', parent:'s-retry', kind:'child', title:'检查点恢复', detail:'回到最近一次可验证快照后，队列重新收敛。', revision:32, cursor:124, checkpoint:'CP-32-124', owner:'恢复作业', status:'恢复'}
      ]
    },
    {
      id:'cross', label:'跨服连锁', tag:'CROSS SHARD', summary:'一区迁移延迟触发二区补偿，两个分片的事件游标短暂错开。',
      nodes:[
        {id:'c-root', parent:null, kind:'root', title:'分片交接延迟', detail:'一区完成迁移，二区尚未确认交接回执。', revision:44, cursor:201, checkpoint:'CP-44-201', owner:'一区迁移台', status:'故障'},
        {id:'c-a', parent:'c-root', kind:'child', title:'二区补偿', detail:'二区依据旧游标写入补偿事件，形成第二条分支。', revision:44, cursor:204, checkpoint:'CP-44-201', owner:'二区补偿台', status:'分叉'},
        {id:'c-b', parent:'c-root', kind:'child', title:'跨服回执', detail:'交接回执晚到，携带新的公开检查点。', revision:45, cursor:205, checkpoint:'CP-45-205', owner:'跨服协调器', status:'晚到'},
        {id:'c-merge', parent:'c-a', kind:'child', title:'交接合并', detail:'合并白名单字段，隐藏未确认的私有附加信息。', revision:46, cursor:209, checkpoint:'CP-46-209', owner:'交接仲裁台', status:'收束'}
      ]
    },
    {
      id:'recur', label:'恢复后复发', tag:'RECURRING', summary:'首次恢复成功后，同一根因再次触发，要求把复发节点标到事故链上。',
      nodes:[
        {id:'r-root', parent:null, kind:'root', title:'缓存失效', detail:'缓存键在发布后过期，首个请求回源时间异常。', revision:58, cursor:302, checkpoint:'CP-58-302', owner:'缓存服务', status:'故障'},
        {id:'r-recover', parent:'r-root', kind:'child', title:'首次恢复', detail:'热备接管并清理积压，链路暂时恢复。', revision:59, cursor:308, checkpoint:'CP-59-308', owner:'热备池', status:'恢复'},
        {id:'r-repeat', parent:'r-recover', kind:'child', title:'同因复发', detail:'旧配置再次被放流，第二次告警指向相同根因。', revision:60, cursor:314, checkpoint:'CP-60-314', owner:'配置放流台', status:'复发'}
      ]
    }
  ];
  const strategies = [
    {id:'rollback', label:'回滚检查点', note:'回到最近一次可验证快照，隔离事故链后续节点。'},
    {id:'isolate', label:'隔离故障分支', note:'保留主链，冻结二次事故分支并继续观察。'},
    {id:'continue', label:'继续放流', note:'标记根因后继续推进，让恢复作业完成公开证明。'}
  ];
  const sampleById = id => samples.find(x=>x.id===id) || samples[0];
  const nodeById = (sample,id) => sample.nodes.find(x=>x.id===id) || sample.nodes[0];
  function createState(sampleId='single') { const sample=sampleById(sampleId); return {sampleId,nodeId:sample.nodes[0].id,strategy:'rollback',secondary:false,rootCause:false,phase:'待命',step:0,resolved:false,log:[],result:null}; }
  function selectSample(state,sampleId){ return createState(sampleId); }
  function selectNode(state,nodeId){ return {...state,nodeId,phase:'已选事故节点',step:0,resolved:false,result:null}; }
  function chooseStrategy(state,strategy){ return {...state,strategy,phase:'已选处理策略',step:0,resolved:false,result:null,log:[]}; }
  function injectSecondary(state){ return {...state,secondary:true,phase:'已注入二次事故',log:[...state.log,['02:10','二次事故节点加入事故链']]}; }
  function markRoot(state){ return {...state,rootCause:true,phase:'已标记根因',log:[...state.log,['02:20','当前节点标记为公开根因']]}; }
  function advance(state){ if(state.resolved)return state; const step=Math.min(3,state.step+1); const phases=['待命','锁定因果节点','校验上下游游标','等待策略执行']; const words=['','锁定事故样本、检查点和公开字段白名单','比较父节点与下游节点的 revision、cursor、owner','生成处理前后对照']; return {...state,step,phase:phases[step]||phases[3],log:[...state.log,[`0${step}:00`,words[step]||words[3]]]}; }
  function resolve(state){ const sample=sampleById(state.sampleId), node=nodeById(sample,state.nodeId); const labels={rollback:'回滚到节点检查点，后续分支已隔离',isolate:'故障分支已冻结，主链继续保留',continue:'根因已记录，恢复作业继续放流'}; const after=state.strategy==='rollback'?{revision:node.revision,cursor:node.cursor,checkpoint:node.checkpoint}:state.strategy==='isolate'?{revision:node.revision+1,cursor:node.cursor+1,checkpoint:`${node.checkpoint}-I`}:{revision:node.revision+2,cursor:node.cursor+3,checkpoint:`${node.checkpoint}-C`}; return {...state,step:3,phase:'已完成复盘',resolved:true,result:{message:labels[state.strategy],after,publicAudit:[['sessionId','DEMO-事故链'],['route',sample.label],['rootCause',state.rootCause?'已标记':'待复核'],['privateNote','<已隐藏>']],proof:['事故节点已定位','处理策略已执行','公开边界审计通过']},log:[...state.log,['03:00',labels[state.strategy]],['04:00','恢复证明生成，未公开私人字段']]}; }
  function reset(state){return createState(state.sampleId);}
  function validate(){ if(new Set(samples.map(x=>x.id)).size!==samples.length)throw Error('sample id duplicate'); if(new Set(strategies.map(x=>x.id)).size!==strategies.length)throw Error('strategy id duplicate'); samples.forEach(s=>{if(!s.nodes.some(n=>n.kind==='root'))throw Error('root node missing');if(s.nodes.some(n=>n.parent===n.id))throw Error('self parent')}); return true; }
  window.IncidentChainEngine={samples,strategies,sampleById,nodeById,createState,selectSample,selectNode,chooseStrategy,injectSecondary,markRoot,advance,resolve,reset,validate};
})();
