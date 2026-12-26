(function(root){'use strict';
const seasons=[
 {id:'spring',label:'春季',routes:[
  {id:'spring-night',shift:'夜班 03',name:'数据桥 → 控制室',health:94,evidence:91,next:'值班控制室',href:'./town-control-room.html',stations:['数据桥','控制室','归档馆'],advice:'保持检查点同步，适合稳态放流。'},
  {id:'spring-day',shift:'白班 01',name:'控制室 → 归档馆',health:89,evidence:84,next:'路线归档馆',href:'./town-route-archive.html',stations:['控制室','归档馆','交接台'],advice:'先补齐回放证据，再交给归档馆。'},
  {id:'spring-late',shift:'夜班 02',name:'归档馆 → 交接台',health:86,evidence:78,next:'交接台',href:'./town-handoff.html',stations:['归档馆','交接台','下一站'],advice:'缩短恢复耗时，降低交接时的认知成本。'}]},
 {id:'summer',label:'夏季',routes:[
  {id:'summer-night',shift:'夜班 03',name:'控制室 → 数据桥',health:91,evidence:88,next:'小镇数据桥',href:'./town-data-bridge.html',stations:['控制室','数据桥','路线图'],advice:'并发高峰时优先保留数据桥检查点。'},
  {id:'summer-day',shift:'白班 01',name:'路线编辑 → 控制室',health:84,evidence:76,next:'值班控制室',href:'./town-control-room.html',stations:['路线编辑','控制室','归档馆'],advice:'先恢复编辑交接，再把计划交给控制室。'},
  {id:'summer-late',shift:'夜班 02',name:'归档馆 → 路线图',health:81,evidence:72,next:'小镇线路图',href:'./town-route.html',stations:['归档馆','路线图','交接台'],advice:'把历史归档转成可执行的路线图。'}]},
 {id:'autumn',label:'秋季',routes:[
  {id:'autumn-night',shift:'夜班 03',name:'数据桥 → 交接台',health:96,evidence:95,next:'交接台',href:'./town-handoff.html',stations:['数据桥','交接台','归档馆'],advice:'当前路线稳定，可作为下一季起点。'},
  {id:'autumn-day',shift:'白班 01',name:'控制室 → 路线编辑',health:92,evidence:90,next:'路线编辑器',href:'./town-route-editor.html',stations:['控制室','路线编辑','下一站'],advice:'保留当前恢复节奏，进入编辑器复盘。'},
  {id:'autumn-late',shift:'夜班 02',name:'交接台 → 闭环台',health:88,evidence:86,next:'路线闭环台',href:'./town-route-loop.html',stations:['交接台','闭环台','季报台'],advice:'完成最后一条证据后归档路线闭环。'}]}
].map(s=>Object.freeze({...s,routes:Object.freeze(s.routes.map(r=>Object.freeze(r)))}));
const strategies=[
 {id:'steady',label:'稳态放流',copy:'优先高健康度路线，保留完整检查点。'},
 {id:'evidence',label:'证据优先',copy:'优先证据覆盖高的路线，降低验收缺口。'},
 {id:'recovery',label:'恢复优先',copy:'优先恢复窗口短的路线，减少值班压力。'}
];
function seasonById(id){return seasons.find(s=>s.id===id)||seasons[0]}
function routeById(state,id){const s=seasonById(state.seasonId);return s.routes.find(r=>r.id===id)||s.routes[0]}
function score(route,strategy){if(strategy==='evidence')return route.evidence;if(strategy==='recovery')return 100-route.health+route.evidence-route.health+100-route.health;return route.health}
function createState(){return{seasonId:'spring',routeId:'spring-night',compareId:'spring-day',strategy:'steady',cursor:0,alert:false,recovered:false,snapshots:[],submitted:false,notice:'选择季节与班次，开始策划下一站。'}}
function current(state){return routeById(state,state.routeId)}
function compare(state){return routeById(state,state.compareId)}
function metrics(state,route){const r=route||current(state);const penalty=state.alert?22:0;const bonus=state.recovered?4:0;return{health:Math.max(0,r.health-penalty+bonus),evidence:Math.min(100,r.evidence+(state.recovered?5:0)),recovery:Math.max(6,Math.round((100-r.health)/2)+(state.alert?9:0)-(state.recovered?5:0))}}
function phase(state){if(state.submitted)return'已提交';if(state.alert)return'告警中';if(state.recovered)return'已恢复';return'策划中'}
function reduce(state,a){
 if(a.type==='season'){const s=seasonById(a.id);return{...state,seasonId:s.id,routeId:s.routes[0].id,compareId:s.routes[1].id,alert:false,recovered:false,submitted:false,cursor:0,notice:s.label+'季路线已切换，重新选择下一站策略。'}}
 if(a.type==='route'){const s=seasonById(state.seasonId);const r=s.routes.find(x=>x.id===a.id)||s.routes[0];const other=s.routes.find(x=>x.id!==r.id)||r;return{...state,routeId:r.id,compareId:other.id,alert:false,recovered:false,submitted:false,cursor:0,notice:'主路线已切换为 '+r.shift+'，可与另一条路线比较。'}}
 if(a.type==='compare'){return{...state,compareId:a.id,notice:'对照路线已切换，可比较健康度和证据覆盖。'}}
 if(a.type==='strategy'){return{...state,strategy:a.id,notice:'已选择'+(strategies.find(x=>x.id===a.id)||strategies[0]).label+'，下一站入口将沿该策略生成。'}}
 if(a.type==='inject'){if(state.submitted)return{...state,notice:'路线计划已提交，请重置后再模拟告警。'};if(state.alert)return{...state,notice:'当前告警尚未恢复。'};return{...state,alert:true,recovered:false,notice:'已注入路线告警，下一站暂时冻结。'}}
 if(a.type==='recover'){if(!state.alert)return{...state,notice:'当前没有待恢复告警。'};return{...state,alert:false,recovered:true,notice:'已恢复到当前检查点，健康度和证据覆盖已更新。'}}
 if(a.type==='snapshot'){const r=current(state),m=metrics(state,r);return{...state,cursor:state.cursor+1,snapshots:[...state.snapshots,{season:seasonById(state.seasonId).label,route:r.shift,strategy:(strategies.find(x=>x.id===state.strategy)||strategies[0]).label,health:m.health,evidence:m.evidence,at:'T+'+String(state.cursor+1).padStart(2,'0')}],notice:'已保存策划快照，可回看本次路线选择。'}}
 if(a.type==='submit'){if(state.alert)return{...state,notice:'请先恢复告警，再提交路线计划。'};return{...state,submitted:true,cursor:state.cursor+1,notice:'路线计划已提交，下一站入口已准备好。'}}
 if(a.type==='reset')return{...createState(),snapshots:state.snapshots,notice:'策划已重置，历史快照仍保留。'}
 return state
}
function validate(){if(seasons.length!==3||seasons.some(s=>s.routes.length!==3))throw Error('路线数据不完整');if(strategies.length!==3)throw Error('策略数据不完整');return true}
root.TownRoutePlannerEngine=Object.freeze({seasons,strategies,seasonById,routeById,createState,current,compare,metrics,phase,score,reduce,validate})
})(typeof window==='undefined'?globalThis:window);
