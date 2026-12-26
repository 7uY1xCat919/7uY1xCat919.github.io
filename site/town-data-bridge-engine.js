(function(root){'use strict';
const SOURCES=[
  {id:'control',name:'小镇控制室',kind:'town',revision:'07',checkpoint:'#238 · 月影塔入口',owner:'阿猫值班组',values:{station:'月影塔',alertLevel:'紧急',route:'星灯夜航 → 路线桥',next:'确认告警'}},
  {id:'handoff',name:'值班交接广场',kind:'town',revision:'03',checkpoint:'#219 · 路线桥',owner:'夜班 03',values:{station:'路线桥',alertLevel:'观察',route:'夜航日志 → 下一班',next:'交接检查点'}},
  {id:'server',name:'发布冻结演练台',kind:'server',revision:'14',checkpoint:'cp-14 · 冻结窗口',owner:'发布编排',values:{station:'发布编排',alertLevel:'观察',route:'冻结 → 回滚 → 解冻',next:'清空待处理'}},
  {id:'client',name:'帧观测器',kind:'client',revision:'10',checkpoint:'frame-06 · 权威快照',owner:'客户端诊断',values:{station:'帧观测器',alertLevel:'紧急',route:'输入 → 预测 → 校正',next:'重放剩余输入'}},
  {id:'plan',name:'容量规划台',kind:'plan',revision:'05',checkpoint:'stage-04 · 峰值阶段',owner:'长期规划',values:{station:'容量规划',alertLevel:'观察',route:'峰值 → 扩容 → 恢复',next:'补齐值班容量'}}
].map(Object.freeze);
const TARGETS=[
  {id:'town',name:'阿猫小镇',copy:'站点、交接和路线入口'},
  {id:'server',name:'服务端场景',copy:'事件、检查点和恢复门禁'},
  {id:'client',name:'客户端场景',copy:'帧、输入和权威快照'},
  {id:'plan',name:'策划场景',copy:'容量、预算和长期目标'}
].map(Object.freeze);
const ADAPTERS=[
  {id:'direct',name:'保持字段',from:'通用 → 通用',copy:'沿用原字段，只检查版本和公开范围。'},
  {id:'town-server',name:'小镇 → 服务端',from:'站点 / 告警 → 事件 / 检查点',copy:'把小镇告警映射为服务端待处理事件。'},
  {id:'server-client',name:'服务端 → 客户端',from:'检查点 / 游标 → 快照 / 帧',copy:'把恢复点转换为客户端可观察的权威快照。'},
  {id:'plan-town',name:'策划 → 小镇',from:'容量 / 目标 → 站点 / 交接',copy:'把规划结论转成下一班的站点提示。'}
].map(Object.freeze);
const FIELD_LABELS={station:'当前站点',alertLevel:'告警等级',route:'路线',next:'下一动作',checkpoint:'检查点',revision:'版本'};
function sourceById(id){return SOURCES.find(x=>x.id===id)||SOURCES[0]}
function targetById(id){return TARGETS.find(x=>x.id===id)||TARGETS[0]}
function adapterById(id){return ADAPTERS.find(x=>x.id===id)||ADAPTERS[0]}
function createState(){return{source:'control',target:'client',adapter:'server-client',diffs:[],applied:false,recovered:false,log:[{kind:'system',copy:'已载入小镇控制室 revision 07，等待选择适配目标。'}]}}
function values(state){const source=sourceById(state.source),a=adapterById(state.adapter),raw={...source.values,checkpoint:source.checkpoint,revision:source.revision};for(const d of state.diffs)raw[d.field]=d.value;const mapped={...raw};if(a.id==='town-server'){mapped.alertLevel=raw.alertLevel==='紧急'?'P1':'P2';mapped.next=raw.next==='确认告警'?'处理待办事件':raw.next}if(a.id==='server-client'){mapped.alertLevel=raw.alertLevel==='紧急'?'偏差待校正':'可观察';mapped.next=raw.next.includes('清空')?'恢复后重放':raw.next}if(a.id==='plan-town'){mapped.alertLevel=raw.alertLevel==='紧急'?'优先处理':'观察';mapped.next=raw.next==='补齐值班容量'?'安排下一班':raw.next}return{raw,mapped}}
function rowState(state,field){const {raw,mapped}=values(state);if(raw[field]===mapped[field])return 'same';return state.applied?'applied':'pending'}
function log(state,kind,copy){return{...state,log:[...state.log.slice(-7),{kind,copy}]}}
function reduce(state,action){
  if(action.type==='source')return log({...state,source:action.id,applied:false,recovered:false,diffs:[]},'source','已切换来源：'+sourceById(action.id).name+'。旧差异已清空。');
  if(action.type==='target')return log({...state,target:action.id,applied:false},'target','目标场景改为：'+targetById(action.id).name+'。');
  if(action.type==='adapter')return log({...state,adapter:action.id,applied:false},'adapter','选择适配器：'+adapterById(action.id).name+'。');
  if(action.type==='diff'){const exists=state.diffs.some(x=>x.field===action.field);const diffs=exists?state.diffs.filter(x=>x.field!==action.field):[...state.diffs,{field:action.field,value:action.value}];return log({...state,diffs,applied:false,recovered:false},'diff',exists?'已撤销差异：'+FIELD_LABELS[action.field]+'。':'已注入差异：'+FIELD_LABELS[action.field]+'。');}
  if(action.type==='apply'){if(!state.diffs.length)return log(state,'warn','没有差异需要应用，先注入一条字段差异。');return log({...state,applied:true,recovered:false},'apply','适配器已应用，目标场景收到 '+state.diffs.length+' 条字段变化。');}
  if(action.type==='recover')return log({...state,diffs:[],applied:false,recovered:true},'recover','已恢复到 '+sourceById(state.source).checkpoint+'，桥接差异清零。');
  if(action.type==='reset')return createState();
  return state;
}
function validate(){if(SOURCES.length!==5||TARGETS.length!==4||ADAPTERS.length!==4)throw Error('数据桥配置不完整');if(new Set(SOURCES.map(x=>x.id)).size!==SOURCES.length)throw Error('来源 id 重复');return true}
root.TownDataBridgeEngine=Object.freeze({SOURCES,TARGETS,ADAPTERS,FIELD_LABELS,sourceById,targetById,adapterById,createState,values,rowState,reduce,validate});
})(typeof window==='undefined'?globalThis:window);
