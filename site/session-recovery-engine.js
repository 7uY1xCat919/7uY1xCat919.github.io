(() => {'use strict';
const SNAPSHOTS=[
 {id:'night03',label:'夜班 03 · 灯会开幕',revision:8,cursor:42,checkpoint:'cp-n03',source:'小镇控制室',status:'稳定',events:18,publicFields:['sessionId','revision','checkpoint','route']},
 {id:'night02',label:'夜班 02 · 交接中断',revision:7,cursor:38,checkpoint:'cp-n02',source:'值班交接广场',status:'需恢复',events:16,publicFields:['sessionId','revision','checkpoint','route']},
 {id:'day01',label:'白班 01 · 数据桥试跑',revision:6,cursor:31,checkpoint:'cp-d01',source:'小镇数据桥',status:'可回放',events:14,publicFields:['sessionId','revision','checkpoint','route']}
];
const clone=v=>JSON.parse(JSON.stringify(v));
function makeState(){return{phase:'idle',selected:'night03',snapshot:null,baseline:null,missing:0,merged:false,verified:false,rollbackReason:'—',history:[]}}
function log(s,title,copy,kind='info'){s.history.unshift({title,copy,kind});s.history=s.history.slice(0,10)}
function choose(s,id){const snap=SNAPSHOTS.find(x=>x.id===id)||SNAPSHOTS[0];s.selected=snap.id;s.snapshot=clone(snap);s.baseline=clone(snap);s.phase='loaded';s.missing=0;s.merged=false;s.verified=false;s.rollbackReason='—';log(s,'载入快照',`${snap.label} · revision ${snap.revision} · ${snap.checkpoint}`);return s}
function inject(s){if(!s.snapshot)return s;s.missing=2;s.merged=false;s.verified=false;s.phase='gap';log(s,'注入丢失事件',`游标 ${s.snapshot.cursor} 后缺少 2 个公开事件，等待恢复策略。`,'bad');return s}
function merge(s){if(!s.snapshot||!s.missing)return s;s.snapshot.events+=s.missing;s.snapshot.cursor+=s.missing;s.snapshot.revision+=1;s.snapshot.checkpoint=`cp-r${String(s.snapshot.revision).padStart(2,'0')}`;s.missing=0;s.merged=true;s.phase='merged';s.rollbackReason='—';log(s,'合并缺失事件',`补齐事件后推进到 revision ${s.snapshot.revision}，检查点更新为 ${s.snapshot.checkpoint}。`,'good');return s}
function rollback(s){if(!s.snapshot)return s;const from=s.snapshot.revision;const snap=SNAPSHOTS.find(x=>x.id===s.selected)||SNAPSHOTS[0];s.snapshot=clone(snap);s.missing=0;s.merged=false;s.verified=false;s.phase='rolled-back';s.rollbackReason=`恢复 ${snap.checkpoint}，放弃 revision ${from} 的未确认变化`;log(s,'回退到检查点',`${snap.label} 已恢复，未确认事件已隔离。`,'warn');return s}
function verify(s){if(!s.snapshot)return s;s.verified=s.missing===0;s.phase=s.verified?'verified':'blocked';log(s,s.verified?'公开字段验证通过':'公开字段仍被阻断',s.verified?'sessionId、revision、checkpoint 和 route 均在公开允许范围内。':'先处理缺失事件，再进行公开字段验证。',s.verified?'good':'bad');return s}
window.SessionRecoveryEngine=Object.freeze({SNAPSHOTS,makeState,choose,inject,merge,rollback,verify,reset:makeState});
})();

