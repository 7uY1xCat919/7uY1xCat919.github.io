(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.StateContractEngine=factory()})(typeof globalThis!=='undefined'?globalThis:this,function(){'use strict';
const FIELDS=Object.freeze([
  {id:'phase',label:'状态阶段',server:'state.phase',client:'snapshot.phase',planner:'plan.stage',town:'town.stage',kind:'stable'},
  {id:'sequence',label:'连续序号',server:'stream.sequence',client:'frame.sequence',planner:'plan.revision',town:'checkpoint.sequence',kind:'hard'},
  {id:'checkpoint',label:'恢复检查点',server:'checkpoint.id',client:'snapshot.checkpoint',planner:'plan.recoveryPoint',town:'route.checkpoint',kind:'hard'},
  {id:'idempotency',label:'幂等范围',server:'idempotency.scope',client:'input.idempotency',planner:'plan.replayKey',town:'handoff.key',kind:'hard'},
  {id:'visibility',label:'公开字段',server:'visibility.allow',client:'telemetry.public',planner:'report.public',town:'notice.public',kind:'public'}
]);
const SOURCES=Object.freeze([
  {id:'server',label:'服务端',version:'contract/2',owner:'事件契约台',status:'ready',copy:'权威事件、序号和检查点'},
  {id:'client',label:'客户端',version:'client/3',owner:'帧观测器',status:'drift',copy:'预测帧和回放输入'},
  {id:'planner',label:'策划',version:'plan/2',owner:'容量规划台',status:'ready',copy:'阶段目标和恢复预算'},
  {id:'town',label:'小镇',version:'town/1',owner:'小镇控制室',status:'bridge',copy:'站点状态和交接路线'}
]);
const SCENARIOS=Object.freeze([
  {id:'clean',label:'完整契约',description:'四类来源都声明了同一轮检查点，适配器只做字段投影。',values:{phase:'confirmed',sequence:204,checkpoint:'cp-204',idempotency:'stream',visibility:'public-ui'}},
  {id:'drift',label:'版本漂移',description:'客户端仍上报旧序号路径，小镇交接使用上一轮检查点。',values:{phase:'confirmed',sequence:203,checkpoint:'cp-203',idempotency:'session',visibility:'public-ui'}},
  {id:'private',label:'公开越界',description:'调试字段混入公开投影，需要先审计再允许进入大厅。',values:{phase:'debug',sequence:204,checkpoint:'cp-204',idempotency:'stream',visibility:'internal-trace'}}
]);
const FORBIDDEN=Object.freeze(['playerId','trace','email','inputPayload']);
const clone=v=>JSON.parse(JSON.stringify(v));
const scenarioById=id=>SCENARIOS.find(x=>x.id===id)||SCENARIOS[1];
function createState(){return {scenarioId:'drift',selectedSource:'client',adapter:'checkpoint-bridge',phase:'inspect',backup:null,checkpoint:null,publicAudit:false,notice:'先选择一个来源，查看它如何接入共享契约。'}}
function evaluate(state){const s=scenarioById(state.scenarioId),v=s.values;const source=SOURCES.find(x=>x.id===state.selectedSource)||SOURCES[1];const issues=[];
  if(source.id==='client'&&v.sequence!==204)issues.push({id:'sequence',label:'序号路径未对齐',detail:`客户端收到 ${v.sequence}，服务端权威值为 204。`,kind:'hard'});
  if(source.id==='town'&&v.checkpoint!=='cp-204')issues.push({id:'checkpoint',label:'交接检查点落后一轮',detail:`小镇仍指向 ${v.checkpoint}，需要桥接到 cp-204。`,kind:'hard'});
  if(source.id==='planner'&&v.idempotency!=='stream')issues.push({id:'idempotency',label:'规划重试键作用域过窄',detail:'恢复预算必须绑定 stream，而不是单次 session。',kind:'hard'});
  if(v.visibility!=='public-ui')issues.push({id:'visibility',label:'公开投影包含内部字段',detail:`${FORBIDDEN[1]} 等调试信息不能进入大厅。`,kind:'public'});
  if(state.adapter==='legacy-flat'&&source.id==='client')issues.push({id:'adapter',label:'旧适配器无法读取嵌套快照',detail:'legacy-flat 只接受 stream_id / seq。',kind:'hard'});
  return {scenario:s,source,issues,fields:FIELDS.map(f=>({ ...f,actual:f.id==='sequence'?String(v.sequence):f.id==='checkpoint'?v.checkpoint:f.id==='visibility'?v.visibility:f.id==='idempotency'?v.idempotency:v.phase,expected:f.id==='sequence'?'204':f.id==='checkpoint'?'cp-204':f.id==='visibility'?'public-ui':f.id==='idempotency'?'stream':'confirmed'}))};}
function reduce(state,action){const current=state||createState();if(!action?.type)return current;const next=clone(current);
  if(action.type==='scenario'){next.scenarioId=scenarioById(action.id).id;next.phase='inspect';next.backup=null;next.publicAudit=false;next.notice=scenarioById(next.scenarioId).description;return next}
  if(action.type==='source'){next.selectedSource=SOURCES.some(x=>x.id===action.id)?action.id:next.selectedSource;next.notice=`已选中 ${SOURCES.find(x=>x.id===next.selectedSource).label}，检查它的字段映射和适配器。`;return next}
  if(action.type==='adapter'){next.adapter=action.id;next.notice=`已切换到 ${action.id==='checkpoint-bridge'?'检查点桥接器':action.id==='event-v2'?'事件 V2 直连':'旧版扁平适配器'}。`;return next}
  if(action.type==='apply'){if(!next.backup)next.backup=clone(current);next.phase='adapted';next.notice='适配器已把序号、检查点和幂等范围投影到共享契约。';return next}
  if(action.type==='audit'){next.publicAudit=true;next.phase='audited';next.notice='公开字段审计完成，内部调试字段被挡在导出边界之外。';return next}
  if(action.type==='checkpoint'){next.checkpoint=clone(current);next.notice='已保存当前契约检查点，可在操作失误时恢复。';return next}
  if(action.type==='rollback'){if(next.backup){const backup=clone(next.backup);backup.notice='已回滚到适配前检查点，当前页面变化全部撤销。';return backup}if(next.checkpoint){const checkpoint=clone(next.checkpoint);checkpoint.notice='已恢复到契约检查点。';return checkpoint}return next}
  if(action.type==='reset')return createState();
  return next;
}
return Object.freeze({FIELDS,SOURCES,SCENARIOS,FORBIDDEN,createState,evaluate,reduce});
});
