(() => {
  const batches = Object.freeze([
    {id:'v059', label:'V0.59 事故复盘与预算', summary:'把事故链、帧预算和值班交接拆成可验证的变更批次。', owner:'阿铃', risk:'中', target:'公开演示'},
    {id:'v058', label:'V0.58 事故与流畅度', summary:'回看上一轮发布，核对恢复窗口与移动端门槛。', owner:'阿灰', risk:'低', target:'稳定回滚'},
    {id:'v060', label:'V0.60 小镇闭环预案', summary:'为路线策划和下一班交接预留可回退的接口。', owner:'阿青', risk:'高', target:'预研'}
  ]);
  const changes = Object.freeze([
    {id:'server', label:'服务端事故链', detail:'根因标记、二次事故和检查点谱系', impact:3, evidence:92},
    {id:'client', label:'客户端帧预算', detail:'输入、模拟、渲染和合成四轨', impact:2, evidence:88},
    {id:'town', label:'小镇值班交接', detail:'班次、影响站点和恢复窗口', impact:2, evidence:84},
    {id:'public', label:'公开试玩入口', detail:'返回路径、移动端和合成数据边界', impact:1, evidence:96}
  ]);
  const gates = Object.freeze([
    {id:'evidence', label:'证据覆盖', need:88, unit:'%'},
    {id:'recovery', label:'恢复窗口', need:30, unit:'s'},
    {id:'risk', label:'公开风险', need:1, unit:'项以下'},
    {id:'mobile', label:'移动端门槛', need:390, unit:'px'},
    {id:'budget', label:'回滚预算', need:3, unit:'次'}
  ]);
  const stages = ['梳理影响','预演变更','小流量放行','确认归档'];
  const clone = state => ({...state, forced:[...state.forced], selected:[...state.selected], log:[...state.log], snapshots:[...state.snapshots]});
  function createState(){return {batchId:'v059',stage:0,selected:['server','client','town','public'],forced:[],evidence:88,recovery:30,risk:0,mobile:390,budget:3,ran:false,approved:false,notice:'选择一批变更，先梳理依赖影响。',log:[],snapshots:[]};}
  function batch(s){return batches.find(x=>x.id===s.batchId)||batches[0];}
  function selectedChanges(s){return changes.filter(x=>s.selected.includes(x.id));}
  function metrics(s){const selected=selectedChanges(s);const coverage=Math.round(selected.reduce((n,x)=>n+x.evidence,0)/Math.max(1,selected.length));const impact=selected.reduce((n,x)=>n+x.impact,0);const score=Math.max(0,coverage-impact*2-(s.forced.length*7));return {coverage,impact,score,ready:s.ran&&s.stage>=2&&coverage>=s.evidence&&s.recovery>=30&&s.risk<=1&&s.mobile<=390&&s.budget>=3&&s.forced.length===0};}
  function reduce(state, action){const s=clone(state); const push=msg=>{s.log.unshift(msg);s.notice=msg};
    if(action.type==='batch'){s.batchId=action.id;s.stage=0;s.ran=false;s.approved=false;push('已切换到 '+batch(s).label+'，重新检查影响范围。');}
    if(action.type==='toggle'){if(s.selected.includes(action.id)){if(s.selected.length>1)s.selected=s.selected.filter(x=>x!==action.id)}else s.selected.push(action.id);s.ran=false;s.approved=false;push('已更新变更范围，等待重新预演。');}
    if(action.type==='gate'){const i=s.forced.indexOf(action.id);if(i>=0)s.forced.splice(i,1);else s.forced.push(action.id);s.approved=false;push(i>=0?'已恢复质量门：'+action.id:'已阻断质量门：'+action.id);}
    if(action.type==='set'){if(['evidence','recovery','risk','mobile','budget'].includes(action.key))s[action.key]=Number(action.value);s.approved=false;}
    if(action.type==='run'){s.ran=true;s.stage=Math.max(s.stage,1);s.approved=false;push('预演完成：影响范围 '+metrics(s).impact+'，覆盖 '+metrics(s).coverage+'%。');}
    if(action.type==='advance'){if(!s.ran){push('请先运行预演，再推进变更。');}else if(s.stage<3){s.stage++;push('变更阶段推进到「'+stages[s.stage]+'」。');}else push('已在归档阶段，等待保存快照。');}
    if(action.type==='rollback'){if(s.stage>0){s.stage--;s.approved=false;push('已回退到「'+stages[s.stage]+'」，保留当前证据。');}else push('已经是首阶段，没有可回退的批次。');}
    if(action.type==='approve'){const m=metrics(s);if(m.ready&&s.stage>=2){s.approved=true;s.stage=3;push('变更已批准：生成可回滚的下一批次计划。');}else push('暂不批准：请清除阻断并满足所有质量门。');}
    if(action.type==='snapshot'){const m=metrics(s);s.snapshots.unshift({batch:batch(s).label,stage:stages[s.stage],coverage:m.coverage,at:s.snapshots.length+1});push('已保存第 '+s.snapshots.length+' 份变更快照。');}
    if(action.type==='reset'){return createState();}
    return s;
  }
  function validate(){if(!batches.length||!changes.length||!gates.length)throw Error('变更数据为空');return true;}
  window.ChangeCommandEngine=Object.freeze({batches,changes,gates,stages,createState,reduce,batch,metrics,validate});
})();
