// Each task is indivisible. Unfinished work stays in the same FIFO queue,
// but the player can choose any subset to dispatch before its deadline.
(function(root){
'use strict';
const budget=10;
const names=['伤害','远怪','战报'];
// Columns = mandatory damage, distant monster AI (1 frame grace),
// combat logs (2 frames grace). The final frame is a hard deadline.
const levels=[
 {name:'城门告急',note:'先选伤害，再填满 10 ms。没选的会延到下一帧。',waves:[[7,3,4],[6]]},
 {name:'援军突至',note:'下一帧伤害要用 7 ms，先替它腾出空间。',waves:[[6,3,4],[7,4],[6]]},
 {name:'双线夹击',note:'第 3 帧只剩 2 ms 空档，提前消化积压。',waves:[[6,4,2],[5,3,4],[8,3],[3]]},
 {name:'千人决战',note:'同帧写两份战报，共省 2 ms。留意第 3 帧的机会。',batch:true,waves:[[6,4,4],[8,3,3],[2,2,4],[8,4],[2]]}
];
function arrivals(level,t){
 const l=levels[level];
 return l.waves[t-1].map((ms,k)=>({k,ms,born:t,due:Math.min(t+k,l.waves.length)}));
}
function start(level){return {level,t:1,queue:arrivals(level,1),result:''}}
function inspect(s,mask){
 const picked=[],left=[];
 s.queue.forEach((job,i)=>((mask>>i)&1?picked:left).push(job));
 const discount=levels[s.level].batch&&picked.filter(x=>x.k===2).length>=2?2:0;
 const ms=picked.reduce((sum,x)=>sum+x.ms,0)-discount;
 return {picked,left,ms,discount,late:left.filter(x=>x.due<=s.t)};
}
function run(s,mask){
 if(s.result||!Number.isInteger(mask)||mask<0||mask>=(1<<s.queue.length))throw Error('无效排程');
 const {ms,left,late}=inspect(s,mask);
 if(ms>budget||late.length)return {...s,result:ms>budget?'over':'late'};
 if(s.t===levels[s.level].waves.length)return {...s,result:'win',queue:[]};
 return {level:s.level,t:s.t+1,queue:[...arrivals(s.level,s.t+1),...left],result:''};
}
// Plan hints from the actual backlog, with a preference for busy frames.
// A tip must leave some route to the last frame, even when a greedy play fails.
function solve(s){
 if(s.result)return s.result==='win'?[]:null;
 const masks=[];
 for(let mask=1;mask<(1<<s.queue.length);mask++){
  const {ms,late}=inspect(s,mask);
  if(ms<=budget&&!late.length)masks.push({ms,mask});
 }
 masks.sort((a,b)=>b.ms-a.ms||a.mask-b.mask);
 for(const {mask} of masks){
  const tail=solve(run(s,mask));
  if(tail)return [mask,...tail];
 }
 return null;
}
function assist(history){
 for(let i=history.length-1;i>=0;i--){
  const plan=solve(history[i]);
  if(plan)return {back:history.length-i-1,mask:plan[0]};
 }
 throw Error('没有可通关的排程');
}
const api={budget,names,levels,arrivals,start,inspect,run,solve,assist};
if(typeof module!=='undefined')module.exports=api;else root.TickEngine=api;
})(globalThis);
