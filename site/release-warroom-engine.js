(() => {
  'use strict';
  const workflows = {
    server:{id:'server',name:'事故链复盘',area:'服务端',evidence:92,recovery:28,risk:1,copy:'沿事故因果节点追溯根因、隔离范围与恢复证明。'},
    client:{id:'client',name:'帧预算诊断',area:'客户端',evidence:86,recovery:34,risk:1,copy:'检查 CPU、GPU、网络和重绘预算，确认操作仍然流畅。'},
    town:{id:'town',name:'小镇事故值班',area:'阿猫小镇',evidence:90,recovery:31,risk:0,copy:'把班次告警交给值班室，恢复检查点后再交接下一站。'}
  };
  const versions={
    v058:{label:'V0.58 事故与流畅度',summary:'事故链、帧预算和小镇值班放进同一间战情室。',workflows:['server','client','town'],notes:['保留事故链证据','压住帧预算峰值','完成班次交接']},
    v057:{label:'V0.57 谱系与渲染',summary:'检查点谱系、渲染审计和路线策划的上一轮复盘。',workflows:['server','client','town'],notes:['复核谱系分叉','确认视觉一致','提交路线计划']},
    v056:{label:'V0.56 迁移与预测',summary:'跨服迁移、预测回滚和小镇季报的稳定性回看。',workflows:['server','client','town'],notes:['补齐迁移字段','证明四轨收敛','归档班次季报']}
  };
  const gates=[
    {id:'coverage',name:'证据覆盖',kind:'coverage',copy:'三条工作流都要留下可公开复核证据。'},
    {id:'recovery',name:'恢复窗口',kind:'recovery',copy:'事故复发后仍要在目标窗口内回到检查点。'},
    {id:'risk',name:'公开风险',kind:'risk',copy:'公开演示中保留最少的未解释风险。'},
    {id:'mobile',name:'移动端门槛',kind:'mobile',copy:'窄屏操作和状态提示不能被横向撑开。'},
    {id:'budget',name:'回滚预算',kind:'budget',copy:'战情室必须保留一次可执行的回滚余量。'}
  ];
  const strategyLabel={hold:'继续放流',isolate:'隔离故障',rollback:'回滚版本'};
  const createState=(versionId='v058')=>({versionId,stage:0,forced:[],coverage:88,recovery:30,risk:0,mobile:390,budget:3,ran:false,history:[],notice:'选择版本后运行战情室验收。'});
  const version=state=>versions[state.versionId]||versions.v058;
  const workflow=state=>version(state).workflows.map(id=>workflows[id]);
  const gateResult=(state,gate)=>{
    if(state.forced.includes(gate.id))return false;
    if(gate.kind==='coverage')return state.coverage>=85;
    if(gate.kind==='recovery')return state.recovery<=40;
    if(gate.kind==='risk')return state.risk<=1;
    if(gate.kind==='mobile')return state.mobile>=390;
    return state.budget>=2;
  };
  const results=state=>gates.map(g=>({ ...g,pass:gateResult(state,g)}));
  const workflowPass=(state,w)=>!state.forced.includes(w.id)&&w.evidence>=state.coverage-4&&w.recovery<=state.recovery+8&&w.risk<=Math.max(1,state.risk+1);
  const score=state=>results(state).filter(g=>g.pass).length+workflow(state).filter(w=>workflowPass(state,w)).length;
  const reduce=(state,action)=>{
    const next={...state,forced:[...state.forced],history:[...state.history]};
    if(action.type==='version'){return createState(action.id)}
    if(action.type==='run'){next.ran=true;next.stage=Math.max(1,next.stage);next.notice='战情室已启动，先查看事故队列和质量门。';next.history.unshift('运行 '+version(next).label);return next}
    if(action.type==='toggle-workflow'){const i=next.forced.indexOf(action.id);if(i>=0)next.forced.splice(i,1);else next.forced.push(action.id);next.notice=next.forced.includes(action.id)?'已标记为阻断，点击同一工作流可恢复。':'工作流已恢复，重新运行验收确认。';return next}
    if(action.type==='toggle-gate'){const i=next.forced.indexOf(action.id);if(i>=0)next.forced.splice(i,1);else next.forced.push(action.id);next.notice=next.forced.includes(action.id)?'质量门已阻断，战情室会把它列入风险队列。':'质量门已恢复。';return next}
    if(action.type==='advance'){const all=score(next)>=8;if(!next.ran){next.notice='请先运行战情室验收。';return next}if(next.stage>=3){next.notice=all?'已完成放行，可交给下一批次。':'当前仍有阻断，先处理风险再放行。';return next}if(!all&&next.stage>=2){next.notice='还有阻断项，推进前先恢复工作流或质量门。';return next}next.stage+=1;next.notice=['','预检完成，正在观察事故队列。','放流完成，等待最终证明。','战情室已放行。'][next.stage];next.history.unshift('阶段推进至 '+next.stage);return next}
    if(action.type==='release'){if(!next.ran){next.notice='请先运行战情室验收。';return next}if(score(next)<8){next.notice='当前仍有阻断，先恢复工作流或质量门后再放行。';return next}next.stage=3;next.notice='战情室已放行，记录可交给下一批次。';next.history.unshift('放行 '+version(next).label);return next}
    if(action.type==='rollback'){next.stage=Math.max(0,next.stage-1);next.notice=next.stage?'已回滚一个阶段，保留当前阻断记录。':'已回到准备阶段。';next.history.unshift('阶段回滚至 '+next.stage);return next}
    if(action.type==='set'){next[action.key]=Number(action.value);next.notice='门槛已调整，重新运行验收查看结果。';return next}
    if(action.type==='save'){next.history.unshift('保存 '+version(next).label+' · 得分 '+score(next));next.notice='战情室记录已保存在当前浏览器。';return next}
    if(action.type==='clear'){next.history=[];next.notice='本机战情记录已清空。';return next}
    if(action.type==='reset'){const reset=createState(next.versionId);reset.notice='已重置当前战情室。';return reset}
    return next;
  };
  const validate=()=>{if(Object.keys(workflows).length!==3||gates.length!==5)throw Error('战情配置不完整');return true};
  window.ReleaseWarroomEngine={workflows,versions,gates,createState,version,workflow,results,workflowPass,score,strategyLabel,reduce,validate};
})();
