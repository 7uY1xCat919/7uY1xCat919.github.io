(() => {
  'use strict';
  const STATIONS=Object.freeze([
    {id:'core',title:'小镇中枢',lane:'小镇',detail:'建立轮次和恢复检查点',x:13,y:52},
    {id:'bus',title:'事件总线',lane:'服务端',detail:'接住夜航事实',x:31,y:22},
    {id:'handoff',title:'跨服交接台',lane:'服务端',detail:'核对回执和归属',x:50,y:22},
    {id:'snapshot',title:'状态快照',lane:'客户端',detail:'合并预测差分',x:50,y:78},
    {id:'ruleset',title:'规则集发布台',lane:'策划',detail:'锁定灯市规则',x:70,y:78},
    {id:'dispatch',title:'小镇调度台',lane:'小镇',detail:'发布恢复摘要',x:87,y:48}
  ]);
  const STAGES=Object.freeze([
    {id:'fleet',title:'潮汐船闸',lane:'服务端',needs:['bus','handoff'],copy:'放行结果需要事件总线和交接台连通。'},
    {id:'glide',title:'追光渡口',lane:'客户端',needs:['handoff','snapshot'],copy:'追光结果需要回执进入状态快照。'},
    {id:'fair',title:'星愿灯市',lane:'策划',needs:['snapshot','ruleset','dispatch'],copy:'灯市结果需要快照、规则和调度台闭环。'}
  ]);
  const DEFAULT_ROUTES=Object.freeze([['core','bus'],['bus','handoff'],['handoff','snapshot'],['snapshot','ruleset'],['ruleset','dispatch']].map(([from,to])=>({from,to})));
  function createState(){return{routes:DEFAULT_ROUTES.map(x=>({...x})),selected:[],fault:null,checkpoint:0,history:[{type:'ready',text:'编辑器已打开，当前是默认夜航路线。'}]};}
  function clone(s){return{routes:s.routes.map(x=>({...x})),selected:[...s.selected],fault:s.fault?{...s.fault}:null,checkpoint:s.checkpoint,history:s.history.map(x=>({...x}))};}
  function station(id){return STATIONS.find(x=>x.id===id)||STATIONS[0];}
  function edgeKey(a,b){return `${a}>${b}`;}
  function hasEdge(s,a,b){return s.routes.some(x=>x.from===a&&x.to===b);}
  function outgoing(s,id){return s.routes.filter(x=>x.from===id);}
  function reachable(s,start,end){const seen=new Set([start]),q=[start];while(q.length){const id=q.shift();if(id===end)return true;for(const edge of outgoing(s,id)){if(!seen.has(edge.to)){seen.add(edge.to);q.push(edge.to);}}}return false;}
  function select(s,id){const n=clone(s);if(!STATIONS.some(x=>x.id===id))return n;const i=n.selected.indexOf(id);if(i>=0)n.selected.splice(i,1);else{if(n.selected.length>=2)n.selected.shift();n.selected.push(id);}return n;}
  function connect(s,from,to){const n=clone(s);if(!from||!to||from===to)return n;const i=n.routes.findIndex(x=>x.from===from&&x.to===to);if(i>=0){n.routes.splice(i,1);n.history.unshift({type:'edit',text:`已断开 ${station(from).title} → ${station(to).title}。`});}else{n.routes.push({from,to});n.history.unshift({type:'edit',text:`已连接 ${station(from).title} → ${station(to).title}。`});}n.checkpoint=Math.min(5,n.checkpoint+1);return n;}
  function stageStatus(s,stage){const connected=stage.needs.every((id,index)=>index===0?reachable(s,'core',id):reachable(s,stage.needs[index-1],id));if(s.fault&&stage.needs.includes(s.fault.station))return'fault';return connected?'ready':'blocked';}
  function impact(s){return STAGES.map(stage=>({...stage,status:stageStatus(s,stage)}));}
  function injectFault(s){const n=clone(s);if(n.fault)return n;const target=n.selected[0]||'handoff';n.fault={station:target,reason:`${station(target).title}故障，经过它的夜航路线被标记。`};n.history.unshift({type:'fault',text:n.fault.reason});return n;}
  function recover(s){const n=clone(s);if(!n.fault){n.history.unshift({type:'noop',text:'当前没有故障需要恢复。'});return n;}const old=n.fault.station;n.fault=null;n.selected=[];n.checkpoint=Math.max(0,n.checkpoint-1);n.history.unshift({type:'recover',text:`已从${station(old).title}回到检查点 CP-0${n.checkpoint+1}。`});return n;}
  function reset(){return createState();}
  function view(s){return{stations:STATIONS.map(x=>({...x,selected:s.selected.includes(x.id),fault:s.fault?.station===x.id})),routes:s.routes.map(x=>({...x})),impact:impact(s),selected:[...s.selected],fault:s.fault?{...s.fault}:null,checkpoint:`CP-0${s.checkpoint+1}`,history:s.history.map(x=>({...x}))};}
  function validate(s){return Boolean(s&&Array.isArray(s.routes)&&Array.isArray(s.selected)&&Number.isInteger(s.checkpoint)&&s.checkpoint>=0&&s.history.length);}
  window.TownRouteEditorEngine=Object.freeze({STATIONS,STAGES,DEFAULT_ROUTES,createState,clone,station,edgeKey,hasEdge,outgoing,reachable,select,connect,stageStatus,impact,injectFault,recover,reset,view,validate});
})();
