/* 发布质量台的确定性评审引擎。 */
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.ReleaseQualityEngine=factory()})(typeof globalThis!=='undefined'?globalThis:this,function(){'use strict';
const VERSIONS=[
 {id:'v051',label:'V0.51 观测与小镇',summary:'新增帧观测器、容量规划台、维护窗口和小镇控制室。',risk:'入口较多，需确认小镇承载页已进入公开清单。',base:{coverage:88,latency:42,recovery:26,privacy:100,links:100}},
 {id:'v050',label:'V0.50 冻结与交接',summary:'冻结窗口、回滚重演、预算审计和值班交接。',risk:'历史入口较多，适合做回归基线。',base:{coverage:94,latency:38,recovery:24,privacy:100,links:100}},
 {id:'v049',label:'V0.49 夜航收口',summary:'故障归档、版本回放、方案评审和兼容矩阵。',risk:'夜航工具链已经稳定，适合当作回滚点。',base:{coverage:98,latency:35,recovery:20,privacy:100,links:100}}
];
const GATES=[
 {id:'catalog',label:'目录覆盖',owner:'大厅',metric:'coverage',unit:'%',target:85,kind:'min',copy:'新入口和旧深链接都能被目录找到。'},
 {id:'latency',label:'首屏观测',owner:'客户端',metric:'latency',unit:'ms',target:55,kind:'max',copy:'移动端首屏交互仍在可接受范围。'},
 {id:'recovery',label:'恢复演练',owner:'服务端',metric:'recovery',unit:'min',target:30,kind:'max',copy:'回滚点恢复不会超过演练窗口。'},
 {id:'privacy',label:'公开字段',owner:'质量',metric:'privacy',unit:'%',target:100,kind:'equal',copy:'公开导出只包含合成数据和批准字段。'},
 {id:'links',label:'静态链接',owner:'小镇',metric:'links',unit:'%',target:100,kind:'equal',copy:'小镇工具、返回入口和关联作品都能访问。'}
];
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
function normalize(raw={}){return{version:VERSIONS.some(v=>v.id===raw.version)?raw.version:'v051',coverage:Math.round(clamp(Number(raw.coverage)||85,60,100)),latency:Math.round(clamp(Number(raw.latency)||55,20,120)),recovery:Math.round(clamp(Number(raw.recovery)||30,10,90))}}
function assess(version='v051',raw={}){const cfg=normalize({...raw,version});const v=VERSIONS.find(x=>x.id===cfg.version)||VERSIONS[0];const rows=GATES.map(g=>{let value=v.base[g.metric];if(g.metric==='coverage')value=Math.min(value,cfg.coverage);if(g.metric==='latency')value=Math.max(value,cfg.latency);if(g.metric==='recovery')value=Math.max(value,cfg.recovery);let pass=g.kind==='min'?value>=g.target:g.kind==='max'?value<=g.target:value===g.target;return{...g,value,pass,status:pass?'通过':'阻断',risk:pass?'低':g.id==='privacy'||g.id==='links'?'高':'中'}});const blocked=rows.filter(r=>!r.pass);const score=Math.round(rows.reduce((sum,r)=>sum+(r.pass?20:0),0));const verdict=blocked.length===0?'可发布':blocked.length<=1?'需复核':'阻断';const rollback=verdict==='可发布'?'保留当前检查点，进入公开冒烟。':blocked.some(r=>r.id==='privacy'||r.id==='links')?'回退到上一个公开提交，先修复公开边界和入口。':'回到上一版稳定检查点，再重跑移动端和恢复演练。';return{version:v,config:cfg,rows,blocked,score,verdict,rollback,checkedAt:'本地合成评审'}}
function makeState(){return{version:'v051',coverage:85,latency:55,recovery:30,report:null,overrides:{},history:[]}}
function toggle(state,id){const next={...state,overrides:{...state.overrides}};next.overrides[id]=!next.overrides[id];return next}
function run(state){const report=assess(state.version,state);const rows=report.rows.map(row=>state.overrides[row.id]?({...row,pass:!row.pass,status:row.pass?'阻断':'通过',risk:row.pass?'高':'低'}):row);const blocked=rows.filter(r=>!r.pass);return{...state,report:{...report,rows,blocked,score:Math.round(rows.reduce((sum,r)=>sum+(r.pass?20:0),0)),verdict:blocked.length===0?'可发布':blocked.length<=1?'需复核':'阻断'},history:[...state.history,{type:'run',detail:`${report.version.label} · ${blocked.length?'有阻断项':'全部通过'}`} ]}}
function save(state){if(!state.report)return state;return{...state,history:[...state.history,{type:'save',detail:`保存 ${state.report.version.label} · ${state.report.verdict}`} ]}}
function reset(){return makeState()}
return{VERSIONS,GATES,normalize,assess,makeState,toggle,run,save,reset};
});
