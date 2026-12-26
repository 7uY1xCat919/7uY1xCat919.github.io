/* 长期指标台的多轮夜航确定性引擎。 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.LongMetricsEngine = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  const NIGHTS = 6;
  const REASONS = ['资源余量', '重试风暴', '居民等待', '路径中断'];
  const DEFAULT = { baseline: 'steady', drift: 0, reserve: 60, patience: 55 };
  const versions = { steady: {id:'steady', name:'稳定航线', stars:4, reserve:62, retries:1, satisfaction:78}, adaptive: {id:'adaptive', name:'自适应航线', stars:5, reserve:54, retries:2, satisfaction:84} };
  const clamp=(n,min,max)=>Math.min(max,Math.max(min,n)); const num=(v,d)=>Number.isFinite(Number(v))?Number(v):d;
  function roll(seed,index){return (((seed*1597334677+(index+11)*3812015801)>>>0)%1000)/1000;}
  function normalize(raw){const s=raw||{};return {baseline:versions[s.baseline]?s.baseline:'steady',drift:Math.round(clamp(num(s.drift,0),-20,20)),reserve:Math.round(clamp(num(s.reserve,60),20,100)),patience:Math.round(clamp(num(s.patience,55),20,100))};}
  function runVersion(version='steady',seed=43,options={}){const v=versions[version]||versions.steady;const config=normalize(options);let reserve=v.reserve+Math.round((config.reserve-60)*.3),stars=0,retries=0,satisfaction=v.satisfaction+Math.round((config.patience-55)*.1);const rows=[];const reasons=Object.fromEntries(REASONS.map(x=>[x,0]));for(let night=0;night<NIGHTS;night++){const r=roll(seed,night);const pressure=(night%3)*3+config.drift;const retry=(r<.2+Math.max(0,pressure)/100)?1:0;const lost=retry?Math.round(3+r*5):Math.round(r*2);const ok=reserve-lost>12&&satisfaction>38;if(retry)retries+=1;if(ok){stars+=r>.7?1:0;reserve-=Math.max(1,lost-1);satisfaction=clamp(satisfaction+2-retry,0,100);}else{reserve=Math.max(0,reserve-lost-5);satisfaction=clamp(satisfaction-6-retry*2,0,100);reasons[REASONS[(night+Math.floor(r*10))%REASONS.length]]+=1;}rows.push({night:night+1,stars:stars,retries:retries,reserve,satisfaction,ok,reason:ok?'—':REASONS[(night+Math.floor(r*10))%REASONS.length]});}const topReason=REASONS.reduce((a,b)=>reasons[b]>reasons[a]?b:a,REASONS[0]);return {version:v,rows,stars,retries,reserve,satisfaction,reasons,topReason};}
  function compare(seed=43,options={}){const config=normalize(options);const baseline=runVersion('steady',seed,config);const candidate=runVersion('adaptive',seed,config);return {baseline,candidate,delta:{stars:candidate.stars-baseline.stars,retries:candidate.retries-baseline.retries,reserve:candidate.reserve-baseline.reserve,satisfaction:candidate.satisfaction-baseline.satisfaction},seed,config};}
  function createSession(){let state={phase:'draft',baseline:DEFAULT.baseline,filter:'all',comparison:null,history:[]};const snap=()=>JSON.parse(JSON.stringify(state));const log=(type,detail)=>state.history.push({type,detail,index:state.history.length+1});return{get state(){return snap()},run(seed=43,options={}){state.comparison=compare(seed,options);state.phase='running';log('run',`seed ${seed}`);return snap()},pause(){if(state.phase==='running'){state.phase='paused';log('pause','保留六夜快照')}return snap()},markBaseline(id){if(versions[id]){state.baseline=id;log('baseline',versions[id].name)}return snap()},filter(reason){state.filter=reason||'all';return snap()},reset(){state={phase:'draft',baseline:'steady',filter:'all',comparison:null,history:[]};return snap()}};}
  return {NIGHTS,REASONS,versions,normalize,runVersion,compare,createSession};
});
