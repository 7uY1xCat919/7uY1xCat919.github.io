(() => {
 'use strict';
 const EVENTS=Object.freeze([
  {seq:511,leg:'开服',kind:'ingress',title:'登录放行结果进入',detail:'92 位玩家已进入，8 位玩家仍在重试队列。',checkpoint:null},
  {seq:512,leg:'开服',kind:'retry',title:'重试预算申请',detail:'入口为 8 位玩家保留 1 点重试预算。',checkpoint:null},
  {seq:513,leg:'广播',kind:'ingress',title:'世界频道积压上报',detail:'广播积压 3 条，私聊通道仍然可用。',checkpoint:'night-01'},
  {seq:514,leg:'广播',kind:'checkpoint',title:'检查点 night-01 落盘',detail:'保存放行结果、积压数量和预算余额。',checkpoint:'night-01'},
  {seq:515,leg:'灰度',kind:'ingress',title:'列车进入第二站',detail:'灰度比例保持 18%，第二站出现一次超时。',checkpoint:null},
  {seq:516,leg:'灰度',kind:'retry',title:'跨关重试冲突',detail:'开服重试与灰度超时同时请求最后一点预算。',checkpoint:null},
  {seq:517,leg:'广播',kind:'rollback',title:'广播积压触发回滚边界',detail:'建议回到第二关，保留开服的已确认结果。',checkpoint:'night-02'},
  {seq:518,leg:'系统',kind:'checkpoint',title:'检查点 night-02 落盘',detail:'三关上下文、预算和回滚边界统一保存。',checkpoint:'night-02'},
  {seq:519,leg:'灰度',kind:'replay',title:'从 night-02 回放灰度',detail:'跳过已确认的登录结果，只补回灰度超时事件。',checkpoint:null},
  {seq:520,leg:'广播',kind:'replay',title:'积压回放完成',detail:'3 条广播按序补齐，没有生成第二份消息。',checkpoint:null},
  {seq:521,leg:'系统',kind:'verify',title:'跨关状态核对',detail:'开服可用、广播清零、灰度仍为 18%。',checkpoint:'night-03'},
  {seq:522,leg:'系统',kind:'converge',title:'最终收敛',detail:'客户端游标与服务端游标一致，恢复流程结束。',checkpoint:'night-03'},
 ]);
 const clone=v=>JSON.parse(JSON.stringify(v));
 function makeState(){return {index:-1,cursor:510,budget:3,spent:0,boundary:'radio',checkpoint:'night-01',phase:'ready',status:'待命',events:[],selected:null,converged:false,errors:[]};}
 function log(s,event){s.events.push(clone(event));s.cursor=event.seq;s.index=EVENTS.findIndex(e=>e.seq===event.seq);if(event.checkpoint)s.checkpoint=event.checkpoint;}
 function advance(s){if(s.converged)return clone(s);const next=EVENTS[s.index+1];if(!next)return converge(s);if(next.kind==='retry'&&s.budget===0){s.phase='blocked';s.status='预算已耗尽';s.errors.push('retry-budget');return clone(s);}if(next.kind==='retry'){s.budget--;s.spent++;}log(s,next);s.phase=next.kind==='converge'?'success':'running';s.status=next.title;if(next.kind==='converge')s.converged=true;return clone(s);}
 function rollback(s,target='night-02'){const keep=EVENTS.filter(e=>e.checkpoint===target||e.seq<=517);s.events=keep.map(clone);const last=s.events[s.events.length-1];s.index=EVENTS.findIndex(e=>e.seq===last.seq);s.cursor=last.seq;s.checkpoint=target;s.phase='running';s.status=`已回滚到 ${target}`;return clone(s);}
 function retry(s){if(s.budget<=0){s.phase='blocked';s.status='预算已耗尽';return clone(s);}s.budget--;s.spent++;s.phase='running';s.status='追加一次受控重试';return clone(s);}
 function converge(s){const last=EVENTS[EVENTS.length-1];log(s,last);s.phase='success';s.status='最终收敛';s.converged=true;return clone(s);}
 function select(s,seq){const event=EVENTS.find(e=>e.seq===seq);if(event)s.selected=clone(event);return clone(s);}
 function validate(s){return !!s&&s.cursor>=510&&s.events.every((e,i)=>i===0||e.seq>s.events[i-1].seq);}
 window.AmaoServerTimelineEngine=Object.freeze({EVENTS,makeState,advance,rollback,retry,converge,select,validate,clone});
})();
