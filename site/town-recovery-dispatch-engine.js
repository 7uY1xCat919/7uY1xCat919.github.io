(function(root){'use strict';
const shifts=[
{id:'morning',shift:'晨班 01',title:'桥头集市',summary:'集市入口的冷藏柜告警影响三户居民，先安置再恢复供给。',safe:94,service:76,eta:16,next:'控制室',root:'冷藏柜心跳中断',residents:[['林家','三口家庭','需要临时早餐'],['药铺','两位老人','需要冷藏药品'],['渡口','四名船工','等待补给']],stations:['桥头集市','临时安置点','控制室','交接台'],href:'./town-control-room.html'},
{id:'afternoon',shift:'午班 02',title:'风车广场',summary:'风车广场的路线信号漂移，居民可先沿旧路回家，再修复导航。',safe:87,service:69,eta:22,next:'路线策划台',root:'路标游标漂移',residents:[['风车坊','五名工匠','需要旧路图'],['河岸屋','一户家庭','等待安全路线'],['广场摊','三位摊主','需要临时摊位']],stations:['风车广场','旧路口','路线策划台','交接台'],href:'./town-route-planner.html'},
{id:'evening',shift:'晚班 03',title:'灯塔码头',summary:'灯塔码头的夜航队列堆积，先把居民分流，再恢复下一班航线。',safe:82,service:61,eta:28,next:'夜航值班台',root:'航线队列积压',residents:[['灯塔屋','一名守塔人','需要备用电池'],['码头队','六名船工','等待分流'],['海风铺','两位商户','需要返程时间']],stations:['灯塔码头','分流广场','夜航值班台','交接台'],href:'./town-night-ops.html'}
].map(Object.freeze);
const plans=[
{id:'protect',label:'先护居民',copy:'优先安置居民，服务恢复会慢一些，但影响范围最小。',safe:8,service:-4,eta:5},
{id:'balanced',label:'平衡调度',copy:'安置和恢复交错推进，适合大多数班次。',safe:4,service:5,eta:0},
{id:'resume',label:'先恢复服务',copy:'先拉起关键服务，能缩短等待，但居民压力会上升。',safe:-4,service:10,eta:-6}
].map(Object.freeze);
function shiftById(id){return shifts.find(s=>s.id===id)||shifts[0]}
function planById(id){return plans.find(p=>p.id===id)||plans[1]}
function createState(id=shifts[0].id){return{shiftId:id,planId:'balanced',alert:false,sheltered:false,restored:false,dispatched:false,snapshots:[],log:[],notice:'选择班次和策略，开始调度。',tick:0}}
function current(s){return shiftById(s.shiftId)}
function plan(s){return planById(s.planId)}
function metrics(s){const b=current(s),p=plan(s);return{safe:Math.max(0,Math.min(100,b.safe+(s.alert?-14:0)+(s.sheltered?10:0)+(s.restored?4:0)+(s.dispatched?2:0)+p.safe)),service:Math.max(0,Math.min(100,b.service+(s.alert?-18:0)+(s.restored?29:0)+(s.dispatched?4:0)+p.service)),eta:Math.max(4,b.eta+(s.alert?8:0)+(s.sheltered?-2:0)+(s.restored?-7:0)+(s.dispatched?-3:0)+p.eta)}}
function phase(s){if(s.dispatched)return'已交接';if(s.restored)return'服务已恢复';if(s.sheltered)return'居民已安置';if(s.alert)return'告警处理中';return'准备调度'}
function steps(s){return[{key:'alert',label:'接收告警',copy:s.alert?'已记录根因':'等待服务告警',done:s.alert},{key:'sheltered',label:'安置居民',copy:s.sheltered?'影响范围可控':'选择安置方案',done:s.sheltered},{key:'restored',label:'恢复服务',copy:s.restored?'检查点已恢复':'等待恢复动作',done:s.restored},{key:'dispatched',label:'派发下一站',copy:s.dispatched?'交接包已生成':'完成后开放入口',done:s.dispatched}]}
function reduce(s,a){const b=current(s);if(a.type==='shift'){const fresh=createState(a.id);return{...fresh,notice:'已切换到 '+shiftById(a.id).shift+'，请重新安排调度。'}}if(a.type==='plan')return{...s,planId:a.id,notice:'已选择「'+planById(a.id).label+'」：'+planById(a.id).copy};if(a.type==='alert'){if(s.alert)return{...s,notice:'本班次告警已经接收，继续完成安置和恢复。'};return{...s,alert:true,log:['T+'+String(s.tick+1).padStart(2,'0')+' · 接收 '+b.root,...s.log],tick:s.tick+1,notice:'已接收服务告警，先执行居民安置。'}}if(a.type==='shelter'){if(!s.alert)return{...s,notice:'请先接收服务告警，再分配安置资源。'};if(s.sheltered)return{...s,notice:'居民已经安置，继续恢复服务。'};return{...s,sheltered:true,log:['T+'+String(s.tick+1).padStart(2,'0')+' · 居民已分流到临时安置点',...s.log],tick:s.tick+1,notice:'居民已安置，恢复服务检查点现在开放。'}}if(a.type==='restore'){if(!s.sheltered)return{...s,notice:'先完成居民安置，避免恢复时扩大影响。'};if(s.restored)return{...s,notice:'服务检查点已经恢复，可以准备交接。'};return{...s,restored:true,log:['T+'+String(s.tick+1).padStart(2,'0')+' · 恢复服务检查点',...s.log],tick:s.tick+1,notice:'服务已恢复，核对公开证明后派发下一站。'}}if(a.type==='dispatch'){if(!s.restored)return{...s,notice:'恢复服务后才能派发下一站。'};if(s.dispatched)return{...s,notice:'交接包已生成，保持幂等。'};return{...s,dispatched:true,log:['T+'+String(s.tick+1).padStart(2,'0')+' · 交接给 '+b.next,...s.log],tick:s.tick+1,notice:'下一站已派发，调度链闭环。'}}if(a.type==='snapshot'){const m=metrics(s);return{...s,snapshots:[...s.snapshots,{at:'T+'+String(s.tick+1).padStart(2,'0'),phase:phase(s),safe:m.safe,service:m.service,eta:m.eta}],tick:s.tick+1,notice:'已保存调度快照，可回看本班次的恢复顺序。'}}if(a.type==='reset')return{...createState(s.shiftId),snapshots:s.snapshots,log:s.log,notice:'班次已重置，历史快照和日志仍保留。'};return s}
function validate(){if(shifts.length!==3||plans.length!==3||shifts.some(s=>s.residents.length!==3))throw Error('调度样例不完整');return true}
root.TownRecoveryDispatchEngine=Object.freeze({shifts,plans,shiftById,planById,createState,current,plan,metrics,phase,steps,reduce,validate})
})(typeof window==='undefined'?globalThis:window);
