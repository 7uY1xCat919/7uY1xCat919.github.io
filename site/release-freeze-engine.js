(() => {
  'use strict';
  const ROUNDS=Object.freeze([
    {id:'rev-11',label:'第 1 轮',revision:11,status:'已回滚',checkpoint:'cp-11',cursor:604,budget:3,spent:2,pending:2,summary:'广播积压扩大，回到 night-02 后恢复。',events:['开服结果确认','广播积压上报','回滚到 night-02','灰度重新回放']},
    {id:'rev-12',label:'第 2 轮',revision:12,status:'已收敛',checkpoint:'cp-12',cursor:718,budget:3,spent:1,pending:0,summary:'预算充足，三关按顺序收敛。',events:['入口放行','序号校验','灰度完成','最终收敛']},
    {id:'rev-13',label:'第 3 轮',revision:13,status:'暂停扩大',checkpoint:'cp-13',cursor:826,budget:1,spent:3,pending:4,summary:'重试风暴继续扩大，冻结后等待人工处理。',events:['预算耗尽','重试风暴','冻结窗口','等待恢复']},
    {id:'rev-14',label:'第 4 轮',revision:14,status:'已收敛',checkpoint:'cp-14',cursor:942,budget:2,spent:2,pending:0,summary:'保留已确认结果，广播与灰度完成补偿。',events:['故障注入','检查点落盘','受控重试','最终收敛']}
  ]);
  const clone=x=>JSON.parse(JSON.stringify(x));
  function makeState(){const r=ROUNDS[2];return {round:r.id,revision:r.revision,checkpoint:r.checkpoint,cursor:r.cursor,budget:r.budget,spent:r.spent,pending:r.pending,status:r.status,phase:'browse',frozen:false,log:[]};}
  function choose(s,id){const r=ROUNDS.find(x=>x.id===id)||ROUNDS[2];return {...makeState(),round:r.id,revision:r.revision,checkpoint:r.checkpoint,cursor:r.cursor,budget:r.budget,spent:r.spent,pending:r.pending,status:r.status};}
  function freeze(s){const n=clone(s);n.frozen=true;n.phase='freeze';n.status=n.pending?'冻结等待处理':'冻结窗口已开启';n.log.push('打开冻结窗口');return n;}
  function apply(s){const n=clone(s);if(!n.frozen){n.status='请先打开冻结窗口';return n;}if(n.pending<=0){n.status='没有待处理事件';return n;}n.pending--;n.cursor++;n.spent++;n.budget=Math.max(0,n.budget-1);n.phase='processing';n.status=n.pending?'已处理一条事件':'待处理事件已清零';n.log.push('处理一条待处理事件');return n;}
  function rollback(s){const n=clone(s);n.phase='rollback';n.frozen=true;n.cursor=Math.max(0,n.cursor-3);n.checkpoint='cp-'+n.revision;n.pending=Math.max(0,n.pending-1);n.status='已回到检查点，等待复核';n.log.push('回滚到当前轮检查点');return n;}
  function unfreeze(s){const n=clone(s);if(n.pending){n.status='仍有待处理事件，暂不能解冻';return n;}n.frozen=false;n.phase='open';n.status='恢复后已解冻';n.log.push('关闭冻结窗口');return n;}
  function reset(s){return choose(s,s.round)}
  window.AmaoReleaseFreeze={ROUNDS,makeState,choose,freeze,apply,rollback,unfreeze,reset,clone};
})();