(() => {
  'use strict';
  const STEPS = Object.freeze(['ingress','retry','dedupe','checkpoint','replay','converge']);
  const SCENARIOS = Object.freeze({
    loss:{label:'丢包重试',detail:'奖励事件在第一次投递后没有回执。',fault:'gap'},
    duplicate:{label:'重复请求',detail:'客户端重试带来同一幂等键的第二份请求。',fault:'duplicate'},
    crash:{label:'恢复点断线',detail:'写入检查点后，worker 在收敛前突然离线。',fault:'crash'},
  });
  const clone = v => JSON.parse(JSON.stringify(v));
  function makeState(scenario='loss') { return {scenario,phase:'ready',step:0,status:'待命',cursor:240,attempt:0,checkpoint:null,accepted:0,duplicate:0,events:[],decision:null,completed:false,errors:[]}; }
  function log(s,kind,title,detail) { s.cursor++; s.events.push({seq:s.cursor,kind,title,detail,attempt:s.attempt,checkpoint:s.checkpoint}); }
  function fail(s,title,detail) { s.phase='failed';s.status=title;s.errors.push(title);log(s,'fail',title,detail);return s; }
  function ask(s,id,title,detail,options) { s.phase='decision';s.status=title;s.decision={id,title,detail,options};log(s,'ask',title,detail);return s; }
  function step(s) {
    if(s.completed||s.phase==='failed'||s.phase==='decision') return clone(s);
    const phase=STEPS[s.step];
    if(phase==='ingress'){s.attempt=1;s.accepted=1;s.status='事件已进入';log(s,'safe','奖励事件进入流','event #241 已进入 worker 队列，等待可见性确认。');}
    if(phase==='retry'){
      if(s.scenario==='loss'){s.attempt=2;return ask(s,'retry','回执缺口','第一次投递没有回执。重试同一个幂等键，还是创建新事件？',[{id:'same',label:'重试原事件',note:'保留幂等键，等待原结果。'},{id:'new',label:'创建新事件',note:'会让奖励可能结算两次。'}]);}
      s.attempt=1;s.status='无需重试';log(s,'safe','投递回执正常','事件已有可见回执，继续检查重复和恢复状态。');
    }
    if(phase==='dedupe'){
      if(s.scenario==='duplicate') return ask(s,'dedupe','发现重复请求','event #241 和 #241-retry 使用同一个幂等键。',[{id:'accept-first',label:'保留第一次',note:'第二份只回放原结果。'},{id:'accept-both',label:'两份都入账',note:'会产生重复奖励。'}]);
      s.status='重复检查通过';log(s,'safe','幂等键检查通过','没有第二份写入，事件可以进入检查点。');
    }
    if(phase==='checkpoint'){s.checkpoint=`cp-${s.cursor}`;s.status='检查点已写入';log(s,'checkpoint','检查点已落盘',`${s.checkpoint} 保存了事件序号、幂等键和奖励结果。`);}
    if(phase==='replay'){
      if(s.scenario==='crash') return ask(s,'crash','worker 在收敛前离线','检查点已经存在，可以从最后确认的序号继续。',[{id:'resume',label:'从检查点恢复',note:'跳过已确认事件，继续回放。'},{id:'restart',label:'从头重放',note:'需要再次经过幂等检查。'}]);
      s.status='回放完成';log(s,'safe','回放通过检查','从检查点之后只补一条事件，没有重复发奖。');
    }
    if(phase==='converge'){s.status='状态已收敛';s.phase='success';s.completed=true;log(s,'win','客户端与服务端收敛','最终奖励为 1 份，事件游标和检查点一致。');}
    s.step++;return clone(s);
  }
  function decide(s,choice){
    if(s.phase!=='decision'||!s.decision)return clone(s);
    const id=s.decision.id;s.decision=null;s.phase='running';
    if(id==='retry'){if(choice==='same'){s.status='沿用原幂等键';log(s,'recover','重试原事件','第二次投递复用了 event #241 的幂等键。');}else return fail(s,'重复奖励风险','新建事件会绕过原幂等键，事故回放已拦截。');}
    if(id==='dedupe'){if(choice==='accept-first'){s.duplicate=1;s.status='重复已折叠';log(s,'recover','保留第一次结果','第二份请求只返回第一次的奖励结果。');}else return fail(s,'重复发奖','两份请求都写入了奖励，收敛条件不成立。');}
    if(id==='crash'){if(choice==='resume'){s.status='从检查点恢复';log(s,'checkpoint','恢复点接管 worker','从最后确认序号继续，已确认事件不会重新结算。');}else{s.status='从头回放';log(s,'recover','全量回放开始','每条事件重新经过幂等检查。');}}
    return clone(s);
  }
  function reset(scenario='loss'){return makeState(scenario);}
  function validate(s){return !!s&&Number.isInteger(s.cursor)&&s.cursor>=240&&Array.isArray(s.events)&&s.events.every(e=>Number.isInteger(e.seq));}
  window.AmaoIncidentEngine=Object.freeze({STEPS,SCENARIOS,makeState,step,decide,reset,validate,clone});
})();
