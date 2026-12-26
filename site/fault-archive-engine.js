(() => {
 'use strict';
 const ROUNDS=Object.freeze([
  {id:'night-01',revision:12,title:'第一轮 · 开服与广播',checkpoint:'cp-01',budget:3,spent:1,result:'稳定收敛',tone:'stable',events:8,recovered:'保留第一关结果，积压在检查点前清零。'},
  {id:'night-02',revision:13,title:'第二轮 · 灰度超时',checkpoint:'cp-02',budget:2,spent:2,result:'回滚后恢复',tone:'rollback',events:11,recovered:'回到第二关检查点，重新放行灰度列车。'},
  {id:'night-03',revision:14,title:'第三轮 · 跨关混合事故',checkpoint:'cp-03',budget:3,spent:1,result:'最终收敛',tone:'stable',events:12,recovered:'保留开服结果，广播与灰度从同一上下文回放。'},
  {id:'night-04',revision:15,title:'第四轮 · 预算见底',checkpoint:'cp-04',budget:1,spent:3,result:'暂停扩大',tone:'held',events:9,recovered:'没有继续制造请求，等待下一轮值班接手。'},
 ]);
 const clone=v=>JSON.parse(JSON.stringify(v));
 function makeState(){return {filter:'all',selected:'night-03',compare:[],phase:'ready',status:'待命',rollbackTarget:null,exercise:null};}
 function list(state){return state.filter==='all'?ROUNDS.slice():ROUNDS.filter(r=>r.tone===state.filter);}
 function select(state,id){if(ROUNDS.some(r=>r.id===id))state.selected=id;return clone(state);}
 function toggleCompare(state,id){if(!ROUNDS.some(r=>r.id===id))return clone(state);state.compare=state.compare.includes(id)?state.compare.filter(x=>x!==id):state.compare.length<2?[...state.compare,id]:[state.compare[1],id];return clone(state);}
 function filter(state,value){state.filter=value;return clone(state);}
 function rollback(state,id){const target=ROUNDS.find(r=>r.id===id);if(!target)return clone(state);state.rollbackTarget=id;state.phase='rollback';state.status=`回滚演练：${target.checkpoint}`;state.exercise={from:state.selected,to:id,revision:target.revision,checkpoint:target.checkpoint,kept:target.id==='night-02'?'保留第一轮放行结果':'保留已确认事件',replayed:target.events-3,final:target.result};return clone(state);}
 function validate(state){return !!state&&ROUNDS.length===4&&ROUNDS.every(r=>Number.isInteger(r.revision)&&r.checkpoint)&&Array.isArray(state.compare)&&state.compare.length<=2;}
 window.AmaoFaultArchiveEngine=Object.freeze({ROUNDS,makeState,list,select,toggleCompare,filter,rollback,validate,clone});
})();
