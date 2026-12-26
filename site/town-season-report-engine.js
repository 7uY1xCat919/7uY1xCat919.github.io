(function(root){'use strict';
const seasons=[
 {id:'spring',name:'春季 01',label:'灯会前夜',summary:'把三条路线的夜班交接压成一份可回看的季报。',routes:[
  {id:'spring-night',shift:'夜班 03',label:'数据桥 → 控制室',health:94,alerts:1,recovery:12,evidence:91,next:'值班控制室',href:'./town-control-room.html',trend:[88,90,92,94],advice:'保持检查点同步，下一班继续观察控制室。'},
  {id:'spring-day',shift:'白班 01',label:'控制室 → 归档馆',health:89,alerts:2,recovery:18,evidence:84,next:'路线归档馆',href:'./town-route-archive.html',trend:[82,84,87,89],advice:'补齐两条回放证据，再把归档交给下一班。'},
  {id:'spring-late',shift:'夜班 02',label:'归档馆 → 下一站',health:86,alerts:3,recovery:24,evidence:78,next:'交接台',href:'./town-handoff.html',trend:[79,81,83,86],advice:'缩短恢复耗时，下一季优先演练交接台。'}]},
 {id:'summer',name:'夏季 02',label:'潮汐高峰',summary:'并发变高以后，健康度和恢复窗口是否仍能撑住？',routes:[
  {id:'summer-night',shift:'夜班 03',label:'控制室 → 数据桥',health:91,alerts:2,recovery:15,evidence:88,next:'小镇数据桥',href:'./town-data-bridge.html',trend:[86,87,89,91],advice:'维持值班密度，继续收集数据桥证据。'},
  {id:'summer-day',shift:'白班 01',label:'路线编辑 → 控制室',health:84,alerts:3,recovery:22,evidence:76,next:'值班控制室',href:'./town-control-room.html',trend:[80,78,82,84],advice:'先修复编辑器交接的告警，再推进下一次放流。'},
  {id:'summer-late',shift:'夜班 02',label:'归档馆 → 路线图',health:81,alerts:4,recovery:29,evidence:72,next:'小镇线路图',href:'./town-route.html',trend:[77,79,78,81],advice:'把历史归档转成路线图证据，降低下一班认知成本。'}]},
 {id:'autumn',name:'秋季 03',label:'收束演练',summary:'把前两季的异常和恢复结果收束成下一站建议。',routes:[
  {id:'autumn-night',shift:'夜班 03',label:'数据桥 → 交接台',health:96,alerts:1,recovery:10,evidence:95,next:'交接台',href:'./town-handoff.html',trend:[90,92,94,96],advice:'当前路线稳定，可把交接台作为下一季起点。'},
  {id:'autumn-day',shift:'白班 01',label:'控制室 → 路线编辑',health:92,alerts:1,recovery:14,evidence:90,next:'路线编辑器',href:'./town-route-editor.html',trend:[86,88,90,92],advice:'保留当前恢复节奏，下一站可以进入编辑器。'},
  {id:'autumn-late',shift:'夜班 02',label:'交接台 → 下一站',health:88,alerts:2,recovery:19,evidence:86,next:'路线闭环台',href:'./town-route-loop.html',trend:[80,83,86,88],advice:'完成最后一条证据后，回到路线闭环台归档。'}]}
].map(season=>Object.freeze({...season,routes:Object.freeze(season.routes.map(route=>Object.freeze({...route,trend:Object.freeze(route.trend)})))}));
function seasonById(id){return seasons.find(item=>item.id===id)||seasons[0]}
function routeById(state,id){return seasonById(state.seasonId).routes.find(item=>item.id===id)||seasonById(state.seasonId).routes[0]}
function createState(seasonId=seasons[0].id){const season=seasonById(seasonId);return{seasonId:season.id,routeId:season.routes[0].id,anomaly:false,recovered:false,archived:false,snapshots:[],archives:[],notice:'选择班次开始生成季报。',tick:0}}
function current(state){return routeById(state,state.routeId)}
function metrics(state){const route=current(state);return{health:Math.max(0,route.health-(state.anomaly?27:0)+(state.recovered?3:0)+(state.archived?2:0)),alerts:route.alerts+(state.anomaly?1:0),recovery:route.recovery+(state.anomaly?8:0)-(state.recovered?6:0),evidence:Math.min(100,route.evidence+(state.recovered?5:0)+(state.archived?3:0))}}
function phase(state){if(state.archived)return'已归档';if(state.anomaly)return'异常中';if(state.recovered)return'已恢复';return'观测中'}
function reduce(state,action){
 if(action.type==='season'){const season=seasonById(action.id);const fresh=createState(season.id);return{...fresh,snapshots:state.snapshots,archives:state.archives,notice:'已切换到 '+season.name+' · '+season.label+'。'}}
 if(action.type==='route'){const season=seasonById(state.seasonId);const route=season.routes.find(item=>item.id===action.id)||season.routes[0];return{...createState(season.id),routeId:route.id,snapshots:state.snapshots,archives:state.archives,notice:'已切换到 '+route.shift+'，开始生成这条班次的季报。'}}
 if(action.type==='inject'){if(state.archived)return{...state,notice:'季报已经归档，请重置班次后再注入异常。'};if(state.anomaly)return{...state,notice:'当前异常尚未恢复。'};return{...state,anomaly:true,recovered:false,notice:'已注入一次班次异常，健康度和恢复窗口暂时下降。'}}
 if(action.type==='recover'){if(!state.anomaly)return{...state,notice:'当前没有待恢复异常。'};return{...state,anomaly:false,recovered:true,notice:'已恢复到当前检查点，恢复耗时和证据覆盖已更新。'}}
 if(action.type==='snapshot'){const m=metrics(state),route=current(state),item={season:seasonById(state.seasonId).name,shift:route.shift,health:m.health,recovery:m.recovery,evidence:m.evidence,at:'T+'+String(state.tick+state.snapshots.length+1).padStart(2,'0')};return{...state,snapshots:[...state.snapshots,item],tick:state.tick+1,notice:'已保存当前观测快照，可在季报历史中复核。'}}
 if(action.type==='archive'){if(state.archived)return{...state,notice:'季报归档保持幂等，历史中已有这一条记录。'};if(state.anomaly)return{...state,notice:'请先恢复异常，再归档季报。'};const m=metrics({...state,archived:true}),route=current(state),item={season:seasonById(state.seasonId).name,shift:route.shift,label:route.label,health:m.health,recovery:m.recovery,evidence:m.evidence,at:'T+'+String(state.tick+1).padStart(2,'0')};return{...state,archived:true,archives:[...state.archives,item],tick:state.tick+1,notice:'已归档 '+route.shift+' 季报，下一站建议已准备。'}}
 if(action.type==='reset')return{...createState(state.seasonId),routeId:state.routeId,snapshots:state.snapshots,archives:state.archives,notice:'班次已重置，季报历史和观测快照仍保留。'};
 return state
}
function validate(){if(seasons.length!==3||seasons.some(item=>item.routes.length!==3))throw Error('季报数据不完整');if(new Set(seasons.map(item=>item.id)).size!==3)throw Error('季节 id 重复');return true}
root.TownSeasonReportEngine=Object.freeze({seasons,seasonById,routeById,createState,current,metrics,phase,reduce,validate})
})(typeof window==='undefined'?globalThis:window);
