(function(root){'use strict';
const shifts=[
 {id:'night03',shift:'夜班 03',label:'数据桥 → 控制室',summary:'夜班入口告警集中在数据桥，恢复后交给控制室继续观察。',health:93,evidence:92,recovery:12,next:'值班控制室',href:'./town-control-room.html',stations:['数据桥','控制室','归档馆'],root:'数据桥游标落后',owner:'阿灰'},
 {id:'day01',shift:'白班 01',label:'控制室 → 路线编辑',summary:'白班需要把控制室的恢复证据交给路线编辑，再进入交接台。',health:88,evidence:85,recovery:18,next:'路线编辑器',href:'./town-route-editor.html',stations:['控制室','路线编辑','交接台'],root:'检查点交接缺口',owner:'阿铃'},
 {id:'night02',shift:'夜班 02',label:'归档馆 → 路线闭环',summary:'夜班收束历史归档，重点确认下一站入口和回滚边界。',health:86,evidence:80,recovery:24,next:'路线闭环台',href:'./town-route-loop.html',stations:['归档馆','路线桥','路线闭环'],root:'归档事件重复',owner:'阿青'}
].map(item=>Object.freeze(item));
function shiftById(id){return shifts.find(item=>item.id===id)||shifts[0]}
function createState(id=shifts[0].id){const s=shiftById(id);return{shiftId:s.id,incident:false,isolated:false,recovered:false,archived:false,snapshots:[],archives:[],notice:'选择班次开始值班。',tick:0}}
function current(state){return shiftById(state.shiftId)}
function metrics(state){const s=current(state);return{health:Math.max(0,s.health-(state.incident?24:0)+(state.isolated?8:0)+(state.recovered?4:0)+(state.archived?2:0)),evidence:Math.min(100,s.evidence+(state.isolated?4:0)+(state.recovered?7:0)+(state.archived?2:0)),recovery:state.recovered?Math.max(4,s.recovery-7):s.recovery+(state.incident?9:0),impact:state.incident?(state.isolated?'已隔离':'扩大中'):(state.recovered?'已恢复':'无')}}
function phase(state){if(state.archived)return'已归档';if(state.incident&&!state.isolated)return'事故中';if(state.incident&&state.isolated)return'已隔离';if(state.recovered)return'已恢复';return'值班中'}
function reduce(state,action){
 if(action.type==='shift'){const fresh=createState(action.id);return{...fresh,snapshots:state.snapshots,archives:state.archives,notice:'已切换到 '+shiftById(action.id).shift+'，开始值班。'}}
 if(action.type==='inject'){if(state.archived)return{...state,notice:'事故已归档，请重置班次后再注入。'};if(state.incident)return{...state,notice:'当前事故仍在处理中。'};return{...state,incident:true,isolated:false,recovered:false,notice:'事故已注入，先定位根因，再决定隔离或恢复。'}}
 if(action.type==='isolate'){if(!state.incident)return{...state,notice:'当前没有待处理事故。'};if(state.isolated)return{...state,notice:'事故已经隔离，等待恢复检查点。'};return{...state,isolated:true,notice:'已隔离影响站点，值班范围恢复可控。'}}
 if(action.type==='recover'){if(!state.incident||!state.isolated)return{...state,notice:'请先注入事故并完成隔离。'};return{...state,incident:false,recovered:true,notice:'已从检查点恢复，下一站可以继续接班。'}}
 if(action.type==='snapshot'){const m=metrics(state),s=current(state),item={at:'T+'+String(state.tick+1).padStart(2,'0'),shift:s.shift,phase:phase(state),health:m.health,evidence:m.evidence,impact:m.impact};return{...state,snapshots:[...state.snapshots,item],tick:state.tick+1,notice:'已保存值班快照，事故状态和公开证据均已记录。'}}
 if(action.type==='archive'){if(state.archived)return{...state,notice:'事故归档保持幂等，历史中已有此班次。'};if(state.incident)return{...state,notice:'请先隔离并恢复事故，再归档值班记录。'};const m=metrics({...state,archived:true}),s=current(state),item={at:'T+'+String(state.tick+1).padStart(2,'0'),shift:s.shift,label:s.label,health:m.health,evidence:m.evidence,recovery:m.recovery};return{...state,archived:true,archives:[...state.archives,item],tick:state.tick+1,notice:'已归档 '+s.shift+' 值班记录，下一站入口已准备。'}}
 if(action.type==='reset')return{...createState(state.shiftId),snapshots:state.snapshots,archives:state.archives,notice:'班次已重置，值班历史和快照仍保留。'};
 return state
}
function validate(){if(shifts.length!==3||new Set(shifts.map(s=>s.id)).size!==3||shifts.some(s=>s.stations.length<3))throw Error('值班数据不完整');return true}
root.TownIncidentDeskEngine=Object.freeze({shifts,shiftById,createState,current,metrics,phase,reduce,validate})
})(typeof window==='undefined'?globalThis:window);
