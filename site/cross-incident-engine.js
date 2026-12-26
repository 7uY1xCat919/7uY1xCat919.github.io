(() => {
  'use strict';
  const LEGS = Object.freeze([
    {id:'gate', label:'百人开服夜', result:'92 / 100 放行', signal:'边缘玩家重试偏多'},
    {id:'radio', label:'世界频道风暴', result:'积压 3 条', signal:'私聊通道保持可用'},
    {id:'rail', label:'灰度发布列车', result:'18% 灰度', signal:'第二站出现一次超时'},
  ]);
  const PHASES = Object.freeze(['ingest','inspect','budget','checkpoint','rollback','converge']);
  const SCENARIOS = Object.freeze({retry:{label:'重试预算见底',detail:'开服重试和列车超时共同消耗同一笔预算。'},rollback:{label:'第二关需要回滚',detail:'广播积压触发了检查点回滚，第一关结果需要保留。'},mixed:{label:'跨关混合事故',detail:'三关结果彼此影响，先保住可用性，再恢复灰度。'}});
  const clone=v=>JSON.parse(JSON.stringify(v));
  function makeState(scenario='mixed'){return {scenario,phase:'ready',index:0,status:'待命',budget:3,spent:0,checkpoint:null,rollbackTo:null,legs:LEGS.map(x=>({...x,state:'pending'})),events:[],decision:null,completed:false,errors:[],cursor:510};}
  function log(s,kind,title,detail){s.cursor++;s.events.push({seq:s.cursor,kind,title,detail});}
  function fail(s,title,detail){s.phase='failed';s.status=title;s.errors.push(title);log(s,'fail',title,detail);return s;}
  function ask(s,id,title,detail,options){s.phase='decision';s.status=title;s.decision={id,title,detail,options};log(s,'ask',title,detail);return s;}
  function step(s){
    if(s.completed||s.phase==='failed'||s.phase==='decision')return clone(s);
    const phase=PHASES[s.index];
    if(phase==='ingest'){s.legs.forEach(x=>x.state='observed');s.status='三关结果已接入';log(s,'safe','夜航三关结果接入',LEGS.map(x=>`${x.label} ${x.result}`).join(' · '));}
    if(phase==='inspect'){s.status='发现跨关关联';log(s,'warn','发现跨关故障链','开服重试抬高广播积压，灰度列车的第二站又延长了恢复时间。');}
    if(phase==='budget'){
      if(s.scenario==='retry'||s.scenario==='mixed')return ask(s,'budget','重试预算需要分配','当前预算只够做一次安全重试。优先恢复哪一关？',[{id:'gate',label:'先保开服',note:'把预算给登录入口，避免重试风暴扩大。'},{id:'rail',label:'先保灰度',note:'让列车回到可观测的第二站。'}]);
      s.status='预算保持';log(s,'safe','重试预算未消耗','本次事故先走检查点回滚，不增加请求量。');
    }
    if(phase==='checkpoint'){s.checkpoint='night-03';s.status='检查点已保存';s.legs.forEach(x=>x.state='checkpoint');log(s,'checkpoint','跨关检查点落盘','保存三关结果、预算 2 点和广播可用性，后续回滚可以回到同一份上下文。');}
    if(phase==='rollback'){
      if(s.scenario==='rollback'||s.scenario==='mixed')return ask(s,'rollback','需要选择回滚边界','第二关的积压已经影响第三关灰度。回到哪一关，才能保留已确认结果？',[{id:'radio',label:'回滚到第二关',note:'保留开服结果，重做广播和灰度。'},{id:'all',label:'三关全部回滚',note:'上下文最干净，但会浪费第一关结果。'}]);
      s.status='无需回滚';log(s,'safe','检查点无需回滚','三关结果在预算范围内，直接进入收敛。');
    }
    if(phase==='converge'){s.legs.forEach(x=>x.state='converged');s.completed=true;s.phase='success';s.status='跨关状态已收敛';log(s,'win','三关最终收敛','开服可用、广播积压清零、灰度回到 18%，同一检查点下没有重复重试。');}
    s.index++;return clone(s);
  }
  function decide(s,choice){
    if(s.phase!=='decision'||!s.decision)return clone(s);const id=s.decision.id;s.decision=null;s.phase='running';
    if(id==='budget'){if(s.budget<=0)return fail(s,'重试预算耗尽','没有预算可以继续制造请求。');s.budget--;s.spent++;s.status=choice==='gate'?'开服重试已限额':'灰度重试已限额';log(s,'recover','预算分配完成',`本次把 1 点预算交给${choice==='gate'?'开服入口':'灰度列车'}，剩余 ${s.budget} 点。`);}
    if(id==='rollback'){s.rollbackTo=choice;s.status=choice==='radio'?'回滚到第二关':'三关一起回滚';s.legs.forEach((x,i)=>{if(choice==='radio'&&i>0)x.state='replay';if(choice==='all')x.state='replay';});log(s,'checkpoint','检查点回滚完成',choice==='radio'?'保留第一关放行结果，重做广播和灰度。':'三关回到同一检查点，重新验证所有结果。');}
    return clone(s);
  }
  function reset(scenario='mixed'){return makeState(scenario);}
  function validate(s){return !!s&&Number.isInteger(s.cursor)&&s.events.every(e=>Number.isInteger(e.seq));}
  window.AmaoCrossIncidentEngine=Object.freeze({LEGS,PHASES,SCENARIOS,makeState,step,decide,reset,validate,clone});
})();
