(() => {
  'use strict';
  const STATIONS=Object.freeze([
    {id:'core',title:'小镇中枢',lane:'小镇',work:'阿猫冒险小镇',href:'./town.html#lantern',detail:'保存夜航路线和返回上下文。'},
    {id:'bus',title:'事件总线',lane:'服务端',work:'跨系统事件总线',href:'./bus.html',detail:'检查事件序号、目标和恢复状态。'},
    {id:'handoff',title:'跨服交接台',lane:'服务端',work:'跨服迁移大作战',href:'./ferry.html',detail:'核对旧回执、代次和最终归属。'},
    {id:'snapshot',title:'状态快照',lane:'客户端',work:'同步回放桥',href:'./bridge.html',detail:'观察预测、回滚和资源重试。'},
    {id:'ruleset',title:'规则集发布台',lane:'策划',work:'跨系统发布编排',href:'./release.html',detail:'锁定规则、灰度和回滚窗口。'},
    {id:'dispatch',title:'小镇调度台',lane:'小镇',work:'小镇调度台',href:'./dispatch.html',detail:'查看影响链和恢复演练。'}
  ]);
  const STAGES=Object.freeze([
    {id:'fleet',title:'潮汐船闸',needs:['bus','handoff']},
    {id:'glide',title:'追光渡口',needs:['handoff','snapshot']},
    {id:'fair',title:'星愿灯市',needs:['snapshot','ruleset','dispatch']}
  ]);
  function createState(context={}){return{station:context.station&&STATIONS.some(x=>x.id===context.station)?context.station:'core',checkpoint:Number.isInteger(context.checkpoint)?context.checkpoint:0,fault:null,source:context.source||'town',route:context.route||'default',history:[{type:'ready',text:'上下文台已打开，等待选择小镇站点。'}]};}
  function clone(s){return{station:s.station,checkpoint:s.checkpoint,fault:s.fault?{...s.fault}:null,source:s.source,route:s.route,history:s.history.map(x=>({...x}))};}
  function station(id){return STATIONS.find(x=>x.id===id)||STATIONS[0];}
  function select(s,id){const n=clone(s);if(STATIONS.some(x=>x.id===id)){n.station=id;n.history.unshift({type:'select',text:`已切换到${station(id).title}，可进入${station(id).work}。`});}return n;}
  function saveContext(s){const n=clone(s);n.history.unshift({type:'save',text:`已保存${station(n.station).title}的返回上下文，检查点 CP-0${n.checkpoint+1}。`});return n;}
  function injectFault(s){const n=clone(s);if(n.fault)return n;n.fault={station:n.station,reason:`${station(n.station).title}上下文出现故障，进入作品前先恢复检查点。`};n.history.unshift({type:'fault',text:n.fault.reason});return n;}
  function recover(s){const n=clone(s);if(!n.fault){n.history.unshift({type:'noop',text:'当前没有需要恢复的上下文故障。'});return n;}const old=n.fault.station;n.fault=null;n.checkpoint=Math.max(0,n.checkpoint-1);n.history.unshift({type:'recover',text:`已从${station(old).title}恢复到检查点 CP-0${n.checkpoint+1}。`});return n;}
  function impact(s){return STAGES.map(stage=>{const status=stage.needs.includes(s.station)?(s.fault?'fault':'focus'):'ready';return{...stage,status};});}
  function view(s){const current=station(s.station);return{current:{...current},checkpoint:`CP-0${s.checkpoint+1}`,source:s.source,route:s.route,fault:s.fault?{...s.fault}:null,impact:impact(s),history:s.history.map(x=>({...x})),stations:STATIONS.map(x=>({...x,selected:x.id===s.station,fault:s.fault?.station===x.id}))};}
  function serialize(s){return{station:s.station,checkpoint:s.checkpoint,source:s.source,route:s.route};}
  function validate(s){return Boolean(s&&STATIONS.some(x=>x.id===s.station)&&Number.isInteger(s.checkpoint)&&s.checkpoint>=0&&Array.isArray(s.history));}
  window.TownContextEngine=Object.freeze({STATIONS,STAGES,createState,clone,station,select,saveContext,injectFault,recover,impact,view,serialize,validate});
})();
