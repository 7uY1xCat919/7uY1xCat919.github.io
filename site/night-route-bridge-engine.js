(() => {
  'use strict';
  const STATIONS = Object.freeze([
    {id:'core',title:'小镇中枢',lane:'小镇',detail:'接收夜航结果，建立返回路线。'},
    {id:'bus',title:'事件总线',lane:'服务端',detail:'把潮汐船闸的放行结果传给下一站。'},
    {id:'handoff',title:'跨服交接台',lane:'服务端',detail:'检查船队回执和护盾交接。'},
    {id:'snapshot',title:'状态快照',lane:'客户端',detail:'把追光渡口的预测结果收敛到小镇。'},
    {id:'ruleset',title:'规则集发布台',lane:'策划',detail:'把星愿灯市的灯油和排期锁定。'},
    {id:'dispatch',title:'小镇调度台',lane:'小镇',detail:'发布三关结果和下一次恢复检查点。'}
  ]);
  const LOGS = Object.freeze([
    {id:'fleet',title:'潮汐船闸',station:'bus',copy:'服务端放行',scoreKey:'fleet'},
    {id:'glide',title:'追光渡口',station:'snapshot',copy:'客户端追光',scoreKey:'glide'},
    {id:'fair',title:'星愿灯市',station:'ruleset',copy:'策划排期',scoreKey:'fair'},
    {id:'return',title:'回到小镇',station:'dispatch',copy:'三关结果汇总',scoreKey:null}
  ]);
  const LINKS = Object.freeze([['core','bus'],['bus','handoff'],['handoff','snapshot'],['snapshot','ruleset'],['ruleset','dispatch'],['dispatch','core']].map(([from,to])=>({from,to})));
  function normalizeResults(results){ return {fleet:results?.fleet?{stars:Number(results.fleet.stars)||1,score:Number(results.fleet.score)||0}:null,glide:results?.glide?{stars:Number(results.glide.stars)||1,score:Number(results.glide.score)||0}:null,fair:results?.fair?{stars:Number(results.fair.stars)||1,score:Number(results.fair.score)||0}:null}; }
  function createState(results){ return {results:normalizeResults(results),active:'core',fault:null,checkpoint:0,history:[{type:'ready',text:'夜航桥已接通，等待三关结果。'}]}; }
  function clone(s){ return {results:normalizeResults(s.results),active:s.active,fault:s.fault?{...s.fault}:null,checkpoint:s.checkpoint,history:s.history.map(x=>({...x}))}; }
  function station(id){ return STATIONS.find(x=>x.id===id)||STATIONS[0]; }
  function stageDone(key,s){ return Boolean(s.results[key]); }
  function status(id,s){ if(s.fault?.station===id)return 'failed'; if(id==='core')return 'done'; if(id==='dispatch')return Object.values(s.results).some(Boolean)?'active':'locked'; if(id==='bus'||id==='handoff')return stageDone('fleet',s)?'done':'locked'; if(id==='snapshot')return stageDone('glide',s)?'done':'locked'; if(id==='ruleset')return stageDone('fair',s)?'done':'locked'; return 'locked'; }
  function view(s){ return {active:station(s.active),stations:STATIONS.map(n=>({...n,status:status(n.id,s)})),logs:LOGS.map(l=>({...l,result:l.scoreKey?s.results[l.scoreKey]:null})),fault:s.fault?{...s.fault}:null,checkpoint:s.checkpoint,history:s.history.map(x=>({...x}))}; }
  function select(s,id){const n=clone(s);if(STATIONS.some(x=>x.id===id))n.active=id;return n;}
  function fromLog(s,id){const log=LOGS.find(x=>x.id===id);return log?select(s,log.station):s;}
  function injectFault(s){const n=clone(s);if(n.fault)return n;const target=n.active==='core'?'bus':n.active;n.fault={station:target,reason:`${station(target).title}收到了夜航故障，路线暂时中断。`};n.history.unshift({type:'fault',text:n.fault.reason});return n;}
  function recover(s){const n=clone(s);if(!n.fault){n.history.unshift({type:'noop',text:'当前没有需要恢复的夜航故障。'});return n;}const old=n.fault.station;n.fault=null;n.active='core';n.checkpoint=Math.max(0,n.checkpoint-1);n.history.unshift({type:'recover',text:`已从${station(old).title}退回检查点，夜航路线重新可用。`});return n;}
  function advance(s){const n=clone(s);if(n.fault)return n;const i=STATIONS.findIndex(x=>x.id===n.active);n.active=STATIONS[(i+1)%STATIONS.length].id;n.checkpoint=Math.min(5,n.checkpoint+1);n.history.unshift({type:'move',text:`路线指向${station(n.active).title}，检查点 CP-0${n.checkpoint+1}。`});return n;}
  function validate(s){return Boolean(s&&STATIONS.some(x=>x.id===s.active)&&s.results&&Number.isInteger(s.checkpoint)&&Array.isArray(s.history));}
  window.NightRouteBridgeEngine=Object.freeze({STATIONS,LOGS,LINKS,normalizeResults,createState,clone,station,status,view,select,fromLog,injectFault,recover,advance,validate});
})();
