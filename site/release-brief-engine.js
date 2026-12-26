/* 版本路线评审台的确定性评审引擎。 */
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.ReleaseBriefEngine=factory()})(typeof globalThis!=='undefined'?globalThis:this,function(){'use strict';
const VERSIONS=[
 {id:'v053',label:'V0.53 联动路线',summary:'跨作品会话、权威对照、小镇归档和公开质量证据。',risk:'跨页面状态较多，先核验同一会话的回滚边界。',base:{coverage:88,recovery:28,public:0,session:94,compare:92,archive:86}},
 {id:'v052',label:'V0.52 状态桥接',summary:'共享状态契约、回放观察、数据桥和发布质量。',risk:'适配器较多，需确认数据桥移动端和公开字段。',base:{coverage:94,recovery:24,public:0,session:90,compare:95,archive:90}},
 {id:'v051',label:'V0.51 观测与小镇',summary:'帧观测器、容量规划、维护窗口和小镇控制室。',risk:'入口已经增多，适合当作回滚基线。',base:{coverage:98,recovery:26,public:0,session:82,compare:90,archive:84}}
];
const GATES=[
 {id:'session',label:'会话联动',owner:'服务端',metric:'session',unit:'%',target:85,kind:'min',copy:'revision、检查点和事件游标在四类页面间保持一致。'},
 {id:'compare',label:'权威对照',owner:'客户端',metric:'compare',unit:'%',target:85,kind:'min',copy:'客户端预测和服务端权威快照有可复核的差异证据。'},
 {id:'archive',label:'路线归档',owner:'小镇',metric:'archive',unit:'%',target:85,kind:'min',copy:'前一站、下一站、告警和恢复点能回到同一条路线。'},
 {id:'export',label:'公开导出',owner:'质量',metric:'public',unit:'项',target:0,kind:'max',copy:'公开导出没有私人字段、内部路径或未批准内容。'},
 {id:'coverage',label:'证据覆盖',owner:'评审',metric:'coverage',unit:'%',target:85,kind:'min',copy:'四条证据链都有可操作入口和独立检查结果。'}
];
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
function normalize(raw={}){return{version:VERSIONS.some(v=>v.id===raw.version)?raw.version:'v053',coverage:Math.round(clamp(Number(raw.coverage)||85,60,100)),recovery:Math.round(clamp(Number(raw.recovery)||30,10,90)),public:Math.round(clamp(Number(raw.public)||0,0,3))}}
function assess(version='v053',raw={}){const cfg=normalize({...raw,version});const v=VERSIONS.find(x=>x.id===cfg.version)||VERSIONS[0];const rows=GATES.map(g=>{let value=v.base[g.metric];if(g.metric==='coverage')value=Math.min(value,cfg.coverage);if(g.metric==='recovery')value=Math.max(value,cfg.recovery);if(g.metric==='public')value=cfg.public;let pass=g.kind==='min'?value>=g.target:value<=g.target;return{...g,value,pass,status:pass?'通过':'阻断',risk:pass?'低':g.id==='export'?'高':'中'}});const blocked=rows.filter(r=>!r.pass);const score=Math.round(rows.reduce((sum,r)=>sum+(r.pass?20:0),0));const verdict=blocked.length===0?'可进入公开冒烟':blocked.length<=1?'需补证据':'阻断';const rollback=verdict==='可进入公开冒烟'?'保留联动检查点，进入公开冒烟和下一轮路线归档。':blocked.some(r=>r.id==='export')?'回退到上一个公开提交，先清理公开字段和入口。':'回到上一版稳定检查点，再重跑会话联动与移动端对照。';return{version:v,config:cfg,rows,blocked,score,verdict,rollback,checkedAt:'本地合成评审'}}
function makeState(){return{version:'v053',coverage:85,recovery:30,public:0,report:null,overrides:{},history:[]}}
function toggle(state,id){const next={...state,overrides:{...state.overrides}};next.overrides[id]=!next.overrides[id];return next}
function run(state){const report=assess(state.version,state);const rows=report.rows.map(row=>state.overrides[row.id]?({...row,pass:!row.pass,status:row.pass?'阻断':'通过',risk:row.pass?'高':'低'}):row);const blocked=rows.filter(r=>!r.pass);return{...state,report:{...report,rows,blocked,score:Math.round(rows.reduce((sum,r)=>sum+(r.pass?20:0),0)),verdict:blocked.length===0?'可进入公开冒烟':blocked.length<=1?'需补证据':'阻断'},history:[...state.history,{type:'run',detail:`${report.version.label} · ${blocked.length?'有阻断项':'全部通过'}`} ]}}
function save(state){if(!state.report)return state;return{...state,history:[...state.history,{type:'save',detail:`保存 ${state.report.version.label} · ${state.report.verdict}`} ]}}
function reset(){return makeState()}
return{VERSIONS,GATES,normalize,assess,makeState,toggle,run,save,reset};
});