(() => {
  'use strict';
  const NODES = Object.freeze([
    { id:'core', lane:'town', title:'小镇中枢', detail:'保存轮次和恢复检查点。', x:16, y:48 },
    { id:'bus', lane:'server', title:'事件总线', detail:'接收事实并检查序号。', x:34, y:23 },
    { id:'handoff', lane:'server', title:'跨服交接台', detail:'核对迁移回执和归属。', x:55, y:23 },
    { id:'snapshot', lane:'client', title:'状态快照', detail:'合并预测和权威差分。', x:55, y:73 },
    { id:'ruleset', lane:'planner', title:'规则集发布台', detail:'锁定规则版本和奖励风险。', x:76, y:73 },
    { id:'dispatch', lane:'town', title:'小镇调度台', detail:'发布恢复摘要和下一站。', x:84, y:37 }
  ]);
  const EDGES = Object.freeze([
    ['core','bus','轮次事实'], ['bus','handoff','迁移回执'], ['handoff','snapshot','权威快照'],
    ['snapshot','ruleset','体验结果'], ['ruleset','dispatch','发布摘要'], ['dispatch','core','恢复指令'],
    ['bus','snapshot','客户端事件'], ['handoff','ruleset','归属约束']
  ].map(([from,to,label]) => ({from,to,label})));
  const CHECKPOINTS = Object.freeze(['CP-01','CP-02','CP-03','CP-04','CP-05','CP-06']);
  function createState(){ return {active:'core', fault:null, checkpoint:0, history:[{type:'ready',text:'线路图已接通，等待一次故障演练。'}]}; }
  function clone(s){ return {active:s.active,fault:s.fault?{...s.fault}:null,checkpoint:s.checkpoint,history:s.history.map(x=>({...x}))}; }
  function node(id){ return NODES.find(x=>x.id===id)||NODES[0]; }
  function outgoing(id){ return EDGES.filter(e=>e.from===id); }
  function reachable(start, end){
    const seen=new Set([start]); const q=[start];
    while(q.length){ const current=q.shift(); if(current===end)return true; for(const edge of outgoing(current)){ if(!seen.has(edge.to)){seen.add(edge.to);q.push(edge.to);} } }
    return false;
  }
  function view(s){
    const fault=s.fault;
    const failed=fault?.node;
    const nodes=NODES.map(n=>({...n,status:n.id===failed?'failed':n.id===s.active?'active':fault&&reachable(n.id,failed)?'blocked':'ready'}));
    const edges=EDGES.map(e=>({...e,status:fault&&(e.from===failed||e.to===failed||reachable(e.to,failed))?'risk':e.from===s.active?'hot':'idle'}));
    return {active:node(s.active),checkpoint:CHECKPOINTS[s.checkpoint],nodes,edges,fault:fault?{...fault}:null,history:s.history.map(x=>({...x}))};
  }
  function select(s,id){const n=clone(s);if(NODES.some(x=>x.id===id))n.active=id;return n;}
  function advance(s){const n=clone(s);if(n.fault)return n;const edges=outgoing(n.active);if(edges.length){n.active=edges[0].to;n.checkpoint=Math.min(CHECKPOINTS.length-1,n.checkpoint+1);n.history.unshift({type:'move',text:`线路切换到${node(n.active).title}，确认 ${CHECKPOINTS[n.checkpoint]}。`});}return n;}
  function injectFault(s){const n=clone(s);if(n.fault)return n;const target=outgoing(n.active)[0]?.to||'bus';n.fault={node:target,reason:`${node(target).title}出现迟到回执，故障沿依赖线扩散。`};n.history.unshift({type:'fault',text:n.fault.reason});return n;}
  function recover(s){const n=clone(s);if(!n.fault){n.history.unshift({type:'noop',text:'当前没有需要恢复的线路。'});return n;}const old=n.fault.node;n.fault=null;n.active='core';n.checkpoint=Math.max(0,n.checkpoint-1);n.history.unshift({type:'recover',text:`已从${node(old).title}回到 ${CHECKPOINTS[n.checkpoint]}，线路重新可用。`});return n;}
  function reset(){return createState();}
  function validate(s){return Boolean(s&&NODES.some(n=>n.id===s.active)&&Number.isInteger(s.checkpoint)&&s.checkpoint>=0&&s.checkpoint<CHECKPOINTS.length&&Array.isArray(s.history));}
  window.TownRouteEngine=Object.freeze({NODES,EDGES,CHECKPOINTS,createState,clone,node,outgoing,reachable,view,select,advance,injectFault,recover,reset,validate});
})();
