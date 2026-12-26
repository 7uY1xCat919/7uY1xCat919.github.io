(() => {
  'use strict';
  const samples = [
    {
      id: 'branch', label: '正常分叉', tag: 'BRANCH', summary: '同一检查点分出两条候选路径，选择保留哪一支继续公开。',
      nodes: [
        {id:'root', parent:null, checkpoint:'CP-41-100', revision:41, cursor:100, owner:'星灯服', fields:[['route','星灯码头'],['sessionId','DEMO-1041'],['privateField','<已隐藏>']]},
        {id:'a', parent:'root', checkpoint:'CP-42-108-A', revision:42, cursor:108, owner:'星灯服', fields:[['route','星灯码头'],['result','A · 通过'],['privateField','<已隐藏>']]},
        {id:'b', parent:'root', checkpoint:'CP-42-109-B', revision:42, cursor:109, owner:'雾灯服', fields:[['route','雾灯坡'],['result','B · 待审'],['privateField','<已隐藏>']]},
        {id:'final', parent:'a', checkpoint:'CP-43-116', revision:43, cursor:116, owner:'星灯服', fields:[['route','星灯码头'],['result','已归档'],['privateField','<已隐藏>']]}
      ], conflict:'root 的两个子节点都声称自己是下一条公开路径。'
    },
    {
      id: 'rollback', label: '失败回滚', tag: 'ROLLBACK', summary: '失败分支留下半成品状态，沿谱系回到最后一个可验证祖先。',
      nodes: [
        {id:'root', parent:null, checkpoint:'CP-55-210', revision:55, cursor:210, owner:'潮汐服', fields:[['route','潮汐码头'],['status','稳定'],['privateField','<已隐藏>']]},
        {id:'failed', parent:'root', checkpoint:'CP-56-219-X', revision:56, cursor:219, owner:'潮汐服', fields:[['route','潮汐码头'],['status','失败 · 缺字段'],['privateField','<已隐藏>']]},
        {id:'safe', parent:'root', checkpoint:'CP-56-218-S', revision:56, cursor:218, owner:'潮汐服', fields:[['route','潮汐码头'],['status','可恢复'],['privateField','<已隐藏>']]},
        {id:'recovered', parent:'safe', checkpoint:'CP-57-226', revision:57, cursor:226, owner:'潮汐服', fields:[['route','潮汐码头'],['status','已恢复'],['privateField','<已隐藏>']]}
      ], conflict:'失败分支不能成为公开祖先，需要回到 safe 节点再继续。'
    },
    {
      id: 'inherit', label: '跨服继承', tag: 'INHERIT', summary: '目标服继承源服的检查点，谱系里同时保留迁移前后的所有权。',
      nodes: [
        {id:'source', parent:null, checkpoint:'CP-72-340', revision:72, cursor:340, owner:'源服 A', fields:[['route','月影塔'],['asset','fish × 3'],['privateField','<已隐藏>']]},
        {id:'handoff', parent:'source', checkpoint:'CP-73-345-H', revision:73, cursor:345, owner:'迁移中', fields:[['route','月影塔'],['asset','fish × 3'],['privateField','<已隐藏>']]},
        {id:'target', parent:'handoff', checkpoint:'CP-74-352-T', revision:74, cursor:352, owner:'目标服 B', fields:[['route','月影塔'],['asset','fish × 3'],['privateField','<已隐藏>']]},
        {id:'shadow', parent:'source', checkpoint:'CP-73-346-S', revision:73, cursor:346, owner:'源服 A', fields:[['route','月影塔'],['asset','fish × 4 · 未确认'],['privateField','<已隐藏>']]}
      ], conflict:'源服影子分支比目标服多一条未确认资产，不能直接公开。'
    }
  ];
  const strategies = [
    {id:'parent', label:'保留父节点', note:'冻结分叉，沿最后一个已验证祖先继续。'},
    {id:'merge', label:'合并子节点', note:'只合并白名单字段，再生成新的检查点。'},
    {id:'ancestor', label:'回退祖先', note:'隔离所有未确认分支，回到可证明的祖先。'}
  ];
  const getSample = id => samples.find(x => x.id === id) || samples[0];
  const getNode = (sample,id) => sample.nodes.find(x => x.id === id) || sample.nodes[0];
  function createState(sampleId='branch') { const sample=getSample(sampleId); return {sampleId, selected:'root', strategy:'parent', expanded:['root'], conflict:false, step:0, phase:'待命', resolved:false, result:null, log:[]}; }
  function select(state,id){ return createState(id); }
  function chooseNode(state,id){ return {...state,selected:id,phase:'已选检查点'}; }
  function toggle(state,id){ const expanded=new Set(state.expanded); expanded.has(id)?expanded.delete(id):expanded.add(id); return {...state,expanded:[...expanded]}; }
  function chooseStrategy(state,id){ return {...state,strategy:id,phase:'已选处理策略',step:0,resolved:false,result:null,log:[]}; }
  function inject(state){ return {...state,conflict:true,phase:'发现谱系冲突',log:[...state.log,['01:00','已注入一条分支冲突，等待仲裁']]}; }
  function advance(state){ if(state.resolved)return state; const step=Math.min(3,state.step+1); const phases=['待命','已选检查点','检查 parent / child 关系','校验公开字段','准备写入结果']; return {...state,step,phase:phases[step],log:[...state.log,[`0${step}:00`,step===1?'锁定当前节点与祖先':step===2?'比较 revision、cursor、owner 和检查点':'等待最终策略执行']]}; }
  function resolve(state){ const sample=getSample(state.sampleId), node=getNode(sample,state.selected); const labels={parent:'父节点已保留，未确认子分支已隔离',merge:'白名单字段已合并，新谱系检查点已生成',ancestor:'已回退到可验证祖先，分支状态已冻结'}; const after=state.strategy==='merge'?{revision:node.revision+1,cursor:node.cursor+2,checkpoint:`${node.checkpoint}-M`,owner:node.owner}:state.strategy==='ancestor'?{revision:Math.max(0,node.revision-1),cursor:Math.max(0,node.cursor-1),checkpoint:sample.nodes[0].checkpoint,owner:sample.nodes[0].owner}:{revision:node.revision,cursor:node.cursor,checkpoint:node.checkpoint,owner:node.owner}; return {...state,step:4,phase:'已完成谱系仲裁',resolved:true,result:{message:labels[state.strategy],after},log:[...state.log,['04:00',labels[state.strategy]],['05:00','公开字段审计通过，谱系一致性已证明']]}; }
  function reset(state){ return createState(state.sampleId); }
  function visibleNodes(sample,state){ const out=[]; const visit=(node,depth)=>{out.push({node,depth});if(state.expanded.includes(node.id))sample.nodes.filter(x=>x.parent===node.id).forEach(child=>visit(child,depth+1));}; const root=sample.nodes.find(x=>!x.parent); if(root)visit(root,0); return out; }
  function validate(){ if(new Set(samples.map(x=>x.id)).size!==samples.length)throw Error('sample id duplicate'); samples.forEach(s=>{if(!s.nodes.some(n=>!n.parent))throw Error('root missing');if(s.nodes.some(n=>n.fields.every(([k])=>k!=='privateField')))throw Error('audit missing');}); return true; }
  window.CheckpointLineageEngine={samples,strategies,getSample,getNode,createState,select,chooseNode,toggle,chooseStrategy,inject,advance,resolve,reset,visibleNodes,validate};
})();
