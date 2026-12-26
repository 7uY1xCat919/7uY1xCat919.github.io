(function(root){'use strict';
const routes=[
 {id:'night-03',shift:'夜班 03',label:'数据桥 → 控制室',summary:'检查状态快照与值班接手是否保持同一条证据链。',health:94,evidence:7,stations:[
  {id:'bridge',name:'小镇数据桥',role:'状态快照',href:'./town-data-bridge.html'},
  {id:'control',name:'值班控制室',role:'权威判断',href:'./town-control-room.html'},
  {id:'archive',name:'路线归档馆',role:'证据留存',href:'./town-route-archive.html'},
  {id:'handoff',name:'下一站入口',role:'班次交接',href:'./town-handoff.html'}]},
 {id:'day-01',shift:'白班 01',label:'控制室 → 归档馆',summary:'从恢复检查点开始，验证回放、归档和下一班接手。',health:89,evidence:6,stations:[
  {id:'control',name:'值班控制室',role:'恢复检查',href:'./town-control-room.html'},
  {id:'bridge',name:'小镇数据桥',role:'回放对照',href:'./town-data-bridge.html'},
  {id:'archive',name:'路线归档馆',role:'证据留存',href:'./town-route-archive.html'},
  {id:'command',name:'下一站入口',role:'指令交接',href:'./town-command.html'}]},
 {id:'night-02',shift:'夜班 02',label:'归档馆 → 下一站',summary:'从历史记录找出下一项任务，让责任和检查点继续向前。',health:86,evidence:5,stations:[
  {id:'archive',name:'路线归档馆',role:'历史记录',href:'./town-route-archive.html'},
  {id:'control',name:'值班控制室',role:'任务分派',href:'./town-control-room.html'},
  {id:'handoff',name:'交接台',role:'下一班',href:'./town-handoff.html'},
  {id:'route',name:'下一站入口',role:'继续探索',href:'./town-route.html'}]}
].map(route=>Object.freeze({...route,stations:Object.freeze(route.stations.map(Object.freeze))}));
function routeById(id){return routes.find(route=>route.id===id)||routes[0]}
function createState(routeId=routes[0].id){return{routeId:routeById(routeId).id,cursor:0,alert:false,alertCode:'',recovered:false,archived:false,history:[],snapshots:[],notice:'选择一条路线，开始观察班次健康度。',tick:0}}
function current(state){const route=routeById(state.routeId);return route.stations[Math.min(state.cursor,route.stations.length-1)]}
function next(state){const route=routeById(state.routeId);return route.stations[state.cursor+1]||null}
function phase(state){if(state.archived)return'已归档';if(state.alert)return'告警中';if(state.cursor>=routeById(state.routeId).stations.length-1)return'可收束';if(state.recovered)return'已恢复';return'观测中'}
function metrics(state){const route=routeById(state.routeId),progress=state.cursor/(route.stations.length-1);let health=route.health-Math.round(progress*9)-(state.alert?24:0)+(state.recovered?4:0)+(state.archived?3:0);let coverage=Math.min(100,route.evidence*8+Math.round(progress*35)+(state.recovered?12:0)+(state.archived?10:0));return{health:Math.max(0,health),coverage,openAlerts:state.alert?1:0,checkpoint:54+state.cursor*2,stationsDone:state.cursor+1,total:route.stations.length}}
function reduce(state,action){const route=routeById(state.routeId);if(action.type==='choose'){const fresh=createState(action.routeId);return{...fresh,history:state.history,snapshots:state.snapshots,notice:'已切换到 '+routeById(action.routeId).shift+'，从起点开始观测。'}}if(action.type==='inject'){if(state.archived)return{...state,notice:'该班次已经归档，请重置后再注入告警。'};if(state.alert)return{...state,notice:'告警已经存在，先恢复检查点。'};return{...state,alert:true,recovered:false,alertCode:'OBS-'+String(54+state.cursor),notice:'已注入 '+('OBS-'+String(54+state.cursor))+'，当前站暂停等待恢复。'}}if(action.type==='recover'){if(!state.alert)return{...state,notice:'当前没有告警，路线可以继续推进。'};return{...state,alert:false,recovered:true,notice:'已恢复到 '+current(state).name+' 检查点，证据覆盖已更新。'}}if(action.type==='advance'){if(state.archived)return{...state,notice:'该班次已归档。'};if(state.alert)return{...state,notice:'告警仍在当前站，请先恢复检查点。'};if(!next(state))return{...state,notice:'已经到达终点，可以收束归档。'};const cursor=state.cursor+1;return{...state,cursor,recovered:false,notice:'已推进到 '+route.stations[cursor].name+'，继续观察下一站。'}}if(action.type==='archive'){if(state.archived)return{...state,notice:'归档操作保持幂等，历史中已有记录。'};if(state.alert)return{...state,notice:'请先恢复告警，再收束班次。'};if(next(state))return{...state,notice:'还没有走完路线，先推进到下一站。'};const tick=state.tick+1,entry={shift:route.shift,label:route.label,at:'T+'+String(tick).padStart(2,'0'),health:metrics({...state,archived:true}).health};return{...state,archived:true,history:[...state.history,entry],tick,notice:'已收束 '+route.shift+'，路线健康度快照已归档。'}}if(action.type==='snapshot'){const m=metrics(state),item={shift:route.shift,station:current(state).name,health:m.health,coverage:m.coverage,at:'T+'+String(state.tick+state.snapshots.length+1).padStart(2,'0')};return{...state,snapshots:[...state.snapshots,item],notice:'已保存当前观测快照，可与下一站继续对照。'}}if(action.type==='reset')return{...createState(state.routeId),history:state.history,snapshots:state.snapshots,notice:'班次已重置，历史快照仍保留。'};return state}
function validate(){if(routes.length!==3||routes.some(route=>route.stations.length!==4))throw Error('观测路线数据不完整');if(new Set(routes.map(route=>route.id)).size!==routes.length)throw Error('路线 id 重复');return true}
root.TownObservatoryEngine=Object.freeze({routes,routeById,createState,current,next,phase,metrics,reduce,validate})
})(typeof window==='undefined'?globalThis:window);
