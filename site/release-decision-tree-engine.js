(() => {
  const plans = Object.freeze([
    {id:'canary', label:'金丝雀分支', summary:'先验证事件契约，再把小流量交给客户端和小镇。', owner:'阿铃', risk:'低', next:'扩大 10% 流量'},
    {id:'recovery', label:'恢复窗口优先', summary:'先锁住恢复窗口和检查点，再决定是否继续放行。', owner:'阿灰', risk:'中', next:'接入恢复演练'},
    {id:'town', label:'小镇闭环', summary:'把服务端依赖、客户端体验和小镇交接串成一棵决策树。', owner:'阿青', risk:'高', next:'安排下一班交接'}
  ]);
  const nodes = Object.freeze([
    {id:'contract', label:'事件契约', detail:'字段、序号与幂等键先稳定，后续节点才有可追溯的输入。', parent:null, weight:1},
    {id:'server', label:'服务端检查点', detail:'检查点必须可恢复，窗口和回滚预算要能被公开复核。', parent:'contract', weight:2},
    {id:'client', label:'客户端校正', detail:'输入、预测和渲染轨要能在异常后重新收敛。', parent:'server', weight:2},
    {id:'town', label:'小镇交接', detail:'居民影响、值班责任和下一站入口需要留在同一份快照里。', parent:'client', weight:2},
    {id:'public', label:'公开入口', detail:'返回路径、移动端门槛和合成数据边界要在发布前锁定。', parent:'town', weight:1}
  ]);
  const gates = Object.freeze([
    {id:'coverage', label:'证据覆盖', need:88, unit:'%'},
    {id:'window', label:'恢复窗口', need:30, unit:'s'},
    {id:'risk', label:'公开风险', need:1, unit:'项以下'},
    {id:'mobile', label:'移动端门槛', need:390, unit:'px'},
    {id:'budget', label:'回滚预算', need:3, unit:'次'}
  ]);
  const stages = ['依赖勘察','条件验证','决策评审','快照归档'];
  const clone = state => ({...state, forced:[...state.forced], log:[...state.log], snapshots:[...state.snapshots]});
  function createState(){return {planId:'canary',nodeId:'contract',forced:[],evidence:88,window:30,risk:0,mobile:390,budget:3,stage:0,ran:false,approved:false,notice:'先选择方案，再沿依赖树确认放行条件。',log:[],snapshots:[]};}
  function plan(s){return plans.find(p=>p.id===s.planId)||plans[0];}
  function node(s){return nodes.find(n=>n.id===s.nodeId)||nodes[0];}
  function metrics(s){const selected=node(s);const depth=nodes.filter(n=>{let id=selected.id;while(id){if(n.id===id)return true;id=nodes.find(x=>x.id===id)?.parent}return false}).length;const coverage=Math.min(100,s.evidence+depth*2);const score=Math.max(0,coverage-(s.forced.length*8)-s.risk*3);const ready=s.ran&&s.stage>=2&&s.forced.length===0&&s.evidence>=88&&s.window>=30&&s.risk<=1&&s.mobile<=390&&s.budget>=3&&depth>=4;return {coverage,depth,score,ready};}
  function reduce(state,action){const s=clone(state);const push=msg=>{s.log.unshift(msg);s.notice=msg};
    if(action.type==='plan'){s.planId=action.id;s.stage=0;s.ran=false;s.approved=false;push('已切换到「'+plan(s).label+'」，重新沿依赖树检查。');}
    if(action.type==='node'){s.nodeId=action.id;s.ran=false;s.approved=false;push('已选中节点「'+node(s).label+'」，查看它的上游条件。');}
    if(action.type==='gate'){const i=s.forced.indexOf(action.id);if(i>=0){s.forced.splice(i,1);push('已恢复质量门：'+action.id)}else{s.forced.push(action.id);s.approved=false;push('已阻断质量门：'+action.id)}}
    if(action.type==='set'){if(['evidence','window','risk','mobile','budget'].includes(action.key))s[action.key]=Number(action.value);s.approved=false;}
    if(action.type==='run'){s.ran=true;s.stage=Math.max(s.stage,1);push('依赖预演完成：当前节点深度 '+metrics(s).depth+'，覆盖 '+metrics(s).coverage+'%。');}
    if(action.type==='advance'){if(!s.ran)push('请先运行依赖预演，再推进阶段。');else if(s.stage<3){s.stage++;push('阶段推进到「'+stages[s.stage]+'」。');}else push('已在快照归档阶段。');}
    if(action.type==='rollback'){if(s.stage>0){s.stage--;s.approved=false;push('已回退到「'+stages[s.stage]+'」，依赖证据仍保留。');}else push('已经是依赖勘察阶段。');}
    if(action.type==='approve'){const m=metrics(s);if(m.ready){s.approved=true;s.stage=3;push('决策已批准：生成下一批次计划「'+plan(s).next+'」。');}else push('暂不批准：请补齐上游节点并清除质量门阻断。');}
    if(action.type==='snapshot'){const m=metrics(s);s.snapshots.unshift({plan:plan(s).label,stage:stages[s.stage],coverage:m.coverage,at:s.snapshots.length+1});push('已保存第 '+s.snapshots.length+' 份决策快照。');}
    if(action.type==='reset')return createState();
    return s;
  }
  function validate(){if(!plans.length||!nodes.length||!gates.length)throw Error('决策数据为空');return true;}
  window.ReleaseDecisionTreeEngine=Object.freeze({plans,nodes,gates,stages,createState,reduce,plan,node,metrics,validate});
})();
